export type PieceColorId =
  | 'ruby'
  | 'sapphire'
  | 'emerald'
  | 'gold'
  | 'violet'
  | 'cyan';

export type AppThemeId =
  | 'classic'
  | 'obsidian'
  | 'emerald'
  | 'solar'
  | 'nebula'
  | 'arctic';

export interface PieceColorSpec {
  id: PieceColorId;
  label: string;
  stopLight: string;
  stopMid: string;
  stopDark: string;
  stopDeep: string;
  wellTop: string;
  wellBottom: string;
  rimStroke: string;
  emblemLight: string;
  emblemMid: string;
  hudBorderActive: string;
  hudBgActive: string;
  hudTextActive: string;
  barGradient: string;
  barBoardClass: string;
}

export const PIECE_COLORS: Record<PieceColorId, PieceColorSpec> = {
  ruby: {
    id: 'ruby',
    label: 'Ruby',
    stopLight: '#FDA4AF',
    stopMid: '#F43F5E',
    stopDark: '#BE123C',
    stopDeep: '#4C0519',
    wellTop: '#3B0816',
    wellBottom: '#140308',
    rimStroke: '#FB7185',
    emblemLight: '#FFF1F2',
    emblemMid: '#FB7185',
    hudBorderActive: 'border-rose-400/75',
    hudBgActive: 'from-[#26141A] to-[#141418]',
    hudTextActive: 'text-rose-300',
    barGradient: 'from-rose-500 to-rose-400',
    barBoardClass: 'bg-rose-500/35 border-rose-400/55',
  },
  sapphire: {
    id: 'sapphire',
    label: 'Sapphire',
    stopLight: '#BAE6FD',
    stopMid: '#38BDF8',
    stopDark: '#0284C7',
    stopDeep: '#082F49',
    wellTop: '#08203E',
    wellBottom: '#030D1E',
    rimStroke: '#38BDF8',
    emblemLight: '#F0F9FF',
    emblemMid: '#7DD3FC',
    hudBorderActive: 'border-sky-400/75',
    hudBgActive: 'from-[#132030] to-[#141418]',
    hudTextActive: 'text-sky-300',
    barGradient: 'from-sky-500 to-cyan-400',
    barBoardClass: 'bg-sky-500/35 border-sky-400/55',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    stopLight: '#A7F3D0',
    stopMid: '#10B981',
    stopDark: '#047857',
    stopDeep: '#022C22',
    wellTop: '#063326',
    wellBottom: '#021711',
    rimStroke: '#34D399',
    emblemLight: '#ECFDF5',
    emblemMid: '#6EE7B7',
    hudBorderActive: 'border-emerald-400/75',
    hudBgActive: 'from-[#102620] to-[#141418]',
    hudTextActive: 'text-emerald-300',
    barGradient: 'from-emerald-500 to-teal-400',
    barBoardClass: 'bg-emerald-500/35 border-emerald-400/55',
  },
  gold: {
    id: 'gold',
    label: 'Solar Gold',
    stopLight: '#FEF08A',
    stopMid: '#F59E0B',
    stopDark: '#B45309',
    stopDeep: '#451A03',
    wellTop: '#381B05',
    wellBottom: '#160902',
    rimStroke: '#FBBF24',
    emblemLight: '#FFFBEB',
    emblemMid: '#FCD34D',
    hudBorderActive: 'border-amber-400/75',
    hudBgActive: 'from-[#281E10] to-[#141418]',
    hudTextActive: 'text-amber-300',
    barGradient: 'from-amber-500 to-yellow-400',
    barBoardClass: 'bg-amber-500/35 border-amber-400/55',
  },
  violet: {
    id: 'violet',
    label: 'Violet',
    stopLight: '#DDD6FE',
    stopMid: '#A855F7',
    stopDark: '#7E22CE',
    stopDeep: '#2E1065',
    wellTop: '#240E4A',
    wellBottom: '#0E0521',
    rimStroke: '#C084FC',
    emblemLight: '#FAF5FF',
    emblemMid: '#D8B4FE',
    hudBorderActive: 'border-purple-400/75',
    hudBgActive: 'from-[#211530] to-[#141418]',
    hudTextActive: 'text-purple-300',
    barGradient: 'from-purple-500 to-fuchsia-400',
    barBoardClass: 'bg-purple-500/35 border-purple-400/55',
  },
  cyan: {
    id: 'cyan',
    label: 'Hyper Cyan',
    stopLight: '#A5F3FC',
    stopMid: '#06B6D4',
    stopDark: '#0E7490',
    stopDeep: '#083344',
    wellTop: '#082E3A',
    wellBottom: '#03151C',
    rimStroke: '#22D3EE',
    emblemLight: '#ECFEFF',
    emblemMid: '#67E8F9',
    hudBorderActive: 'border-cyan-400/75',
    hudBgActive: 'from-[#10242E] to-[#141418]',
    hudTextActive: 'text-cyan-300',
    barGradient: 'from-cyan-500 to-sky-300',
    barBoardClass: 'bg-cyan-500/35 border-cyan-400/55',
  },
};

