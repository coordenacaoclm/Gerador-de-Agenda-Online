import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import {
  Archive,
  Download,
  FileCode2,
  Maximize2,
  Printer,
  X,
} from 'lucide-react';
import type {
  AgendaSettings,
  AgendaState,
  SchoolInfo,
  SheetDescriptor,
} from '../types/agenda';
import { renderSheetToBlob, renderSheetToDataUrl } from '../utils/canvasRenderer';
import { formatDateSlug, formatWeekRange, slugifyFilename } from '../utils/dates';
import { buildStandaloneOfflineHtml } from '../utils/standaloneHtml';

interface GeneratedGalleryProps {
  descriptors: SheetDescriptor[];
  school: SchoolInfo;
  mondayIso: string;
  settings: AgendaSettings;
  fullState: AgendaState;
  onGoToEditor: () => void;
  onIncludeEmptyToggle: () => void;
}

interface RenderedSheet {
  descriptor: SheetDescriptor;
  dataUrl: string;
}

function triggerDownload(href: string, filename: string) {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function GeneratedGallery({
  descriptors,
  school,
  mondayIso,
  settings,
  fullState,
  onGoToEditor,
  onIncludeEmptyToggle,
}: GeneratedGalleryProps) {
  const [rendered, setRendered] = useState<RenderedSheet[]>([]);
  const [isRendering, setIsRendering] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [lightbox, setLightbox] = useState<RenderedSheet | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setIsRendering(true);
      if (document.fonts && document.fonts.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // Offline fallback
        }
      }
      const results: RenderedSheet[] = [];
      for (const desc of descriptors) {
        if (cancelled) return;
        const dataUrl = await renderSheetToDataUrl(desc, school, mondayIso, settings);
        results.push({ descriptor: desc, dataUrl });
      }
      if (!cancelled) {
        setRendered(results);
        setIsRendering(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [descriptors, school, mondayIso, settings]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const handleDownloadZip = async () => {
    if (!descriptors.length || isZipping) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      for (const desc of descriptors) {
        const blob = await renderSheetToBlob(desc, school, mondayIso, settings);
        zip.file(desc.filename, blob);
      }
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const gradeSlug = slugifyFilename(school.grade || 'turma');
      triggerDownload(url, `agenda-semana-${formatDateSlug(mondayIso)}-${gradeSlug}.zip`);
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(`Arquivo ZIP baixado com ${descriptors.length} ${descriptors.length === 1 ? 'folha' : 'folhas'}.`);
    } finally {
      setIsZipping(false);
    }
  };

  const handleDownloadSequential = async () => {
    if (!rendered.length || downloadingAll) return;
    setDownloadingAll(true);
    try {
      for (let i = 0; i < rendered.length; i++) {
        const item = rendered[i];
        triggerDownload(item.dataUrl, item.descriptor.filename);
        await new Promise((r) => setTimeout(r, 240));
      }
      showToast(`${rendered.length} ${rendered.length === 1 ? 'imagem baixada' : 'imagens baixadas'} individualmente.`);
    } finally {
      setDownloadingAll(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadOfflineHtml = () => {
    const html = buildStandaloneOfflineHtml(fullState);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, 'agenda-escolar-offline.html');
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast('Arquivo HTML offline salvo. Abra em qualquer navegador sem internet.');
  };

  return (
    <>
      <div className="no-print space-y-6">
        {/* Toolbar */}
        <div className="bg-white border border-[#E2E5EA] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h2 className="text-lg font-semibold text-[#111827] tracking-tight">
              Folhas prontas da semana
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7280] tabular-nums">
              <span>Semana de {formatWeekRange(mondayIso)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {descriptors.length} {descriptors.length === 1 ? 'imagem' : 'imagens'} (uma por folha)
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {settings.sheetMode === 'combined' ? 'Classe e Casa juntos' : 'Classe e Casa separados'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!descriptors.length || isZipping}
              onClick={handleDownloadZip}
              className="h-9 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162D4B] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{isZipping ? 'Compactando...' : 'Baixar todas (.ZIP)'}</span>
            </button>

            <button
              type="button"
              disabled={!rendered.length || downloadingAll}
              onClick={handleDownloadSequential}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F3F4F6] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingAll ? 'Baixando...' : 'Baixar PNGs'}</span>
            </button>

            <button
              type="button"
              disabled={!rendered.length}
              onClick={handlePrint}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F3F4F6] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir A4</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadOfflineHtml}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] bg-[#EEF3F8] border border-[#C5D3E2] rounded-md hover:bg-[#E2EBF4] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>Salvar HTML offline</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className="text-xs font-medium text-[#1B4D3E] bg-[#ECF4F1] border border-[#BFD6CD] rounded-md px-3.5 py-2.5"
          >
            {feedback}
          </div>
        )}

        {/* Empty state */}
        {!descriptors.length ? (
          <div className="bg-white border border-[#E2E5EA] rounded-lg px-6 py-14 text-center space-y-3">
            <h3 className="text-base font-semibold text-[#111827]">
              Nenhuma folha preenchida nesta semana
            </h3>
            <p className="text-sm text-[#6B7280] max-w-md mx-auto">
              Preencha pelo menos um campo de Classe ou Casa no editor, ou ative a geração de folhas em branco para imprimir e escrever à mão.
            </p>
            <div className="pt-2 flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={onGoToEditor}
                className="h-9 px-4 text-xs font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162D4B]"
              >
                Voltar ao editor
              </button>
              <button
                type="button"
                onClick={onIncludeEmptyToggle}
                className="h-9 px-4 text-xs font-medium text-[#1F2937] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F3F4F6]"
              >
                Gerar folhas em branco
              </button>
            </div>
          </div>
        ) : isRendering && rendered.length === 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {descriptors.map((d) => (
              <div
                key={d.id}
                className="bg-white border border-[#E2E5EA] rounded-lg p-3 space-y-3 animate-pulse"
              >
                <div className="aspect-[1240/1754] bg-[#ECEEF2] rounded" />
                <div className="h-4 bg-[#ECEEF2] rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {rendered.map((item) => (
              <article
                key={item.descriptor.id}
                className="bg-white border border-[#E2E5EA] rounded-lg p-3 flex flex-col justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => setLightbox(item)}
                  className="group relative block w-full text-left bg-[#F3F4F6] rounded border border-[#E5E7EB] overflow-hidden focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
                  aria-label={`Ampliar ${item.descriptor.title}`}
                >
                  <img
                    src={item.dataUrl}
                    alt={`Folha de agenda: ${item.descriptor.title}`}
                    className="w-full h-auto block"
                  />
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute inset-0 bg-black/25 flex items-center justify-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white text-[#111827] text-xs font-medium shadow-sm">
                      <Maximize2 className="w-3.5 h-3.5" />
                      Ampliar
                    </span>
                  </span>
                </button>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111827] truncate">
                      {item.descriptor.title}
                    </div>
                    <div className="text-[11px] text-[#6B7280] truncate tabular-nums">
                      {item.descriptor.filename}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerDownload(item.dataUrl, item.descriptor.filename)}
                    className="h-8 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] bg-[#EEF3F8] hover:bg-[#DCE7F3] rounded-md whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PNG</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox modal */}
      {lightbox && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.descriptor.title}
        >
          <div
            className="bg-white rounded-lg max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-[#E2E5EA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-[#E5E7EB]">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#111827] truncate">
                  {lightbox.descriptor.title}
                </h3>
                <p className="text-xs text-[#6B7280] truncate">{lightbox.descriptor.filename}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => triggerDownload(lightbox.dataUrl, lightbox.descriptor.filename)}
                  className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162D4B]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  aria-label="Fechar visualização"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-md text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-[#E8EBEF] p-4 flex justify-center">
              <img
                src={lightbox.dataUrl}
                alt={lightbox.descriptor.title}
                className="max-h-[78vh] w-auto object-contain bg-white shadow-sm rounded-[3px]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Hidden A4 print container — one sheet per page */}
      <div className="print-only hidden" aria-hidden="true">
        {rendered.map((item) => (
          <div key={`print-${item.descriptor.id}`} className="print-sheet">
            <img src={item.dataUrl} alt="" />
          </div>
        ))}
      </div>
    </>
  );
}
