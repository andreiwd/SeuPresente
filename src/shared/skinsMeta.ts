export type SkinId = 'natal' | 'cassino';

export interface SkinMeta {
  id: SkinId;
  name: string;
  shortName: string;
  occasionQuestionHint: string;
  emailAccentHex: string;
  emailHeaderBgHex: string;
  emailBadgeText: string;
  revealPhrase: string;
}

export const SKINS_META: Record<SkinId, SkinMeta> = {
  natal: {
    id: 'natal',
    name: 'Natal em Família',
    shortName: 'Natal',
    occasionQuestionHint:
      'Mesa de madeira escura à luz de velas, pinho e o calor da ceia em família.',
    emailAccentHex: '#c89b3c',
    emailHeaderBgHex: '#2b0d12',
    emailBadgeText: 'Mesa de Natal',
    revealPhrase: 'É seu!',
  },
  cassino: {
    id: 'cassino',
    name: 'Cassino & Show de Mágica',
    shortName: 'Cassino / Mágica',
    occasionQuestionHint:
      'Feltro esmeralda sob holofote de palco, suspense de grande número e cartas douradas.',
    emailAccentHex: '#d4af37',
    emailHeaderBgHex: '#0b2219',
    emailBadgeText: 'Mesa do Espetáculo',
    revealPhrase: 'É sua!',
  },
};

export function isValidSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && value in SKINS_META;
}
