/** Liga o plano de treino às escolhas da pessoa: trocas, dia da semana, músculos do treino. */
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { TREINOS } from '../dados/treinos.ts';
import type { ChaveSeries, DataISO, Exercicio, ExercicioId, ItemTreino, MusculoId, Preferencias, Serie, Sessao, Treino, TreinoId } from '../dominio/tipos.ts';
import { diaSemana, diasEntre, formatarData, inicioSemana, somarDias } from '../logica/datas.ts';
import { emLista, formatarKg, formatarNumero } from '../logica/texto.ts';

type Trocas = Preferencias['trocas'];
type SeriesEscolhidas = Preferencias['series'];

export const chaveSeries = (treino: TreinoId, item: ItemTreino): ChaveSeries => `${treino}/${item.exercicio}`;

const SEM_ESCOLHA: SeriesEscolhidas = {};
const planos = new WeakMap<SeriesEscolhidas, Treino[]>();
/** Os treinos com o número de séries que a pessoa escolheu. A mesma escolha devolve sempre os mesmos objetos. */
export function planoCom(series: SeriesEscolhidas): Treino[] {
  let plano = planos.get(series);
  if (!plano) {
    plano = TREINOS.map((t) => ({ ...t, itens: t.itens.map((i) => ({ ...i, series: series[chaveSeries(t.id, i)] ?? i.series })) }));
    planos.set(series, plano);
  }
  return plano;
}
export const treinoCom = (id: TreinoId, series: SeriesEscolhidas): Treino => planoCom(series).find((t) => t.id === id)!;

/** Exercício que a pessoa faz neste item, contando a troca permanente. */
export const exercicioDoItem = (item: ItemTreino, trocas: Trocas): Exercicio => EXERCICIOS[trocas[item.exercicio] ?? item.exercicio];

/** Item do plano a que um exercício pertence (o próprio, ou o que ele substitui). */
export function acharNoPlano(id: ExercicioId, trocas: Trocas, series: SeriesEscolhidas = SEM_ESCOLHA): { treino: Treino; item: ItemTreino }[] {
  return planoCom(series).flatMap((treino) => treino.itens.filter((item) => item.exercicio === id || trocas[item.exercicio] === id).map((item) => ({ treino, item })));
}

export const treinoDoDia = (data: DataISO): Treino | undefined => TREINOS.find((t) => t.diaSemana === diaSemana(data));

/** Próximo treino depois de `data` (sem contar o próprio dia). */
export function proximoTreino(data: DataISO): { treino: Treino; data: DataISO } {
  for (let i = 1; i <= 7; i++) {
    const d = somarDias(data, i);
    const treino = treinoDoDia(d);
    if (treino) return { treino, data: d };
  }
  return { treino: TREINOS[0], data: somarDias(data, 7) };
}

/** `antes`: dia que passou antes de a pessoa começar a usar o plano. Não conta como falta. */
export type EstadoDia = 'feito' | 'hoje' | 'perdido' | 'antes' | 'futuro' | 'descanso';
export interface DiaDaSemana {
  data: DataISO;
  treino?: Treino;
  /** Sessão concluída do treino deste dia, mesmo que feita em outro dia da semana. */
  sessao?: Sessao;
  estado: EstadoDia;
}

/** Segunda a domingo. Treino feito em outro dia da mesma semana também conta para o dia dele. */
export function semanaDe(hoje: DataISO, sessoes: Sessao[], desde: DataISO = ''): DiaDaSemana[] {
  const inicio = inicioSemana(hoje);
  const feitas = sessoes.filter((s) => s.fim !== null && inicioSemana(s.data) === inicio);
  return Array.from({ length: 7 }, (_, i) => {
    const data = somarDias(inicio, i);
    const treino = treinoDoDia(data);
    const sessao = treino && feitas.filter((s) => s.treino === treino.id).at(-1);
    const passou = diasEntre(data, hoje);
    const estado: EstadoDia = sessao ? 'feito' : !treino ? 'descanso' : passou === 0 ? 'hoje' : passou > 0 ? (data < desde ? 'antes' : 'perdido') : 'futuro';
    return { data, treino, sessao, estado };
  });
}

/** Primeiro treino da semana que ficou para trás, para fazer em dia de descanso. */
export const treinoAtrasado = (hoje: DataISO, sessoes: Sessao[], desde?: DataISO): Treino | undefined => semanaDe(hoje, sessoes, desde).find((d) => d.estado === 'perdido')?.treino;

