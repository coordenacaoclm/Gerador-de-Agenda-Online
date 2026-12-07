export type WeekdayIndex = 0 | 1 | 2 | 3 | 4; // 0 = Segunda ... 4 = Sexta

export interface SchoolInfo {
  schoolName: string;
  grade: string;
  teacherName: string;
  shift: string;
  logoDataUrl: string | null;
}

export interface DayEntry {
  enabled: boolean;
  classe: string;
  casa: string;
  notes: string;
}

export type WeekEntries = Record<WeekdayIndex, DayEntry>;

export type ThemeId = 'navy' | 'forest' | 'burgundy' | 'mono';
export type PaperPattern = 'lined' | 'grid' | 'plain';
export type SheetFormat = 'a4' | 'whatsapp';
export type SheetMode = 'combined' | 'separate';
export type HeaderFontStyle = 'sans' | 'serif';

export interface AgendaSettings {
  theme: ThemeId;
  pattern: PaperPattern;
  format: SheetFormat;
  sheetMode: SheetMode;
  headerFont: HeaderFontStyle;
  showSignature: boolean;
  showAutoBullets: boolean;
  includeEmptySheets: boolean;
}

export interface AgendaState {
  school: SchoolInfo;
  weekMondayIso: string; // YYYY-MM-DD (always a Monday)
  weeks: Record<string, WeekEntries>; // keyed by Monday ISO date
  settings: AgendaSettings;
}

export interface ThemePalette {
  id: ThemeId;
  name: string;
  description: string;
  primary: string;
  primaryText: string;
  tint: string;
  tintAlt: string;
  border: string;
  line: string;
  muted: string;
  ink: string;
  badgeClasseBg: string;
  badgeClasseText: string;
  badgeCasaBg: string;
  badgeCasaText: string;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  navy: {
    id: 'navy',
    name: 'Azul Caderno',
    description: 'Clássico escolar em azul marinho e papel limpo',
    primary: '#1E3A5F',
    primaryText: '#FFFFFF',
    tint: '#EEF3F8',
    tintAlt: '#F6F9FC',
    border: '#C5D3E2',
    line: '#DCE5EE',
    muted: '#4A607A',
    ink: '#132236',
    badgeClasseBg: '#1E3A5F',
    badgeClasseText: '#FFFFFF',
    badgeCasaBg: '#2F6690',
    badgeCasaText: '#FFFFFF',
  },
  forest: {
    id: 'forest',
    name: 'Verde Quadro',
    description: 'Inspirado em quadro-negro clássico e menta suave',
    primary: '#1B4D3E',
    primaryText: '#FFFFFF',
    tint: '#ECF4F1',
    tintAlt: '#F5FAF8',
    border: '#BFD6CD',
    line: '#D7E7E1',
    muted: '#43695D',
    ink: '#122E25',
    badgeClasseBg: '#1B4D3E',
    badgeClasseText: '#FFFFFF',
    badgeCasaBg: '#2E705B',
    badgeCasaText: '#FFFFFF',
  },
  burgundy: {
    id: 'burgundy',
    name: 'Vinho Editorial',
    description: 'Tom institucional acolhedor para leitura clara',
    primary: '#6B2737',
    primaryText: '#FFFFFF',
    tint: '#F7EEF0',
    tintAlt: '#FCF7F8',
    border: '#DEC3C9',
    line: '#EBD9DD',
    muted: '#7B4A56',
    ink: '#2F1219',
    badgeClasseBg: '#6B2737',
    badgeClasseText: '#FFFFFF',
    badgeCasaBg: '#924052',
    badgeCasaText: '#FFFFFF',
  },
  mono: {
    id: 'mono',
    name: 'Preto e Branco',
    description: 'Alto contraste e economia de tinta para impressão',
    primary: '#1F2937',
    primaryText: '#FFFFFF',
    tint: '#F3F4F6',
    tintAlt: '#F9FAFB',
    border: '#CBD2D9',
    line: '#E2E5EA',
    muted: '#4B5563',
    ink: '#111827',
    badgeClasseBg: '#1F2937',
    badgeClasseText: '#FFFFFF',
    badgeCasaBg: '#4B5563',
    badgeCasaText: '#FFFFFF',
  },
};

export interface SheetDescriptor {
  id: string;
  dayIndex: WeekdayIndex;
  dateIso: string;
  dayLabel: string;
  shortDate: string;
  fullDate: string;
  kind: 'combined' | 'classe' | 'casa';
  title: string;
  filename: string;
  entry: DayEntry;
}

export const SHEET_DIMENSIONS: Record<SheetFormat, { width: number; height: number; label: string; ratioLabel: string }> = {
  a4: {
    width: 1240,
    height: 1754,
    label: 'Folha A4 Vertical',
    ratioLabel: '1240 × 1754 px · Impressão e PDF',
  },
  whatsapp: {
    width: 1080,
    height: 1350,
    label: 'Retrato WhatsApp (4:5)',
    ratioLabel: '1080 × 1350 px · Envio no celular',
  },
};
