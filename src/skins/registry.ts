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

  aniversario: {
    id: 'aniversario',
    name: 'Aniversário & Festa',
    shortName: 'Aniversário',
    scene: {
      tableImage: '/src/assets/images/table_aniversario_festa_1797271560762.jpg',
      tableFallbackGradient:
        'radial-gradient(ellipse at 50% 38%, #3c1835 0%, #210d1e 55%, #0b050b 100%)',
      cardBackImage: '/src/assets/images/card_back_aniversario_1797270861429.jpg',
      cardBackFallbackGradient:
        'linear-gradient(145deg, #4b1d42 0%, #2a0e24 60%, #140511 100%)',
      ambientGlowColor: 'rgba(235, 184, 102, 0.22)',
      spotlightGradient:
        'radial-gradient(circle at 50% 44%, rgba(255, 224, 166, 0.22) 0%, rgba(120, 46, 98, 0.12) 42%, rgba(8, 4, 9, 0.88) 80%)',
      vignetteGradient:
        'radial-gradient(ellipse at center, transparent 36%, rgba(7, 3, 8, 0.9) 100%)',
      particlePreset: 'party-sparkles',
      particleColor: 'rgba(246, 204, 120, 0.55)',
    },
    card: {
      frontSurfaceClass: 'bg-[#fbf5ec] text-[#241320]',
      frontInnerBorderClass: 'border-[#c59648]/50',
      frontTitleClass: 'text-[#261121] font-display',
      frontHintClass: 'text-[#5b4153]',
      backBorderClass: 'border-[#e3b868]/65',
      accentHex: '#e3b868',
      accentButtonClass:
        'bg-gradient-to-b from-[#ecc270] to-[#c08d32] text-[#1d0e19] hover:from-[#f4ce82] hover:to-[#cf9b3c] shadow-[0_12px_32px_rgba(227,184,104,0.28)]',
      secondaryButtonClass:
        'bg-[#22101f]/90 text-[#f8efe6] border border-[#e3b868]/35 hover:bg-[#31172d]',
      panelSurfaceClass:
        'bg-[#170b15]/92 border border-[#e3b868]/30 backdrop-blur-md shadow-[0_18px_46px_rgba(0,0,0,0.74)]',
    },
    motion: {
      flipMs: 450,
      gatherMs: 520,
      holdMs: 720,
      shuffleCycles: 4,
      shuffleStepMs: 240,
      dealMs: 480,
      revealMs: 880,
      revealStyle: 'birthday-celebration',
    },
    audio: {
      flipFreq: 350,
      shuffleFilterFreq: 1150,
      dealFreq: 295,
      revealChord: [523.25, 659.25, 783.99, 987.77, 1318.51],
    },
    copy: {
      creatorOccasionTitle: 'Aniversário & Festa',
      creatorOccasionDescription:
        'Balões, bolo com velas acesas, confetes e o brilho especial de quem comemora mais um ano.',
      recipientGreeting: (name) => `Feliz aniversário, ${name}!`,
      recipientPreShuffleSubline:
        'Preparei estas opções para comemorar o seu dia. Olhe todas com calma, embaralhe e escolha o seu presente.',
      shuffleButtonLabel: 'Embaralhar os presentes',
      gatheringLabel: 'Reunindo os envelopes da festa...',
      holdingLabel: 'Fazendo o pedido antes da mágica...',
      shufflingLabel: 'Embaralhando as surpresas de aniversário...',
      pickPrompt: 'Escolha seu presente',
      pickSubline:
        'Toque na carta que mais chamar a sua atenção para abrir a surpresa de aniversário.',
      revealTagline: 'Parabéns, é seu!',
      revealSubline: (name) =>
        `A festa celebrou a escolha de ${name} nesta mesa.`,
      alreadyChosenBanner: 'O presente de aniversário já foi escolhido!',
      expiredTitle: 'Festa encerrada',
      expiredBody:
        'O prazo desta mesa de aniversário terminou antes de uma carta ser escolhida.',
    },
  },

  boteco: {
    id: 'boteco',
    name: 'Noite de Boteco',
    shortName: 'Boteco',
    scene: {
      tableImage: '/src/assets/images/table_boteco_cerveja_1797271563496.jpg',
      tableFallbackGradient:
        'radial-gradient(ellipse at 50% 40%, #3a2614 0%, #20140a 56%, #0c0704 100%)',
      cardBackImage: '/src/assets/images/card_back_boteco_1797270861648.jpg',
      cardBackFallbackGradient:
        'linear-gradient(145deg, #2d2417 0%, #19140c 60%, #0b0905 100%)',
      ambientGlowColor: 'rgba(232, 169, 64, 0.24)',
      spotlightGradient:
        'radial-gradient(circle at 50% 45%, rgba(255, 204, 112, 0.2) 0%, rgba(128, 78, 28, 0.12) 42%, rgba(9, 6, 4, 0.88) 80%)',
      vignetteGradient:
        'radial-gradient(ellipse at center, transparent 36%, rgba(8, 5, 3, 0.9) 100%)',
      particlePreset: 'amber-bubbles',
      particleColor: 'rgba(245, 185, 76, 0.5)',
    },
    card: {
      frontSurfaceClass: 'bg-[#f8f1e2] text-[#22170e]',
      frontInnerBorderClass: 'border-[#b98234]/50',
      frontTitleClass: 'text-[#21150b] font-display',
      frontHintClass: 'text-[#5b4735]',
      backBorderClass: 'border-[#d6a24c]/60',
      accentHex: '#e0a94c',
      accentButtonClass:
        'bg-gradient-to-b from-[#ebb458] to-[#bc8126] text-[#1c1207] hover:from-[#f3c26a] hover:to-[#cc8f31] shadow-[0_12px_32px_rgba(224,169,76,0.28)]',
      secondaryButtonClass:
        'bg-[#21170e]/90 text-[#f5eadc] border border-[#e0a94c]/35 hover:bg-[#2e2014]',
      panelSurfaceClass:
        'bg-[#140e09]/92 border border-[#e0a94c]/30 backdrop-blur-md shadow-[0_18px_46px_rgba(0,0,0,0.74)]',
    },
    motion: {
      flipMs: 440,
      gatherMs: 500,
      holdMs: 700,
      shuffleCycles: 4,
      shuffleStepMs: 230,
      dealMs: 460,
      revealMs: 840,
      revealStyle: 'boteco-lights',
    },
    audio: {
      flipFreq: 290,
      shuffleFilterFreq: 900,
      dealFreq: 245,
      revealChord: [440, 554.37, 659.25, 783.99],
    },
    copy: {
      creatorOccasionTitle: 'Noite de Boteco',
      creatorOccasionDescription:
        'Balde de gelo com cervejas, canecas de chopp, doses e varal de luzinhas na mesa.',
      recipientGreeting: (name) => `Chega mais para a mesa, ${name}!`,
      recipientPreShuffleSubline:
        'Dá uma olhada nas opções na mesa do boteco. Quando estiver pronto, manda embaralhar e escolhe a sua.',
      shuffleButtonLabel: 'Embaralhar na mesa',
      gatheringLabel: 'Juntando o baralho na mesa...',
      holdingLabel: 'Segurando o trunfo no centro...',
      shufflingLabel: 'Embaralhando as cartas do boteco...',
      pickPrompt: 'Puxa a sua carta',
      pickSubline:
        'Escolhe com confiança: virou, levou. Toca na carta que vai para a sua conta.',
      revealTagline: 'Desceu a escolhida!',
      revealSubline: (name) =>
        `Brinde confirmado: ${name} escolheu esta carta na mesa do boteco.`,
      alreadyChosenBanner: 'Carta já virada e fechada na mesa!',
      expiredTitle: 'Boteco fechado',
      expiredBody:
        'O prazo desta rodada acabou antes de alguém puxar uma carta.',
    },
  },

  carros: {
    id: 'carros',
    name: 'Carros, Corrida & Tuning',
    shortName: 'Carros',
    scene: {
      tableImage: '/src/assets/images/table_carros_1797271562135.jpg',
      tableFallbackGradient:
        'radial-gradient(ellipse at 50% 42%, #242730 0%, #13151a 56%, #07080a 100%)',
      cardBackImage: '',
      cardBackFallbackGradient:
        'linear-gradient(145deg, #1f2229 0%, #13151a 60%, #0a0b0e 100%)',
      ambientGlowColor: 'rgba(245, 158, 11, 0.22)',
      spotlightGradient:
        'radial-gradient(circle at 50% 44%, rgba(251, 191, 36, 0.18) 0%, rgba(55, 65, 81, 0.14) 42%, rgba(7, 8, 10, 0.9) 80%)',
      vignetteGradient:
        'radial-gradient(ellipse at center, transparent 36%, rgba(6, 7, 9, 0.92) 100%)',
      particlePreset: 'garage-sparks',
      particleColor: 'rgba(245, 158, 11, 0.55)',
    },
    card: {
      frontSurfaceClass: 'bg-[#f4f4f6] text-[#14171f]',
      frontInnerBorderClass: 'border-[#d97706]/45',
      frontTitleClass: 'text-[#11131a] font-display',
      frontHintClass: 'text-[#464c5a]',
      backBorderClass: 'border-[#f59e0b]/60',
      accentHex: '#f59e0b',
      accentButtonClass:
        'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#140e04] hover:from-[#fcd34d] hover:to-[#ea8a0c] shadow-[0_12px_32px_rgba(245,158,11,0.28)]',
      secondaryButtonClass:
        'bg-[#181b22]/90 text-[#f3f4f6] border border-[#f59e0b]/35 hover:bg-[#222630]',
      panelSurfaceClass:
        'bg-[#101217]/92 border border-[#f59e0b]/30 backdrop-blur-md shadow-[0_18px_46px_rgba(0,0,0,0.75)]',
    },
    motion: {
      flipMs: 380,
      gatherMs: 460,
      holdMs: 650,
      shuffleCycles: 5,
      shuffleStepMs: 200,
      dealMs: 430,
      revealMs: 850,
      revealStyle: 'racing-turbo',
    },
    audio: {
      flipFreq: 380,
      shuffleFilterFreq: 1300,
      dealFreq: 310,
      revealChord: [440, 554.37, 659.25, 880],
    },
    copy: {
      creatorOccasionTitle: 'Carros, Corrida & Tuning',
      creatorOccasionDescription:
        'Garagem em fibra de carbono, ferramentas, conta-giros e bandeira quadriculada.',
      recipientGreeting: (name) => `Luz verde na pista, ${name}!`,
      recipientPreShuffleSubline:
        'Confira todas as máquinas e surpresas na bancada. Quando quiser dar a largada, embaralhe e escolha a sua carta.',
      shuffleButtonLabel: 'Dar a largada e embaralhar',
      gatheringLabel: 'Alinhando o grid no centro...',
      holdingLabel: 'Motor aquecendo antes da largada...',
      shufflingLabel: 'Embaralhando as posições do grid...',
      pickPrompt: 'Escolha a sua pole position',
      pickSubline:
        'Toque na carta que vai cruzar a linha de chegada com você.',
      revealTagline: 'Acelera, é seu!',
      revealSubline: (name) =>
        `Bandeira quadriculada para ${name} na escolha desta rodada.`,
      alreadyChosenBanner: 'Volta finalizada e presente revelado!',
      expiredTitle: 'Boxes fechados',
      expiredBody:
        'O prazo desta corrida terminou antes de uma carta ser escolhida.',
    },
  },

  motos: {
    id: 'motos',
    name: 'Motos & Velocidade',
    shortName: 'Motos',
    scene: {
      tableImage: '/src/assets/images/table_motos_1797271561461.jpg',
      tableFallbackGradient:
        'radial-gradient(ellipse at 50% 42%, #291214 0%, #15090a 56%, #070304 100%)',
      cardBackImage: '',
      cardBackFallbackGradient:
        'linear-gradient(145deg, #271012 0%, #15090a 60%, #0a0505 100%)',
      ambientGlowColor: 'rgba(239, 68, 68, 0.22)',
      spotlightGradient:
        'radial-gradient(circle at 50% 44%, rgba(248, 113, 113, 0.18) 0%, rgba(127, 29, 29, 0.14) 42%, rgba(7, 3, 4, 0.9) 80%)',
      vignetteGradient:
        'radial-gradient(ellipse at center, transparent 36%, rgba(6, 2, 3, 0.92) 100%)',
      particlePreset: 'track-embers',
      particleColor: 'rgba(248, 113, 113, 0.55)',
    },
    card: {
      frontSurfaceClass: 'bg-[#faf4f2] text-[#1c1111]',
      frontInnerBorderClass: 'border-[#dc2626]/40',
      frontTitleClass: 'text-[#1c0f0f] font-display',
      frontHintClass: 'text-[#574141]',
      backBorderClass: 'border-[#ef4444]/60',
      accentHex: '#ef4444',
      accentButtonClass:
        'bg-gradient-to-b from-[#f87171] to-[#dc2626] text-[#1a0707] hover:from-[#fca5a5] hover:to-[#ef4444] shadow-[0_12px_32px_rgba(239,68,68,0.28)]',
      secondaryButtonClass:
        'bg-[#1d0c0d]/90 text-[#f7eded] border border-[#ef4444]/35 hover:bg-[#2a1113]',
      panelSurfaceClass:
        'bg-[#130809]/92 border border-[#ef4444]/30 backdrop-blur-md shadow-[0_18px_46px_rgba(0,0,0,0.75)]',
    },
    motion: {
      flipMs: 360,
      gatherMs: 440,
      holdMs: 640,
      shuffleCycles: 5,
      shuffleStepMs: 195,
      dealMs: 420,
      revealMs: 840,
      revealStyle: 'moto-speed',
    },
    audio: {
      flipFreq: 400,
      shuffleFilterFreq: 1400,
      dealFreq: 330,
      revealChord: [440, 554.37, 659.25, 880],
    },
    copy: {
      creatorOccasionTitle: 'Motos & Velocidade',
      creatorOccasionDescription:
        'Asfalto de paddock, capacete fechado, luvas de pilotagem e adrenalina em duas rodas.',
      recipientGreeting: (name) => `Capacete pronto, ${name}?`,
      recipientPreShuffleSubline:
        'Veja todas as opções alinhadas no paddock. Quando estiver pronto, acelere para embaralhar e puxar sua carta.',
      shuffleButtonLabel: 'Acelerar e embaralhar',
      gatheringLabel: 'Fechando o pelotão no centro...',
      holdingLabel: 'Giro alto antes da largada...',
      shufflingLabel: 'Embaralhando as cartas na pista...',
      pickPrompt: 'Escolha a sua carta na reta',
      pickSubline:
        'Toque na carta vencedora para revelar o que vai rodar com você.',
      revealTagline: 'Pé na estrada, é seu!',
      revealSubline: (name) =>
        `Vitória em duas rodas garantida para ${name}.`,
      alreadyChosenBanner: 'Bandeirada dada e presente revelado!',
      expiredTitle: 'Paddock encerrado',
      expiredBody:
        'O prazo desta rodada terminou antes da escolha.',
    },
  },

  games: {
    id: 'games',
    name: 'Games & Consoles',
    shortName: 'Games',
    scene: {
      tableImage: '/src/assets/images/table_games_1797271562076.jpg',
      tableFallbackGradient:
        'radial-gradient(ellipse at 50% 42%, #112830 0%, #09151a 56%, #04090c 100%)',
      cardBackImage: '',
      cardBackFallbackGradient:
        'linear-gradient(145deg, #0f2229 0%, #09131a 60%, #05090d 100%)',
      ambientGlowColor: 'rgba(52, 211, 153, 0.22)',
      spotlightGradient:
        'radial-gradient(circle at 50% 44%, rgba(52, 211, 153, 0.18) 0%, rgba(16, 185, 129, 0.1) 42%, rgba(4, 9, 12, 0.9) 80%)',
      vignetteGradient:
        'radial-gradient(ellipse at center, transparent 36%, rgba(3, 7, 10, 0.92) 100%)',
      particlePreset: 'arcade-pixels',
      particleColor: 'rgba(52, 211, 153, 0.55)',
    },
    card: {
      frontSurfaceClass: 'bg-[#f1f8f6] text-[#0d1c19]',
      frontInnerBorderClass: 'border-[#10b981]/45',
      frontTitleClass: 'text-[#0a1815] font-display',
      frontHintClass: 'text-[#39554e]',
      backBorderClass: 'border-[#34d399]/60',
      accentHex: '#34d399',
      accentButtonClass:
        'bg-gradient-to-b from-[#34d399] to-[#059669] text-[#051a13] hover:from-[#6ee7b7] hover:to-[#10b981] shadow-[0_12px_32px_rgba(52,211,153,0.28)]',
      secondaryButtonClass:
        'bg-[#0c1d22]/90 text-[#e8f7f3] border border-[#34d399]/35 hover:bg-[#122a31]',
      panelSurfaceClass:
        'bg-[#081317]/92 border border-[#34d399]/30 backdrop-blur-md shadow-[0_18px_46px_rgba(0,0,0,0.75)]',
    },
    motion: {
      flipMs: 390,
      gatherMs: 460,
      holdMs: 680,
      shuffleCycles: 5,
      shuffleStepMs: 210,
      dealMs: 440,
      revealMs: 860,
      revealStyle: 'arcade-quest',
    },
    audio: {
      flipFreq: 420,
      shuffleFilterFreq: 1450,
      dealFreq: 350,
      revealChord: [523.25, 659.25, 783.99, 1046.5],
    },
    copy: {
      creatorOccasionTitle: 'Games & Consoles',
      creatorOccasionDescription:
        'Controles de console, portátil retrô, blocos pixelados e clima de arena gamer.',
      recipientGreeting: (name) => `Player 1 pronto, ${name}!`,
      recipientPreShuffleSubline:
        'Confira todos os loots disponíveis na bancada gamer. Aperte Start para embaralhar e desbloquear sua recompensa.',
      shuffleButtonLabel: 'Embaralhar o loot',
      gatheringLabel: 'Carregando cartas na arena...',
      holdingLabel: 'Salvando o checkpoint secreto...',
      shufflingLabel: 'Embaralhando os itens da fase...',
      pickPrompt: 'Escolha seu drop secreto',
      pickSubline:
        'Só dá para abrir um baú nesta fase. Toque na carta para desbloquear seu item.',
      revealTagline: 'Item desbloqueado!',
      revealSubline: (name) =>
        `Conquista registrada: ${name} desbloqueou este presente.`,
      alreadyChosenBanner: 'Fase concluída e recompensa desbloqueada!',
      expiredTitle: 'Game Over — prazo encerrado',
      expiredBody:
        'Esta sessão expirou antes de um drop ser escolhido.',
    },
  },

  corporativo: {
    id: 'corporativo',
    name: 'Corporativo & Negócios',
    shortName: 'Negócios',
    scene: {
      tableImage: '/src/assets/images/table_corporativo_1797271563793.jpg',
      tableFallbackGradient:
        'radial-gradient(ellipse at 50% 42%, #202836 0%, #121720 56%, #070a0f 100%)',
      cardBackImage: '',
      cardBackFallbackGradient:
        'linear-gradient(145deg, #1b222e 0%, #121720 60%, #0a0d13 100%)',
      ambientGlowColor: 'rgba(212, 175, 106, 0.2)',
      spotlightGradient:
        'radial-gradient(circle at 50% 44%, rgba(229, 199, 135, 0.18) 0%, rgba(51, 65, 85, 0.12) 42%, rgba(7, 10, 15, 0.9) 80%)',
      vignetteGradient:
        'radial-gradient(ellipse at center, transparent 36%, rgba(6, 9, 13, 0.92) 100%)',
      particlePreset: 'gold-glints',
      particleColor: 'rgba(212, 175, 106, 0.45)',
    },
    card: {
      frontSurfaceClass: 'bg-[#f7f5f0] text-[#141a24]',
      frontInnerBorderClass: 'border-[#b9934c]/45',
      frontTitleClass: 'text-[#121822] font-display',
      frontHintClass: 'text-[#485263]',
      backBorderClass: 'border-[#d4af6a]/60',
      accentHex: '#d4af6a',
      accentButtonClass:
        'bg-gradient-to-b from-[#e4c382] to-[#b58d42] text-[#12161e] hover:from-[#edd197] hover:to-[#c69d4f] shadow-[0_12px_32px_rgba(212,175,106,0.24)]',
      secondaryButtonClass:
        'bg-[#161c26]/90 text-[#f1efe9] border border-[#d4af6a]/35 hover:bg-[#1f2735]',
      panelSurfaceClass:
        'bg-[#0e131b]/92 border border-[#d4af6a]/30 backdrop-blur-md shadow-[0_18px_46px_rgba(0,0,0,0.75)]',
    },
    motion: {
      flipMs: 440,
      gatherMs: 520,
      holdMs: 700,
      shuffleCycles: 4,
      shuffleStepMs: 240,
      dealMs: 480,
      revealMs: 850,
      revealStyle: 'executive-shine',
    },
    audio: {
      flipFreq: 320,
      shuffleFilterFreq: 980,
      dealFreq: 270,
      revealChord: [440, 554.37, 659.25, 880],
    },
    copy: {
      creatorOccasionTitle: 'Corporativo & Negócios',
      creatorOccasionDescription:
        'Mesa executiva, caneta-tinteiro, notebook e reconhecimento profissional elegante.',
      recipientGreeting: (name) => `Reconhecimento especial para ${name}`,
      recipientPreShuffleSubline:
        'Conheça os reconhecimentos preparados sobre a mesa executiva. Embaralhe quando estiver pronto e escolha a sua carta.',
      shuffleButtonLabel: 'Embaralhar as opções',
      gatheringLabel: 'Organizando os envelopes executivos...',
      holdingLabel: 'Selando a ordem da escolha...',
      shufflingLabel: 'Embaralhando os reconhecimentos...',
      pickPrompt: 'Selecione a sua carta',
      pickSubline:
        'Toque em uma das cartas sobre a mesa para revelar o seu reconhecimento.',
      revealTagline: 'Conquista merecida!',
      revealSubline: (name) =>
        `Reconhecimento confirmado para ${name} nesta mesa.`,
      alreadyChosenBanner: 'Reconhecimento já escolhido e registrado!',
      expiredTitle: 'Prazo encerrado',
      expiredBody:
        'O período desta mesa corporativa terminou antes da escolha.',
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
