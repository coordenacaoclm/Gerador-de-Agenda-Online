import type { AgendaState, WeekEntries } from '../types/agenda';
import { getMondayOfDate } from './dates';

const STORAGE_KEY = 'agenda_escolar_offline_v1';

export function createEmptyWeek(): WeekEntries {
  return {
    0: { enabled: true, classe: '', casa: '', notes: '' },
    1: { enabled: true, classe: '', casa: '', notes: '' },
    2: { enabled: true, classe: '', casa: '', notes: '' },
    3: { enabled: true, classe: '', casa: '', notes: '' },
    4: { enabled: true, classe: '', casa: '', notes: '' },
  };
}

export function createSampleWeek(): WeekEntries {
  return {
    0: {
      enabled: true,
      classe:
        'Língua Portuguesa: leitura e interpretação de texto (livro págs. 42 a 45).\nMatemática: revisão de multiplicação por dois algarismos no caderno.\nArtes: estudo de cores quentes e frias com lápis de cor.',
      casa:
        'Língua Portuguesa: responder às questões 1 a 4 da página 46.\nMatemática: folha de exercícios de multiplicação colada no caderno.',
      notes: 'Trazer tesoura sem ponta e cola para a aula de quarta-feira.',
    },
    1: {
      enabled: true,
      classe:
        'Matemática: resolução de problemas envolvendo troco e medidas.\nCiências: o ciclo da água e os estados físicos (livro págs. 28 e 29).\nEducação Física: jogos cooperativos na quadra.',
      casa:
        'Ciências: desenhar o ciclo da água no caderno e identificar cada etapa.\nLeitura diária: 15 minutos do livro paradidático.',
      notes: '',
    },
    2: {
      enabled: true,
      classe:
        'História: formação das primeiras cidades e patrimônio cultural.\nGeografia: leitura de mapas simples e pontos cardeais.\nLíngua Portuguesa: ortografia (uso de R e RR) e ditado ilustrado.',
      casa:
        'História: entrevistar um familiar sobre uma lembrança antiga do bairro.\nLíngua Portuguesa: copiar e separar as sílabas da lista no caderno.',
      notes: 'Lembrar de trazer a garrafinha de água identificada com nome.',
    },
    3: {
      enabled: true,
      classe:
        'Matemática: introdução à divisão exata com material dourado.\nLíngua Portuguesa: produção textual coletiva — bilhete e convite.\nInglês: vocabulário de materiais escolares e cores.',
      casa:
        'Matemática: livro de atividades, página 31 (exercícios A ao D).\nInglês: revisar as palavras anotadas no caderno.',
      notes: '',
    },
    4: {
      enabled: true,
      classe:
        'Ciências: experimento simples sobre evaporação e condensação.\nLíngua Portuguesa: roda de leitura e troca de livros da biblioteca.\nProjeto de Convivência: dinâmica de escuta e respeito.',
      casa:
        'Ler o livro emprestado da biblioteca durante o fim de semana.\nOrganizar o estojo e revisar a mochila para segunda-feira.',
      notes: 'Bom fim de semana! Devolver o livro da biblioteca na próxima sexta-feira.',
    },
  };
}

export function createInitialState(): AgendaState {
  const mondayIso = getMondayOfDate(new Date(), true);
  return {
    school: {
      schoolName: 'Escola Municipal Monteiro Lobato',
      grade: '4º Ano B',
      teacherName: 'Prof.ª Carla Mendes',
      shift: 'Manhã',
      logoDataUrl: null,
    },
    weekMondayIso: mondayIso,
    weeks: {
      [mondayIso]: createSampleWeek(),
    },
    settings: {
      theme: 'navy',
      pattern: 'lined',
      format: 'a4',
      sheetMode: 'combined',
      headerFont: 'sans',
      showSignature: true,
      showAutoBullets: true,
      includeEmptySheets: false,
    },
  };
}

export function loadAgendaState(): AgendaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AgendaState>;
    const fallback = createInitialState();

    const weekMondayIso =
      typeof parsed.weekMondayIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.weekMondayIso)
        ? parsed.weekMondayIso
        : fallback.weekMondayIso;

    return {
      school: { ...fallback.school, ...(parsed.school || {}) },
      weekMondayIso,
      weeks: parsed.weeks && typeof parsed.weeks === 'object' ? parsed.weeks : fallback.weeks,
      settings: { ...fallback.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return createInitialState();
  }
}

export function saveAgendaState(state: AgendaState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota exceeded silently when localStorage is full
  }
}

export function countFilledDays(week: WeekEntries | undefined): number {
  if (!week) return 0;
  return ([0, 1, 2, 3, 4] as const).filter((i) => {
    const d = week[i];
    return d?.enabled && (d.classe.trim().length > 0 || d.casa.trim().length > 0 || d.notes.trim().length > 0);
  }).length;
}
