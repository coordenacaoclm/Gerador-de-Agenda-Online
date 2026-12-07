import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { WeekEntries } from '../types/agenda';
import {
  addDays,
  buildMonthGrid,
  CALENDAR_HEADERS,
  formatShortDate,
  getMondayOfDate,
  MONTH_NAMES,
  parseIsoDate,
  toIsoDate,
} from '../utils/dates';
import { countFilledDays } from '../utils/storage';

interface WeekCalendarProps {
  selectedMondayIso: string;
  onSelectWeek: (mondayIso: string) => void;
  savedWeeks: Record<string, WeekEntries>;
}

export function WeekCalendar({ selectedMondayIso, onSelectWeek, savedWeeks }: WeekCalendarProps) {
  const initialDate = parseIsoDate(selectedMondayIso);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    const d = parseIsoDate(selectedMondayIso);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }, [selectedMondayIso]);

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const selectedFridayIso = useMemo(() => addDays(selectedMondayIso, 4), [selectedMondayIso]);
  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleCellClick = (iso: string) => {
    const monday = getMondayOfDate(parseIsoDate(iso), false);
    onSelectWeek(monday);
  };

  const handleCurrentWeek = () => {
    const monday = getMondayOfDate(new Date(), true);
    onSelectWeek(monday);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[#111827] tabular-nums">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Mês anterior"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Próximo mês"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 text-center">
        {CALENDAR_HEADERS.map((h, i) => (
          <div
            key={`${h}-${i}`}
            className={`py-1 text-[11px] font-medium ${
              i === 0 || i === 6 ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
            }`}
          >
            {h}
          </div>
        ))}

        {cells.map((cell) => {
          const inSelectedWeek =
            !cell.isWeekend && cell.iso >= selectedMondayIso && cell.iso <= selectedFridayIso;
          const isMonday = cell.iso === selectedMondayIso;
          const isFriday = cell.iso === selectedFridayIso;
          const isToday = cell.iso === todayIso;

          const rowMonday = !cell.isWeekend ? getMondayOfDate(parseIsoDate(cell.iso), false) : '';
          const hasSavedData =
            !cell.isWeekend &&
            rowMonday !== selectedMondayIso &&
            countFilledDays(savedWeeks[rowMonday]) > 0;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => handleCellClick(cell.iso)}
              title={`Selecionar semana de ${formatShortDate(getMondayOfDate(parseIsoDate(cell.iso), false))}`}
              className={[
                'relative h-8 text-xs tabular-nums flex items-center justify-center transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]',
                inSelectedWeek
                  ? 'bg-[#1E3A5F] text-white font-semibold'
                  : cell.isWeekend
                  ? 'text-[#9CA3AF] hover:bg-[#F3F4F6]'
                  : cell.inCurrentMonth
                  ? 'text-[#1F2937] hover:bg-[#EEF3F8]'
                  : 'text-[#9CA3AF] hover:bg-[#F3F4F6]',
                isMonday ? 'rounded-l-md' : '',
                isFriday ? 'rounded-r-md' : '',
                !inSelectedWeek ? 'rounded-md' : '',
              ].join(' ')}
            >
              <span>{cell.dayNumber}</span>
              {isToday && !inSelectedWeek && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 w-1 h-1 rounded-full bg-[#1E3A5F]"
                />
              )}
              {hasSavedData && !isToday && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 w-3 h-[2px] rounded-full bg-[#64748B]/50"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-xs">
        <span className="text-[#4B5563] tabular-nums">
          Seg {formatShortDate(selectedMondayIso)} · Sex {formatShortDate(selectedFridayIso)}
        </span>
        <button
          type="button"
          onClick={handleCurrentWeek}
          className="font-medium text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F] rounded"
        >
          Semana atual
        </button>
      </div>
    </div>
  );
}
