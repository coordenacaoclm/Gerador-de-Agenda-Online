import {
  SHEET_DIMENSIONS,
  THEMES,
  type AgendaSettings,
  type HeaderFontStyle,
  type PaperPattern,
  type SheetFormat,
  type SheetMode,
  type ThemeId,
} from '../types/agenda';

interface AppearancePanelProps {
  settings: AgendaSettings;
  onChange: (patch: Partial<AgendaSettings>) => void;
}

const THEME_LIST: ThemeId[] = ['navy', 'forest', 'burgundy', 'mono'];

const PATTERNS: { id: PaperPattern; label: string; hint: string }[] = [
  { id: 'lined', label: 'Pautado', hint: 'Linhas de caderno alinhadas ao texto' },
  { id: 'grid', label: 'Quadriculado', hint: 'Grade suave para leitura organizada' },
  { id: 'plain', label: 'Liso', hint: 'Fundo branco limpo sem linhas' },
];

const SHEET_MODES: { id: SheetMode; label: string; hint: string }[] = [
  {
    id: 'combined',
    label: '1 folha por dia (Classe + Casa)',
    hint: 'Gera até 5 imagens com os dois blocos na mesma folha.',
  },
  {
    id: 'separate',
    label: 'Folhas separadas (Classe / Casa)',
    hint: 'Gera 1 imagem exclusiva para Classe e 1 para Casa por dia.',
  },
];

const HEADER_FONTS: { id: HeaderFontStyle; label: string; sample: string }[] = [
  { id: 'sans', label: 'Moderna', sample: 'Sem serifa · limpa e direta' },
  { id: 'serif', label: 'Clássica', sample: 'Editorial · estilo caderno' },
];

export function AppearancePanel({ settings, onChange }: AppearancePanelProps) {
  return (
    <div className="space-y-7">
      {/* Modo de geração das folhas */}
      <section>
        <h3 className="text-sm font-semibold text-[#111827] mb-1">Organização das imagens</h3>
        <p className="text-xs text-[#6B7280] mb-3">
          Escolha se cada dia gera uma folha única ou arquivos separados por campo.
        </p>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {SHEET_MODES.map((mode) => {
            const active = settings.sheetMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChange({ sheetMode: mode.id })}
                className={`text-left p-3.5 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A5F] ${
                  active
                    ? 'bg-[#EEF3F8] border-[#1E3A5F] text-[#111827]'
                    : 'bg-white border-[#E2E5EA] text-[#374151] hover:border-[#94A3B8]'
                }`}
              >
                <div className="text-sm font-semibold">{mode.label}</div>
                <div className="text-xs text-[#6B7280] mt-0.5 leading-relaxed">{mode.hint}</div>
              </button>
            );
          })}
        </div>
      </section>

      <hr className="border-[#E5E7EB]" />

      {/* Paleta de cores */}
      <section>
        <h3 className="text-sm font-semibold text-[#111827] mb-1">Paleta de cores</h3>
        <p className="text-xs text-[#6B7280] mb-3">
          Tons pensados para boa leitura no celular e impressão nítida.
        </p>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {THEME_LIST.map((id) => {
            const palette = THEMES[id];
            const active = settings.theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ theme: id })}
                className={`flex items-start gap-3 text-left p-3 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A5F] ${
                  active
                    ? 'bg-[#F8FAFC] border-[#1E3A5F]'
                    : 'bg-white border-[#E2E5EA] hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex flex-col w-8 h-8 rounded overflow-hidden border border-black/10 shrink-0 mt-0.5">
                  <span className="flex-1" style={{ backgroundColor: palette.primary }} />
                  <span className="h-2.5" style={{ backgroundColor: palette.tint }} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#111827]">{palette.name}</div>
                  <div className="text-xs text-[#6B7280] leading-snug">{palette.description}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <hr className="border-[#E5E7EB]" />

      {/* Formato e tamanho */}
      <section className="grid sm:grid-cols-2 gap-6">
        <div>
          <h3 className="text-sm font-semibold text-[#111827] mb-2.5">Formato do arquivo</h3>
          <div className="space-y-2">
            {(['a4', 'whatsapp'] as SheetFormat[]).map((fmt) => {
              const info = SHEET_DIMENSIONS[fmt];
              const active = settings.format === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => onChange({ format: fmt })}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A5F] ${
                    active
                      ? 'bg-[#EEF3F8] border-[#1E3A5F]'
                      : 'bg-white border-[#E2E5EA] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#111827]">{info.label}</div>
                  <div className="text-xs text-[#6B7280] tabular-nums">{info.ratioLabel}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#111827] mb-2.5">Fundo do papel</h3>
          <div className="space-y-2">
            {PATTERNS.map((p) => {
              const active = settings.pattern === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChange({ pattern: p.id })}
                  className={`w-full text-left px-3.5 py-2 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A5F] ${
                    active
                      ? 'bg-[#EEF3F8] border-[#1E3A5F]'
                      : 'bg-white border-[#E2E5EA] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#111827]">{p.label}</div>
                  <div className="text-xs text-[#6B7280]">{p.hint}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <hr className="border-[#E5E7EB]" />

      {/* Tipografia do cabeçalho */}
      <section>
        <h3 className="text-sm font-semibold text-[#111827] mb-2.5">Estilo do título</h3>
        <div className="grid grid-cols-2 gap-2.5">
          {HEADER_FONTS.map((f) => {
            const active = settings.headerFont === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onChange({ headerFont: f.id })}
                className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A5F] ${
                  active
                    ? 'bg-[#EEF3F8] border-[#1E3A5F]'
                    : 'bg-white border-[#E2E5EA] hover:border-[#94A3B8]'
                }`}
              >
                <div
                  className={`text-base font-semibold text-[#111827] ${
                    f.id === 'serif' ? 'font-serif' : ''
                  }`}
                >
                  {f.label}
                </div>
                <div className="text-xs text-[#6B7280]">{f.sample}</div>
              </button>
            );
          })}
        </div>
      </section>

      <hr className="border-[#E5E7EB]" />

      {/* Opções da folha */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[#111827]">Detalhes da folha</h3>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showSignature}
            onChange={(e) => onChange({ showSignature: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] text-[#1E3A5F] focus:ring-[#1E3A5F]"
          />
          <div>
            <div className="text-sm font-medium text-[#111827]">
              Linha para nome do estudante e visto do responsável
            </div>
            <div className="text-xs text-[#6B7280]">
              Adiciona duas linhas de assinatura no rodapé de cada folha.
            </div>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showAutoBullets}
            onChange={(e) => onChange({ showAutoBullets: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] text-[#1E3A5F] focus:ring-[#1E3A5F]"
          />
          <div>
            <div className="text-sm font-medium text-[#111827]">Marcadores automáticos por linha</div>
            <div className="text-xs text-[#6B7280]">
              Cada linha digitada em Classe ou Casa recebe um ponto marcador na imagem.
            </div>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.includeEmptySheets}
            onChange={(e) => onChange({ includeEmptySheets: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] text-[#1E3A5F] focus:ring-[#1E3A5F]"
          />
          <div>
            <div className="text-sm font-medium text-[#111827]">Incluir folhas em branco</div>
            <div className="text-xs text-[#6B7280]">
              Útil para imprimir folhas pautadas com cabeçalho e preencher à mão.
            </div>
          </div>
        </label>
      </section>
    </div>
  );
}
