import { existeAlimento } from '../dados/alimentos.ts';
import { EQUIPAMENTOS_IDS, EXERCICIOS_ALTERNATIVOS, EXERCICIOS_PRINCIPAIS } from '../dominio/ids.ts';
import type {
  AjusteCaloria,
  DataISO,
  DiaAlimentar,
  EquipamentoId,
  ExercicioId,
  Incrementos,
  ItemDia,
  ItemRefeicao,
  Perfil,
  Preferencias,
  Refeicao,
  RefeicaoId,
  RegistroPeso,
  Serie,
  Sessao,
  TreinoId,
} from '../dominio/tipos.ts';
import { TREINOS } from '../dados/treinos.ts';
import { MAX_SERIES, type ChaveSeries } from '../dominio/tipos.ts';
import { ehDataISO } from '../logica/datas.ts';
import { arredondar, formatarNumero } from '../logica/texto.ts';

/*
 * Confere o que entra no banco, venha da tela ou de um arquivo de backup.
 * Cada função devolve um objeto novo só com os campos conhecidos, ou lança um erro com frase pronta para a tela.
 */

const EXERCICIOS_IDS: ReadonlySet<string> = new Set([...EXERCICIOS_PRINCIPAIS, ...EXERCICIOS_ALTERNATIVOS]);
const EQUIPAMENTOS: ReadonlySet<string> = new Set(EQUIPAMENTOS_IDS);
const TREINOS_IDS: Record<TreinoId, true> = { 'superior-a': true, 'inferior-a': true, 'superior-b': true, 'inferior-b': true };
const REFEICOES_IDS: Record<RefeicaoId, true> = { cafe: true, almoco: true, lanche: true, jantar: true, ceia: true };

type Campos = Record<string, unknown>;

/** O nome abre a frase. Ex.: "A carga" + " precisa ser um número de 0 a 1.000." */
interface Limites {
  nome: string;
  min: number;
  max: number;
  inteiro?: boolean;
}

const LIMITES = {
  carga: { nome: 'A carga', min: 0, max: 1000 },
  reps: { nome: 'O número de repetições', min: 0, max: 3600, inteiro: true },
  reserva: { nome: 'O número de repetições que sobraram', min: 0, max: 20, inteiro: true },
  ordem: { nome: 'O número da série', min: 1, max: 999, inteiro: true },
  peso: { nome: 'O peso', min: 20, max: 400 },
  quantidade: { nome: 'A quantidade', min: 0.1, max: 5000 },
  creatina: { nome: 'A creatina', min: 0, max: 50 },
  metaKcal: { nome: 'A meta de calorias', min: 1000, max: 8000 },
  metaProteina: { nome: 'A meta de proteína', min: 30, max: 500 },
} satisfies Record<string, Limites>;

export const ehObjeto = (x: unknown): x is Campos => typeof x === 'object' && x !== null && !Array.isArray(x);

function objeto(x: unknown, nome: string): Campos {
  if (!ehObjeto(x)) throw new Error(`${nome} não tem os dados esperados.`);
  return x;
}

export function lista(x: unknown, frase: string): unknown[] {
  if (!Array.isArray(x)) throw new Error(frase);
  return x;
}

function numero(x: unknown, { nome, min, max, inteiro }: Limites): number {
  if (typeof x === 'number' && x >= min && x <= max && (!inteiro || Number.isInteger(x))) return x;
  throw new Error(`${nome} precisa ser um número ${inteiro ? 'inteiro ' : ''}de ${formatarNumero(min)} a ${formatarNumero(max)}.`);
}

function texto(x: unknown, nome: string, max = 5000): string {
  if (typeof x !== 'string' || x.length > max) throw new Error(`${nome} precisa ser um texto de até ${formatarNumero(max)} letras.`);
  return x;
}

function idDeRegistro(x: unknown, nome: string): string {
  if (typeof x !== 'string' || x === '' || x.length > 100) throw new Error(`${nome} está sem identificação.`);
  return x;
}

function simOuNao(x: unknown, nome: string): boolean {
  if (typeof x !== 'boolean') throw new Error(`${nome} precisa estar ligado ou desligado.`);
  return x;
}

function instante(x: unknown, nome: string): number {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < 0) throw new Error(`${nome} não é uma hora válida.`);
  return x;
}

export function validarData(x: unknown): DataISO {
  if (!ehDataISO(x)) throw new Error('A data não existe no calendário.');
  return x;
}

export function validarTreino(x: unknown): TreinoId {
  if (typeof x !== 'string' || !Object.hasOwn(TREINOS_IDS, x)) throw new Error('Treino desconhecido.');
  return x as TreinoId;
}

function validarExercicio(x: unknown): ExercicioId {
  if (typeof x !== 'string' || !EXERCICIOS_IDS.has(x)) throw new Error('Exercício desconhecido.');
  return x as ExercicioId;
}

export function validarRefeicao(x: unknown): RefeicaoId {
  if (typeof x !== 'string' || !Object.hasOwn(REFEICOES_IDS, x)) throw new Error('Refeição desconhecida.');
  return x as RefeicaoId;
}

