import type { Alternativas, ExercicioId, ItemTreino, Treino, TreinoId } from '../dominio/tipos.ts';

const reps = (exercicio: ExercicioId, series: number, min: number, max: number | null, porLado = false): ItemTreino => ({
  exercicio,
  series,
  faixa: { min, max, unidade: 'reps', ...(porLado ? { porLado } : {}) },
});

export const TREINOS: Treino[] = [
  {
    id: 'superior-a',
    nome: 'Superior A',
    diaSemana: 1,
    foco: 'Peito, costas, ombro e bíceps',
    itens: [
      reps('supino-reto', 4, 6, 8),
      {
        ...reps('crucifixo-maquina', 3, 10, 15),
        opcoes: [
          {
            exercicio: 'crossover',
            rotulo: 'Fazer na polia',
            quando: 'O plano aceita os dois: máquina ou polia. Use o que estiver livre e fique no mesmo por algumas semanas.',
          },
        ],
      },
      reps('remada-curvada', 4, 6, 8),
      reps('puxada-aberta', 3, 8, 12),
      reps('desenvolvimento-halteres', 3, 8, 10),
      reps('elevacao-lateral', 4, 12, 15),
      reps('rosca-direta', 3, 8, 12),
    ],
  },
  {
    id: 'inferior-a',
    nome: 'Inferior A',
    diaSemana: 2,
    foco: 'Quadríceps, posterior e panturrilha',
    itens: [
      reps('agachamento', 4, 6, 8),
      reps('stiff', 3, 8, 10),
      reps('leg-press', 3, 10, 12),
      reps('panturrilha-em-pe', 4, 10, 15),
      { exercicio: 'prancha', series: 3, faixa: { min: 30, max: 60, unidade: 'segundos' } },
    ],
  },
  {
    id: 'superior-b',
    nome: 'Superior B',
    diaSemana: 4,
    foco: 'Peito inclinado, costas, ombro e braços',
    itens: [
      reps('supino-inclinado-halteres', 4, 8, 10),
      {
        ...reps('barra-fixa', 4, 5, null),
        opcoes: [
          {
            exercicio: 'graviton',
            rotulo: 'Usar o graviton',
            quando: 'Se você não fizer 5 repetições na barra, use o graviton até conseguir.',
            seMenosDe: 5,
          },
        ],
      },
      reps('remada-baixa', 3, 8, 12),
      reps('elevacao-lateral', 4, 12, 20),
      reps('crucifixo-inverso', 3, 12, 15),
      reps('encolhimento', 3, 10, 12),
      reps('triceps-corda', 3, 10, 12),
      reps('rosca-martelo', 3, 8, 12),
    ],
  },
  {
    id: 'inferior-b',
    nome: 'Inferior B',
    diaSemana: 5,
    foco: 'Terra, glúteo, posterior e abdômen',
    itens: [
      reps('levantamento-terra', 3, 5, 5),
      reps('bulgaro', 3, 8, 10, true),
      reps('mesa-flexora', 3, 10, 12),
      reps('panturrilha-em-pe', 4, 10, 15),
      reps('abdominal-polia', 3, 10, 15),
    ],
  },
];

/** As quatro regras que valem para todos os treinos. */
export const REGRAS: { id: 'aquecimento' | 'descanso' | 'esforco' | 'carga'; titulo: string; texto: string }[] = [
  { id: 'aquecimento', titulo: 'Aquecimento', texto: 'Faça 2 ou 3 séries leves antes do primeiro exercício pesado.' },
  { id: 'descanso', titulo: 'Descanso', texto: 'De 2 a 3 minutos nos pesados. De 60 a 90 segundos nos isolados.' },
  { id: 'esforco', titulo: 'Esforço', texto: 'Pare 1 ou 2 repetições antes da falha.' },
  { id: 'carga', titulo: 'Carga', texto: 'Fez o máximo de repetições em todas as séries? Suba o peso no próximo treino.' },
];