export interface AppThemeSpec {
  id: AppThemeId;
  name: string;
  subtitle: string;
  isLightBoard: boolean;
  previewBg: string;
  previewAccent: string;
  arenaBgStyle: string;
  frameClass: string;
  fieldBorderClass: string;
  boardSurfaceCenter: string;
  boardSurfaceMid: string;
  boardSurfaceEdge: string;
  boardGridAccent: string;
  conduitStart: string;
  conduitMid: string;
  conduitEnd: string;
  grooveColor: string;
  socketFill: string;
  socketStroke: string;
  socketPin: string;
  accentHex: string;
  accentTextClass: string;
  accentBorderClass: string;
  accentBgClass: string;
  ctaButtonClass: string;
}

export const APP_THEMES: Record<AppThemeId, AppThemeSpec> = {
  classic: {
    id: 'classic',
    name: 'Black & Cream',
    subtitle: 'Original Classic',
    isLightBoard: true,
    previewBg: '#F4EFE6',
    previewAccent: '#18181B',
    arenaBgStyle:
      'radial-gradient(circle at 50% 35%, rgba(244, 239, 230, 0.08) 0%, rgba(244, 239, 230, 0.02) 45%, transparent 72%), linear-gradient(180deg, #121215 0%, #0A0A0D 60%, #060608 100%)',
    frameClass:
      'from-[#26262B] via-[#17171B] to-[#0D0D10] border-[#EAE1D0]/25',
    fieldBorderClass: 'border-[#CFC3AE] bg-[#EDE4D3]',
    boardSurfaceCenter: '#F6F1E7',
    boardSurfaceMid: '#ECE3D2',
    boardSurfaceEdge: '#DFD4BE',
    boardGridAccent: '#7C7262',
    conduitStart: '#18181B',
    conduitMid: '#27272A',
    conduitEnd: '#121215',
    grooveColor: '#CEC2AD',
    socketFill: '#DFD4BE',
    socketStroke: '#18181B',
    socketPin: '#3F3F46',
    accentHex: '#F4EFE6',
    accentTextClass: 'text-[#F4EFE6]',
    accentBorderClass: 'border-[#EAE1D0]/30',
    accentBgClass: 'bg-[#F4EFE6]/12',
    ctaButtonClass:
      'from-[#F6F1E7] to-[#E5DAC5] text-[#111114] hover:from-[#FAF7F0] hover:to-[#EDE4D2]',
  },
  obsidian: {
    id: 'obsidian',
    name: 'Cyber Obsidian',
    subtitle: 'Titanium & Sky',
    isLightBoard: false,
    previewBg: '#0B1325',
    previewAccent: '#38BDF8',
    arenaBgStyle:
      'radial-gradient(circle at 50% 35%, rgba(56, 189, 248, 0.16) 0%, rgba(14, 116, 144, 0.06) 38%, transparent 70%), linear-gradient(180deg, #091224 0%, #060b16 60%, #040710 100%)',
    frameClass:
      'from-[#233352] via-[#131E33] to-[#080E1C] border-sky-300/25',
    fieldBorderClass: 'border-sky-400/20 bg-[#070D1B]',
    boardSurfaceCenter: '#13203B',
    boardSurfaceMid: '#0B1325',
    boardSurfaceEdge: '#060B16',
    boardGridAccent: '#38BDF8',
    conduitStart: '#475569',
    conduitMid: '#94A3B8',
    conduitEnd: '#334155',
    grooveColor: '#020612',
    socketFill: '#070D1B',
    socketStroke: '#64748B',
    socketPin: '#94A3B8',
    accentHex: '#38BDF8',
    accentTextClass: 'text-sky-300',
    accentBorderClass: 'border-sky-400/35',
    accentBgClass: 'bg-sky-400/12',
    ctaButtonClass:
      'from-sky-400 to-cyan-300 text-[#050D1A] hover:from-sky-300 hover:to-cyan-200',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Matrix',
    subtitle: 'Jade Carbon',
    isLightBoard: false,
    previewBg: '#061A16',
    previewAccent: '#34D399',
    arenaBgStyle:
      'radial-gradient(circle at 50% 35%, rgba(16, 185, 129, 0.18) 0%, rgba(4, 120, 87, 0.07) 40%, transparent 72%), linear-gradient(180deg, #071A15 0%, #040F0D 60%, #020807 100%)',
    frameClass:
      'from-[#173A30] via-[#0E241E] to-[#06110E] border-emerald-400/25',
    fieldBorderClass: 'border-emerald-400/25 bg-[#04110E]',
    boardSurfaceCenter: '#0D2922',
    boardSurfaceMid: '#071915',
    boardSurfaceEdge: '#030C0A',
    boardGridAccent: '#34D399',
    conduitStart: '#2D6A5B',
    conduitMid: '#6EE7B7',
    conduitEnd: '#1E463C',
    grooveColor: '#020907',
    socketFill: '#04120E',
    socketStroke: '#4D8B7A',
    socketPin: '#6EE7B7',
    accentHex: '#34D399',
    accentTextClass: 'text-emerald-300',
    accentBorderClass: 'border-emerald-400/35',
    accentBgClass: 'bg-emerald-400/12',
    ctaButtonClass:
      'from-emerald-400 to-teal-300 text-[#031912] hover:from-emerald-300 hover:to-teal-200',
  },
  solar: {
    id: 'solar',
    name: 'Solar Forge',
    subtitle: 'Bronze & Amber',
    isLightBoard: false,
    previewBg: '#1C140C',
    previewAccent: '#FBBF24',
    arenaBgStyle:
      'radial-gradient(circle at 50% 35%, rgba(245, 158, 11, 0.16) 0%, rgba(180, 83, 9, 0.07) 40%, transparent 72%), linear-gradient(180deg, #19120B 0%, #0E0B09 60%, #080605 100%)',
    frameClass:
      'from-[#3B2A1A] via-[#241910] to-[#120C08] border-amber-400/25',
    fieldBorderClass: 'border-amber-400/25 bg-[#0F0B08]',
    boardSurfaceCenter: '#241A12',
    boardSurfaceMid: '#16100B',
    boardSurfaceEdge: '#0B0806',
    boardGridAccent: '#FBBF24',
    conduitStart: '#785D42',
    conduitMid: '#FCD34D',
    conduitEnd: '#57412D',
    grooveColor: '#070503',
    socketFill: '#120D09',
    socketStroke: '#8C6E4F',
    socketPin: '#FDE68A',
    accentHex: '#FBBF24',
    accentTextClass: 'text-amber-300',
    accentBorderClass: 'border-amber-400/35',
    accentBgClass: 'bg-amber-400/12',
    ctaButtonClass:
      'from-amber-400 to-yellow-300 text-[#1A1002] hover:from-amber-300 hover:to-yellow-200',
  },
  nebula: {
    id: 'nebula',
    name: 'Royal Nebula',
    subtitle: 'Indigo & Violet',
    isLightBoard: false,
    previewBg: '#16102B',
    previewAccent: '#C084FC',
    arenaBgStyle:
      'radial-gradient(circle at 50% 35%, rgba(168, 85, 247, 0.18) 0%, rgba(91, 33, 182, 0.08) 40%, transparent 72%), linear-gradient(180deg, #130D26 0%, #090717 60%, #05040D 100%)',
    frameClass:
      'from-[#2E2152] via-[#1C1436] to-[#0D091D] border-purple-400/25',
    fieldBorderClass: 'border-purple-400/25 bg-[#0B0819]',
    boardSurfaceCenter: '#1E163D',
    boardSurfaceMid: '#120D28',
    boardSurfaceEdge: '#080614',
    boardGridAccent: '#C084FC',
    conduitStart: '#5B4B8A',
    conduitMid: '#D8B4FE',
    conduitEnd: '#3E3263',
    grooveColor: '#04030B',
    socketFill: '#0C081B',
    socketStroke: '#7B69B0',
    socketPin: '#E9D5FF',
    accentHex: '#C084FC',
    accentTextClass: 'text-purple-300',
    accentBorderClass: 'border-purple-400/35',
    accentBgClass: 'bg-purple-400/12',
    ctaButtonClass:
      'from-purple-400 to-fuchsia-300 text-[#140524] hover:from-purple-300 hover:to-fuchsia-200',
  },
  arctic: {
    id: 'arctic',
    name: 'Arctic Alloy',
    subtitle: 'Bright Ice Plate',
    isLightBoard: true,
    previewBg: '#CBD5E1',
    previewAccent: '#0284C7',
    arenaBgStyle:
      'radial-gradient(circle at 50% 35%, rgba(125, 211, 252, 0.2) 0%, rgba(56, 189, 248, 0.08) 42%, transparent 72%), linear-gradient(180deg, #0D1729 0%, #08101E 60%, #050914 100%)',
    frameClass:
      'from-[#334155] via-[#1E293B] to-[#0F172A] border-sky-200/30',
    fieldBorderClass: 'border-sky-200/50 bg-[#DCE6F2]',
    boardSurfaceCenter: '#F1F5F9',
    boardSurfaceMid: '#E2E8F0',
    boardSurfaceEdge: '#CBD5E1',
    boardGridAccent: '#0284C7',
    conduitStart: '#334155',
    conduitMid: '#475569',
    conduitEnd: '#1E293B',
    grooveColor: '#94A3B8',
    socketFill: '#CBD5E1',
    socketStroke: '#1E293B',
    socketPin: '#334155',
    accentHex: '#38BDF8',
    accentTextClass: 'text-sky-300',
    accentBorderClass: 'border-sky-400/35',
    accentBgClass: 'bg-sky-400/12',
    ctaButtonClass:
      'from-sky-400 to-cyan-300 text-[#050D1A] hover:from-sky-300 hover:to-cyan-200',
  },
};

export interface AppearanceSettings {
  themeId: AppThemeId;
  p1Color: PieceColorId;
  p2Color: PieceColorId;
}

const STORAGE_KEY = 'rajantigri_appearance_v2';

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  themeId: 'classic',
  p1Color: 'ruby',
  p2Color: 'sapphire',
};

export function loadAppearanceSettings(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
    const themeId: AppThemeId =
      parsed.themeId && parsed.themeId in APP_THEMES
        ? parsed.themeId
        : 'classic';
    const p1Color: PieceColorId =
      parsed.p1Color && parsed.p1Color in PIECE_COLORS
        ? parsed.p1Color
        : 'ruby';
    const p2Color: PieceColorId =
      parsed.p2Color &&
      parsed.p2Color in PIECE_COLORS &&
      parsed.p2Color !== p1Color
        ? parsed.p2Color
        : p1Color === 'sapphire'
          ? 'ruby'
          : 'sapphire';

    return { themeId, p1Color, p2Color };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function saveAppearanceSettings(settings: AppearanceSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage failures
  }
}
