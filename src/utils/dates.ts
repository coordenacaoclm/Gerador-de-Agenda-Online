import type { WeekdayIndex } from '../types/agenda';

export const WEEKDAY_NAMES: Record<WeekdayIndex, string> = {
  0: 'Segunda-feira',
  1: 'Terça-feira',
  2: 'Quarta-feira',
  3: 'Quinta-feira',
  4: 'Sexta-feira',
};

export const WEEKDAY_SHORT: Record<WeekdayIndex, string> = {
  0: 'Seg',
  1: 'Ter',
  2: 'Qua',
  3: 'Qui',
  4: 'Sex',
};

export const WEEKDAY_SLUGS: Record<WeekdayIndex, string> = {
  0: 'segunda',
  1: 'terca',
  2: 'quarta',
  3: 'quinta',
  4: 'sexta',
};

export const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const CALENDAR_HEADERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/**
 * Returns the Monday ISO string (YYYY-MM-DD) for the week containing `date`.
 * If `date` is Saturday or Sunday, returns the upcoming Monday when `snapWeekendNext` is true,
 * otherwise the Monday of the same Mon–Sun week.
 */
export function getMondayOfDate(date: Date, snapWeekendNext = false): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  if (snapWeekendNext && (day === 0 || day === 6)) {
    const offset = day === 6 ? 2 : 1;
    d.setDate(d.getDate() + offset);
    return toIsoDate(d);
  }
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toIsoDate(d);
}

export function getWeekDates(mondayIso: string): string[] {
  return [0, 1, 2, 3, 4].map((offset) => addDays(mondayIso, offset));
}

export function formatShortDate(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

export function formatFullDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatDateSlug(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}-${m}`;
}

export function formatWeekRange(mondayIso: string): string {
  const fridayIso = addDays(mondayIso, 4);
  const mon = parseIsoDate(mondayIso);
  const fri = parseIsoDate(fridayIso);
  const d1 = String(mon.getDate()).padStart(2, '0');
  const d2 = String(fri.getDate()).padStart(2, '0');
  if (mon.getMonth() === fri.getMonth() && mon.getFullYear() === fri.getFullYear()) {
    return `${d1} a ${d2} de ${MONTH_NAMES[mon.getMonth()].toLowerCase()} de ${mon.getFullYear()}`;
  }
  if (mon.getFullYear() === fri.getFullYear()) {
    return `${d1}/${String(mon.getMonth() + 1).padStart(2, '0')} a ${d2}/${String(fri.getMonth() + 1).padStart(2, '0')}/${mon.getFullYear()}`;
  }
  return `${formatFullDate(mondayIso)} a ${formatFullDate(fridayIso)}`;
}

export interface CalendarCell {
  iso: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isWeekend: boolean;
}

export function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  const startDow = firstDay.getDay(); // 0 = Sun
  const startDate = new Date(year, monthIndex, 1 - startDow, 12, 0, 0, 0);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i, 12, 0, 0, 0);
    const dow = d.getDay();
    cells.push({
      iso: toIsoDate(d),
      dayNumber: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex,
      isWeekend: dow === 0 || dow === 6,
    });
  }
  return cells;
}

export function slugifyFilename(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}
