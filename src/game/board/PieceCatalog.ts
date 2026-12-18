import { PlayerColor } from './PieceState';
import {
  GUARDIANS_CONFIG,
  GUARDIANS_BY_STYLE,
  GuardianRarity,
  normalizeGuardianId,
  toPieceStyleId,
  getGuardianConfig,
} from './guardians.config';

export type PieceStyleId = 'SCARAB' | 'LEVIATHAN' | 'PHOENIX' | 'ONI' | 'GOLEM' | 'WYRM';
export type CreaturePose = 'idle' | 'attack1' | 'attack2' | 'skill';

export interface PieceStyleMeta {
  id: PieceStyleId;
  guardianId: string;
  assetKey: 'scarab' | 'leviathan' | 'phoenix' | 'oni' | 'golem' | 'wyrm';
  name: string;
  subtitle: string;
  rarity: GuardianRarity;
  killTitle: string;
  killDesc: string;
  accentHex: number;
  primaryColor: string;
  secondaryColor: string;
}

const ASSET_KEYS: Record<PieceStyleId, PieceStyleMeta['assetKey']> = {
  SCARAB: 'scarab',
  LEVIATHAN: 'leviathan',
  PHOENIX: 'phoenix',
  ONI: 'oni',
  GOLEM: 'golem',
  WYRM: 'wyrm',
};

export const PIECE_STYLES: PieceStyleMeta[] = GUARDIANS_CONFIG.map((cfg) => ({
  id: cfg.styleId,
  guardianId: cfg.id,
  assetKey: ASSET_KEYS[cfg.styleId],
  name: cfg.nome,
  subtitle: cfg.subtitulo,
  rarity: cfg.raridade,
  killTitle: cfg.fatalityNome,
  killDesc: cfg.fatalityDesc,
  accentHex: cfg.corPrimariaHex,
  primaryColor: cfg.corPrimaria,
  secondaryColor: cfg.corSecundaria,
}));

export const DEFAULT_BOT_STYLES: Record<PlayerColor, PieceStyleId> = {
  [PlayerColor.RED]: 'PHOENIX',
  [PlayerColor.GREEN]: 'WYRM',
  [PlayerColor.YELLOW]: 'SCARAB',
  [PlayerColor.BLUE]: 'LEVIATHAN',
};

export function normalizePieceStyleId(raw?: string | null): PieceStyleId {
  return toPieceStyleId(raw);
}

export function getPieceStyleMeta(styleId?: string | null): PieceStyleMeta {
  const normalized = normalizePieceStyleId(styleId);
  return PIECE_STYLES.find((s) => s.id === normalized) || PIECE_STYLES[0];
}

export function getCreatureTextureKey(styleId: PieceStyleId, pose: CreaturePose): string {
  const cfg = GUARDIANS_BY_STYLE[normalizePieceStyleId(styleId)];
  return `guardian-${cfg.id}-${pose}`;
}

export function getCreatureSpritePath(styleId: PieceStyleId, pose: CreaturePose): string {
  const cfg = GUARDIANS_BY_STYLE[normalizePieceStyleId(styleId)];
  return cfg.estados[pose];
}

export function getCreatureHeroPath(styleId?: string | null): string {
  const cfg = getGuardianConfig(normalizeGuardianId(styleId));
  return cfg.estados.hero;
}

export interface PawnPalette {
  bright: string;
  mid: string;
  deep: string;
  shadow: string;
  rim: string;
  midHex: number;
  darkHex: number;
  glowHex: number;
  accentHex: number;
}

export const PAWN_PALETTES: Record<PlayerColor, PawnPalette> = {
  [PlayerColor.RED]: {
    bright: '#ff7a85',
    mid: '#d61f32',
    deep: '#780b18',
    shadow: '#42050c',
    rim: '#ff9ca4',
    midHex: 0xd61f32,
    darkHex: 0x780b18,
    glowHex: 0xff5a68,
    accentHex: 0xffb3ba,
  },
  [PlayerColor.GREEN]: {
    bright: '#5ee890',
    mid: '#168541',
    deep: '#0a4722',
    shadow: '#042611',
    rim: '#8cf2b0',
    midHex: 0x168541,
    darkHex: 0x0a4722,
    glowHex: 0x34d399,
    accentHex: 0xa7f3d0,
  },
  [PlayerColor.YELLOW]: {
    bright: '#ffe066',
    mid: '#e07b09',
    deep: '#823f02',
    shadow: '#472100',
    rim: '#ffeb99',
    midHex: 0xe07b09,
    darkHex: 0x823f02,
    glowHex: 0xfbbf24,
    accentHex: 0xfef08a,
  },
  [PlayerColor.BLUE]: {
    bright: '#7ab8ff',
    mid: '#1d56d8',
    deep: '#0d2975',
    shadow: '#061542',
    rim: '#a6d0ff',
    midHex: 0x1d56d8,
    darkHex: 0x0d2975,
    glowHex: 0x60a5fa,
    accentHex: 0xbfdbfe,
  },
};
