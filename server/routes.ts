import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import {
  buildCashGiftName,
  MAX_CASH_VALUE_CENTS,
  type GiftType,
} from '../src/shared/giftFormat';
import { isValidSkinId, type SkinId } from '../src/shared/skinsMeta';
import {
  db,
  deleteRoundAndAssets,
  UPLOADS_DIR,
  type CreatorRow,
  type GiftRow,
  type RoundRow,
  type UploadRow,
} from './db';
import {
  getEmailProviderMode,
  sendGabaritoEmail,
  sendPasswordResetEmail,
  sendResultadoEmail,
  sendWelcomeRegistrationEmail,
} from './email';
import {
  clearSessionCookie,
  createMediaToken,
  createRateLimiter,
  detectImageMime,
  generateOpaqueToken,
  generateSealedPermutation,
  hashPassword,
  maskEmail,
  mimeToExtension,
  parseCookieValue,
  sanitizeEmail,
  sanitizeText,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  sha256Hex,
  verifyCookieMutationCsrf,
  verifyEmailDomainDeliverable,
  verifyMediaToken,
  verifyPassword,
} from './security';

const PERSISTENT_SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;

interface AuthenticatedRequest extends Request {
  creator?: CreatorRow;
  sessionTokenHash?: string;
  rawSessionToken?: string;
  authViaCookie?: boolean;
}

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },
});

const authLimiter = createRateLimiter({
  keyPrefix: 'auth',
  windowMs: 15 * 60 * 1000,
  maxRequests: 12,
  message: 'Muitas tentativas de acesso. Aguarde alguns minutos antes de tentar novamente.',
});

const playReadLimiter = createRateLimiter({
  keyPrefix: 'play-read',
  windowMs: 60 * 1000,
  maxRequests: 80,
  message: 'Muitas requisições em pouco tempo. Aguarde um instante.',
});

const playActionLimiter = createRateLimiter({
  keyPrefix: 'play-action',
  windowMs: 60 * 1000,
  maxRequests: 25,
  message: 'Muitas ações seguidas nesta mesa. Aguarde alguns segundos.',
});

const uploadLimiter = createRateLimiter({
  keyPrefix: 'upload',
  windowMs: 10 * 60 * 1000,
  maxRequests: 40,
  message: 'Limite temporário de envio de fotos atingido. Aguarde alguns minutos.',
});

function getBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    return envUrl.replace(/\/+$/, '');
  }
  const proto =
    (typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0]?.trim()
      : undefined) || req.protocol;
  const host =
    (typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0]?.trim()
      : undefined) || req.get('host');
  return `${proto}://${host}`;
}

function requireCreatorAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  let rawToken: string | null = null;
  let viaCookie = false;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.slice('Bearer '.length).trim();
  } else {
    const cookieVal = parseCookieValue(req, SESSION_COOKIE_NAME);
    if (cookieVal) {
      rawToken = cookieVal;
      viaCookie = true;
    }
  }

  if (!rawToken || rawToken.length < 20) {
    return res.status(401).json({ error: 'Sessão não autenticada.' });
  }

  if (
    viaCookie &&
    req.method !== 'GET' &&
    req.method !== 'HEAD' &&
    req.method !== 'OPTIONS' &&
    !verifyCookieMutationCsrf(req)
  ) {
    return res.status(403).json({ error: 'Validação de origem da sessão recusada.' });
  }

  const tokenHash = sha256Hex(rawToken);
  const row = db
    .prepare(
      `SELECT c.id, c.name, c.email, c.password_hash, c.welcome_status, c.welcome_notice, c.created_at, s.expires_at
       FROM sessions s
       JOIN creators c ON c.id = s.creator_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as (CreatorRow & { expires_at: number }) | undefined;

  if (!row || row.expires_at <= Date.now()) {
    if (row) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    }
    if (viaCookie) {
      clearSessionCookie(res, req);
    }
    return res.status(401).json({ error: 'Sessão expirada. Entre novamente com seu e-mail e senha.' });
  }

  req.creator = {
    id: row.id,
    name: row.name,
    email: row.email,
    password_hash: row.password_hash,
    welcome_status: row.welcome_status,
    welcome_notice: row.welcome_notice,
    created_at: row.created_at,
  };
  req.sessionTokenHash = tokenHash;
  req.rawSessionToken = rawToken;
  req.authViaCookie = viaCookie;
  return next();
}

function checkAndExpireRound(round: RoundRow): RoundRow {
  if (
    round.expires_at !== null &&
    round.expires_at <= Date.now() &&
    (round.status === 'CREATED' || round.status === 'SHUFFLED')
  ) {
    db.prepare("UPDATE rounds SET status = 'EXPIRED' WHERE id = ?").run(round.id);
    return { ...round, status: 'EXPIRED' };
  }
  return round;
}

export function createApiRouter() {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true, emailMode: getEmailProviderMode() });
  });

  // ---------------------------------------------------------------------------
  // Creator Authentication (Simplified Name + Email + Password, Instant Session)
  // ---------------------------------------------------------------------------
  router.post('/auth/register', authLimiter, async (req, res) => {
    const name = sanitizeText(req.body?.name, 80);
    if (name.length < 2) {
      return res.status(400).json({ error: 'Informe seu nome (mínimo 2 caracteres).' });
    }

    const email = sanitizeEmail(req.body?.email);
    if (!email) {
      return res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({
        error: 'A senha deve ter no mínimo 6 caracteres.',
      });
    }

    const existing = db
      .prepare('SELECT id FROM creators WHERE email = ?')
      .get(email) as { id: string } | undefined;
    if (existing) {
      return res.status(409).json({
        error: 'Este e-mail já está cadastrado. Use a aba Entrar com sua senha.',
      });
    }

    const domainCheck = await verifyEmailDomainDeliverable(email);
    if (!domainCheck.valid) {
      return res.status(400).json({
        error:
          domainCheck.reason ||
          'Não foi possível validar o domínio deste e-mail. Confira se digitou corretamente.',
      });
    }

    const now = Date.now();
    const creatorId = crypto.randomUUID();
    const passwordHash = hashPassword(password);

    db.prepare(
      `INSERT INTO creators (id, name, email, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(creatorId, name, email, passwordHash, now);

    const emailResult = await sendWelcomeRegistrationEmail({
      creatorId,
      name,
      email,
      appUrl: getBaseUrl(req),
    });

    // If provider explicitly rejected the recipient email as invalid (400/422 validation failure),
    // abort registration so user can correct their email right away.
    if (
      !emailResult.delivered &&
      emailResult.httpStatus !== undefined &&
      emailResult.httpStatus >= 400 &&
      emailResult.httpStatus < 500 &&
      emailResult.httpStatus !== 429
    ) {
      db.prepare('DELETE FROM creators WHERE id = ?').run(creatorId);
      return res.status(400).json({
        error:
          'O servidor de e-mail recusou este endereço como inválido. Confira se o e-mail foi digitado corretamente.',
      });
    }

    const welcomeStatus = emailResult.delivered ? 'DELIVERED' : 'WARNING';
    const welcomeNotice = emailResult.delivered
      ? emailResult.mode === 'local-preview'
        ? `Cadastro concluído! Os dados de boas-vindas foram registrados para ${email} (modo local sem provedor SMTP/Resend).`
        : `Cadastro concluído e confirmado! Enviamos um e-mail com seus dados de cadastro para ${email}.`
      : `Cadastro concluído, porém houve um aviso ao entregar a mensagem para ${email}. Verifique se o endereço está correto caso não receba o gabarito.`;

    db.prepare(
      'UPDATE creators SET welcome_status = ?, welcome_notice = ? WHERE id = ?'
    ).run(welcomeStatus, welcomeNotice, creatorId);

    const rawSession = generateOpaqueToken(32);
    const sessionHash = sha256Hex(rawSession);
    const sessionExpires = now + PERSISTENT_SESSION_TTL_MS;

    db.prepare(
      'INSERT INTO sessions (token_hash, creator_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    ).run(sessionHash, creatorId, sessionExpires, now);

    setSessionCookie(res, req, rawSession);

    return res.status(201).json({
      sessionToken: rawSession,
      creator: { id: creatorId, name, email },
      emailMode: getEmailProviderMode(),
      topbarNotice: { status: welcomeStatus, message: welcomeNotice },
    });
  });

  router.post('/auth/login', authLimiter, (req, res) => {
    const email = sanitizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Informe e-mail válido e senha (mínimo 6 caracteres).' });
    }

    const creator = db
      .prepare(
        'SELECT id, name, email, password_hash, welcome_status, welcome_notice FROM creators WHERE email = ?'
      )
      .get(email) as
      | {
          id: string;
          name: string;
          email: string;
          password_hash: string;
          welcome_status: string | null;
          welcome_notice: string | null;
        }
      | undefined;

    if (!creator || !creator.password_hash || !verifyPassword(password, creator.password_hash)) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }

    const now = Date.now();
    const rawSession = generateOpaqueToken(32);
    const sessionHash = sha256Hex(rawSession);
    const sessionExpires = now + PERSISTENT_SESSION_TTL_MS;

    db.prepare(
      'INSERT INTO sessions (token_hash, creator_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    ).run(sessionHash, creator.id, sessionExpires, now);

    setSessionCookie(res, req, rawSession);

    return res.json({
      sessionToken: rawSession,
      creator: { id: creator.id, name: creator.name || creator.email, email: creator.email },
      emailMode: getEmailProviderMode(),
      topbarNotice:
        creator.welcome_notice && creator.welcome_status
          ? { status: creator.welcome_status, message: creator.welcome_notice }
          : null,
    });
  });

  router.post('/auth/forgot-password', authLimiter, async (req, res) => {
    const email = sanitizeEmail(req.body?.email);
    if (!email) {
      return res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
    }

    const creator = db
      .prepare('SELECT id, name, email FROM creators WHERE email = ?')
      .get(email) as { id: string; name: string; email: string } | undefined;

    if (creator) {
      const now = Date.now();
      const rawToken = generateOpaqueToken(32);
      const tokenHash = sha256Hex(rawToken);
      const expiresAt = now + 30 * 60 * 1000;

      db.transaction(() => {
        db.prepare(
          'UPDATE password_reset_tokens SET used_at = ? WHERE creator_id = ? AND used_at IS NULL'
        ).run(now, creator.id);

        db.prepare(
          `INSERT INTO password_reset_tokens (token_hash, creator_id, expires_at, used_at, created_at)
           VALUES (?, ?, ?, NULL, ?)`
        ).run(tokenHash, creator.id, expiresAt, now);
      })();

      const resetUrl = `${getBaseUrl(req)}/redefinir-senha/${encodeURIComponent(rawToken)}`;
      await sendPasswordResetEmail({
        creatorId: creator.id,
        name: creator.name,
        email: creator.email,
        resetUrl,
      }).catch(() => null);
    }

    return res.json({
      ok: true,
      message:
        'Se existir uma conta cadastrada com esse e-mail, enviamos um link de redefinição de senha para a sua caixa de entrada.',
    });
  });

  router.get('/auth/reset-password/:token', (req, res) => {
    const rawToken = String(req.params.token || '').trim();
    if (!/^[A-Za-z0-9_-]{20,100}$/.test(rawToken)) {
      return res.status(400).json({
        error: 'Link de redefinição inválido. Solicite um novo link na tela de acesso.',
      });
    }

    const tokenHash = sha256Hex(rawToken);
    const row = db
      .prepare(
        `SELECT t.expires_at, t.used_at, c.email
         FROM password_reset_tokens t
         JOIN creators c ON c.id = t.creator_id
         WHERE t.token_hash = ?`
      )
      .get(tokenHash) as
      | { expires_at: number; used_at: number | null; email: string }
      | undefined;

    if (!row || row.used_at !== null || row.expires_at <= Date.now()) {
      return res.status(400).json({
        error: 'Este link de redefinição expirou ou já foi utilizado. Solicite um novo link.',
      });
    }

    return res.json({
      valid: true,
      emailMasked: maskEmail(row.email),
    });
  });

  router.post('/auth/reset-password', authLimiter, (req, res) => {
    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!/^[A-Za-z0-9_-]{20,100}$/.test(rawToken)) {
      return res.status(400).json({
        error: 'Link de redefinição inválido ou corrompido.',
      });
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({
        error: 'A nova senha deve ter no mínimo 6 caracteres.',
      });
    }

    const tokenHash = sha256Hex(rawToken);
    const now = Date.now();

    const result = db.transaction(() => {
      const row = db
        .prepare(
          `SELECT t.creator_id, t.expires_at, t.used_at, c.name, c.email
           FROM password_reset_tokens t
           JOIN creators c ON c.id = t.creator_id
           WHERE t.token_hash = ?`
        )
        .get(tokenHash) as
        | {
            creator_id: string;
            expires_at: number;
            used_at: number | null;
            name: string;
            email: string;
          }
        | undefined;

      if (!row || row.used_at !== null || row.expires_at <= now) {
        return { ok: false as const };
      }

      const newHash = hashPassword(newPassword);
      db.prepare('UPDATE password_reset_tokens SET used_at = ? WHERE token_hash = ?').run(
        now,
        tokenHash
      );
      db.prepare('UPDATE creators SET password_hash = ? WHERE id = ?').run(
        newHash,
        row.creator_id
      );
      db.prepare('DELETE FROM sessions WHERE creator_id = ?').run(row.creator_id);

      const rawSession = generateOpaqueToken(32);
      const sessionHash = sha256Hex(rawSession);
      const sessionExpires = now + PERSISTENT_SESSION_TTL_MS;
      db.prepare(
        'INSERT INTO sessions (token_hash, creator_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
      ).run(sessionHash, row.creator_id, sessionExpires, now);

      return {
        ok: true as const,
        rawSession,
        creator: {
          id: row.creator_id,
          name: row.name || row.email,
          email: row.email,
        },
      };
    })();

    if (!result.ok) {
      return res.status(400).json({
        error: 'Este link de redefinição expirou ou já foi utilizado. Solicite um novo link.',
      });
    }

    setSessionCookie(res, req, result.rawSession);

    return res.json({
      sessionToken: result.rawSession,
      creator: result.creator,
      emailMode: getEmailProviderMode(),
      topbarNotice: {
        status: 'DELIVERED',
        message: 'Senha redefinida com sucesso! Você já está conectado aos seus bastidores.',
      },
    });
  });

  router.get('/auth/me', requireCreatorAuth, (req: AuthenticatedRequest, res) => {
    // Slide persistent session expiration forward until explicit logout
    if (req.sessionTokenHash && req.rawSessionToken) {
      db.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').run(
        Date.now() + PERSISTENT_SESSION_TTL_MS,
        req.sessionTokenHash
      );
      if (req.authViaCookie) {
        setSessionCookie(res, req, req.rawSessionToken);
      }
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      creator: {
        id: req.creator!.id,
        name: req.creator!.name || req.creator!.email,
        email: req.creator!.email,
      },
      emailMode: getEmailProviderMode(),
      topbarNotice:
        req.creator!.welcome_notice && req.creator!.welcome_status
          ? { status: req.creator!.welcome_status, message: req.creator!.welcome_notice }
          : null,
    });
  });

  router.post('/auth/logout', requireCreatorAuth, (req: AuthenticatedRequest, res) => {
    if (req.sessionTokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash);
    }
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Creator Protected Routes (Bastidores)
  // ---------------------------------------------------------------------------
  router.post(
    '/creator/uploads',
    requireCreatorAuth,
    uploadLimiter,
    (req: AuthenticatedRequest, res: Response) => {
      uploadMiddleware.single('photo')(req, res, (err) => {
        if (err) {
          if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'A foto deve ter no máximo 10 MB.' });
          }
          return res.status(400).json({ error: 'Falha ao receber a foto enviada.' });
        }

        const file = req.file;
        if (!file || !file.buffer) {
          return res.status(400).json({ error: 'Nenhuma imagem foi enviada.' });
        }

        const detectedMime = detectImageMime(file.buffer);
        if (!detectedMime) {
          return res.status(400).json({
            error: 'Formato inválido. Envie apenas imagens reais em JPEG, PNG ou WebP.',
          });
        }

        const uploadId = generateOpaqueToken(24);
        const ext = mimeToExtension(detectedMime);
        const filename = `${uploadId}.${ext}`;
        const destination = path.resolve(UPLOADS_DIR, filename);

        if (!destination.startsWith(UPLOADS_DIR + path.sep)) {
          return res.status(400).json({ error: 'Caminho de arquivo inválido.' });
        }

        fs.writeFileSync(destination, file.buffer);
        const now = Date.now();

        db.prepare(
          `INSERT INTO uploads (id, creator_id, mime_type, filename, size_bytes, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(uploadId, req.creator!.id, detectedMime, filename, file.buffer.length, now);

        const mt = createMediaToken(uploadId, req.creator!.id);
        return res.status(201).json({
          uploadId,
          imageUrl: `/api/media/${uploadId}?mt=${encodeURIComponent(mt)}`,
          mimeType: detectedMime,
          sizeBytes: file.buffer.length,
        });
      });
    }
  );

  router.get('/creator/rounds', requireCreatorAuth, (req: AuthenticatedRequest, res) => {
    const creatorId = req.creator!.id;
    const roundsRaw = db
      .prepare('SELECT * FROM rounds WHERE creator_id = ? ORDER BY created_at DESC')
      .all(creatorId) as RoundRow[];

    const rounds = roundsRaw.map((raw) => {
      const r = checkAndExpireRound(raw);
      const gifts = db
        .prepare('SELECT * FROM gifts WHERE round_id = ? ORDER BY initial_order ASC')
        .all(r.id) as GiftRow[];

      const mappedGifts = gifts.map((g) => {
        const giftType: GiftType = g.gift_type === 'VALOR' ? 'VALOR' : 'ITEM';
        const mt =
          giftType === 'ITEM' && g.upload_id
            ? createMediaToken(g.upload_id, creatorId)
            : null;
        return {
          id: g.id,
          initialOrder: g.initial_order,
          giftType,
          name: g.name,
          hint: g.hint,
          cashValueCents: giftType === 'VALOR' ? (g.cash_value_cents ?? null) : null,
          uploadId: giftType === 'ITEM' ? g.upload_id : null,
          sealedSlot: g.sealed_slot,
          imageUrl:
            giftType === 'ITEM' && g.upload_id && mt
              ? `/api/media/${g.upload_id}?mt=${encodeURIComponent(mt)}`
              : null,
        };
      });

      const emails = db
        .prepare(
          `SELECT id, email_type, subject, text_body, html_body, delivery_status, created_at
           FROM email_logs WHERE round_id = ? AND creator_id = ? ORDER BY created_at DESC`
        )
        .all(r.id, creatorId) as Array<{
        id: string;
        email_type: string;
        subject: string;
        text_body: string;
        html_body: string;
        delivery_status: string;
        created_at: number;
      }>;

      return {
        id: r.id,
        slug: r.slug,
        skinId: r.skin_id as SkinId,
        title: r.title,
        recipientName: r.recipient_name,
        status: r.status,
        expiresAt: r.expires_at,
        retentionUntil: r.retention_until,
        openedAt: r.opened_at,
        shuffledAt: r.shuffled_at,
        gabaritoSentAt: r.gabarito_sent_at,
        chosenSlot: r.chosen_slot,
        chosenGiftId: r.chosen_gift_id,
        chosenAt: r.chosen_at,
        resultEmailSentAt: r.result_email_sent_at,
        createdAt: r.created_at,
        gifts: mappedGifts,
        emails: emails.map((e) => ({
          id: e.id,
          emailType: e.email_type,
          subject: e.subject,
          textBody: e.text_body,
          deliveryStatus: e.delivery_status,
          createdAt: e.created_at,
        })),
      };
    });

    res.json({ rounds, emailMode: getEmailProviderMode() });
  });

  router.post('/creator/rounds', requireCreatorAuth, (req: AuthenticatedRequest, res) => {
    const creatorId = req.creator!.id;
    const skinId = req.body?.skinId;
    if (!isValidSkinId(skinId)) {
      return res.status(400).json({ error: 'Selecione uma ocasião válida.' });
    }

    const title = sanitizeText(req.body?.title, 80);
    if (title.length < 2) {
      return res.status(400).json({ error: 'Dê um nome para a rodada (mínimo 2 caracteres).' });
    }

    const recipientName = sanitizeText(req.body?.recipientName, 60);
    if (recipientName.length < 1) {
      return res.status(400).json({ error: 'Informe o nome da pessoa presenteada.' });
    }

    const rawGifts = Array.isArray(req.body?.gifts) ? req.body.gifts : [];
    if (rawGifts.length < 2 || rawGifts.length > 6) {
      return res.status(400).json({
        error: 'Cada rodada precisa ter entre 2 e 6 opções de presente.',
      });
    }

    const parsedGifts: Array<{
      giftType: GiftType;
      name: string;
      hint: string;
      cashValueCents: number | null;
      uploadId: string | null;
    }> = [];
    for (let i = 0; i < rawGifts.length; i++) {
      const item = rawGifts[i];
      const giftType: GiftType = item?.giftType === 'VALOR' ? 'VALOR' : 'ITEM';
      const hint = sanitizeText(item?.hint, 140);

      if (giftType === 'VALOR') {
        const rawCents = Number(item?.cashValueCents);
        if (
          !Number.isInteger(rawCents) ||
          rawCents < 1 ||
          rawCents > MAX_CASH_VALUE_CENTS
        ) {
          return res.status(400).json({
            error: `Informe um valor válido em R$ para a Carta ${i + 1}.`,
          });
        }
        parsedGifts.push({
          giftType: 'VALOR',
          name: buildCashGiftName(rawCents),
          hint,
          cashValueCents: rawCents,
          uploadId: null,
        });
        continue;
      }

      const name = sanitizeText(item?.name, 60);
      const rawUploadId = typeof item?.uploadId === 'string' ? item.uploadId.trim() : '';
      const uploadId = rawUploadId.length > 0 ? rawUploadId : null;

      if (name.length < 1) {
        return res.status(400).json({ error: `Informe o nome do presente ${i + 1}.` });
      }

      if (uploadId !== null) {
        if (!/^[A-Za-z0-9_-]{16,64}$/.test(uploadId)) {
          return res.status(400).json({ error: `Foto inválida para "${name}".` });
        }

        const uploadOwner = db
          .prepare('SELECT id FROM uploads WHERE id = ? AND creator_id = ?')
          .get(uploadId, creatorId);
        if (!uploadOwner) {
          return res.status(403).json({
            error: `A foto de "${name}" não pertence à sua sessão ou não foi encontrada.`,
          });
        }
      }
      parsedGifts.push({
        giftType: 'ITEM',
        name,
        hint,
        cashValueCents: null,
        uploadId,
      });
    }

    const expiresInDaysRaw = req.body?.expiresInDays;
    let expiresAt: number | null = null;
    if (expiresInDaysRaw !== null && expiresInDaysRaw !== undefined && expiresInDaysRaw !== '') {
      const days = Number(expiresInDaysRaw);
      if (!Number.isFinite(days) || days < 1 || days > 90) {
        return res.status(400).json({ error: 'Prazo da rodada deve ser entre 1 e 90 dias.' });
      }
      expiresAt = Date.now() + Math.round(days) * 24 * 60 * 60 * 1000;
    }

    const retentionDaysRaw = Number(req.body?.retentionDays ?? 30);
    const retentionDays =
      Number.isFinite(retentionDaysRaw) && retentionDaysRaw >= 7 && retentionDaysRaw <= 90
        ? Math.round(retentionDaysRaw)
        : 30;
    const now = Date.now();
    const retentionUntil = now + retentionDays * 24 * 60 * 60 * 1000;

    const roundId = crypto.randomUUID();
    const slug = generateOpaqueToken(24);
    const slugHash = sha256Hex(slug);

    db.transaction(() => {
      db.prepare(
        `INSERT INTO rounds
         (id, creator_id, slug, slug_hash, skin_id, title, recipient_name, status, expires_at, retention_until, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'CREATED', ?, ?, ?)`
      ).run(
        roundId,
        creatorId,
        slug,
        slugHash,
        skinId,
        title,
        recipientName,
        expiresAt,
        retentionUntil,
        now
      );

      const insertGift = db.prepare(
        `INSERT INTO gifts (id, round_id, initial_order, gift_type, name, hint, cash_value_cents, upload_id, sealed_slot)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`
      );
      parsedGifts.forEach((g, idx) => {
        insertGift.run(
          crypto.randomUUID(),
          roundId,
          idx,
          g.giftType,
          g.name,
          g.hint,
          g.cashValueCents,
          g.uploadId
        );
      });
    })();

    return res.status(201).json({
      roundId,
      slug,
      playPath: `/jogar/${slug}`,
    });
  });

  router.delete('/creator/rounds/:id', requireCreatorAuth, (req: AuthenticatedRequest, res) => {
    const roundId = String(req.params.id || '');
    const round = db
      .prepare('SELECT id, creator_id FROM rounds WHERE id = ?')
      .get(roundId) as { id: string; creator_id: string } | undefined;

    if (!round || round.creator_id !== req.creator!.id) {
      return res.status(404).json({ error: 'Rodada não encontrada.' });
    }

    deleteRoundAndAssets(round.id);
    return res.json({ ok: true });
  });

  router.delete('/creator/account', requireCreatorAuth, (req: AuthenticatedRequest, res) => {
    const creatorId = req.creator!.id;
    const rounds = db
      .prepare('SELECT id FROM rounds WHERE creator_id = ?')
      .all(creatorId) as Array<{ id: string }>;

    for (const r of rounds) {
      deleteRoundAndAssets(r.id);
    }

    const remainingUploads = db
      .prepare('SELECT id, filename FROM uploads WHERE creator_id = ?')
      .all(creatorId) as Array<{ id: string; filename: string }>;

    for (const u of remainingUploads) {
      const safePath = path.resolve(UPLOADS_DIR, u.filename);
      if (safePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(safePath)) {
        fs.unlinkSync(safePath);
      }
    }

    db.prepare('DELETE FROM creators WHERE id = ?').run(creatorId);
    clearSessionCookie(res, req);
    return res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Recipient Play Routes (Strict Anti-Cheat & Server-Authoritative State)
  // ---------------------------------------------------------------------------
  router.get('/play/:slug', playReadLimiter, (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[A-Za-z0-9_-]{20,80}$/.test(slug)) {
      return res.status(404).json({ error: 'Esta mesa não foi encontrada.' });
    }

    const slugHash = sha256Hex(slug);
    const rawRound = db
      .prepare('SELECT * FROM rounds WHERE slug_hash = ?')
      .get(slugHash) as RoundRow | undefined;

    if (!rawRound) {
      return res.status(404).json({ error: 'Esta mesa não foi encontrada.' });
    }

    const round = checkAndExpireRound(rawRound);

    if (round.opened_at === null && round.status !== 'EXPIRED') {
      db.prepare('UPDATE rounds SET opened_at = ? WHERE id = ?').run(Date.now(), round.id);
    }

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

    const giftCountRow = db
      .prepare('SELECT COUNT(*) as cnt FROM gifts WHERE round_id = ?')
      .get(round.id) as { cnt: number };
    const cardCount = giftCountRow.cnt;

    if (round.status === 'EXPIRED') {
      return res.json({
        title: round.title,
        recipientName: round.recipient_name,
        skinId: round.skin_id,
        status: 'EXPIRED',
        cardCount,
      });
    }

    if (round.status === 'CREATED') {
      const gifts = db
        .prepare(
          'SELECT initial_order, gift_type, name, hint, cash_value_cents, upload_id FROM gifts WHERE round_id = ? ORDER BY initial_order ASC'
        )
        .all(round.id) as Array<{
        initial_order: number;
        gift_type: string;
        name: string;
        hint: string;
        cash_value_cents: number | null;
        upload_id: string | null;
      }>;

      return res.json({
        title: round.title,
        recipientName: round.recipient_name,
        skinId: round.skin_id,
        status: 'CREATED',
        cardCount,
        gifts: gifts.map((g, idx) => {
          const giftType: GiftType = g.gift_type === 'VALOR' ? 'VALOR' : 'ITEM';
          return {
            index: idx,
            giftType,
            name: g.name,
            hint: g.hint,
            cashValueCents: giftType === 'VALOR' ? (g.cash_value_cents ?? null) : null,
            imageUrl:
              giftType === 'ITEM' && g.upload_id
                ? `/api/media/${g.upload_id}?roundSlug=${encodeURIComponent(slug)}`
                : null,
          };
        }),
      });
    }

    if (round.status === 'SHUFFLED') {
      return res.json({
        title: round.title,
        recipientName: round.recipient_name,
        skinId: round.skin_id,
        status: 'SHUFFLED',
        readyForChoice: round.gabarito_sent_at !== null,
        cardCount,
        slots: Array.from({ length: cardCount }, (_, idx) => idx),
      });
    }

    // CHOSEN: Choice is final, so return chosenGift plus all sealed slots for the full-table reveal
    const chosenGift = db
      .prepare(
        'SELECT gift_type, name, hint, cash_value_cents, upload_id FROM gifts WHERE id = ? AND round_id = ?'
      )
      .get(round.chosen_gift_id, round.id) as
      | {
          gift_type: string;
          name: string;
          hint: string;
          cash_value_cents: number | null;
          upload_id: string | null;
        }
      | undefined;

    const chosenType: GiftType = chosenGift?.gift_type === 'VALOR' ? 'VALOR' : 'ITEM';

    const allSlots = db
      .prepare(
        'SELECT sealed_slot, gift_type, name, hint, cash_value_cents, upload_id FROM gifts WHERE round_id = ? AND sealed_slot IS NOT NULL ORDER BY sealed_slot ASC'
      )
      .all(round.id) as Array<{
      sealed_slot: number;
      gift_type: string;
      name: string;
      hint: string;
      cash_value_cents: number | null;
      upload_id: string | null;
    }>;

    const revealedSlots = allSlots.map((g) => {
      const giftType: GiftType = g.gift_type === 'VALOR' ? 'VALOR' : 'ITEM';
      return {
        slot: g.sealed_slot,
        giftType,
        name: g.name,
        hint: g.hint,
        cashValueCents: giftType === 'VALOR' ? (g.cash_value_cents ?? null) : null,
        imageUrl:
          giftType === 'ITEM' && g.upload_id
            ? `/api/media/${g.upload_id}?roundSlug=${encodeURIComponent(slug)}`
            : null,
      };
    });

    return res.json({
      title: round.title,
      recipientName: round.recipient_name,
      skinId: round.skin_id,
      status: 'CHOSEN',
      cardCount,
      chosenSlot: round.chosen_slot,
      chosenAt: round.chosen_at,
      chosenGift: chosenGift
        ? {
            giftType: chosenType,
            name: chosenGift.name,
            hint: chosenGift.hint,
            cashValueCents:
              chosenType === 'VALOR' ? (chosenGift.cash_value_cents ?? null) : null,
            imageUrl:
              chosenType === 'ITEM' && chosenGift.upload_id
                ? `/api/media/${chosenGift.upload_id}?roundSlug=${encodeURIComponent(slug)}`
                : null,
          }
        : null,
      revealedSlots,
    });
  });

  router.post('/play/:slug/shuffle', playActionLimiter, async (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[A-Za-z0-9_-]{20,80}$/.test(slug)) {
      return res.status(404).json({ error: 'Mesa não encontrada.' });
    }

    const slugHash = sha256Hex(slug);

    const txResult = db.transaction(() => {
      const rawRound = db
        .prepare('SELECT * FROM rounds WHERE slug_hash = ?')
        .get(slugHash) as RoundRow | undefined;

      if (!rawRound) {
        return { kind: 'error' as const, status: 404, error: 'Mesa não encontrada.' };
      }

      const round = checkAndExpireRound(rawRound);
      if (round.status === 'EXPIRED') {
        return {
          kind: 'error' as const,
          status: 410,
          error: 'O prazo desta rodada já terminou.',
        };
      }
      if (round.status === 'CHOSEN') {
        return {
          kind: 'error' as const,
          status: 409,
          error: 'Uma carta já foi escolhida nesta mesa.',
        };
      }

      const gifts = db
        .prepare('SELECT * FROM gifts WHERE round_id = ? ORDER BY initial_order ASC')
        .all(round.id) as GiftRow[];

      if (round.status === 'CREATED') {
        const perm = generateSealedPermutation(gifts.length);
        const updateGiftSlot = db.prepare(
          'UPDATE gifts SET sealed_slot = ? WHERE id = ?'
        );
        gifts.forEach((gift, idx) => {
          updateGiftSlot.run(perm[idx], gift.id);
        });

        const now = Date.now();
        db.prepare(
          "UPDATE rounds SET status = 'SHUFFLED', shuffled_at = ? WHERE id = ?"
        ).run(now, round.id);

        return {
          kind: 'ok' as const,
          round: { ...round, status: 'SHUFFLED' as const, shuffled_at: now },
          cardCount: gifts.length,
        };
      }

      // Already SHUFFLED -> idempotent: keep exact sealed positions, do NOT re-shuffle!
      return {
        kind: 'ok' as const,
        round,
        cardCount: gifts.length,
      };
    })();

    if (txResult.kind === 'error') {
      return res.status(txResult.status).json({ error: txResult.error });
    }

    const { round, cardCount } = txResult;

    // Ensure Gabarito email is sent to creator before releasing choice
    if (round.gabarito_sent_at === null) {
      const creator = db
        .prepare('SELECT id, email FROM creators WHERE id = ?')
        .get(round.creator_id) as { id: string; email: string } | undefined;

      const sealedGifts = db
        .prepare(
          'SELECT name, hint, sealed_slot FROM gifts WHERE round_id = ? ORDER BY sealed_slot ASC'
        )
        .all(round.id) as Array<{ name: string; hint: string; sealed_slot: number }>;

      if (creator) {
        const emailResult = await sendGabaritoEmail({
          creatorId: creator.id,
          creatorEmail: creator.email,
          roundId: round.id,
          roundTitle: round.title,
          recipientName: round.recipient_name,
          skinId: (isValidSkinId(round.skin_id) ? round.skin_id : 'natal') as SkinId,
          positions: sealedGifts.map((g) => ({
            slotNumber: g.sealed_slot + 1,
            giftName: g.name,
            giftHint: g.hint,
          })),
        });

        if (!emailResult.delivered) {
          // Do NOT lose sealed permutation! Hold choice until email succeeds.
          return res.status(503).json({
            error:
              'As cartas foram seladas, mas houve uma falha temporária ao enviar o gabarito para o criador. Tente concluir novamente sem perder a posição das cartas.',
            retryable: true,
          });
        }

        db.prepare('UPDATE rounds SET gabarito_sent_at = ? WHERE id = ?').run(
          Date.now(),
          round.id
        );
      }
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      status: 'SHUFFLED',
      readyForChoice: true,
      cardCount,
      slots: Array.from({ length: cardCount }, (_, idx) => idx),
    });
  });

  router.post('/play/:slug/choose', playActionLimiter, async (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[A-Za-z0-9_-]{20,80}$/.test(slug)) {
      return res.status(404).json({ error: 'Mesa não encontrada.' });
    }

    const slot = req.body?.slot;
    if (typeof slot !== 'number' || !Number.isInteger(slot) || slot < 0 || slot > 5) {
      return res.status(400).json({ error: 'Posição de carta inválida.' });
    }

    const slugHash = sha256Hex(slug);

    const txResult = db.transaction(() => {
      const rawRound = db
        .prepare('SELECT * FROM rounds WHERE slug_hash = ?')
        .get(slugHash) as RoundRow | undefined;

      if (!rawRound) {
        return { kind: 'error' as const, status: 404, error: 'Mesa não encontrada.' };
      }

      const round = checkAndExpireRound(rawRound);
      if (round.status === 'EXPIRED') {
        return { kind: 'error' as const, status: 410, error: 'O prazo desta rodada já terminou.' };
      }
      if (round.status === 'CREATED') {
        return {
          kind: 'error' as const,
          status: 400,
          error: 'Embaralhe as cartas antes de escolher.',
        };
      }

      if (round.status === 'CHOSEN') {
        const chosenGift = db
          .prepare(
            'SELECT id, gift_type, name, hint, cash_value_cents, upload_id FROM gifts WHERE id = ? AND round_id = ?'
          )
          .get(round.chosen_gift_id, round.id) as
          | {
              id: string;
              gift_type: string;
              name: string;
              hint: string;
              cash_value_cents: number | null;
              upload_id: string | null;
            }
          | undefined;

        if (round.chosen_slot !== slot) {
          return {
            kind: 'already_chosen_different' as const,
            round,
            chosenGift,
          };
        }

        // Idempotent replay of the exact chosen slot
        return {
          kind: 'chosen_ok' as const,
          round,
          chosenGift,
          newlyChosen: false,
        };
      }

      // Status is SHUFFLED
      if (round.gabarito_sent_at === null) {
        return {
          kind: 'error' as const,
          status: 409,
          error: 'A mesa ainda está confirmando o gabarito com o criador.',
        };
      }

      const targetGift = db
        .prepare(
          'SELECT id, gift_type, name, hint, cash_value_cents, upload_id FROM gifts WHERE round_id = ? AND sealed_slot = ?'
        )
        .get(round.id, slot) as
        | {
            id: string;
            gift_type: string;
            name: string;
            hint: string;
            cash_value_cents: number | null;
            upload_id: string | null;
          }
        | undefined;

      if (!targetGift) {
        return { kind: 'error' as const, status: 400, error: 'Carta não encontrada nessa posição.' };
      }

      const now = Date.now();
      db.prepare(
        `UPDATE rounds
         SET status = 'CHOSEN', chosen_slot = ?, chosen_gift_id = ?, chosen_at = ?
         WHERE id = ?`
      ).run(slot, targetGift.id, now, round.id);

      return {
        kind: 'chosen_ok' as const,
        round: {
          ...round,
          status: 'CHOSEN' as const,
          chosen_slot: slot,
          chosen_gift_id: targetGift.id,
          chosen_at: now,
        },
        chosenGift: targetGift,
        newlyChosen: true,
      };
    })();

    if (txResult.kind === 'error') {
      return res.status(txResult.status).json({ error: txResult.error });
    }

    if (txResult.kind === 'already_chosen_different') {
      const diffType: GiftType =
        txResult.chosenGift?.gift_type === 'VALOR' ? 'VALOR' : 'ITEM';
      const allConflictSlots = db
        .prepare(
          'SELECT sealed_slot, gift_type, name, hint, cash_value_cents, upload_id FROM gifts WHERE round_id = ? AND sealed_slot IS NOT NULL ORDER BY sealed_slot ASC'
        )
        .all(txResult.round.id) as Array<{
        sealed_slot: number;
        gift_type: string;
        name: string;
        hint: string;
        cash_value_cents: number | null;
        upload_id: string | null;
      }>;
      return res.status(409).json({
        error: 'Uma carta já foi escolhida nesta mesa e a escolha é definitiva.',
        status: 'CHOSEN',
        chosenSlot: txResult.round.chosen_slot,
        chosenGift: txResult.chosenGift
          ? {
              giftType: diffType,
              name: txResult.chosenGift.name,
              hint: txResult.chosenGift.hint,
              cashValueCents:
                diffType === 'VALOR' ? (txResult.chosenGift.cash_value_cents ?? null) : null,
              imageUrl:
                diffType === 'ITEM' && txResult.chosenGift.upload_id
                  ? `/api/media/${txResult.chosenGift.upload_id}?roundSlug=${encodeURIComponent(slug)}`
                  : null,
            }
          : null,
        revealedSlots: allConflictSlots.map((g) => {
          const giftType: GiftType = g.gift_type === 'VALOR' ? 'VALOR' : 'ITEM';
          return {
            slot: g.sealed_slot,
            giftType,
            name: g.name,
            hint: g.hint,
            cashValueCents: giftType === 'VALOR' ? (g.cash_value_cents ?? null) : null,
            imageUrl:
              giftType === 'ITEM' && g.upload_id
                ? `/api/media/${g.upload_id}?roundSlug=${encodeURIComponent(slug)}`
                : null,
          };
        }),
      });
    }

    const { round, chosenGift } = txResult;

    if (chosenGift && round.result_email_sent_at === null) {
      const creator = db
        .prepare('SELECT id, email FROM creators WHERE id = ?')
        .get(round.creator_id) as { id: string; email: string } | undefined;

      if (creator) {
        const emailRes = await sendResultadoEmail({
          creatorId: creator.id,
          creatorEmail: creator.email,
          roundId: round.id,
          roundTitle: round.title,
          recipientName: round.recipient_name,
          skinId: (isValidSkinId(round.skin_id) ? round.skin_id : 'natal') as SkinId,
          chosenSlotNumber: (round.chosen_slot ?? 0) + 1,
          giftName: chosenGift.name,
          giftHint: chosenGift.hint,
        });

        if (emailRes.delivered) {
          db.prepare('UPDATE rounds SET result_email_sent_at = ? WHERE id = ?').run(
            Date.now(),
            round.id
          );
        }
      }
    }

    const chosenType: GiftType = chosenGift?.gift_type === 'VALOR' ? 'VALOR' : 'ITEM';

    const allChosenSlots = db
      .prepare(
        'SELECT sealed_slot, gift_type, name, hint, cash_value_cents, upload_id FROM gifts WHERE round_id = ? AND sealed_slot IS NOT NULL ORDER BY sealed_slot ASC'
      )
      .all(round.id) as Array<{
      sealed_slot: number;
      gift_type: string;
      name: string;
      hint: string;
      cash_value_cents: number | null;
      upload_id: string | null;
    }>;

    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      status: 'CHOSEN',
      chosenSlot: round.chosen_slot,
      chosenAt: round.chosen_at,
      chosenGift: chosenGift
        ? {
            giftType: chosenType,
            name: chosenGift.name,
            hint: chosenGift.hint,
            cashValueCents:
              chosenType === 'VALOR' ? (chosenGift.cash_value_cents ?? null) : null,
            imageUrl:
              chosenType === 'ITEM' && chosenGift.upload_id
                ? `/api/media/${chosenGift.upload_id}?roundSlug=${encodeURIComponent(slug)}`
                : null,
          }
        : null,
      revealedSlots: allChosenSlots.map((g) => {
        const giftType: GiftType = g.gift_type === 'VALOR' ? 'VALOR' : 'ITEM';
        return {
          slot: g.sealed_slot,
          giftType,
          name: g.name,
          hint: g.hint,
          cashValueCents: giftType === 'VALOR' ? (g.cash_value_cents ?? null) : null,
          imageUrl:
            giftType === 'ITEM' && g.upload_id
              ? `/api/media/${g.upload_id}?roundSlug=${encodeURIComponent(slug)}`
              : null,
        };
      }),
    });
  });

  // ---------------------------------------------------------------------------
  // Private, Non-Enumerable Media Serving
  // ---------------------------------------------------------------------------
  router.get('/media/:uploadId', async (req, res) => {
    const uploadId = String(req.params.uploadId || '').trim();
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(uploadId)) {
      return res.status(404).end();
    }

    const upload = db
      .prepare('SELECT * FROM uploads WHERE id = ?')
      .get(uploadId) as UploadRow | undefined;

    if (!upload) {
      return res.status(404).end();
    }

    let authorized = false;

    const mt = typeof req.query.mt === 'string' ? req.query.mt : '';
    if (mt && verifyMediaToken(mt, upload.id, upload.creator_id)) {
      authorized = true;
    }

    if (!authorized) {
      const roundSlug = typeof req.query.roundSlug === 'string' ? req.query.roundSlug.trim() : '';
      if (/^[A-Za-z0-9_-]{20,80}$/.test(roundSlug)) {
        const slugHash = sha256Hex(roundSlug);
        const round = db
          .prepare('SELECT id, status, chosen_gift_id, expires_at FROM rounds WHERE slug_hash = ?')
          .get(slugHash) as
          | {
              id: string;
              status: string;
              chosen_gift_id: string | null;
              expires_at: number | null;
            }
          | undefined;

        if (round && !(round.expires_at !== null && round.expires_at <= Date.now())) {
          if (round.status === 'CREATED' || round.status === 'CHOSEN') {
            const match = db
              .prepare('SELECT 1 FROM gifts WHERE round_id = ? AND upload_id = ? LIMIT 1')
              .get(round.id, upload.id);
            if (match) authorized = true;
          }
        }
      }
    }

    if (!authorized) {
      return res.status(403).json({ error: 'Acesso não autorizado à imagem.' });
    }

    const filePath = path.resolve(UPLOADS_DIR, upload.filename);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
      return res.status(404).end();
    }

    try {
      const buffer = await fs.promises.readFile(filePath);
      res.setHeader('Content-Type', upload.mime_type);
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'");
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).send(buffer);
    } catch {
      return res.status(500).end();
    }
  });

  return router;
}
