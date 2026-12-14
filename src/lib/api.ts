import type { GiftType } from '../shared/giftFormat';
import type { SkinId } from '../shared/skinsMeta';

export interface CreatorUser {
  id: string;
  name: string;
  email: string;
}

export interface TopbarNotice {
  status: 'DELIVERED' | 'WARNING';
  message: string;
}

export interface CreatorGiftRecord {
  id: string;
  initialOrder: number;
  giftType: GiftType;
  name: string;
  hint: string;
  cashValueCents: number | null;
  uploadId: string | null;
  sealedSlot: number | null;
  imageUrl: string | null;
}

export interface CreatorEmailLog {
  id: string;
  emailType: 'CADASTRO' | 'LOGIN' | 'GABARITO' | 'RESULTADO';
  subject: string;
  textBody: string;
  deliveryStatus: string;
  createdAt: number;
}

export interface CreatorRoundRecord {
  id: string;
  slug: string;
  skinId: SkinId;
  title: string;
  recipientName: string;
  status: 'CREATED' | 'SHUFFLED' | 'CHOSEN' | 'EXPIRED';
  expiresAt: number | null;
  retentionUntil: number;
  openedAt: number | null;
  shuffledAt: number | null;
  gabaritoSentAt: number | null;
  chosenSlot: number | null;
  chosenGiftId: string | null;
  chosenAt: number | null;
  resultEmailSentAt: number | null;
  createdAt: number;
  gifts: CreatorGiftRecord[];
  emails: CreatorEmailLog[];
}

export interface RevealedSlotGift {
  slot: number;
  giftType: GiftType;
  name: string;
  hint: string;
  cashValueCents: number | null;
  imageUrl: string | null;
}

export type PlayRoundResponse =
  | {
      title: string;
      recipientName: string;
      skinId: SkinId;
      status: 'CREATED';
      cardCount: number;
      gifts: Array<{
        index: number;
        giftType: GiftType;
        name: string;
        hint: string;
        cashValueCents: number | null;
        imageUrl: string | null;
      }>;
    }
  | {
      title: string;
      recipientName: string;
      skinId: SkinId;
      status: 'SHUFFLED';
      readyForChoice: boolean;
      cardCount: number;
      slots: number[];
    }
  | {
      title: string;
      recipientName: string;
      skinId: SkinId;
      status: 'CHOSEN';
      cardCount: number;
      chosenSlot: number;
      chosenAt: number | null;
      chosenGift: {
        giftType: GiftType;
        name: string;
        hint: string;
        cashValueCents: number | null;
        imageUrl: string | null;
      } | null;
      revealedSlots?: RevealedSlotGift[];
    }
  | {
      title: string;
      recipientName: string;
      skinId: SkinId;
      status: 'EXPIRED';
      cardCount: number;
    };

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      (data as { error?: string }).error || 'Não foi possível concluir a solicitação.'
    ) as Error & { status?: number; payload?: unknown };
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data as T;
}

function buildHeaders(
  sessionToken?: string | null,
  withJson = false
): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'SeuPresente',
  };
  if (withJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (sessionToken && sessionToken !== 'cookie-session') {
    headers.Authorization = `Bearer ${sessionToken}`;
  }
  return headers;
}

