import {
  SHEET_DIMENSIONS,
  THEMES,
  type AgendaSettings,
  type SchoolInfo,
  type SheetDescriptor,
  type ThemePalette,
  type WeekEntries,
  type WeekdayIndex,
} from '../types/agenda';
import {
  addDays,
  formatDateSlug,
  formatFullDate,
  formatShortDate,
  formatWeekRange,
  slugifyFilename,
  WEEKDAY_NAMES,
  WEEKDAY_SLUGS,
} from './dates';

const logoImageCache = new Map<string, HTMLImageElement>();

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (logoImageCache.has(src)) {
    return Promise.resolve(logoImageCache.get(src)!);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      logoImageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function buildSheetDescriptors(
  mondayIso: string,
  weekEntries: WeekEntries,
  school: SchoolInfo,
  settings: AgendaSettings
): SheetDescriptor[] {
  const gradeSlug = slugifyFilename(school.grade || 'turma');
  const list: SheetDescriptor[] = [];

  ([0, 1, 2, 3, 4] as WeekdayIndex[]).forEach((dayIndex) => {
    const entry = weekEntries[dayIndex];
    if (!entry.enabled) return;

    const dateIso = addDays(mondayIso, dayIndex);
    const dayLabel = WEEKDAY_NAMES[dayIndex];
    const shortDate = formatShortDate(dateIso);
    const fullDate = formatFullDate(dateIso);
    const dateSlug = formatDateSlug(dateIso);
    const daySlug = WEEKDAY_SLUGS[dayIndex];
    const orderPrefix = String(dayIndex + 1).padStart(2, '0');

    const hasClasse = entry.classe.trim().length > 0;
    const hasCasa = entry.casa.trim().length > 0;
    const hasNotes = entry.notes.trim().length > 0;

    if (settings.sheetMode === 'combined') {
      if (!settings.includeEmptySheets && !hasClasse && !hasCasa && !hasNotes) return;
      list.push({
        id: `${dateIso}-combined`,
        dayIndex,
        dateIso,
        dayLabel,
        shortDate,
        fullDate,
        kind: 'combined',
        title: `${dayLabel} · ${shortDate}`,
        filename: `${orderPrefix}-${daySlug}-${dateSlug}-${gradeSlug || 'agenda'}.png`,
        entry,
      });
    } else {
      if (settings.includeEmptySheets || hasClasse) {
        list.push({
          id: `${dateIso}-classe`,
          dayIndex,
          dateIso,
          dayLabel,
          shortDate,
          fullDate,
          kind: 'classe',
          title: `${dayLabel} · Classe`,
          filename: `${orderPrefix}-${daySlug}-${dateSlug}-classe-${gradeSlug || 'agenda'}.png`,
          entry,
        });
      }
      if (settings.includeEmptySheets || hasCasa) {
        list.push({
          id: `${dateIso}-casa`,
          dayIndex,
          dateIso,
          dayLabel,
          shortDate,
          fullDate,
          kind: 'casa',
          title: `${dayLabel} · Casa`,
          filename: `${orderPrefix}-${daySlug}-${dateSlug}-casa-${gradeSlug || 'agenda'}.png`,
          entry,
        });
      }
    }
  });

  return list;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

interface WrappedLine {
  text: string;
  isBulletStart: boolean;
  isBlank: boolean;
}

function wrapParagraphs(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number,
  autoBullets: boolean
): WrappedLine[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  const paragraphs = rawText.replace(/\r\n/g, '\n').split('\n');
  const lines: WrappedLine[] = [];

  for (const rawPara of paragraphs) {
    const clean = rawPara.trim();
    if (!clean) {
      lines.push({ text: '', isBulletStart: false, isBlank: true });
      continue;
    }

    const alreadyPrefixed = /^([-•*▪▸]|\d+[.)])\s+/.test(clean);
    const stripped = alreadyPrefixed ? clean.replace(/^[-•*▪▸]\s+/, '') : clean;
    const useBullet = autoBullets && !/^\d+[.)]\s+/.test(clean);
    const bulletIndent = useBullet ? 26 : 0;
    const availWidth = maxWidth - bulletIndent;

    const words = stripped.split(/\s+/);
    let currentLine = '';
    let firstLine = true;

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= availWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push({ text: currentLine, isBulletStart: useBullet && firstLine, isBlank: false });
          firstLine = false;
        }
        // Handle extremely long unbroken tokens
        if (ctx.measureText(word).width > availWidth) {
          let part = '';
          for (const ch of word) {
            if (ctx.measureText(part + ch).width <= availWidth) {
              part += ch;
            } else {
              lines.push({ text: part, isBulletStart: useBullet && firstLine, isBlank: false });
              firstLine = false;
              part = ch;
            }
          }
          currentLine = part;
        } else {
          currentLine = word;
        }
      }
    }
    if (currentLine) {
      lines.push({ text: currentLine, isBulletStart: useBullet && firstLine, isBlank: false });
    }
  }

  return lines;
}

