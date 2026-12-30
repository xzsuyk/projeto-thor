import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useSyncExternalStore } from 'react';
import { consultarPreferencias, diaAlimentar, historicoDoExercicio, lerPreferencias, sessaoAberta } from '../banco/consultas.ts';
import { banco } from '../banco/db.ts';
import type { DataISO, DiaAlimentar, ExercicioId, FotoProgresso, Preferencias, RegistroPeso, Serie, Sessao } from '../dominio/tipos.ts';
import { hojeISO } from '../logica/datas.ts';
import type { SessaoAnterior } from '../logica/progressao.ts';

/*
 * Leitura do banco para as telas. Cada gancho se atualiza sozinho quando o dado muda, inclusive em outra aba.
 * `undefined` quer dizer uma coisa só: ainda está carregando. "Não existe" é `null` ou lista vazia.
 * As listas vêm da mais antiga para a mais nova, menos o histórico, que vem do treino mais recente para o mais antigo.
 */

/**
 * `useLiveQuery` continua mostrando o resultado antigo enquanto busca o novo. Trocar de dia ou de exercício
 * mostraria dado errado por um instante, então o resultado leva a chave de quem pediu.
 */
function useConsulta<T>(chave: string, buscar: () => Promise<T>): T | undefined {
  const r = useLiveQuery(async () => ({ chave, valor: await buscar() }), [chave]);
  return r?.chave === chave ? r.valor : undefined;
}

export function usePreferencias(): Preferencias | undefined {
  // Consulta observada não pode gravar. O dia de início é gravado aqui, na primeira abertura.
  useEffect(() => {
    lerPreferencias().catch((erro: unknown) => console.error('Não foi possível gravar o dia de início.', erro));
  }, []);
  return useConsulta('preferencias', consultarPreferencias);
}

/** `null` quando não há treino em andamento. */
export const useSessaoAberta = (): Sessao | null | undefined => useConsulta('aberta', async () => (await sessaoAberta()) ?? null);

/** Na ordem em que foram feitas, com o aquecimento junto. Sem treino, lista vazia. */
export const useSeriesDaSessao = (id: string | null | undefined): Serie[] | undefined =>
  useConsulta(`sessao ${id ?? ''}`, async () => (id ? banco.series.where('sessao').equals(id).sortBy('feitaEm') : []));

/** Do treino mais recente para o mais antigo. Passe o treino em andamento para ele não entrar na conta. */
export const useHistorico = (ex: ExercicioId, antesDaSessao?: string): SessaoAnterior[] | undefined =>
  useConsulta(`${ex} ${antesDaSessao ?? ''}`, () => historicoDoExercicio(ex, antesDaSessao));

export const usePesos = (): RegistroPeso[] | undefined => useConsulta('pesos', () => banco.pesos.orderBy('data').toArray());

/** O dia de alimentação. Se ainda não existe, cria a partir do cardápio. */
export function useDia(data: DataISO): DiaAlimentar | undefined {
  const dia = useConsulta(data, async () => (await banco.dias.get(data)) ?? null);
  const falta = dia === null;
  useEffect(() => {
    if (falta) diaAlimentar(data).catch((erro: unknown) => console.error('Não foi possível criar o dia.', erro));
  }, [falta, data]);
  return dia ?? undefined;
}

/** Só os dias que já existem. Serve para gráficos e para o Índice Thor, sem criar dia vazio. */
export const useDias = (): DiaAlimentar[] | undefined => useConsulta('dias', () => banco.dias.orderBy('data').toArray());

export const useSeries = (): Serie[] | undefined => useConsulta('series', () => banco.series.orderBy('feitaEm').toArray());

export const useSessoes = (): Sessao[] | undefined => useConsulta('sessoes', () => banco.sessoes.orderBy('inicio').toArray());

export const useFotos = (): FotoProgresso[] | undefined => useConsulta('fotos', () => banco.fotos.orderBy('data').toArray());

/* ------------------------------------------------------------------ *
 * Relógio
 * ------------------------------------------------------------------ */

const lerHoje = (): DataISO => hojeISO();

/** Avisa à meia-noite e quando o app volta ao primeiro plano: com a tela apagada o celular atrasa os relógios. */
function assinarHoje(avisar: () => void): () => void {
  let relogio: ReturnType<typeof setTimeout>;
  const armar = (): void => {
    clearTimeout(relogio);
    const agora = new Date();
    const amanha = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1);
    relogio = setTimeout(conferir, amanha.getTime() - agora.getTime() + 50);
  };
  const conferir = (): void => {
    avisar();
    armar();
  };
  armar();
  document.addEventListener('visibilitychange', conferir);
  window.addEventListener('focus', conferir);
  window.addEventListener('pageshow', conferir);
  return () => {
    clearTimeout(relogio);
    document.removeEventListener('visibilitychange', conferir);
    window.removeEventListener('focus', conferir);
    window.removeEventListener('pageshow', conferir);
  };
}

/** Data de hoje no aparelho. Vira sozinha à meia-noite. */
export const useHoje = (): DataISO => useSyncExternalStore(assinarHoje, lerHoje);