export const api = {
  async getHealth() {
    const res = await fetch('/api/health', { credentials: 'include' });
    return parseJson<{ ok: boolean; emailMode: 'resend' | 'smtp' | 'local-preview' }>(res);
  },

  async register(payload: { name: string; email: string; password: string }) {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(null, true),
      body: JSON.stringify(payload),
    });
    return parseJson<{
      sessionToken: string;
      creator: CreatorUser;
      emailMode: string;
      topbarNotice: TopbarNotice | null;
    }>(res);
  },

  async login(payload: { email: string; password: string }) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(null, true),
      body: JSON.stringify(payload),
    });
    return parseJson<{
      sessionToken: string;
      creator: CreatorUser;
      emailMode: string;
      topbarNotice: TopbarNotice | null;
    }>(res);
  },

  async forgotPassword(email: string) {
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(null, true),
      body: JSON.stringify({ email }),
    });
    return parseJson<{ ok: boolean; message: string }>(res);
  },

  async validateResetToken(token: string) {
    const res = await fetch(`/api/auth/reset-password/${encodeURIComponent(token)}`, {
      credentials: 'include',
      cache: 'no-store',
    });
    return parseJson<{ valid: boolean; emailMasked: string }>(res);
  },

  async resetPassword(payload: { token: string; newPassword: string }) {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(null, true),
      body: JSON.stringify(payload),
    });
    return parseJson<{
      sessionToken: string;
      creator: CreatorUser;
      emailMode: string;
      topbarNotice: TopbarNotice | null;
    }>(res);
  },

  async getMe(sessionToken?: string | null) {
    const res = await fetch('/api/auth/me', {
      credentials: 'include',
      cache: 'no-store',
      headers: buildHeaders(sessionToken, false),
    });
    return parseJson<{
      creator: CreatorUser;
      emailMode: string;
      topbarNotice: TopbarNotice | null;
    }>(res);
  },

  async logout(sessionToken?: string | null) {
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(sessionToken, false),
    });
    return parseJson<{ ok: boolean }>(res);
  },

  async uploadPhoto(sessionToken: string, file: File) {
    const form = new FormData();
    form.append('photo', file);
    const res = await fetch('/api/creator/uploads', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(sessionToken, false),
      body: form,
    });
    return parseJson<{ uploadId: string; imageUrl: string; mimeType: string; sizeBytes: number }>(
      res
    );
  },

  async getCreatorRounds(sessionToken: string) {
    const res = await fetch('/api/creator/rounds', {
      credentials: 'include',
      cache: 'no-store',
      headers: buildHeaders(sessionToken, false),
    });
    return parseJson<{ rounds: CreatorRoundRecord[]; emailMode: string }>(res);
  },

  async createRound(
    sessionToken: string,
    payload: {
      skinId: SkinId;
      title: string;
      recipientName: string;
      expiresInDays: number | null;
      retentionDays: number;
      gifts: Array<{
        giftType: GiftType;
        name: string;
        hint: string;
        cashValueCents: number | null;
        uploadId: string | null;
      }>;
    }
  ) {
    const res = await fetch('/api/creator/rounds', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(sessionToken, true),
      body: JSON.stringify(payload),
    });
    return parseJson<{ roundId: string; slug: string; playPath: string }>(res);
  },

  async deleteRound(sessionToken: string, roundId: string) {
    const res = await fetch(`/api/creator/rounds/${encodeURIComponent(roundId)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: buildHeaders(sessionToken, false),
    });
    return parseJson<{ ok: boolean }>(res);
  },

  async deleteAccount(sessionToken: string) {
    const res = await fetch('/api/creator/account', {
      method: 'DELETE',
      credentials: 'include',
      headers: buildHeaders(sessionToken, false),
    });
    return parseJson<{ ok: boolean }>(res);
  },

  async getPlayRound(slug: string) {
    const res = await fetch(`/api/play/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    return parseJson<PlayRoundResponse>(res);
  },

  async shufflePlayRound(slug: string) {
    const res = await fetch(`/api/play/${encodeURIComponent(slug)}/shuffle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    return parseJson<{
      status: 'SHUFFLED';
      readyForChoice: boolean;
      cardCount: number;
      slots: number[];
    }>(res);
  },

  async choosePlaySlot(slug: string, slot: number) {
    const res = await fetch(`/api/play/${encodeURIComponent(slug)}/choose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot }),
    });
    return parseJson<{
      status: 'CHOSEN';
      chosenSlot: number;
      chosenAt: number | null;
      chosenGift: {
        giftType: GiftType;
        name: string;
        hint: string;
        cashValueCents: number | null;
        imageUrl: string | null;
      } | null;
      revealedSlots?: RevealedSlotGift[];
    }>(res);
  },
};
