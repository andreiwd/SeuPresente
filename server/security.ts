import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import type { NextFunction, Request, Response } from 'express';
import { getOrCreateMediaSigningSecret } from './db';

let cachedSigningKey: Buffer | null = null;

function getSigningKey(): Buffer {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  if (!cachedSigningKey) {
    cachedSigningKey = crypto
      .createHash('sha256')
      .update(getOrCreateMediaSigningSecret())
      .digest();
  }
  return cachedSigningKey;
}

export const SESSION_COOKIE_NAME = 'sp_session';

export function parseCookieValue(req: Request, cookieName: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  const pairs = header.split(';');
  for (const part of pairs) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const name = part.slice(0, eqIdx).trim();
    if (name === cookieName) {
      try {
        return decodeURIComponent(part.slice(eqIdx + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

function isRequestHttps(req: Request): boolean {
  const forwardedProto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0]?.trim().toLowerCase()
      : '';
  return req.secure || forwardedProto === 'https' || process.env.NODE_ENV === 'production';
}

export function setSessionCookie(
  res: Response,
  req: Request,
  rawToken: string,
  maxAgeSeconds = 90 * 24 * 60 * 60
) {
  const encoded = encodeURIComponent(rawToken);
  if (isRequestHttps(req)) {
    res.append(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encoded}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAgeSeconds}`
    );
  } else {
    res.append(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encoded}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`
    );
  }
}

export function clearSessionCookie(res: Response, req: Request) {
  if (isRequestHttps(req)) {
    res.append(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
    );
  } else {
    res.append(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
    );
  }
}

export function verifyCookieMutationCsrf(req: Request): boolean {
  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith !== 'SeuPresente') {
    return false;
  }

  const originHeader = req.headers.origin;
  if (typeof originHeader === 'string' && originHeader.length > 0) {
    try {
      const originHost = new URL(originHeader).host.toLowerCase();
      const expectedHostRaw =
        (typeof req.headers['x-forwarded-host'] === 'string'
          ? req.headers['x-forwarded-host'].split(',')[0]?.trim()
          : undefined) || req.get('host');
      if (!expectedHostRaw) return false;
      return originHost === expectedHostRaw.toLowerCase();
    } catch {
      return false;
    }
  }

  return true;
}

export function maskEmail(email: string): string {
  const atIdx = email.indexOf('@');
  if (atIdx <= 1) return '***';
  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

export function createMediaToken(uploadId: string, creatorId: string, ttlSeconds = 3600): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${uploadId}.${creatorId}.${exp}`;
  const sig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payload)
    .digest('base64url');
  return `${exp}.${sig}`;
}

export function verifyMediaToken(
  token: string,
  uploadId: string,
  creatorId: string
): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${uploadId}.${creatorId}.${exp}`;
  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payload)
    .digest('base64url');
  if (sig.length !== expectedSig.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
}

export function detectImageMime(buffer: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function mimeToExtension(mime: 'image/jpeg' | 'image/png' | 'image/webp'): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
  }
}

export function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function sanitizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.length < 5 || trimmed.length > 254) return null;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) return null;
  return trimmed;
}

export function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, maxLen);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export async function verifyEmailDomainDeliverable(
  email: string
): Promise<{ valid: boolean; reason?: string }> {
  const atIdx = email.lastIndexOf('@');
  if (atIdx < 1) {
    return { valid: false, reason: 'Endereço de e-mail inválido.' };
  }
  const domain = email.slice(atIdx + 1).toLowerCase();
  if (!domain || !domain.includes('.') || domain.endsWith('.invalid') || domain.endsWith('.local')) {
    return {
      valid: false,
      reason: 'Esse domínio de e-mail não é válido para recebimento.',
    };
  }

  const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
    Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error('DNS_TIMEOUT')), ms)
      ),
    ]);

  try {
    const mx = await withTimeout(dns.resolveMx(domain), 2500);
    if (Array.isArray(mx) && mx.length > 0) {
      return { valid: true };
    }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'DNS_TIMEOUT') {
      return { valid: true };
    }
    if (code === 'ENOTFOUND' || code === 'NXDOMAIN') {
      return {
        valid: false,
        reason: 'O domínio deste e-mail não existe. Verifique se digitou corretamente.',
      };
    }
  }

  // Fallback to A record check when no explicit MX record exists
  try {
    const addrs = await withTimeout(dns.resolve4(domain), 2000);
    if (Array.isArray(addrs) && addrs.length > 0) {
      return { valid: true };
    }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'DNS_TIMEOUT') {
      return { valid: true };
    }
    if (code === 'ENOTFOUND' || code === 'ENODATA' || code === 'NXDOMAIN') {
      return {
        valid: false,
        reason: 'O domínio deste e-mail não aceita mensagens. Confira o endereço informado.',
      };
    }
  }

  return { valid: true };
}

/**
 * Cryptographically unbiased Fisher-Yates shuffle returning permutation of [0..count-1].
 * Executed strictly on the server.
 */
export function generateSealedPermutation(count: number): number[] {
  const slots = Array.from({ length: count }, (_, idx) => idx);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = slots[i];
    slots[i] = slots[j];
    slots[j] = tmp;
  }
  return slots;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

// Periodically prune expired rate limit buckets
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets.entries()) {
    if (bucket.resetAt <= now) {
      rateBuckets.delete(key);
    }
  }
}, 60_000).unref();

export function createRateLimiter(options: {
  keyPrefix: string;
  windowMs: number;
  maxRequests: number;
  message: string;
}) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : undefined) ||
      req.ip ||
      'unknown';
    const key = `${options.keyPrefix}:${ip}`;
    const now = Date.now();
    const existing = rateBuckets.get(key);

    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({ error: options.message });
    }

    existing.count += 1;
    return next();
  };
}

export function securityHeadersMiddleware(isProduction: boolean) {
  return (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()'
    );
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');

    const isHttps =
      req.secure ||
      req.headers['x-forwarded-proto'] === 'https' ||
      isProduction;
    if (isHttps) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains; preload'
      );
    }

    const strictFrame = process.env.STRICT_FRAME_OPTIONS === 'true';
    if (strictFrame) {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    }

    const frameAncestors = strictFrame
      ? "frame-ancestors 'self'"
      : "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.usercontent.goog";

    const scriptSrc = isProduction
      ? "script-src 'self'"
      : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

    const csp = [
      "default-src 'self'",
      scriptSrc,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob:",
      "connect-src 'self' ws: wss:",
      "media-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      frameAncestors,
    ].join('; ');

    res.setHeader('Content-Security-Policy', csp);
    next();
  };
}