function drawPaperLines(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  lineSpacing: number,
  pattern: AgendaSettings['pattern'],
  theme: ThemePalette
) {
  if (pattern === 'plain') return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 1.2;

  if (pattern === 'lined') {
    for (let ly = y + lineSpacing; ly < y + h - 8; ly += lineSpacing) {
      ctx.beginPath();
      ctx.moveTo(x + 16, ly);
      ctx.lineTo(x + w - 16, ly);
      ctx.stroke();
    }
  } else if (pattern === 'grid') {
    const step = 36;
    ctx.globalAlpha = 0.65;
    for (let gx = x + step; gx < x + w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let gy = y + step; gy < y + h; gy += step) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawSectionBlock(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    w: number;
    h: number;
    label: string;
    subtitle: string;
    badgeBg: string;
    badgeText: string;
    content: string;
    emptyPlaceholder: string;
    theme: ThemePalette;
    pattern: AgendaSettings['pattern'];
    autoBullets: boolean;
    bodyFont: string;
    displayFont: string;
    scale: number;
  }
) {
  const {
    x,
    y,
    w,
    h,
    label,
    subtitle,
    badgeBg,
    badgeText,
    content,
    emptyPlaceholder,
    theme,
    pattern,
    autoBullets,
    bodyFont,
    displayFont,
    scale,
  } = opts;

  const headerH = Math.round(62 * scale);
  const radius = Math.round(14 * scale);

  // Outer card surface
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = theme.border;
  ctx.stroke();

  // Clip inside card for top header bar
  ctx.clip();
  ctx.fillStyle = theme.tintAlt;
  ctx.fillRect(x, y, w, headerH);

  // Header bottom hairline
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y + headerH);
  ctx.lineTo(x + w, y + headerH);
  ctx.stroke();

  // Label tag inside header (crisp rectangle with small radius)
  ctx.font = `700 ${Math.round(21 * scale)}px ${displayFont}`;
  const labelW = ctx.measureText(label).width + Math.round(32 * scale);
  const tagH = Math.round(36 * scale);
  const tagX = x + Math.round(24 * scale);
  const tagY = y + Math.round((headerH - tagH) / 2);

  drawRoundedRect(ctx, tagX, tagY, labelW, tagH, Math.round(7 * scale));
  ctx.fillStyle = badgeBg;
  ctx.fill();

  ctx.fillStyle = badgeText;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(label, tagX + Math.round(16 * scale), tagY + tagH / 2 + 1);

  // Subtle descriptive subtitle right of tag
  ctx.font = `500 ${Math.round(18 * scale)}px ${bodyFont}`;
  ctx.fillStyle = theme.muted;
  ctx.fillText(subtitle, tagX + labelW + Math.round(16 * scale), tagY + tagH / 2 + 1);

  // Body area
  const bodyX = x;
  const bodyY = y + headerH;
  const bodyW = w;
  const bodyH = h - headerH;
  const padX = Math.round(34 * scale);
  const padTop = Math.round(28 * scale);
  const padBottom = Math.round(24 * scale);
  const textMaxW = bodyW - padX * 2;
  const textMaxH = bodyH - padTop - padBottom;

  // Choose optimal font size so long content fits cleanly without clipping
  const candidateSizes = [27, 25, 23, 21, 19, 17, 15.5].map((s) => Math.round(s * scale * 10) / 10);
  let chosenSize = candidateSizes[0];
  let chosenLineH = Math.round(chosenSize * 1.72);
  let wrapped: WrappedLine[] = [];

  if (content.trim()) {
    for (const size of candidateSizes) {
      ctx.font = `400 ${size}px ${bodyFont}`;
      const lineH = Math.round(size * 1.72);
      const lines = wrapParagraphs(ctx, content, textMaxW, autoBullets);
      const totalH = lines.length * lineH;
      chosenSize = size;
      chosenLineH = lineH;
      wrapped = lines;
      if (totalH <= textMaxH) {
        break;
      }
    }
  } else {
    chosenLineH = Math.round(48 * scale);
  }

  // Draw notebook rules aligned with text baseline
  drawPaperLines(ctx, bodyX, bodyY + Math.round(padTop * 0.45), bodyW, bodyH - Math.round(padTop * 0.45), chosenLineH, pattern, theme);

  if (content.trim()) {
    ctx.font = `400 ${chosenSize}px ${bodyFont}`;
    ctx.fillStyle = theme.ink;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    const firstBaseline = bodyY + Math.round(padTop * 0.45) + chosenLineH - Math.round(chosenLineH * 0.24);
    const maxVisibleLines = Math.max(1, Math.floor((bodyH - Math.round(padTop * 0.45) - 10) / chosenLineH));

    for (let i = 0; i < Math.min(wrapped.length, maxVisibleLines); i++) {
      const line = wrapped[i];
      if (line.isBlank) continue;

      const baselineY = firstBaseline + i * chosenLineH;
      const isLastClipped = i === maxVisibleLines - 1 && wrapped.length > maxVisibleLines;
      let textToDraw = line.text;
      if (isLastClipped) {
        while (textToDraw.length > 3 && ctx.measureText(`${textToDraw}…`).width > textMaxW - 26) {
          textToDraw = textToDraw.slice(0, -1);
        }
        textToDraw = `${textToDraw.trim()}…`;
      }

      if (line.isBulletStart) {
        ctx.fillStyle = badgeBg;
        ctx.beginPath();
        ctx.arc(bodyX + padX + 7, baselineY - chosenSize * 0.31, Math.max(3.5, 4.4 * scale), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.ink;
      }

      const indent = autoBullets && !/^\d+[.)]\s+/.test(line.text) ? 26 : 0;
      ctx.fillText(textToDraw, bodyX + padX + indent, baselineY);
    }
  } else {
    ctx.font = `400 ${Math.round(21 * scale)}px ${bodyFont}`;
    ctx.fillStyle = theme.muted;
    ctx.globalAlpha = 0.6;
    ctx.textBaseline = 'top';
    ctx.fillText(emptyPlaceholder, bodyX + padX, bodyY + padTop + Math.round(4 * scale));
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export async function renderSheetToCanvas(
  canvas: HTMLCanvasElement,
  descriptor: SheetDescriptor,
  school: SchoolInfo,
  mondayIso: string,
  settings: AgendaSettings
): Promise<void> {
  const dim = SHEET_DIMENSIONS[settings.format];
  if (canvas.width !== dim.width || canvas.height !== dim.height) {
    canvas.width = dim.width;
    canvas.height = dim.height;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const theme = THEMES[settings.theme];
  const isWhatsapp = settings.format === 'whatsapp';
  const scale = isWhatsapp ? 0.87 : 1;

  const displayFont =
    settings.headerFont === 'serif'
      ? '"Fraunces", Georgia, "Times New Roman", serif'
      : '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const bodyFont = '"Public Sans", system-ui, -apple-system, sans-serif';

  // Page background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, dim.width, dim.height);

  // Subtle outer frame margin for neat print look
  const margin = Math.round(54 * scale);
  const contentX = margin;
  const contentW = dim.width - margin * 2;

  // Outer fine frame
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, margin - Math.round(18 * scale), margin - Math.round(18 * scale), contentW + Math.round(36 * scale), dim.height - (margin - Math.round(18 * scale)) * 2, Math.round(18 * scale));
  ctx.stroke();

  // Top Header Banner
  const topBannerH = Math.round(176 * scale);
  const topY = margin;

  ctx.save();
  drawRoundedRect(ctx, contentX, topY, contentW, topBannerH, Math.round(14 * scale));
  ctx.fillStyle = theme.primary;
  ctx.fill();

  // Subtle geometric corner motif inside banner
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.arc(contentX + contentW - Math.round(40 * scale), topY + Math.round(20 * scale), Math.round(150 * scale), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(contentX + contentW - Math.round(150 * scale), topY + topBannerH + Math.round(30 * scale), Math.round(110 * scale), 0, Math.PI * 2);
  ctx.fill();

  // Optional school logo
  let textStartX = contentX + Math.round(36 * scale);
  if (school.logoDataUrl) {
    const logoImg = await loadImage(school.logoDataUrl);
    if (logoImg) {
      const boxSize = Math.round(112 * scale);
      const lx = contentX + Math.round(32 * scale);
      const ly = topY + Math.round((topBannerH - boxSize) / 2);
      drawRoundedRect(ctx, lx, ly, boxSize, boxSize, Math.round(12 * scale));
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      const imgPad = Math.round(8 * scale);
      const avail = boxSize - imgPad * 2;
      const ratio = Math.min(avail / logoImg.width, avail / logoImg.height);
      const dw = logoImg.width * ratio;
      const dh = logoImg.height * ratio;
      ctx.drawImage(logoImg, lx + (boxSize - dw) / 2, ly + (boxSize - dh) / 2, dw, dh);
      textStartX = lx + boxSize + Math.round(26 * scale);
    }
  }

  // Right date block inside header
  const dateBoxW = Math.round(188 * scale);
  const dateBoxH = Math.round(118 * scale);
  const dateBoxX = contentX + contentW - dateBoxW - Math.round(28 * scale);
  const dateBoxY = topY + Math.round((topBannerH - dateBoxH) / 2);

  drawRoundedRect(ctx, dateBoxX, dateBoxY, dateBoxW, dateBoxH, Math.round(12 * scale));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = `600 ${Math.round(15 * scale)}px ${bodyFont}`;
  ctx.fillText('DATA DA FOLHA', dateBoxX + dateBoxW / 2, dateBoxY + Math.round(28 * scale));

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.round(42 * scale)}px ${displayFont}`;
  ctx.fillText(descriptor.shortDate, dateBoxX + dateBoxW / 2, dateBoxY + Math.round(68 * scale));

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = `500 ${Math.round(16 * scale)}px ${bodyFont}`;
  ctx.fillText(descriptor.dateIso.slice(0, 4), dateBoxX + dateBoxW / 2, dateBoxY + Math.round(100 * scale));

  // School name & document label
  const maxSchoolW = dateBoxX - textStartX - Math.round(24 * scale);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.font = `600 ${Math.round(17 * scale)}px ${bodyFont}`;
  const kicker =
    descriptor.kind === 'combined'
      ? 'Agenda Escolar Diária'
      : descriptor.kind === 'classe'
      ? 'Agenda Escolar · Atividades de Classe'
      : 'Agenda Escolar · Atividades de Casa';
  ctx.fillText(kicker, textStartX, topY + Math.round(32 * scale));

  const schoolDisplay = school.schoolName.trim() || 'Nome da Escola';
  let schoolFontSize = Math.round(38 * scale);
  ctx.font = `700 ${schoolFontSize}px ${displayFont}`;
  while (schoolFontSize > Math.round(22 * scale) && ctx.measureText(schoolDisplay).width > maxSchoolW) {
    schoolFontSize -= 2;
    ctx.font = `700 ${schoolFontSize}px ${displayFont}`;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(schoolDisplay, textStartX, topY + Math.round(64 * scale), maxSchoolW);

  // Week range quiet subtitle
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.font = `400 ${Math.round(18 * scale)}px ${bodyFont}`;
  ctx.fillText(`Semana de ${formatWeekRange(mondayIso)}`, textStartX, topY + Math.round(118 * scale), maxSchoolW);

  ctx.restore();

  // Metadata bar (Série/Turma | Professor | Turno)
  const metaY = topY + topBannerH + Math.round(22 * scale);
  const metaH = Math.round(84 * scale);

  drawRoundedRect(ctx, contentX, metaY, contentW, metaH, Math.round(12 * scale));
  ctx.fillStyle = theme.tint;
  ctx.fill();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const metaCols = school.shift.trim()
    ? [
        { label: 'Série / Turma', value: school.grade.trim() || '—', flex: 1.1 },
        { label: 'Professor(a)', value: school.teacherName.trim() || '—', flex: 1.5 },
        { label: 'Turno', value: school.shift.trim(), flex: 0.75 },
      ]
    : [
        { label: 'Série / Turma', value: school.grade.trim() || '—', flex: 1 },
        { label: 'Professor(a)', value: school.teacherName.trim() || '—', flex: 1.5 },
      ];

  const totalFlex = metaCols.reduce((sum, c) => sum + c.flex, 0);
  let cursorX = contentX;

  metaCols.forEach((col, idx) => {
    const colW = (contentW * col.flex) / totalFlex;
    if (idx > 0) {
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cursorX, metaY + Math.round(18 * scale));
      ctx.lineTo(cursorX, metaY + metaH - Math.round(18 * scale));
      ctx.stroke();
    }

    const pad = Math.round(26 * scale);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.muted;
    ctx.font = `600 ${Math.round(15 * scale)}px ${bodyFont}`;
    ctx.fillText(col.label, cursorX + pad, metaY + Math.round(16 * scale));

    ctx.fillStyle = theme.ink;
    ctx.font = `600 ${Math.round(23 * scale)}px ${displayFont}`;
    ctx.fillText(col.value, cursorX + pad, metaY + Math.round(41 * scale), colW - pad * 2);

    cursorX += colW;
  });

  // Weekday headline strip
  const dayTitleY = metaY + metaH + Math.round(30 * scale);
  const dayTitleH = Math.round(52 * scale);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.primary;
  ctx.font = `700 ${Math.round(36 * scale)}px ${displayFont}`;
  ctx.fillText(descriptor.dayLabel, contentX + Math.round(6 * scale), dayTitleY + dayTitleH / 2);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.muted;
  ctx.font = `500 ${Math.round(20 * scale)}px ${bodyFont}`;
  ctx.fillText(descriptor.fullDate, contentX + contentW - Math.round(6 * scale), dayTitleY + dayTitleH / 2);

  // Subtle horizontal divider under day title
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(contentX, dayTitleY + dayTitleH + Math.round(4 * scale));
  ctx.lineTo(contentX + contentW, dayTitleY + dayTitleH + Math.round(4 * scale));
  ctx.stroke();

  // Compute remaining vertical budget for content + notes + footer
  const sectionsTop = dayTitleY + dayTitleH + Math.round(26 * scale);
  const hasNotes = descriptor.entry.notes.trim().length > 0;
  const notesH = hasNotes ? Math.round((isWhatsapp ? 112 : 140) * scale) : 0;
  const notesGap = hasNotes ? Math.round(22 * scale) : 0;
  const footerH = settings.showSignature ? Math.round(92 * scale) : Math.round(42 * scale);
  const footerGap = Math.round(20 * scale);
  const bottomLimit = dim.height - margin;

  const availableH = bottomLimit - sectionsTop - notesH - notesGap - footerH - footerGap;

  if (descriptor.kind === 'combined') {
    const gapBetween = Math.round(26 * scale);
    const blockH = Math.floor((availableH - gapBetween) / 2);

    drawSectionBlock(ctx, {
      x: contentX,
      y: sectionsTop,
      w: contentW,
      h: blockH,
      label: 'CLASSE',
      subtitle: 'Atividades realizadas em sala de aula',
      badgeBg: theme.badgeClasseBg,
      badgeText: theme.badgeClasseText,
      content: descriptor.entry.classe,
      emptyPlaceholder: 'Nenhuma atividade de classe registrada para este dia.',
      theme,
      pattern: settings.pattern,
      autoBullets: settings.showAutoBullets,
      bodyFont,
      displayFont,
      scale,
    });

    drawSectionBlock(ctx, {
      x: contentX,
      y: sectionsTop + blockH + gapBetween,
      w: contentW,
      h: availableH - blockH - gapBetween,
      label: 'CASA',
      subtitle: 'Tarefas e estudos para fazer em casa',
      badgeBg: theme.badgeCasaBg,
      badgeText: theme.badgeCasaText,
      content: descriptor.entry.casa,
      emptyPlaceholder: 'Nenhuma atividade de casa registrada para este dia.',
      theme,
      pattern: settings.pattern,
      autoBullets: settings.showAutoBullets,
      bodyFont,
      displayFont,
      scale,
    });
  } else if (descriptor.kind === 'classe') {
    drawSectionBlock(ctx, {
      x: contentX,
      y: sectionsTop,
      w: contentW,
      h: availableH,
      label: 'CLASSE',
      subtitle: 'Atividades realizadas em sala de aula',
      badgeBg: theme.badgeClasseBg,
      badgeText: theme.badgeClasseText,
      content: descriptor.entry.classe,
      emptyPlaceholder: 'Nenhuma atividade de classe registrada para este dia.',
      theme,
      pattern: settings.pattern,
      autoBullets: settings.showAutoBullets,
      bodyFont,
      displayFont,
      scale,
    });
  } else {
    drawSectionBlock(ctx, {
      x: contentX,
      y: sectionsTop,
      w: contentW,
      h: availableH,
      label: 'CASA',
      subtitle: 'Tarefas e estudos para fazer em casa',
      badgeBg: theme.badgeCasaBg,
      badgeText: theme.badgeCasaText,
      content: descriptor.entry.casa,
      emptyPlaceholder: 'Nenhuma atividade de casa registrada para este dia.',
      theme,
      pattern: settings.pattern,
      autoBullets: settings.showAutoBullets,
      bodyFont,
      displayFont,
      scale,
    });
  }

  // Optional Recados / Observações box
  if (hasNotes) {
    const notesY = sectionsTop + availableH + notesGap;
    drawRoundedRect(ctx, contentX, notesY, contentW, notesH, Math.round(12 * scale));
    ctx.fillStyle = theme.tint;
    ctx.fill();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const npadX = Math.round(28 * scale);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.primary;
    ctx.font = `700 ${Math.round(17 * scale)}px ${displayFont}`;
    ctx.fillText('Recados e observações', contentX + npadX, notesY + Math.round(18 * scale));

    const noteSize = Math.round(20 * scale);
    ctx.font = `400 ${noteSize}px ${bodyFont}`;
    ctx.fillStyle = theme.ink;
    const noteLines = wrapParagraphs(ctx, descriptor.entry.notes, contentW - npadX * 2, false);
    const maxNoteLines = isWhatsapp ? 2 : 3;
    const nLineH = Math.round(29 * scale);
    for (let i = 0; i < Math.min(noteLines.length, maxNoteLines); i++) {
      ctx.fillText(noteLines[i].text, contentX + npadX, notesY + Math.round(48 * scale) + i * nLineH);
    }
  }

  // Footer (signature line + student name or clean school footer)
  const footerY = bottomLimit - footerH;
  if (settings.showSignature) {
    const lineY = footerY + Math.round(48 * scale);
    const halfGap = Math.round(52 * scale);
    const colW = (contentW - halfGap) / 2;

    ctx.strokeStyle = theme.muted;
    ctx.lineWidth = 1.4;

    // Left: Aluno(a)
    ctx.beginPath();
    ctx.moveTo(contentX + Math.round(8 * scale), lineY);
    ctx.lineTo(contentX + colW, lineY);
    ctx.stroke();

    // Right: Visto do responsável
    ctx.beginPath();
    ctx.moveTo(contentX + colW + halfGap, lineY);
    ctx.lineTo(contentX + contentW - Math.round(8 * scale), lineY);
    ctx.stroke();

    ctx.fillStyle = theme.muted;
    ctx.font = `500 ${Math.round(16 * scale)}px ${bodyFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Nome do(a) estudante', contentX + colW / 2, lineY + Math.round(10 * scale));
    ctx.fillText('Visto do(a) responsável', contentX + colW + halfGap + colW / 2, lineY + Math.round(10 * scale));
  } else {
    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(contentX, footerY + Math.round(8 * scale));
    ctx.lineTo(contentX + contentW, footerY + Math.round(8 * scale));
    ctx.stroke();

    ctx.fillStyle = theme.muted;
    ctx.font = `500 ${Math.round(15 * scale)}px ${bodyFont}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(schoolDisplay, contentX, footerY + Math.round(28 * scale));
    ctx.textAlign = 'right';
    ctx.fillText(`${descriptor.dayLabel} · ${descriptor.fullDate}`, contentX + contentW, footerY + Math.round(28 * scale));
  }
}

export async function renderSheetToDataUrl(
  descriptor: SheetDescriptor,
  school: SchoolInfo,
  mondayIso: string,
  settings: AgendaSettings
): Promise<string> {
  const canvas = document.createElement('canvas');
  await renderSheetToCanvas(canvas, descriptor, school, mondayIso, settings);
  return canvas.toDataURL('image/png');
}

export async function renderSheetToBlob(
  descriptor: SheetDescriptor,
  school: SchoolInfo,
  mondayIso: string,
  settings: AgendaSettings
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  await renderSheetToCanvas(canvas, descriptor, school, mondayIso, settings);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Falha ao gerar imagem PNG.'));
    }, 'image/png');
  });
}