/* ------------------------------------------------------------------ *
 * Registros
 * ------------------------------------------------------------------ */

export function validarSessao(x: unknown): Sessao {
  const s = objeto(x, 'O treino');
  const inicio = instante(s.inicio, 'O início do treino');
  const fim = s.fim === null ? null : instante(s.fim, 'O fim do treino');
  if (fim !== null && fim < inicio) throw new Error('O treino termina antes de começar.');
  return {
    id: idDeRegistro(s.id, 'Um treino'),
    treino: validarTreino(s.treino),
    data: validarData(s.data),
    inicio,
    fim,
    notas: texto(s.notas, 'O texto das notas'),
  };
}

export function validarSerie(x: unknown): Serie {
  const s = objeto(x, 'A série');
  return {
    id: idDeRegistro(s.id, 'Uma série'),
    sessao: idDeRegistro(s.sessao, 'O treino de uma série'),
    data: validarData(s.data),
    exercicioPlano: validarExercicio(s.exercicioPlano),
    exercicio: validarExercicio(s.exercicio),
    ordem: numero(s.ordem, LIMITES.ordem),
    carga: arredondar(numero(s.carga, LIMITES.carga), 2),
    reps: numero(s.reps, LIMITES.reps),
    reserva: s.reserva === null ? null : numero(s.reserva, LIMITES.reserva),
    aquecimento: simOuNao(s.aquecimento, 'O aquecimento da série'),
    feitaEm: instante(s.feitaEm, 'A hora da série'),
  };
}

export function validarPeso(x: unknown): RegistroPeso {
  const p = objeto(x, 'A pesagem');
  return { data: validarData(p.data), kg: arredondar(numero(p.kg, LIMITES.peso), 2) };
}

export const validarCreatina = (x: unknown): number => numero(x, LIMITES.creatina);
export const validarQuantidade = (x: unknown): number => arredondar(numero(x, LIMITES.quantidade), 1);

export function validarItem(x: unknown): ItemRefeicao {
  const i = objeto(x, 'O alimento');
  if (typeof i.alimento !== 'string' || !existeAlimento(i.alimento)) throw new Error('Alimento desconhecido.');
  return { alimento: i.alimento, quantidade: validarQuantidade(i.quantidade) };
}

function validarItemDia(x: unknown): ItemDia {
  const i = objeto(x, 'O alimento');
  return {
    ...validarItem(i),
    chave: idDeRegistro(i.chave, 'Um alimento do dia'),
    feito: simOuNao(i.feito, 'O alimento marcado'),
    ...(i.trocadoDe === undefined ? {} : { trocadoDe: validarItem(i.trocadoDe) }),
    ...(i.extra === true ? { extra: true } : {}),
  };
}

/** Parte comum das refeições do cardápio e do dia. */
function validarRefeicoes<T extends ItemRefeicao>(x: unknown, item: (i: unknown) => T): (Omit<Refeicao, 'itens'> & { itens: T[] })[] {
  const refeicoes = lista(x, 'Faltam as refeições.').map((valor) => {
    const r = objeto(valor, 'A refeição');
    const horario = texto(r.horario, 'O horário da refeição', 5);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(horario)) throw new Error('O horário da refeição não existe.');
    return {
      id: validarRefeicao(r.id),
      nome: texto(r.nome, 'O nome da refeição', 100),
      horario,
      itens: lista(r.itens, 'Faltam os alimentos da refeição.').map(item),
    };
  });
  semRepetir(refeicoes, (r) => r.id, 'refeição');
  return refeicoes;
}

export function validarDia(x: unknown): DiaAlimentar {
  const d = objeto(x, 'O dia');
  const refeicoes = validarRefeicoes(d.refeicoes, validarItemDia);
  semRepetir(refeicoes.flatMap((r) => r.itens), (i) => i.chave, 'alimento do dia');
  return {
    data: validarData(d.data),
    refeicoes,
    creatina: validarCreatina(d.creatina),
    metaKcal: numero(d.metaKcal, LIMITES.metaKcal),
    metaProteina: numero(d.metaProteina, LIMITES.metaProteina),
  };
}

/** Lança erro quando dois registros têm a mesma identificação. */
export function semRepetir<T>(itens: T[], chave: (item: T) => string, nome: string): void {
  if (new Set(itens.map(chave)).size !== itens.length) throw new Error(`Há registro repetido: ${nome}.`);
}

/* ------------------------------------------------------------------ *
 * Preferências
 * ------------------------------------------------------------------ */

