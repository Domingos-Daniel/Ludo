import type { PieceStyleId } from './PieceCatalog';

export type GuardianId =
  | 'chrono-scarab'
  | 'void-leviathan'
  | 'solar-phoenix'
  | 'shadow-oni'
  | 'astral-golem'
  | 'venomous-wyrm';

export type GuardianRarity = 'Exótico' | 'Mítico' | 'Lendário';

export type FatalitySfxKey =
  | 'killScarab'
  | 'killLeviathan'
  | 'killPhoenix'
  | 'killOni'
  | 'killGolem'
  | 'killWyrm';

export interface GuardianStatesManifest {
  idle: string;
  attack1: string;
  attack2: string;
  skill: string;
  hero: string;
}

export interface FatalityFrameSpec {
  key: string;
  path: string;
  durationMs: number;
  label: string;
}

export interface FatalityCameraPreset {
  zoom: number;
  shakeIntensity: number;
  shakeDurationMs: number;
  vignetteAlpha: number;
}

export interface GuardianConfig {
  id: GuardianId;
  styleId: PieceStyleId;
  nome: string;
  subtitulo: string;
  raridade: GuardianRarity;
  corPrimaria: string;
  corSecundaria: string;
  corPrimariaHex: number;
  corSecundariaHex: number;
  estados: GuardianStatesManifest;
  fatalityFrames: FatalityFrameSpec[];
  fatalityId: string;
  fatalityNome: string;
  fatalityDesc: string;
  duracaoMs: number;
  cameraPreset: FatalityCameraPreset;
  hitstopMs: number;
  sfxKey: FatalitySfxKey;
}

