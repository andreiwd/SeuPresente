import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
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
  sendResultadoEmail,
  sendWelcomeRegistrationEmail,
} from './email';
import {
  createMediaToken,
  createRateLimiter,
  detectImageMime,
  generateOpaqueToken,
  generateSealedPermutation,
  hashPassword,
  mimeToExtension,
  sanitizeEmail,
  sanitizeText,
  sha256Hex,
  verifyEmailDomainDeliverable,
  verifyMediaToken,
  verifyPassword,
} from './security';

interface AuthenticatedRequest extends Request {
  creator?: CreatorRow;
  sessionTokenHash?: string;
}

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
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
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Sessão não autenticada.' });
  }
  const rawToken = authHeader.slice('Bearer '.length).trim();
  if (!rawToken || rawToken.length < 20) {
    return res.status(401).json({ error: 'Token de sessão inválido.' });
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
    const sessionExpires = now + 7 * 24 * 60 * 60 * 1000;

    db.prepare(
      'INSERT INTO sessions (token_hash, creator_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    ).run(sessionHash, creatorId, sessionExpires, now);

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
    const sessionExpires = now + 7 * 24 * 60 * 60 * 1000;

    db.prepare(
      'INSERT INTO sessions (token_hash, creator_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    ).run(sessionHash, creator.id, sessionExpires, now);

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

  router.get('/auth/me', requireCreatorAuth, (req: AuthenticatedRequest, res) => {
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
            return res.status(400).json({ error: 'A foto deve ter no máximo 5 MB.' });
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
        const mt = g.upload_id ? createMediaToken(g.upload_id, creatorId) : null;
        return {
          id: g.id,
          initialOrder: g.initial_order,
          name: g.name,
          hint: g.hint,
          sealedSlot: g.sealed_slot,
          imageUrl:
            g.upload_id && mt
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

    const parsedGifts: Array<{ name: string; hint: string; uploadId: string | null }> = [];
    for (let i = 0; i < rawGifts.length; i++) {
      const item = rawGifts[i];
      const name = sanitizeText(item?.name, 60);
      const hint = sanitizeText(item?.hint, 140);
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
      parsedGifts.push({ name, hint, uploadId });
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
        `INSERT INTO gifts (id, round_id, initial_order, name, hint, upload_id, sealed_slot)
         VALUES (?, ?, ?, ?, ?, ?, NULL)`
      );
      parsedGifts.forEach((g, idx) => {
        insertGift.run(crypto.randomUUID(), roundId, idx, g.name, g.hint, g.uploadId);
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
          'SELECT initial_order, name, hint, upload_id FROM gifts WHERE round_id = ? ORDER BY initial_order ASC'
        )
        .all(round.id) as Array<{
        initial_order: number;
        name: string;
        hint: string;
        upload_id: string | null;
      }>;

      return res.json({
        title: round.title,
        recipientName: round.recipient_name,
        skinId: round.skin_id,
        status: 'CREATED',
        cardCount,
        gifts: gifts.map((g, idx) => ({
          index: idx,
          name: g.name,
          hint: g.hint,
          imageUrl: g.upload_id
            ? `/api/media/${g.upload_id}?roundSlug=${encodeURIComponent(slug)}`
            : null,
        })),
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

    // CHOSEN: Reveal only the chosen gift for the chosen slot
    const chosenGift = db
      .prepare('SELECT name, hint, upload_id FROM gifts WHERE id = ? AND round_id = ?')
      .get(round.chosen_gift_id, round.id) as
      | { name: string; hint: string; upload_id: string | null }
      | undefined;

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
            name: chosenGift.name,
            hint: chosenGift.hint,
            imageUrl: chosenGift.upload_id
              ? `/api/media/${chosenGift.upload_id}?roundSlug=${encodeURIComponent(slug)}`
              : null,
          }
        : null,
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
          .prepare('SELECT id, name, hint, upload_id FROM gifts WHERE id = ? AND round_id = ?')
          .get(round.chosen_gift_id, round.id) as
          | { id: string; name: string; hint: string; upload_id: string | null }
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
        .prepare('SELECT id, name, hint, upload_id FROM gifts WHERE round_id = ? AND sealed_slot = ?')
        .get(round.id, slot) as
        | { id: string; name: string; hint: string; upload_id: string | null }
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
      return res.status(409).json({
        error: 'Uma carta já foi escolhida nesta mesa e a escolha é definitiva.',
        status: 'CHOSEN',
        chosenSlot: txResult.round.chosen_slot,
        chosenGift: txResult.chosenGift
          ? {
              name: txResult.chosenGift.name,
              hint: txResult.chosenGift.hint,
              imageUrl: txResult.chosenGift.upload_id
                ? `/api/media/${txResult.chosenGift.upload_id}?roundSlug=${encodeURIComponent(slug)}`
                : null,
            }
          : null,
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

    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      status: 'CHOSEN',
      chosenSlot: round.chosen_slot,
      chosenAt: round.chosen_at,
      chosenGift: chosenGift
        ? {
            name: chosenGift.name,
            hint: chosenGift.hint,
            imageUrl: chosenGift.upload_id
              ? `/api/media/${chosenGift.upload_id}?roundSlug=${encodeURIComponent(slug)}`
              : null,
          }
        : null,
    });
  });

  // ---------------------------------------------------------------------------
  // Private, Non-Enumerable Media Serving
  // ---------------------------------------------------------------------------
  router.get('/media/:uploadId', (req, res) => {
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
          if (round.status === 'CREATED') {
            const match = db
              .prepare('SELECT 1 FROM gifts WHERE round_id = ? AND upload_id = ? LIMIT 1')
              .get(round.id, upload.id);
            if (match) authorized = true;
          } else if (round.status === 'CHOSEN' && round.chosen_gift_id) {
            const match = db
              .prepare('SELECT 1 FROM gifts WHERE id = ? AND round_id = ? AND upload_id = ?')
              .get(round.chosen_gift_id, round.id, upload.id);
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

    res.setHeader('Content-Type', upload.mime_type);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Cache-Control', 'private, no-store');
    return res.sendFile(filePath);
  });

  return router;
}
