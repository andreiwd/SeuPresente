import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { SKINS_META, type SkinId } from '../src/shared/skinsMeta';
import { db } from './db';
import { escapeHtml } from './security';

export type EmailProviderMode = 'resend' | 'smtp' | 'local-preview';

export function getEmailProviderMode(): EmailProviderMode {
  if (process.env.RESEND_API_KEY?.trim()) {
    return 'resend';
  }
  if (process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim()) {
    return 'smtp';
  }
  return 'local-preview';
}

interface DispatchEmailParams {
  creatorId: string;
  roundId?: string | null;
  emailType: 'CADASTRO' | 'LOGIN' | 'REDEFINICAO' | 'GABARITO' | 'RESULTADO';
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  delivered: boolean;
  mode: EmailProviderMode;
  logId: string;
  httpStatus?: number;
  error?: string;
}

class EmailDeliveryError extends Error {
  httpStatus?: number;
  constructor(message: string, httpStatus?: number) {
    super(message);
    this.httpStatus = httpStatus;
  }
}

async function sendViaResend(to: string, subject: string, html: string, text: string) {
  const apiKey = process.env.RESEND_API_KEY!.trim();
  const from =
    process.env.EMAIL_FROM?.trim() ||
    'Seu Presente <entrecartas@taquaritinganoticias.com.br>';
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], subject, html, text }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new EmailDeliveryError(
      `Resend HTTP ${response.status}: ${body.slice(0, 200)}`,
      response.status
    );
  }
}

async function sendViaSmtp(to: string, subject: string, html: string, text: string) {
  const port = Number(process.env.SMTP_PORT || '587');
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const from = process.env.EMAIL_FROM?.trim() || process.env.SMTP_USER!.trim();
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST!.trim(),
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER!.trim(),
      pass: process.env.SMTP_PASS?.trim() || '',
    },
  });
  await transporter.sendMail({ from, to, subject, html, text });
}