export const treinoPorId = (id: TreinoId): Treino => TREINOS.find((t) => t.id === id)!;

/** Alternativas de cada exercício do plano: sempre pelo menos uma máquina, um halter e uma polia. */
export const ALTERNATIVAS: Partial<Record<ExercicioId, Alternativas>> = {
  'supino-reto': { maquina: ['supino-maquina'], halter: ['supino-reto-halteres'], polia: ['crossover'] },
  'crucifixo-maquina': { maquina: ['supino-maquina'], halter: ['crucifixo-halteres'], polia: ['crossover'] },
  'remada-curvada': { maquina: ['remada-maquina'], halter: ['remada-unilateral'], polia: ['remada-baixa'] },
  'desenvolvimento-halteres': { maquina: ['desenvolvimento-maquina'], halter: ['desenvolvimento-em-pe'], polia: ['desenvolvimento-polia'] },
  'puxada-aberta': { maquina: ['puxada-articulada', 'graviton'], halter: ['pullover-halter'], polia: ['pulldown-braco-reto'] },
  'elevacao-lateral': { maquina: ['elevacao-lateral-maquina'], halter: ['elevacao-lateral-sentado'], polia: ['elevacao-lateral-polia'] },
  'rosca-direta': { maquina: ['rosca-scott-maquina'], halter: ['rosca-halteres'], polia: ['rosca-polia'] },
  agachamento: { maquina: ['agachamento-smith', 'hack'], halter: ['agachamento-goblet'], polia: ['agachamento-polia'] },
  stiff: { maquina: ['banco-romano'], halter: ['stiff-halteres'], polia: ['pull-through'] },
  'leg-press': { maquina: ['hack', 'cadeira-extensora'], halter: ['afundo-halteres', 'agachamento-goblet'], polia: ['agachamento-polia'] },
  'panturrilha-em-pe': {
    maquina: ['panturrilha-maquina-em-pe', 'panturrilha-sentado', 'panturrilha-leg-press'],
    halter: ['panturrilha-unilateral'],
    polia: ['panturrilha-polia'],
  },
  prancha: { maquina: ['abdominal-maquina'], halter: ['dead-bug-halter'], polia: ['pallof'] },
  'supino-inclinado-halteres': { maquina: ['supino-inclinado-smith'], halter: ['supino-reto-halteres'], polia: ['crossover-baixo'] },
  'barra-fixa': { maquina: ['graviton'], halter: ['remada-unilateral', 'pullover-halter'], polia: ['puxada-aberta'] },
  'remada-baixa': { maquina: ['remada-maquina'], halter: ['remada-unilateral'], polia: ['remada-unilateral-polia'] },
  'crucifixo-inverso': { maquina: ['voador-invertido'], halter: ['crucifixo-inverso-apoiado'], polia: ['face-pull'] },
  encolhimento: { maquina: ['encolhimento-smith'], halter: ['encolhimento-halteres'], polia: ['encolhimento-polia'] },
  'triceps-corda': { maquina: ['triceps-maquina'], halter: ['triceps-frances-halter'], polia: ['triceps-barra-polia'] },
  'rosca-martelo': { maquina: ['rosca-scott-maquina'], halter: ['rosca-halteres'], polia: ['rosca-martelo-corda'] },
  'levantamento-terra': { maquina: ['banco-romano'], halter: ['terra-halteres'], polia: ['pull-through'] },
  bulgaro: { maquina: ['bulgaro-smith'], halter: ['afundo-halteres'], polia: ['afundo-polia'] },
  'mesa-flexora': { maquina: ['cadeira-flexora'], halter: ['flexao-pernas-halter'], polia: ['flexao-perna-polia'] },
  'abdominal-polia': { maquina: ['abdominal-maquina'], halter: ['abdominal-halter'], polia: ['pallof'] },
};