export const GUARDIANS_CONFIG: GuardianConfig[] = [
  {
    id: 'chrono-scarab',
    styleId: 'SCARAB',
    nome: 'Chrono-Scarab',
    subtitulo: 'Guardião Temporal',
    raridade: 'Mítico',
    corPrimaria: '#38bdf8',
    corSecundaria: '#eab308',
    corPrimariaHex: 0x38bdf8,
    corSecundariaHex: 0xeab308,
    estados: {
      idle: '/assets/sprites/guardians/chrono-scarab_idle.png',
      attack1: '/assets/sprites/guardians/chrono-scarab_attack1.png',
      attack2: '/assets/sprites/guardians/chrono-scarab_attack2.png',
      skill: '/assets/sprites/guardians/chrono-scarab_skill.png',
      hero: '/assets/sprites/guardians/chrono-scarab_hero.png',
    },
    fatalityFrames: [
      {
        key: 'fatality-chrono-scarab-1',
        path: '/assets/sprites/fatalities/chrono-scarab_phase1.png',
        durationMs: 260,
        label: 'Abertura de Asas Temporais',
      },
      {
        key: 'fatality-chrono-scarab-2',
        path: '/assets/sprites/fatalities/chrono-scarab_phase2.png',
        durationMs: 280,
        label: 'Carga do Núcleo Cronológico',
      },
      {
        key: 'fatality-chrono-scarab-3',
        path: '/assets/sprites/fatalities/chrono-scarab_beam.png',
        durationMs: 420,
        label: 'Feixe Temporal Azul & Dourado',
      },
      {
        key: 'fatality-chrono-scarab-4',
        path: '/assets/sprites/fatalities/chrono-scarab_impact.png',
        durationMs: 520,
        label: 'Desintegração em Engrenagens',
      },
    ],
    fatalityId: 'temporal-disintegration',
    fatalityNome: 'Temporal Disintegration',
    fatalityDesc: 'Dispara feixe temporal azul e dourado que desintegra o alvo em engrenagens e poeira.',
    duracaoMs: 1480,
    cameraPreset: {
      zoom: 1.38,
      shakeIntensity: 0.022,
      shakeDurationMs: 420,
      vignetteAlpha: 0.72,
    },
    hitstopMs: 115,
    sfxKey: 'killScarab',
  },
  {
    id: 'void-leviathan',
    styleId: 'LEVIATHAN',
    nome: 'Void Leviathan',
    subtitulo: 'Soberano do Abismo',
    raridade: 'Lendário',
    corPrimaria: '#2dd4bf',
    corSecundaria: '#0f172a',
    corPrimariaHex: 0x2dd4bf,
    corSecundariaHex: 0x0f172a,
    estados: {
      idle: '/assets/sprites/guardians/void-leviathan_idle.png',
      attack1: '/assets/sprites/guardians/void-leviathan_attack1.png',
      attack2: '/assets/sprites/guardians/void-leviathan_attack2.png',
      skill: '/assets/sprites/guardians/void-leviathan_skill.png',
      hero: '/assets/sprites/guardians/void-leviathan_hero.png',
    },
    fatalityFrames: [
      {
        key: 'fatality-void-leviathan-1',
        path: '/assets/sprites/fatalities/void-leviathan_phase1.png',
        durationMs: 250,
        label: 'Emergência Abissal',
      },
      {
        key: 'fatality-void-leviathan-2',
        path: '/assets/sprites/fatalities/void-leviathan_phase2.png',
        durationMs: 280,
        label: 'Ruptura das Marés',
      },
      {
        key: 'fatality-void-leviathan-3',
        path: '/assets/sprites/fatalities/void-leviathan_wave.png',
        durationMs: 410,
        label: 'Erupção Aquática',
      },
      {
        key: 'fatality-void-leviathan-4',
        path: '/assets/sprites/fatalities/void-leviathan_whirlpool.png',
        durationMs: 560,
        label: 'Redemoinho Abissal',
      },
    ],
    fatalityId: 'abyssal-whirlpool',
    fatalityNome: 'Abyssal Whirlpool',
    fatalityDesc: 'Invoca erupção aquática e redemoinho abissal que suga o inimigo entre estilhaços escuros.',
    duracaoMs: 1500,
    cameraPreset: {
      zoom: 1.4,
      shakeIntensity: 0.024,
      shakeDurationMs: 460,
      vignetteAlpha: 0.76,
    },
    hitstopMs: 130,
    sfxKey: 'killLeviathan',
  },
  {
    id: 'solar-phoenix',
    styleId: 'PHOENIX',
    nome: 'Solar Phoenix',
    subtitulo: 'Incineradora Celeste',
    raridade: 'Lendário',
    corPrimaria: '#f97316',
    corSecundaria: '#facc15',
    corPrimariaHex: 0xf97316,
    corSecundariaHex: 0xfacc15,
    estados: {
      idle: '/assets/sprites/guardians/solar-phoenix_idle.png',
      attack1: '/assets/sprites/guardians/solar-phoenix_attack1.png',
      attack2: '/assets/sprites/guardians/solar-phoenix_attack2.png',
      skill: '/assets/sprites/guardians/solar-phoenix_skill.png',
      hero: '/assets/sprites/guardians/solar-phoenix_hero.png',
    },
    fatalityFrames: [
      {
        key: 'fatality-solar-phoenix-1',
        path: '/assets/sprites/fatalities/solar-phoenix_phase1.png',
        durationMs: 240,
        label: 'Ascensão Solar',
      },
      {
        key: 'fatality-solar-phoenix-2',
        path: '/assets/sprites/fatalities/solar-phoenix_phase2.png',
        durationMs: 260,
        label: 'Chama Radiante',
      },
      {
        key: 'fatality-solar-phoenix-3',
        path: '/assets/sprites/fatalities/solar-phoenix_tornado.png',
        durationMs: 440,
        label: 'Tornado de Fogo',
      },
      {
        key: 'fatality-solar-phoenix-4',
        path: '/assets/sprites/fatalities/solar-phoenix_pillar.png',
        durationMs: 560,
        label: 'Pilar Supernova',
      },
    ],
    fatalityId: 'supernova-incineration',
    fatalityNome: 'Supernova Incineration',
    fatalityDesc: 'Ergue um tornado de fogo culminando em um pilar supernova e explosão radial de brasas.',
    duracaoMs: 1500,
    cameraPreset: {
      zoom: 1.42,
      shakeIntensity: 0.025,
      shakeDurationMs: 480,
      vignetteAlpha: 0.72,
    },
    hitstopMs: 120,
    sfxKey: 'killPhoenix',
  },
  {
    id: 'shadow-oni',
    styleId: 'ONI',
    nome: 'Shadow Oni',
    subtitulo: 'Colosso das Sombras',
    raridade: 'Mítico',
    corPrimaria: '#a855f7',
    corSecundaria: '#22c55e',
    corPrimariaHex: 0xa855f7,
    corSecundariaHex: 0x22c55e,
    estados: {
      idle: '/assets/sprites/guardians/shadow-oni_idle.png',
      attack1: '/assets/sprites/guardians/shadow-oni_attack1.png',
      attack2: '/assets/sprites/guardians/shadow-oni_attack2.png',
      skill: '/assets/sprites/guardians/shadow-oni_skill.png',
      hero: '/assets/sprites/guardians/shadow-oni_hero.png',
    },
    fatalityFrames: [
      {
        key: 'fatality-shadow-oni-1',
        path: '/assets/sprites/guardians/shadow-oni_attack1.png',
        durationMs: 280,
        label: 'Fúria Espectral',
      },
      {
        key: 'fatality-shadow-oni-2',
        path: '/assets/sprites/fatalities/shadow-oni_fatality.png',
        durationMs: 680,
        label: 'Impacto Sísmico de Kanabo',
      },
      {
        key: 'fatality-shadow-oni-3',
        path: '/assets/sprites/guardians/shadow-oni_skill.png',
        durationMs: 480,
        label: 'Ruptura de Raios Púrpura',
      },
    ],
    fatalityId: 'kanabo-slam',
    fatalityNome: 'Kanabo Slam',
    fatalityDesc: 'Golpe sísmico colossal com clava Kanabo, raios roxos e rachaduras brutais no piso.',
    duracaoMs: 1440,
    cameraPreset: {
      zoom: 1.44,
      shakeIntensity: 0.028,
      shakeDurationMs: 500,
      vignetteAlpha: 0.78,
    },
    hitstopMs: 150,
    sfxKey: 'killOni',
  },
  {
    id: 'astral-golem',
    styleId: 'GOLEM',
    nome: 'Astral Golem',
    subtitulo: 'Titã de Ametista',
    raridade: 'Mítico',
    corPrimaria: '#c084fc',
    corSecundaria: '#64748b',
    corPrimariaHex: 0xc084fc,
    corSecundariaHex: 0x64748b,
    estados: {
      idle: '/assets/sprites/guardians/astral-golem_idle.png',
      attack1: '/assets/sprites/guardians/astral-golem_attack1.png',
      attack2: '/assets/sprites/guardians/astral-golem_attack2.png',
      skill: '/assets/sprites/guardians/astral-golem_skill.png',
      hero: '/assets/sprites/guardians/astral-golem_hero.png',
    },
    fatalityFrames: [
      {
        key: 'fatality-astral-golem-1',
        path: '/assets/sprites/guardians/astral-golem_attack2.png',
        durationMs: 300,
        label: 'Singularidade Gravitacional',
      },
      {
        key: 'fatality-astral-golem-2',
        path: '/assets/sprites/fatalities/astral-golem_fatality.png',
        durationMs: 680,
        label: 'Implosão de Ametista',
      },
      {
        key: 'fatality-astral-golem-3',
        path: '/assets/sprites/guardians/astral-golem_skill.png',
        durationMs: 480,
        label: 'Estilhaçamento Cristalino',
      },
    ],
    fatalityId: 'gravity-implosion',
    fatalityNome: 'Gravity Implosion',
    fatalityDesc: 'Anéis gravitacionais comprimem o oponente antes de estilhaçá-lo em cristais de ametista.',
    duracaoMs: 1460,
    cameraPreset: {
      zoom: 1.4,
      shakeIntensity: 0.025,
      shakeDurationMs: 460,
      vignetteAlpha: 0.76,
    },
    hitstopMs: 140,
    sfxKey: 'killGolem',
  },
  {
    id: 'venomous-wyrm',
    styleId: 'WYRM',
    nome: 'Venomous Wyrm',
    subtitulo: 'Serpente Cáustica',
    raridade: 'Exótico',
    corPrimaria: '#84cc16',
    corSecundaria: '#15803d',
    corPrimariaHex: 0x84cc16,
    corSecundariaHex: 0x15803d,
    estados: {
      idle: '/assets/sprites/guardians/venomous-wyrm_idle.png',
      attack1: '/assets/sprites/guardians/venomous-wyrm_attack1.png',
      attack2: '/assets/sprites/guardians/venomous-wyrm_attack2.png',
      skill: '/assets/sprites/guardians/venomous-wyrm_skill.png',
      hero: '/assets/sprites/guardians/venomous-wyrm_hero.png',
    },
    fatalityFrames: [
      {
        key: 'fatality-venomous-wyrm-1',
        path: '/assets/sprites/guardians/venomous-wyrm_attack2.png',
        durationMs: 260,
        label: 'Bote Constritor',
      },
      {
        key: 'fatality-venomous-wyrm-2',
        path: '/assets/sprites/fatalities/venomous-wyrm_fatality.png',
        durationMs: 700,
        label: 'Baforada Corrosiva',
      },
      {
        key: 'fatality-venomous-wyrm-3',
        path: '/assets/sprites/guardians/venomous-wyrm_skill.png',
        durationMs: 460,
        label: 'Dissolução em Névoa Ácida',
      },
    ],
    fatalityId: 'toxic-constriction-breath',
    fatalityNome: 'Toxic Constriction & Breath',
    fatalityDesc: 'Esmaga o inimigo em constrição e o dissolve com baforada ácida em névoa verde.',
    duracaoMs: 1420,
    cameraPreset: {
      zoom: 1.38,
      shakeIntensity: 0.02,
      shakeDurationMs: 400,
      vignetteAlpha: 0.72,
    },
    hitstopMs: 105,
    sfxKey: 'killWyrm',
  },
];