function validarPerfil(x: unknown): Perfil {
  const p = objeto(x, 'O perfil');
  const perfil: Perfil = {
    alturaCm: numero(p.alturaCm, { nome: 'A altura', min: 100, max: 250 }),
    pesoInicial: numero(p.pesoInicial, { nome: 'O peso inicial', min: 20, max: 400 }),
    dataInicio: validarData(p.dataInicio),
    metaMin: numero(p.metaMin, { nome: 'A meta de peso', min: 20, max: 400 }),
    metaMax: numero(p.metaMax, { nome: 'A meta de peso', min: 20, max: 400 }),
    prazoMeses: numero(p.prazoMeses, { nome: 'O prazo em meses', min: 1, max: 120, inteiro: true }),
    ganhoSemanalMin: numero(p.ganhoSemanalMin, { nome: 'O ganho por semana', min: 0, max: 2 }),
    ganhoSemanalMax: numero(p.ganhoSemanalMax, { nome: 'O ganho por semana', min: 0, max: 2 }),
    academia: texto(p.academia, 'O nome da academia', 100),
  };
  if (perfil.metaMin > perfil.metaMax) throw new Error('A meta de peso mínima passou da máxima.');
  if (perfil.ganhoSemanalMin > perfil.ganhoSemanalMax) throw new Error('O ganho por semana mínimo passou do máximo.');
  return perfil;
}

/** Mapa por id. Id que esta versão não conhece sai; valor errado é erro. */
function mapa<K extends string, V>(x: unknown, nome: string, conhecidos: ReadonlySet<string>, valor: (v: unknown) => V): Partial<Record<K, V>> {
  const pares = Object.entries(objeto(x, nome)).filter(([k, v]) => conhecidos.has(k) && v !== undefined);
  return Object.fromEntries(pares.map(([k, v]) => [k, valor(v)])) as Partial<Record<K, V>>;
}

function validarIncrementos(x: unknown): Incrementos {
  const i = objeto(x, 'O ajuste de cargas');
  const passo = (nome: string) => (v: unknown) => numero(v, { nome, min: 0.1, max: 50 });
  return {
    menorAnilha: passo('A menor anilha')(i.menorAnilha),
    halter: passo('A diferença entre halteres')(i.halter),
    maquina: passo('A diferença entre placas da máquina')(i.maquina),
    polia: passo('A diferença entre placas da polia')(i.polia),
    porExercicio: mapa<ExercicioId, number>(i.porExercicio, 'O ajuste por exercício', EXERCICIOS_IDS, passo('A subida de carga do exercício')),
  };
}

function validarAjuste(x: unknown): AjusteCaloria {
  const a = objeto(x, 'O ajuste de calorias');
  if (a.delta !== 200 && a.delta !== -150) throw new Error('O ajuste de calorias precisa ser de +200 ou −150.');
  if (a.resposta !== 'aceito' && a.resposta !== 'dispensado') throw new Error('O ajuste de calorias está sem resposta.');
  return { data: validarData(a.data), delta: a.delta, resposta: a.resposta };
}

const CHAVES_SERIES: ReadonlySet<string> = new Set(TREINOS.flatMap((t) => t.itens.map((i): ChaveSeries => `${t.id}/${i.exercicio}`)));
function validarQuantasSeries(x: unknown): number {
  if (!Number.isInteger(x) || (x as number) < 1 || (x as number) > MAX_SERIES) throw new Error(`O número de séries precisa ser de 1 a ${MAX_SERIES}.`);
  return x as number;
}

const PREFERENCIAS: { [K in keyof Preferencias]: (x: unknown) => Preferencias[K] } = {
  perfil: validarPerfil,
  metaKcal: (x) => numero(x, LIMITES.metaKcal),
  metaProteina: (x) => numero(x, LIMITES.metaProteina),
  creatinaG: validarCreatina,
  equipamentos: (x) => mapa<EquipamentoId, boolean>(x, 'A lista de equipamentos', EQUIPAMENTOS, (v) => simOuNao(v, 'O equipamento')),
  incrementos: validarIncrementos,
  barraKg: (x) => numero(x, { nome: 'O peso da barra', min: 0, max: 50 }),
  trocas: (x) => mapa<ExercicioId, ExercicioId>(x, 'A lista de trocas', EXERCICIOS_IDS, validarExercicio),
  series: (x) => mapa<ChaveSeries, number>(x, 'A lista de séries', CHAVES_SERIES, validarQuantasSeries),
  descansos: (x) =>
    mapa<ExercicioId, number>(x, 'A lista de descansos', EXERCICIOS_IDS, (v) => numero(v, { nome: 'O descanso em segundos', min: 10, max: 900 })),
  cardapio: (x) => validarRefeicoes(x, validarItem),
  ajustes: (x) => lista(x, 'Falta a lista de ajustes de calorias.').map(validarAjuste),
  som: (x) => simOuNao(x, 'O som'),
  vibracao: (x) => simOuNao(x, 'A vibração'),
  telaLigada: (x) => simOuNao(x, 'O ajuste de manter a tela ligada'),
};

/** Só os campos que vieram. Campo desconhecido ou `undefined` sai. */
export function validarPreferencias(x: unknown): Partial<Preferencias> {
  const p = objeto(x, 'A lista de preferências');
  const campos = (Object.keys(PREFERENCIAS) as (keyof Preferencias)[]).filter((k) => p[k] !== undefined);
  return Object.fromEntries(campos.map((k) => [k, PREFERENCIAS[k](p[k])]));
}
