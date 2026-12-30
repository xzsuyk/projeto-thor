import type { ExercicioAlternativoId, ExercicioId } from '../../dominio/ids.ts';
import type { Exercicio } from '../../dominio/tipos.ts';
import { ALTERNATIVOS_INFERIORES } from './alternativos-inferiores.ts';
import { ALTERNATIVOS_SUPERIORES } from './alternativos-superiores.ts';
import { EXERCICIOS_PLANO } from './principais.ts';

export { ALTERNATIVAS } from '../treinos.ts';

/** O tipo exige as 56 alternativas: se faltar uma, a conferência de tipos acusa. */
const ALTERNATIVOS: Record<ExercicioAlternativoId, Exercicio> = {
  ...ALTERNATIVOS_SUPERIORES,
  ...ALTERNATIVOS_INFERIORES,
};

/** Os 23 exercícios do plano e as 56 alternativas. */
export const EXERCICIOS: Record<ExercicioId, Exercicio> = { ...EXERCICIOS_PLANO, ...ALTERNATIVOS };

export const exercicioPorId = (id: ExercicioId): Exercicio => EXERCICIOS[id];
