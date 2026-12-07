import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import {
  SHEET_DIMENSIONS,
  type AgendaSettings,
  type DayEntry,
  type SchoolInfo,
  type SheetDescriptor,
  type WeekdayIndex,
} from '../types/agenda';
import { renderSheetToCanvas } from '../utils/canvasRenderer';
import {
  addDays,
  formatDateSlug,
  formatFullDate,
  formatShortDate,
  slugifyFilename,
  WEEKDAY_NAMES,
  WEEKDAY_SLUGS,
} from '../utils/dates';

interface LiveSheetPreviewProps {
  dayIndex: WeekdayIndex;
  entry: DayEntry;
  school: SchoolInfo;
  mondayIso: string;
  settings: AgendaSettings;
  compact?: boolean;
}

export function LiveSheetPreview({
  dayIndex,
  entry,
  school,
  mondayIso,
  settings,
  compact = false,
}: LiveSheetPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [separateKind, setSeparateKind] = useState<'classe' | 'casa'>('classe');

  const activeKind: 'combined' | 'classe' | 'casa' =
    settings.sheetMode === 'combined' ? 'combined' : separateKind;

  const dateIso = addDays(mondayIso, dayIndex);
  const dayLabel = WEEKDAY_NAMES[dayIndex];
  const shortDate = formatShortDate(dateIso);
  const fullDate = formatFullDate(dateIso);
  const gradeSlug = slugifyFilename(school.grade || 'agenda');
  const orderPrefix = String(dayIndex + 1).padStart(2, '0');
  const kindSuffix = activeKind === 'combined' ? '' : `-${activeKind}`;

  const descriptor: SheetDescriptor = {
    id: `${dateIso}-${activeKind}`,
    dayIndex,
    dateIso,
    dayLabel,
    shortDate,
    fullDate,
    kind: activeKind,
    title:
      activeKind === 'combined'
        ? `${dayLabel} · ${shortDate}`
        : `${dayLabel} · ${activeKind === 'classe' ? 'Classe' : 'Casa'}`,
    filename: `${orderPrefix}-${WEEKDAY_SLUGS[dayIndex]}-${formatDateSlug(dateIso)}${kindSuffix}-${gradeSlug || 'agenda'}.png`,
    entry,
  };

  useEffect(() => {
    let cancelled = false;
    const draw = async () => {
      if (document.fonts && document.fonts.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // Ignore offline font load rejections
        }
      }
      if (cancelled || !canvasRef.current) return;
      await renderSheetToCanvas(canvasRef.current, descriptor, school, mondayIso, settings);
    };
    draw();
    return () => {
      cancelled = true;
    };
  }, [
    dayIndex,
    entry.classe,
    entry.casa,
    entry.notes,
    entry.enabled,
    school.schoolName,
    school.grade,
    school.teacherName,
    school.shift,
    school.logoDataUrl,
    mondayIso,
    settings.theme,
    settings.pattern,
    settings.format,
    settings.sheetMode,
    settings.headerFont,
    settings.showSignature,
    settings.showAutoBullets,
    separateKind,
  ]);

  const handleDownloadSingle = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = descriptor.filename;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const dim = SHEET_DIMENSIONS[settings.format];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[#111827] truncate">
            Pré-visualização da folha
          </h3>
          <p className="text-xs text-[#6B7280] tabular-nums truncate">
            {dayLabel} · {fullDate} · {dim.width}×{dim.height}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadSingle}
          className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#EEF3F8] hover:border-[#1E3A5F]/40 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Baixar esta folha</span>
        </button>
      </div>

      {settings.sheetMode === 'separate' && (
        <div className="flex items-center gap-1 p-1 bg-[#E5E7EB]/70 rounded-md mb-3 self-start">
          <button
            type="button"
            onClick={() => setSeparateKind('classe')}
            className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
              separateKind === 'classe'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            Folha Classe
          </button>
          <button
            type="button"
            onClick={() => setSeparateKind('casa')}
            className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
              separateKind === 'casa'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            Folha Casa
          </button>
        </div>
      )}

      <div
        className={`flex-1 flex items-start justify-center bg-[#E8EBEF] border border-[#D8DDE4] rounded-lg p-3 sm:p-4 overflow-hidden ${
          compact ? 'max-h-[700px]' : ''
        }`}
      >
        <canvas
          ref={canvasRef}
          aria-label={`Pré-visualização da agenda de ${descriptor.title}`}
          className="w-full h-auto max-h-full max-w-[460px] object-contain bg-white rounded-[3px] shadow-sm border border-black/8"
        />
      </div>
    </div>
  );
}
