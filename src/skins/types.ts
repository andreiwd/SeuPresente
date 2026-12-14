import type { SkinId } from '../shared/skinsMeta';

export interface SkinSceneConfig {
  tableImage: string;
  tableFallbackGradient: string;
  cardBackImage: string;
  cardBackFallbackGradient: string;
  ambientGlowColor: string;
  spotlightGradient: string;
  vignetteGradient: string;
  particlePreset:
    | 'candle-embers'
    | 'stage-dust'
    | 'party-sparkles'
    | 'amber-bubbles'
    | 'garage-sparks'
    | 'track-embers'
    | 'arcade-pixels'
    | 'gold-glints';
  particleColor: string;
}

export interface SkinCardStyle {
  frontSurfaceClass: string;
  frontInnerBorderClass: string;
  frontTitleClass: string;
  frontHintClass: string;
  backBorderClass: string;
  accentHex: string;
  accentButtonClass: string;
  secondaryButtonClass: string;
  panelSurfaceClass: string;
}

export interface SkinMotionProfile {
  flipMs: number;
  gatherMs: number;
  holdMs: number;
  shuffleCycles: number;
  shuffleStepMs: number;
  dealMs: number;
  revealMs: number;
  revealStyle:
    | 'warm-bloom'
    | 'stage-spotlight'
    | 'birthday-celebration'
    | 'boteco-lights'
    | 'racing-turbo'
    | 'moto-speed'
    | 'arcade-quest'
    | 'executive-shine';
}

export interface SkinAudioProfile {
  flipFreq: number;
  shuffleFilterFreq: number;
  dealFreq: number;
  revealChord: number[];
}

export interface SkinCopy {
  creatorOccasionTitle: string;
  creatorOccasionDescription: string;
  recipientGreeting: (recipientName: string) => string;
  recipientPreShuffleSubline: string;
  shuffleButtonLabel: string;
  gatheringLabel: string;
  holdingLabel: string;
  shufflingLabel: string;
  pickPrompt: string;
  pickSubline: string;
  revealTagline: string;
  revealSubline: (recipientName: string) => string;
  alreadyChosenBanner: string;
  expiredTitle: string;
  expiredBody: string;
}

export interface SkinDefinition {
  id: SkinId;
  name: string;
  shortName: string;
  scene: SkinSceneConfig;
  card: SkinCardStyle;
  motion: SkinMotionProfile;
  audio: SkinAudioProfile;
  copy: SkinCopy;
}