/** Músculos do treino: primários de qualquer exercício em vermelho, o resto em laranja. */
export function musculosDoTreino(treino: Treino, trocas: Trocas): { primarios: MusculoId[]; secundarios: MusculoId[] } {
  const p = new Set<MusculoId>();
  const s = new Set<MusculoId>();
  for (const item of treino.itens) {
    const { musculos } = exercicioDoItem(item, trocas);
    musculos.primarios.forEach((m) => p.add(m));
    musculos.secundarios.forEach((m) => s.add(m));
  }
  return { primarios: [...p], secundarios: [...s].filter((m) => !p.has(m)) };
}

/** Ex.: 4 séries de 6 a 8 repetições */
export function descreverSeries({ exercicio, series, faixa }: ItemTreino, curto = false): string {
  const un = faixa.unidade === 'segundos' ? (curto ? ' s' : ' segundos') : curto ? '' : ' repetições';
  // O búlgaro e as trocas dele são de perna. As outras podem ser de braço.
  const lado = faixa.porLado ? (exercicio === 'bulgaro' ? ' por perna' : ' por lado') : '';
  const quantas = `${series} ${series === 1 ? 'série' : 'séries'}`;
  if (faixa.max === null) return curto ? `${series} × perto da falha` : `${quantas} até perto da falha`;
  const igual = faixa.min === faixa.max;
  return curto ? `${series} × ${igual ? faixa.min : `${faixa.min}–${faixa.max}`}${un}${lado}` : `${quantas} de ${igual ? faixa.min : `${faixa.min} a ${faixa.max}`}${un}${lado}`;
}

/** "hoje", "ontem", "há 5 dias", "em 02/12" */
export function quando(data: DataISO, hoje: DataISO): string {
  const dias = diasEntre(data, hoje);
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'ontem';
  return dias > 1 && dias <= 13 ? `há ${dias} dias` : `em ${formatarData(data, 'dia-mes')}`;
}

type Feita = Pick<Serie, 'carga' | 'reps'>;
/** Uma série em pouco espaço. Ex.: 57,5 × 8, 45 s, 6, +5 × 6 */
export function serieCurta(ex: Exercicio, s: Feita): string {
  const reps = ex.medida === 'segundos' ? `${s.reps} s` : `${s.reps}`;
  if (s.carga === 0) return ex.tipoCarga === 'peso-corporal' ? reps : `0 × ${reps}`;
  return `${ex.tipoCarga === 'peso-corporal' ? '+' : ''}${formatarNumero(s.carga)} × ${reps}`;
}
/** Séries de um dia, juntando as vizinhas de mesma carga. Ex.: 40 kg × 8, 8 e 7 */
export function descreverFeitas(ex: Exercicio, series: readonly Feita[]): string {
  const grupos: { carga: number; reps: number[] }[] = [];
  for (const s of series) {
    const g = grupos.at(-1);
    if (g?.carga === s.carga) g.reps.push(s.reps);
    else grupos.push({ carga: s.carga, reps: [s.reps] });
  }
  const tempo = ex.medida === 'segundos';
  const mais = ex.tipoCarga === 'peso-corporal' ? '+' : '';
  return grupos.map((g) => (g.carga > 0 ? `${mais}${formatarKg(g.carga)} × ${emLista(g.reps)}${tempo ? ' s' : ''}` : `${emLista(g.reps)} ${tempo ? 'segundos' : 'repetições'}`)).join(', ');
}
/** O que o número da carga quer dizer, para caber embaixo dele. */
export function unidadeDaCarga(ex: Exercicio): string {
  if (ex.id === 'graviton') return 'kg sem a ajuda';
  if (ex.tipoCarga === 'peso-corporal') return 'kg extras';
  if (ex.tipoCarga === 'barra') return 'kg no total';
  if (ex.tipoCarga === 'halter') return /um halter/.test(ex.comoAnotarCarga) ? 'kg cada halter' : 'kg do halter';
  return /^(Some|Soma)/.test(ex.comoAnotarCarga) ? 'kg em anilhas' : 'kg na placa';
}

/** Capa e miniatura em 3D, geradas por scripts/capas.ts. */
export const capaDe = (id: ExercicioId | 'atleta'): string => `./capas/${id}.webp`;
export const miniaturaDe = (id: ExercicioId): string => `./capas/${id}-mini.webp`;

export type { TreinoId };

/** Dá para fazer na unidade? `talvez` = falta marcar algum equipamento. */
export function disponivel(ex: Exercicio, marcados: Preferencias['equipamentos']): 'sim' | 'nao' | 'talvez' {
  if (ex.equipamentos.some((e) => marcados[e] === false)) return 'nao';
  return ex.equipamentos.every((e) => marcados[e] === true) ? 'sim' : 'talvez';
}

export const capaDoEquipamento = (id: Exercicio['equipamentos'][number]): string => `./capas/eq-${id}.webp`;
