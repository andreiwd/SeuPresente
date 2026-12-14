export type SkinId =
  | 'natal'
  | 'cassino'
  | 'aniversario'
  | 'boteco'
  | 'carros'
  | 'motos'
  | 'games'
  | 'corporativo';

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
    shortName: 'Cassino',
    occasionQuestionHint:
      'Feltro esmeralda sob holofote de palco, suspense de grande número e cartas douradas.',
    emailAccentHex: '#d4af37',
    emailHeaderBgHex: '#0b2219',
    emailBadgeText: 'Mesa do Espetáculo',
    revealPhrase: 'É sua!',
  },
  aniversario: {
    id: 'aniversario',
    name: 'Aniversário & Festa',
    shortName: 'Aniversário',
    occasionQuestionHint:
      'Balões, bolo com velas acesas, confetes dourados e clima de comemoração.',
    emailAccentHex: '#e3b868',
    emailHeaderBgHex: '#291224',
    emailBadgeText: 'Mesa de Aniversário',
    revealPhrase: 'Parabéns, é seu!',
  },
  boteco: {
    id: 'boteco',
    name: 'Noite de Boteco',
    shortName: 'Boteco',
    occasionQuestionHint:
      'Balde de gelo com cervejas, canecas de chopp, doses e varal de luzinhas na mesa.',
    emailAccentHex: '#e0a94c',
    emailHeaderBgHex: '#261a10',
    emailBadgeText: 'Mesa do Boteco',
    revealPhrase: 'Desceu a escolhida!',
  },
  carros: {
    id: 'carros',
    name: 'Carros, Corrida & Tuning',
    shortName: 'Carros',
    occasionQuestionHint:
      'Bancada de garagem em fibra de carbono, ferramentas cromadas, conta-giros e bandeira quadriculada.',
    emailAccentHex: '#f59e0b',
    emailHeaderBgHex: '#18191d',
    emailBadgeText: 'Garagem & Pista',
    revealPhrase: 'Acelera, é seu!',
  },
  motos: {
    id: 'motos',
    name: 'Motos & Velocidade',
    shortName: 'Motos',
    occasionQuestionHint:
      'Asfalto de paddock, capacete esportivo, luvas de pilotagem e adrenalina sobre duas rodas.',
    emailAccentHex: '#ef4444',
    emailHeaderBgHex: '#1d0d0d',
    emailBadgeText: 'Paddock Duas Rodas',
    revealPhrase: 'Pé na estrada, é seu!',
  },
  games: {
    id: 'games',
    name: 'Games & Consoles',
    shortName: 'Games',
    occasionQuestionHint:
      'Setup gamer com controles, portátil retrô, blocos pixelados e iluminação de arena.',
    emailAccentHex: '#34d399',
    emailHeaderBgHex: '#0b181c',
    emailBadgeText: 'Player Select',
    revealPhrase: 'Item desbloqueado!',
  },
  corporativo: {
    id: 'corporativo',
    name: 'Corporativo & Negócios',
    shortName: 'Negócios',
    occasionQuestionHint:
      'Mesa executiva em mogno com notebook, caneta-tinteiro, caderno de metas e elegância sóbria.',
    emailAccentHex: '#d4af6a',
    emailHeaderBgHex: '#121821',
    emailBadgeText: 'Reconhecimento Executivo',
    revealPhrase: 'Conquista merecida!',
  },
};

export function isValidSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && value in SKINS_META;
}
