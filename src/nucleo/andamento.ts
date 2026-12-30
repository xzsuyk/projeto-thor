/** Onde a pessoa está no treino aberto: exercício na tela, trocas só de hoje e aquecimento pulado. Sobrevive a recarregar o app. */
import { create } from 'zustand';
import type { ExercicioId } from '../dominio/ids.ts';

interface Dados {
  sessao: string | null;
  /** Posição no treino. null = o primeiro que ainda não terminou. */
  item: number | null;
  /** Exercício do plano → o que a pessoa faz no lugar, só neste treino. */
  trocas: Partial<Record<ExercicioId, ExercicioId>>;
  semAquecer: boolean;
}
const CHAVE = 'thor.andamento';
const VAZIO: Dados = { sessao: null, item: null, trocas: {}, semAquecer: false };
const ler = (): Dados => {
  try {
    return { ...VAZIO, ...(JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Partial<Dados>) };
  } catch {
    return VAZIO;
  }
};
const useGuardado = create<Dados>(ler);
useGuardado.subscribe((d) => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(d));
  } catch {
    /* armazenamento cheio: segue só na memória */
  }
});

const doTreino = (d: Dados, sessao: string): Dados => (d.sessao === sessao ? d : { ...VAZIO, sessao });
/** Situação deste treino. A de outro treino não vale. */
export const useAndamento = (sessao: string): Dados => {
  const d = useGuardado();
  return d.sessao === sessao ? d : { ...VAZIO, sessao };
};
export const mudarAndamento = (sessao: string, m: Partial<Omit<Dados, 'sessao'>>): void => useGuardado.setState((d) => ({ ...doTreino(d, sessao), ...m }));
