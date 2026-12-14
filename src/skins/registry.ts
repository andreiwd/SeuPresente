import type { SkinId } from '../shared/skinsMeta';
import type { SkinDefinition } from './types';

export const SKIN_REGISTRY: Record<SkinId, SkinDefinition> = {
  natal: {
    id: 'natal',
    name: 'Natal em Família',
    shortName: 'Natal',
    scene: {
      tableImage: '/src/assets/images/table_natal_1797260628784.jpg',
      tableFallbackGradient:
        'radial-gradient(ellipse at 50% 35%, #422518 0%, #24130d 55%, #0d0705 100%)',
      cardBackImage: '/src/assets/images/card_back_natal_1797260626671.jpg',
      cardBackFallbackGradient:
        'linear-gradient(145deg, #5e1420 0%, #380911 60%, #1e0408 100%)',
      ambientGlowColor: 'rgba(245, 178, 72, 0.22)',
      spotlightGradient:
        'radial-gradient(circle at 50% 45%, rgba(255, 206, 128, 0.22) 0%, rgba(160, 82, 36, 0.08) 42%, rgba(10, 6, 5, 0.86) 80%)',
      vignetteGradient:
        'radial-gradient(ellipse at center, transparent 38%, rgba(8, 4, 3, 0.88) 100%)',
      particlePreset: 'candle-embers',
      particleColor: 'rgba(251, 191, 36, 0.55)',
    },
    card: {
      frontSurfaceClass: 'bg-[#faf3e7] text-[#231610]',
      frontInnerBorderClass: 'border-[#b98b3e]/45',
      frontTitleClass: 'text-[#231610] font-display',
      frontHintClass: 'text-[#5b473b]',
      backBorderClass: 'border-[#d4a853]/60',
      accentHex: '#d4a24c',
      accentButtonClass:
        'bg-gradient-to-b from-[#e0b25c] to-[#b8862d] text-[#1c1108] hover:from-[#ecc06b] hover:to-[#c99538] shadow-[0_12px_32px_rgba(212,162,76,0.28)]',
      secondaryButtonClass:
        'bg-[#221512]/90 text-[#f5eadc] border border-[#d4a24c]/35 hover:bg-[#2f1d19]',
      panelSurfaceClass:
        'bg-[#130c0a]/92 border border-[#d4a853]/30 backdrop-blur-md shadow-[0_18px_46px_rgba(0,0,0,0.72)]',
    },
    motion: {
      flipMs: 480,
      gatherMs: 560,
      holdMs: 750,
      shuffleCycles: 4,
      shuffleStepMs: 260,
      dealMs: 520,
      revealMs: 850,
      revealStyle: 'warm-bloom',
    },
    audio: {
      flipFreq: 310,
      shuffleFilterFreq: 950,
      dealFreq: 260,
      revealChord: [523.25, 659.25, 783.99, 1046.5], // C major warm bell chord
    },
    copy: {
      creatorOccasionTitle: 'Natal em Família',
      creatorOccasionDescription:
        'Mesa de madeira à luz de velas, pinho e o calor da ceia de fim de ano.',
      recipientGreeting: (name) => `Preparei uma surpresa para você, ${name}`,
      recipientPreShuffleSubline:
        'Olhe com carinho para todas as opções sobre a mesa. Quando estiver pronto, embaralhe e escolha a sua carta.',
      shuffleButtonLabel: 'Embaralhar as cartas',
      gatheringLabel: 'Juntando as cartas no centro da mesa...',
      holdingLabel: 'Segurando o monte antes da mágica...',
      shufflingLabel: 'Embaralhando e selando as posições...',
      pickPrompt: 'Escolha uma carta',
      pickSubline:
        'Toque na carta que chamar por você. A escolha é única e o presente revelado será seu.',
      revealTagline: 'É seu!',
      revealSubline: (name) =>
        `A mesa de Natal revelou o presente escolhido para ${name}.`,
      alreadyChosenBanner: 'Sua carta de Natal já foi escolhida e revelada.',
      expiredTitle: 'Esta mesa já encerrou',
      expiredBody:
        'O prazo desta surpresa terminou antes de uma carta ser escolhida.',
    },
  },

  cassino: {
    id: 'cassino',
    name: 'Cassino & Show de Mágica',
    shortName: 'Cassino / Mágica',
    scene: {
      tableImage: '/src/assets/images/table_cassino_1797260628511.jpg',
      tableFallbackGradient:
        'radial-gradient(ellipse at 50% 42%, #134632 0%, #0a291d 55%, #040d0a 100%)',
      cardBackImage: '/src/assets/images/card_back_cassino_1797260627133.jpg',
      cardBackFallbackGradient:
        'linear-gradient(145deg, #1b1b22 0%, #0c0c10 60%, #050507 100%)',
      ambientGlowColor: 'rgba(218, 175, 64, 0.2)',
      spotlightGradient:
        'radial-gradient(circle at 50% 44%, rgba(255, 240, 195, 0.2) 0%, rgba(18, 92, 62, 0.14) 40%, rgba(3, 8, 6, 0.9) 78%)',
      vignetteGradient:
        'radial-gradient(ellipse at center, transparent 35%, rgba(2, 6, 5, 0.92) 100%)',
      particlePreset: 'stage-dust',
      particleColor: 'rgba(234, 197, 94, 0.45)',
    },
    card: {
      frontSurfaceClass: 'bg-[#f7f4ec] text-[#111714]',
      frontInnerBorderClass: 'border-[#c9a13b]/55',
      frontTitleClass: 'text-[#101814] font-display tracking-tight',
      frontHintClass: 'text-[#435149]',
      backBorderClass: 'border-[#e0b84c]/65',
      accentHex: '#deb64b',
      accentButtonClass:
        'bg-gradient-to-b from-[#e8c35a] to-[#b98d23] text-[#120e05] hover:from-[#f3cf68] hover:to-[#ca9c2d] shadow-[0_12px_34px_rgba(222,182,75,0.28)]',
      secondaryButtonClass:
        'bg-[#0c1e16]/90 text-[#f3efe4] border border-[#deb64b]/35 hover:bg-[#132d21]',
      panelSurfaceClass:
        'bg-[#07130e]/92 border border-[#deb64b]/30 backdrop-blur-md shadow-[0_18px_46px_rgba(0,0,0,0.75)]',
    },
    motion: {
      flipMs: 400,
      gatherMs: 480,
      holdMs: 700,
      shuffleCycles: 5,
      shuffleStepMs: 210,
      dealMs: 450,
      revealMs: 900,
      revealStyle: 'stage-spotlight',
    },
    audio: {
      flipFreq: 390,
      shuffleFilterFreq: 1350,
      dealFreq: 330,
      revealChord: [440, 554.37, 659.25, 880], // A major crisp stage chord
    },
    copy: {
      creatorOccasionTitle: 'Cassino & Show de Mágica',
      creatorOccasionDescription:
        'Feltro esmeralda, holofote de teatro e o suspense elegante de um grande número.',
      recipientGreeting: (name) => `A mesa está posta, ${name}`,
      recipientPreShuffleSubline:
        'Confira cada carta sob o holofote. Quando quiser começar o truque, dê o comando para embaralhar.',
      shuffleButtonLabel: 'Embaralhar as cartas',
      gatheringLabel: 'Recolhendo o baralho ao centro...',
      holdingLabel: 'Alinhando o monte sob a luz...',
      shufflingLabel: 'Embaralhando e lacrando o destino da mesa...',
      pickPrompt: 'Escolha uma carta',
      pickSubline:
        'Sem volta, sem segunda chance. Toque na carta que será revelada agora.',
      revealTagline: 'É sua!',
      revealSubline: (name) =>
        `O holofote fechou na carta escolhida por ${name}.`,
      alreadyChosenBanner: 'O número já foi revelado nesta mesa.',
      expiredTitle: 'Espetáculo encerrado',
      expiredBody:
        'O prazo desta mesa expirou antes de uma carta ser escolhida.',
    },
  },
};

export const AVAILABLE_SKINS: SkinDefinition[] = Object.values(SKIN_REGISTRY);

export function getSkin(skinId: string | undefined): SkinDefinition {
  if (skinId && skinId in SKIN_REGISTRY) {
    return SKIN_REGISTRY[skinId as SkinId];
  }
  return SKIN_REGISTRY.natal;
}
