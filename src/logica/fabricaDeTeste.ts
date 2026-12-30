import type { DataISO, Exercicio, ExercicioId, ItemTreino, Serie } from '../dominio/tipos.ts';

/* Peças mínimas para os testes. O app não importa este arquivo. */

export function criarExercicio(parcial: Partial<Exercicio> = {}): Exercicio {
  return {
    id: 'supino-reto',
    nome: 'Supino reto com barra',
    nomeCurto: 'Supino reto',
    outrosNomes: [],
    tipoCarga: 'barra',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: { min: 120, max: 180, padrao: 150 },
    equipamentos: ['barra-reta', 'anilhas', 'banco-supino'],
    musculos: { primarios: ['peitoral'], secundarios: ['triceps', 'deltoide-anterior'] },
    ajuste: [],
    passos: [],
    respiracao: '',
    erros: [
      { erro: '', correcao: '' },
      { erro: '', correcao: '' },
      { erro: '', correcao: '' },
    ],
    dica: '',
    comoAnotarCarga: '',
    ...parcial,
  };
}

let contador = 0;

export function criarSerie(parcial: Partial<Serie> = {}): Serie {
  contador += 1;
  const exercicio: ExercicioId = parcial.exercicio ?? 'supino-reto';
  return {
    id: `serie-${contador}`,
    sessao: 'sessao-1',
    data: '2026-12-21',
    exercicioPlano: exercicio,
    exercicio,
    ordem: 1,
    carga: 60,
    reps: 8,
    reserva: null,
    aquecimento: false,
    feitaEm: contador,
    ...parcial,
  };
}

/** Treino anterior a partir de pares [carga, repetições]. */
export function criarSessaoAnterior(
  data: DataISO,
  feitas: [carga: number, reps: number][],
  exercicio: ExercicioId = 'supino-reto',
): { data: DataISO; series: Serie[] } {
  return {
    data,
    series: feitas.map(([carga, reps], i) =>
      criarSerie({ exercicio, data, sessao: `s-${data}`, ordem: i + 1, carga, reps }),
    ),
  };
}

export function criarItem(
  exercicio: ExercicioId,
  series: number,
  min: number,
  max: number | null,
  unidade: 'reps' | 'segundos' = 'reps',
): ItemTreino {
  return { exercicio, series, faixa: { min, max, unidade } };
}