export async function dispatchCreatorEmail(
  params: DispatchEmailParams
): Promise<EmailSendResult> {
  const mode = getEmailProviderMode();
  const logId = crypto.randomUUID();
  const now = Date.now();

  let status: string = 'LOCAL_PREVIEW';
  let errorMessage: string | null = null;
  let httpStatus: number | undefined;
  let delivered = false;

  try {
    if (mode === 'resend') {
      await sendViaResend(params.to, params.subject, params.html, params.text);
      status = 'SENT_RESEND';
      delivered = true;
    } else if (mode === 'smtp') {
      await sendViaSmtp(params.to, params.subject, params.html, params.text);
      status = 'SENT_SMTP';
      delivered = true;
    } else {
      status = 'LOCAL_PREVIEW';
      delivered = true;
    }
  } catch (err) {
    status = 'FAILED';
    delivered = false;
    errorMessage = err instanceof Error ? err.message : 'Erro desconhecido no envio';
    if (err instanceof EmailDeliveryError) {
      httpStatus = err.httpStatus;
    }
  }

  db.prepare(
    `INSERT INTO email_logs
     (id, creator_id, round_id, email_type, recipient_email, subject, html_body, text_body, delivery_status, error_message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    logId,
    params.creatorId,
    params.roundId ?? null,
    params.emailType,
    params.to,
    params.subject,
    params.html,
    params.text,
    status,
    errorMessage,
    now
  );

  return { delivered, mode, logId, httpStatus, error: errorMessage ?? undefined };
}

function wrapEmailShell(params: {
  skinId?: SkinId;
  badge: string;
  heading: string;
  bodyHtml: string;
  footerNote: string;
}): string {
  const skin = params.skinId ? SKINS_META[params.skinId] : SKINS_META.natal;
  const safeBadge = escapeHtml(params.badge);
  const safeHeading = escapeHtml(params.heading);
  const safeFooter = escapeHtml(params.footerNote);

  return `<!DOCTYPE html>
<html lang="pt-BR">
<body style="margin:0;padding:0;background-color:#0e0b0a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f5efe6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0e0b0a;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#171210;border:1px solid rgba(255,255,255,0.1);border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:${skin.emailHeaderBgHex};padding:28px 32px;border-bottom:2px solid ${skin.emailAccentHex};">
              <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${skin.emailAccentHex};font-weight:600;margin-bottom:8px;">
                ${safeBadge}
              </div>
              <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;color:#f9f4ec;font-weight:600;">
                ${safeHeading}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-size:15px;line-height:1.65;color:#e4dbd0;">
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#120e0d;border-top:1px solid rgba(255,255,255,0.06);font-size:12px;line-height:1.5;color:#9d9286;">
              ${safeFooter}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendWelcomeRegistrationEmail(params: {
  creatorId: string;
  name: string;
  email: string;
  appUrl: string;
}) {
  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.email);
  const safeUrl = escapeHtml(params.appUrl);
  const subject = 'Bem-vindo(a) aos bastidores do Seu Presente';
  const bodyHtml = `
    <p style="margin:0 0 16px;">Olá, <strong>${safeName}</strong>,</p>
    <p style="margin:0 0 16px;">
      Seu cadastro nos bastidores do Seu Presente foi concluído com sucesso.
    </p>
    <div style="background-color:#110d0c;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:16px 18px;margin-bottom:20px;font-size:14px;">
      <div style="margin-bottom:6px;"><strong style="color:#c89b3c;">Nome:</strong> ${safeName}</div>
      <div><strong style="color:#c89b3c;">E-mail de acesso e gabaritos:</strong> ${safeEmail}</div>
    </div>
    <p style="margin:0 0 20px;color:#c7bcb0;">
      É para este e-mail que enviaremos o gabarito secreto de cada rodada assim que as cartas forem embaralhadas e o aviso com o presente escolhido.
    </p>
    <p style="margin:0;">
      <a href="${safeUrl}" style="display:inline-block;padding:12px 22px;background-color:#c89b3c;color:#140e08;text-decoration:none;font-weight:600;border-radius:8px;font-size:14px;">
        Acessar meus bastidores
      </a>
    </p>
  `;
  const text = `Olá, ${params.name}!\n\nSeu cadastro no Seu Presente foi concluído.\nNome: ${params.name}\nE-mail: ${params.email}\n\nÉ para este e-mail que enviaremos o gabarito secreto e o resultado de cada rodada.\nAcesse seus bastidores: ${params.appUrl}`;

  return dispatchCreatorEmail({
    creatorId: params.creatorId,
    emailType: 'CADASTRO',
    to: params.email,
    subject,
    html: wrapEmailShell({
      badge: 'Bastidores do Criador · Cadastro',
      heading: 'Sua mesa já está pronta para começar',
      bodyHtml,
      footerNote:
        'Por segurança, nunca enviamos sua senha por e-mail. Garanta que o presenteado não tenha acesso a esta caixa de entrada.',
    }),
    text,
  });
}

export async function sendPasswordResetEmail(params: {
  creatorId: string;
  name: string;
  email: string;
  resetUrl: string;
}) {
  const safeName = escapeHtml(params.name || 'Criador');
  const safeUrl = escapeHtml(params.resetUrl);
  const subject = 'Redefinição de senha — Seu Presente';
  const bodyHtml = `
    <p style="margin:0 0 16px;">
      Olá, <strong>${safeName}</strong>! Recebemos uma solicitação para criar uma nova senha de acesso aos seus bastidores no <strong>Seu Presente</strong>.
    </p>
    <p style="margin:0 0 22px;color:#c7bcb0;">
      Toque no botão abaixo para escolher uma nova senha. Este link é pessoal, de uso único e válido por 30 minutos.
    </p>
    <p style="margin:0 0 22px;">
      <a href="${safeUrl}" style="display:inline-block;padding:12px 24px;background-color:#c89b3c;color:#140e08;text-decoration:none;font-weight:600;border-radius:8px;font-size:14px;">
        Redefinir minha senha
      </a>
    </p>
    <p style="margin:0;font-size:13px;color:#a89c90;word-break:break-all;">
      Se o botão não abrir, copie e cole este endereço no navegador:<br/>
      ${safeUrl}
    </p>
  `;
  const text = `Olá, ${params.name || 'Criador'}!\n\nRecebemos um pedido para redefinir sua senha no Seu Presente.\nAcesse este link (válido por 30 minutos, uso único):\n${params.resetUrl}\n\nSe você não pediu essa alteração, basta ignorar este e-mail.`;

  return dispatchCreatorEmail({
    creatorId: params.creatorId,
    emailType: 'REDEFINICAO',
    to: params.email,
    subject,
    html: wrapEmailShell({
      badge: 'Bastidores do Criador · Segurança',
      heading: 'Redefina sua senha de acesso',
      bodyHtml,
      footerNote:
        'Se você não solicitou a redefinição de senha, sua senha atual continua protegida e nenhuma alteração será feita.',
    }),
    text,
  });
}

export async function sendGabaritoEmail(params: {
  creatorId: string;
  creatorEmail: string;
  roundId: string;
  roundTitle: string;
  recipientName: string;
  skinId: SkinId;
  positions: Array<{ slotNumber: number; giftName: string; giftHint: string }>;
}) {
  const skin = SKINS_META[params.skinId];
  const safeRound = escapeHtml(params.roundTitle);
  const safeRecipient = escapeHtml(params.recipientName);

  const rowsHtml = params.positions
    .map(
      (p) => `
      <tr>
        <td style="padding:12px 14px;border-bottom:1px solid rgba(255,255,255,0.08);font-weight:700;color:${skin.emailAccentHex};width:96px;white-space:nowrap;">
          Carta ${p.slotNumber}
        </td>
        <td style="padding:12px 14px;border-bottom:1px solid rgba(255,255,255,0.08);color:#f7f2ea;">
          <div style="font-weight:600;">${escapeHtml(p.giftName)}</div>
          ${
            p.giftHint
              ? `<div style="font-size:13px;color:#b2a699;margin-top:2px;">${escapeHtml(p.giftHint)}</div>`
              : ''
          }
        </td>
      </tr>`
    )
    .join('');

  const subject = `Gabarito selado: ${params.roundTitle}`;
  const bodyHtml = `
    <p style="margin:0 0 14px;">
      <strong>${safeRecipient}</strong> acabou de embaralhar as cartas da rodada <strong>${safeRound}</strong>.
    </p>
    <p style="margin:0 0 18px;color:#c7bcb0;">
      A mesa está selada. Este é o mapa exato das cartas — só você tem acesso a ele:
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#110d0c;border:1px solid rgba(255,255,255,0.1);border-radius:8px;margin-bottom:20px;">
      ${rowsHtml}
    </table>
    <p style="margin:0;font-size:14px;color:#b8ada0;">
      Agora é só acompanhar o suspense! Assim que ${safeRecipient} escolher uma carta, enviaremos o resultado para você.
    </p>
  `;

  const lines = params.positions
    .map((p) =>
      p.giftHint
        ? `- Carta ${p.slotNumber}: ${p.giftName} (${p.giftHint})`
        : `- Carta ${p.slotNumber}: ${p.giftName}`
    )
    .join('\n');
  const text = `${params.recipientName} embaralhou as cartas da rodada "${params.roundTitle}".\n\nGabarito selado (somente você recebe):\n${lines}\n\nAssim que a escolha acontecer, enviaremos o resultado.`;

  return dispatchCreatorEmail({
    creatorId: params.creatorId,
    roundId: params.roundId,
    emailType: 'GABARITO',
    to: params.creatorEmail,
    subject,
    html: wrapEmailShell({
      skinId: params.skinId,
      badge: `${skin.emailBadgeText} · Gabarito Secreto`,
      heading: `Mapa da mesa — ${params.roundTitle}`,
      bodyHtml,
      footerNote:
        'Enviado exclusivamente ao criador da rodada. Mantenha este e-mail longe dos olhos do presenteado até a revelação.',
    }),
    text,
  });
}

export async function sendResultadoEmail(params: {
  creatorId: string;
  creatorEmail: string;
  roundId: string;
  roundTitle: string;
  recipientName: string;
  skinId: SkinId;
  chosenSlotNumber: number;
  giftName: string;
  giftHint: string;
}) {
  const skin = SKINS_META[params.skinId];
  const safeRound = escapeHtml(params.roundTitle);
  const safeRecipient = escapeHtml(params.recipientName);
  const safeGift = escapeHtml(params.giftName);
  const safeHint = escapeHtml(params.giftHint);

  const summarySentence = `${params.recipientName} escolheu ${params.giftName} na rodada ${params.roundTitle}.`;
  const subject = `Escolha revelada: ${params.recipientName} tirou ${params.giftName}!`;

  const bodyHtml = `
    <p style="margin:0 0 18px;font-size:16px;color:#f7f2ea;">
      <strong>${safeRecipient}</strong> escolheu <strong>${safeGift}</strong> na rodada <strong>${safeRound}</strong>.
    </p>
    <div style="background-color:#110d0c;border:1px solid ${skin.emailAccentHex};border-radius:10px;padding:18px 20px;margin-bottom:18px;">
      <div style="font-size:12px;color:${skin.emailAccentHex};text-transform:uppercase;letter-spacing:0.08em;font-weight:600;margin-bottom:6px;">
        Carta ${params.chosenSlotNumber} revelada
      </div>
      <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;color:#fff8ee;font-weight:600;">
        ${safeGift}
      </div>
      ${
        safeHint
          ? `<div style="font-size:14px;color:#bfb4a7;margin-top:6px;">${safeHint}</div>`
          : ''
      }
    </div>
    <p style="margin:0;font-size:14px;color:#b8ada0;">
      A escolha é definitiva e já foi revelada na tela de ${safeRecipient}.
    </p>
  `;

  const text = `${summarySentence}\n\nCarta escolhida: Carta ${params.chosenSlotNumber}\nPresente: ${params.giftName}${params.giftHint ? `\nDica: ${params.giftHint}` : ''}`;

  return dispatchCreatorEmail({
    creatorId: params.creatorId,
    roundId: params.roundId,
    emailType: 'RESULTADO',
    to: params.creatorEmail,
    subject,
    html: wrapEmailShell({
      skinId: params.skinId,
      badge: `${skin.emailBadgeText} · Resultado Final`,
      heading: `${params.recipientName} fez a escolha!`,
      bodyHtml,
      footerNote:
        'A rodada foi concluída e registrada nos seus bastidores.',
    }),
    text,
  });
}
