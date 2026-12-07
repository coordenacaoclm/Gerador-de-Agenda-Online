/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eraser, RotateCcw } from 'lucide-react';
import { AppearancePanel } from './components/AppearancePanel';
import { GeneratedGallery } from './components/GeneratedGallery';
import { LiveSheetPreview } from './components/LiveSheetPreview';
import { SchoolForm } from './components/SchoolForm';
import { WeekCalendar } from './components/WeekCalendar';
import type {
  AgendaSettings,
  AgendaState,
  DayEntry,
  SchoolInfo,
  WeekEntries,
  WeekdayIndex,
} from './types/agenda';
import { buildSheetDescriptors } from './utils/canvasRenderer';
import {
  addDays,
  formatFullDate,
  formatShortDate,
  formatWeekRange,
  WEEKDAY_NAMES,
  WEEKDAY_SHORT,
} from './utils/dates';
import {
  countFilledDays,
  createEmptyWeek,
  createSampleWeek,
  loadAgendaState,
  saveAgendaState,
} from './utils/storage';

type AppTab = 'editor' | 'visual' | 'galeria';

const DAY_INDICES: WeekdayIndex[] = [0, 1, 2, 3, 4];

export default function App() {
  const [state, setState] = useState<AgendaState>(() => loadAgendaState());
  const [activeTab, setActiveTab] = useState<AppTab>('editor');
  const [activeDay, setActiveDay] = useState<WeekdayIndex>(0);
  const [confirmClear, setConfirmClear] = useState(false);

  // Persist automatically offline in localStorage
  useEffect(() => {
    saveAgendaState(state);
  }, [state]);

  const currentWeek: WeekEntries = useMemo(() => {
    return state.weeks[state.weekMondayIso] ?? createEmptyWeek();
  }, [state.weeks, state.weekMondayIso]);

  const activeEntry = currentWeek[activeDay];
  const activeDateIso = addDays(state.weekMondayIso, activeDay);

  const descriptors = useMemo(
    () => buildSheetDescriptors(state.weekMondayIso, currentWeek, state.school, state.settings),
    [state.weekMondayIso, currentWeek, state.school, state.settings]
  );

  const filledDaysCount = useMemo(() => countFilledDays(currentWeek), [currentWeek]);

  const updateSchool = (patch: Partial<SchoolInfo>) => {
    setState((prev) => ({
      ...prev,
      school: { ...prev.school, ...patch },
    }));
  };

  const updateSettings = (patch: Partial<AgendaSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const updateDayEntry = (dayIdx: WeekdayIndex, patch: Partial<DayEntry>) => {
    setState((prev) => {
      const existingWeek = prev.weeks[prev.weekMondayIso] ?? createEmptyWeek();
      return {
        ...prev,
        weeks: {
          ...prev.weeks,
          [prev.weekMondayIso]: {
            ...existingWeek,
            [dayIdx]: {
              ...existingWeek[dayIdx],
              ...patch,
            },
          },
        },
      };
    });
  };

  const selectWeek = (mondayIso: string) => {
    setConfirmClear(false);
    setState((prev) => ({
      ...prev,
      weekMondayIso: mondayIso,
      weeks: prev.weeks[mondayIso]
        ? prev.weeks
        : { ...prev.weeks, [mondayIso]: createEmptyWeek() },
    }));
  };

  const shiftWeek = (deltaWeeks: number) => {
    selectWeek(addDays(state.weekMondayIso, deltaWeeks * 7));
  };

  const handleClearWeek = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    setConfirmClear(false);
    setState((prev) => ({
      ...prev,
      weeks: {
        ...prev.weeks,
        [prev.weekMondayIso]: createEmptyWeek(),
      },
    }));
  };

  const handleFillSample = () => {
    setConfirmClear(false);
    setState((prev) => ({
      ...prev,
      weeks: {
        ...prev.weeks,
        [prev.weekMondayIso]: createSampleWeek(),
      },
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-[#111827]">
      {/* Top Bar — 3-zone contract */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-[#E2E5EA]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className="font-display font-semibold text-base tracking-tight text-[#1E3A5F] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F] rounded"
          >
            Agenda Escolar
          </button>

          <nav aria-label="Navegação principal" className="flex items-center gap-5 sm:gap-7 h-full">
            {(
              [
                { id: 'editor', label: 'Editor' },
                { id: 'visual', label: 'Visual da folha' },
                { id: 'galeria', label: 'Folhas geradas' },
              ] as { id: AppTab; label: string }[]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative h-full inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A5F] ${
                    active ? 'text-[#1E3A5F]' : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1E3A5F]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('galeria')}
              className="h-9 px-4 text-xs font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162D4B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
            >
              Gerar imagens
            </button>
          </div>
        </div>
      </header>

      {/* Main workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {activeTab === 'editor' && (
          <div className="no-print grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-5 items-start">
            {/* Left sidebar: School info + Week calendar */}
            <aside className="space-y-5">
              <section className="bg-white border border-[#E2E5EA] rounded-lg p-5">
                <h2 className="text-sm font-semibold text-[#111827] mb-3.5">Dados do cabeçalho</h2>
                <SchoolForm school={state.school} onChange={updateSchool} />
              </section>

              <section className="bg-white border border-[#E2E5EA] rounded-lg p-5">
                <div className="mb-3">
                  <h2 className="text-sm font-semibold text-[#111827]">Calendário da semana</h2>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Clique em qualquer dia para marcar de segunda a sexta.
                  </p>
                </div>
                <WeekCalendar
                  selectedMondayIso={state.weekMondayIso}
                  onSelectWeek={selectWeek}
                  savedWeeks={state.weeks}
                />
              </section>
            </aside>

            {/* Right area: Week bar + Day editor + Live canvas preview */}
            <section className="space-y-5 min-w-0">
              {/* Week header strip */}
              <div className="bg-white border border-[#E2E5EA] rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg font-semibold text-[#111827] tracking-tight truncate">
                      Semana de {formatWeekRange(state.weekMondayIso)}
                    </h1>
                  </div>
                  <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
                    {filledDaysCount} de 5 dias preenchidos · {descriptors.length}{' '}
                    {descriptors.length === 1 ? 'folha pronta' : 'folhas prontas'} · Salvo neste navegador
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <div className="inline-flex items-center border border-[#D1D5DB] rounded-md bg-white">
                    <button
                      type="button"
                      onClick={() => shiftWeek(-1)}
                      aria-label="Semana anterior"
                      className="h-8 w-8 inline-flex items-center justify-center text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] rounded-l-md"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="h-4 w-px bg-[#E5E7EB]" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => shiftWeek(1)}
                      aria-label="Próxima semana"
                      className="h-8 w-8 inline-flex items-center justify-center text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] rounded-r-md"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {filledDaysCount === 0 ? (
                    <button
                      type="button"
                      onClick={handleFillSample}
                      className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Carregar exemplo</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleClearWeek}
                      className={`h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                        confirmClear
                          ? 'text-[#DC2626] bg-[#FEF2F2] border-[#FECACA]'
                          : 'text-[#4B5563] bg-white border-[#D1D5DB] hover:bg-[#F3F4F6] hover:text-[#111827]'
                      }`}
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>{confirmClear ? 'Confirmar limpeza' : 'Limpar semana'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Editor + Live Preview split */}
              <div className="bg-white border border-[#E2E5EA] rounded-lg p-5">
                {/* Segmented Mon–Fri tabs */}
                <div
                  role="tablist"
                  aria-label="Dias da semana"
                  className="grid grid-cols-5 gap-1.5 p-1 bg-[#F1F3F6] rounded-lg mb-5"
                >
                  {DAY_INDICES.map((idx) => {
                    const iso = addDays(state.weekMondayIso, idx);
                    const entry = currentWeek[idx];
                    const isSelected = activeDay === idx;
                    const hasContent =
                      entry.classe.trim().length > 0 || entry.casa.trim().length > 0;

                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveDay(idx)}
                        className={`px-2 py-2 rounded-md text-center transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A5F] ${
                          isSelected
                            ? 'bg-white text-[#1E3A5F] shadow-xs font-semibold'
                            : entry.enabled
                            ? 'text-[#4B5563] hover:text-[#111827] hover:bg-white/60'
                            : 'text-[#9CA3AF] line-through hover:bg-white/40'
                        }`}
                      >
                        <div className="text-xs sm:text-sm leading-tight whitespace-nowrap">
                          {WEEKDAY_SHORT[idx]}
                        </div>
                        <div className="text-[11px] tabular-nums opacity-80 mt-0.5 whitespace-nowrap">
                          {formatShortDate(iso)}
                          {hasContent && entry.enabled ? ' · ok' : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
                  {/* Text fields for selected day */}
                  <div className="space-y-4 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
                      <div>
                        <h2 className="text-base font-semibold text-[#111827]">
                          {WEEKDAY_NAMES[activeDay]}
                        </h2>
                        <p className="text-xs text-[#6B7280] tabular-nums">
                          {formatFullDate(activeDateIso)}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="inline-flex items-center gap-1 p-0.5 bg-[#F1F3F6] rounded-md text-xs">
                          <button
                            type="button"
                            onClick={() => updateSettings({ sheetMode: 'combined' })}
                            className={`px-2.5 py-1 rounded font-medium whitespace-nowrap transition-colors ${
                              state.settings.sheetMode === 'combined'
                                ? 'bg-white text-[#111827] shadow-xs'
                                : 'text-[#4B5563] hover:text-[#111827]'
                            }`}
                          >
                            1 folha/dia
                          </button>
                          <button
                            type="button"
                            onClick={() => updateSettings({ sheetMode: 'separate' })}
                            className={`px-2.5 py-1 rounded font-medium whitespace-nowrap transition-colors ${
                              state.settings.sheetMode === 'separate'
                                ? 'bg-white text-[#111827] shadow-xs'
                                : 'text-[#4B5563] hover:text-[#111827]'
                            }`}
                          >
                            Classe / Casa separados
                          </button>
                        </div>

                        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#374151] cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={activeEntry.enabled}
                            onChange={(e) =>
                              updateDayEntry(activeDay, { enabled: e.target.checked })
                            }
                            className="h-4 w-4 rounded border-[#CBD5E1] text-[#1E3A5F] focus:ring-[#1E3A5F]"
                          />
                          <span>Incluir dia</span>
                        </label>
                      </div>
                    </div>

                    {!activeEntry.enabled && (
                      <div className="text-xs text-[#4B5563] bg-[#F3F4F6] border border-[#E5E7EB] rounded-md px-3.5 py-2.5">
                        Este dia está desmarcado (ex.: feriado ou recesso) e não será incluído ao gerar as imagens.
                      </div>
                    )}

                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="field-classe"
                          className="text-sm font-semibold text-[#111827]"
                        >
                          Atividades de Classe
                        </label>
                        <span className="text-xs text-[#6B7280]">
                          Conteúdo trabalhado em sala
                        </span>
                      </div>
                      <textarea
                        id="field-classe"
                        rows={6}
                        disabled={!activeEntry.enabled}
                        value={activeEntry.classe}
                        onChange={(e) => updateDayEntry(activeDay, { classe: e.target.value })}
                        placeholder={
                          'Digite uma atividade por linha. Exemplo:\nLíngua Portuguesa: leitura e interpretação (págs. 42 a 45).\nMatemática: revisão de multiplicação no caderno.'
                        }
                        className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-white border border-[#D1D5DB] rounded-md text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 disabled:bg-[#F9FAFB] disabled:text-[#9CA3AF]"
                      />
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="field-casa"
                          className="text-sm font-semibold text-[#111827]"
                        >
                          Atividades de Casa
                        </label>
                        <span className="text-xs text-[#6B7280]">
                          Tarefas e estudos para casa
                        </span>
                      </div>
                      <textarea
                        id="field-casa"
                        rows={6}
                        disabled={!activeEntry.enabled}
                        value={activeEntry.casa}
                        onChange={(e) => updateDayEntry(activeDay, { casa: e.target.value })}
                        placeholder={
                          'Digite uma tarefa por linha. Exemplo:\nLíngua Portuguesa: responder às questões 1 a 4 da página 46.\nMatemática: folha de exercícios colada no caderno.'
                        }
                        className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-white border border-[#D1D5DB] rounded-md text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 disabled:bg-[#F9FAFB] disabled:text-[#9CA3AF]"
                      />
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="field-notes"
                          className="text-sm font-medium text-[#374151]"
                        >
                          Recados e observações (opcional)
                        </label>
                        <span className="text-xs text-[#6B7280]">Aparece no rodapé da folha</span>
                      </div>
                      <textarea
                        id="field-notes"
                        rows={2}
                        disabled={!activeEntry.enabled}
                        value={activeEntry.notes}
                        onChange={(e) => updateDayEntry(activeDay, { notes: e.target.value })}
                        placeholder="Ex.: Trazer livro de Ciências e assinar o bilhete."
                        className="w-full px-3.5 py-2 text-sm leading-relaxed bg-white border border-[#D1D5DB] rounded-md text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 disabled:bg-[#F9FAFB] disabled:text-[#9CA3AF]"
                      />
                    </div>

                    <div className="pt-2 flex items-center justify-between gap-3 border-t border-[#E5E7EB]">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={activeDay === 0}
                          onClick={() => setActiveDay((d) => Math.max(0, d - 1) as WeekdayIndex)}
                          className="h-8 px-3 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          Dia anterior
                        </button>
                        <button
                          type="button"
                          disabled={activeDay === 4}
                          onClick={() => setActiveDay((d) => Math.min(4, d + 1) as WeekdayIndex)}
                          className="h-8 px-3 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          Próximo dia
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab('galeria')}
                        className="h-8 px-4 text-xs font-semibold text-white bg-[#1E3A5F] rounded-md hover:bg-[#162D4B] whitespace-nowrap"
                      >
                        Ver todas as folhas ({descriptors.length})
                      </button>
                    </div>
                  </div>

                  {/* Live sheet preview */}
                  <div className="xl:sticky xl:top-20">
                    <LiveSheetPreview
                      dayIndex={activeDay}
                      entry={activeEntry}
                      school={state.school}
                      mondayIso={state.weekMondayIso}
                      settings={state.settings}
                      compact
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'visual' && (
          <div className="no-print grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_440px] gap-6 items-start">
            <div className="bg-white border border-[#E2E5EA] rounded-lg p-6">
              <div className="mb-5">
                <h2 className="text-lg font-semibold text-[#111827] tracking-tight">
                  Visual da folha
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  As alterações são aplicadas automaticamente a todas as imagens geradas.
                </p>
              </div>
              <AppearancePanel settings={state.settings} onChange={updateSettings} />
            </div>

            <div className="bg-white border border-[#E2E5EA] rounded-lg p-5 lg:sticky lg:top-20">
              <LiveSheetPreview
                dayIndex={activeDay}
                entry={activeEntry}
                school={state.school}
                mondayIso={state.weekMondayIso}
                settings={state.settings}
              />
            </div>
          </div>
        )}

        {activeTab === 'galeria' && (
          <GeneratedGallery
            descriptors={descriptors}
            school={state.school}
            mondayIso={state.weekMondayIso}
            settings={state.settings}
            fullState={state}
            onGoToEditor={() => setActiveTab('editor')}
            onIncludeEmptyToggle={() => updateSettings({ includeEmptySheets: true })}
          />
        )}
      </main>
    </div>
  );
}