export const GUARDIANS_BY_ID: Record<GuardianId, GuardianConfig> = GUARDIANS_CONFIG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GuardianId, GuardianConfig>
);

export const GUARDIANS_BY_STYLE: Record<PieceStyleId, GuardianConfig> = GUARDIANS_CONFIG.reduce(
  (acc, item) => {
    acc[item.styleId] = item;
    return acc;
  },
  {} as Record<PieceStyleId, GuardianConfig>
);

const STYLE_TO_GUARDIAN_ID: Record<PieceStyleId, GuardianId> = {
  SCARAB: 'chrono-scarab',
  LEVIATHAN: 'void-leviathan',
  PHOENIX: 'solar-phoenix',
  ONI: 'shadow-oni',
  GOLEM: 'astral-golem',
  WYRM: 'venomous-wyrm',
};

export function normalizeGuardianId(raw?: string | null): GuardianId {
  if (!raw) return 'chrono-scarab';
  const trimmed = raw.trim();
  if (trimmed in GUARDIANS_BY_ID) {
    return trimmed as GuardianId;
  }
  const upper = trimmed.toUpperCase() as PieceStyleId;
  if (upper in STYLE_TO_GUARDIAN_ID) {
    return STYLE_TO_GUARDIAN_ID[upper];
  }
  return 'chrono-scarab';
}

export function toPieceStyleId(guardianOrStyle?: string | null): PieceStyleId {
  const gid = normalizeGuardianId(guardianOrStyle);
  return GUARDIANS_BY_ID[gid].styleId;
}

export function getGuardianConfig(guardianOrStyle?: string | null): GuardianConfig {
  const gid = normalizeGuardianId(guardianOrStyle);
  return GUARDIANS_BY_ID[gid];
}
