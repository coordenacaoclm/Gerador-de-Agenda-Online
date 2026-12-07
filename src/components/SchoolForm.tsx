import { useRef, type ChangeEvent } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import type { SchoolInfo } from '../types/agenda';

interface SchoolFormProps {
  school: SchoolInfo;
  onChange: (patch: Partial<SchoolInfo>) => void;
}

const SHIFTS = ['', 'Manhã', 'Tarde', 'Integral', 'Noite'];

export function SchoolForm({ school, onChange }: SchoolFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ logoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-3.5">
      <div>
        <label htmlFor="school-name" className="block text-xs font-medium text-[#374151] mb-1">
          Nome da escola
        </label>
        <input
          id="school-name"
          type="text"
          value={school.schoolName}
          onChange={(e) => onChange({ schoolName: e.target.value })}
          placeholder="Ex.: Escola Municipal Monteiro Lobato"
          className="w-full h-9 px-3 text-sm bg-white border border-[#D1D5DB] rounded-md text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="school-grade" className="block text-xs font-medium text-[#374151] mb-1">
            Série / Turma
          </label>
          <input
            id="school-grade"
            type="text"
            value={school.grade}
            onChange={(e) => onChange({ grade: e.target.value })}
            placeholder="Ex.: 4º Ano B"
            className="w-full h-9 px-3 text-sm bg-white border border-[#D1D5DB] rounded-md text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
          />
        </div>

        <div>
          <label htmlFor="school-shift" className="block text-xs font-medium text-[#374151] mb-1">
            Turno
          </label>
          <select
            id="school-shift"
            value={school.shift}
            onChange={(e) => onChange({ shift: e.target.value })}
            className="w-full h-9 px-2.5 text-sm bg-white border border-[#D1D5DB] rounded-md text-[#111827] focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
          >
            {SHIFTS.map((s) => (
              <option key={s || 'none'} value={s}>
                {s || 'Opcional'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="teacher-name" className="block text-xs font-medium text-[#374151] mb-1">
          Nome do(a) professor(a)
        </label>
        <input
          id="teacher-name"
          type="text"
          value={school.teacherName}
          onChange={(e) => onChange({ teacherName: e.target.value })}
          placeholder="Ex.: Prof.ª Carla Mendes"
          className="w-full h-9 px-3 text-sm bg-white border border-[#D1D5DB] rounded-md text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
        />
      </div>

      <div>
        <span className="block text-xs font-medium text-[#374151] mb-1">
          Brasão ou logo (opcional)
        </span>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleLogoUpload}
          className="hidden"
        />
        {school.logoDataUrl ? (
          <div className="flex items-center justify-between gap-3 p-2 border border-[#E5E7EB] rounded-md bg-[#F9FAFB]">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={school.logoDataUrl}
                alt="Logo da escola"
                className="w-9 h-9 object-contain rounded bg-white border border-[#E5E7EB] p-0.5 shrink-0"
              />
              <span className="text-xs text-[#374151] truncate">Imagem carregada</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2 py-1 text-xs font-medium text-[#1E3A5F] hover:bg-[#EEF3F8] rounded"
              >
                Trocar
              </button>
              <button
                type="button"
                onClick={() => onChange({ logoDataUrl: null })}
                aria-label="Remover logo"
                className="p-1 text-[#6B7280] hover:text-[#DC2626] hover:bg-[#FEE2E2]/50 rounded"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-9 px-3 inline-flex items-center justify-center gap-2 text-xs font-medium text-[#374151] bg-[#F9FAFB] border border-dashed border-[#CBD5E1] rounded-md hover:border-[#1E3A5F] hover:text-[#1E3A5F] hover:bg-[#F3F6FA] focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Adicionar imagem do computador</span>
          </button>
        )}
      </div>
    </div>
  );
}
