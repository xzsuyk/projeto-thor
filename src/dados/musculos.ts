import type { GrupoMuscular, Musculo, MusculoId } from '../dominio/tipos.ts';

const lista: [MusculoId, string, GrupoMuscular][] = [
  ['peitoral-superior', 'Peitoral superior', 'peito'],
  ['peitoral', 'Peitoral maior', 'peito'],
  ['deltoide-anterior', 'Ombro da frente', 'ombros'],
  ['deltoide-lateral', 'Ombro lateral', 'ombros'],
  ['deltoide-posterior', 'Ombro de trás', 'ombros'],
  ['trapezio-superior', 'Trapézio superior', 'costas'],
  ['trapezio-medio', 'Trapézio médio e romboides', 'costas'],
  ['trapezio-inferior', 'Trapézio inferior', 'costas'],
  ['dorsal', 'Grande dorsal', 'costas'],
  ['redondo', 'Redondo maior', 'costas'],
  ['biceps', 'Bíceps', 'biceps'],
  ['braquial', 'Braquial', 'biceps'],
  ['triceps', 'Tríceps', 'triceps'],
  ['antebraco', 'Antebraço', 'antebraco'],
  ['abdomen', 'Abdômen', 'core'],
  ['obliquos', 'Oblíquos', 'core'],
  ['serratil', 'Serrátil', 'core'],
  ['lombar', 'Lombar (eretores)', 'core'],
  ['gluteo', 'Glúteo máximo', 'gluteos'],
  ['gluteo-medio', 'Glúteo médio', 'gluteos'],
  ['quadriceps', 'Quadríceps', 'quadriceps'],
  ['adutores', 'Adutores', 'quadriceps'],
  ['posterior-coxa', 'Posterior de coxa', 'posteriores'],
  ['panturrilha', 'Panturrilha (gastrocnêmio)', 'panturrilhas'],
  ['soleo', 'Sóleo', 'panturrilhas'],
  ['tibial', 'Tibial anterior', 'panturrilhas'],
  ['pescoco', 'Pescoço', 'costas'],
];

export const MUSCULOS = Object.fromEntries(lista.map(([id, nome, grupo]) => [id, { id, nome, grupo }])) as Record<MusculoId, Musculo>;

export const NOME_GRUPO: Record<GrupoMuscular, string> = {
  peito: 'Peito',
  costas: 'Costas',
  ombros: 'Ombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebraco: 'Antebraço',
  core: 'Abdômen e lombar',
  gluteos: 'Glúteos',
  quadriceps: 'Quadríceps',
  posteriores: 'Posteriores de coxa',
  panturrilhas: 'Panturrilhas',
};
