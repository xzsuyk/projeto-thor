import { MUSCULOS } from '../dados/musculos.ts';
import { TREINOS } from '../dados/treinos.ts';
import type {
  DataISO,
  DiaAlimentar,
  Exercicio,
  ExercicioId,
  GrupoMuscular,
  MusculoId,
  Perfil,
  Preferencias,
  RegistroPeso,
  Serie,
  Sessao,
  Treino,
} from '../dominio/tipos.ts';
import { diaSemana, diasEntre, inicioSemana, somarDias } from './datas.ts';
import { totaisDoDia } from './nutricao.ts';
import { avaliarPeso, pesoEm } from './peso.ts';
import { faixaPara } from './progressao.ts';
import { arredondar, formatarKg, formatarNumero } from './texto.ts';

/* ------------------------------------------------------------------ *
 * 1RM estimado
 * ------------------------------------------------------------------ */

/** Acima disto a fórmula erra demais para valer. */
const MAX_REPS_EFETIVAS = 15;

/**
 * Quanto daria para levantar uma vez só, por Epley: carga × (1 + reps / 30).
 * `reserva` são as repetições que ainda dava para fazer; entram na conta.
 */
export function estimar1RM(carga: number, reps: number, reserva?: number | null): number | null {
  const efetivas = reps + (reserva ?? 0);
  if (!(carga > 0) || !(reps > 0) || !(efetivas <= MAX_REPS_EFETIVAS)) return null;
  return efetivas === 1 ? carga : carga * (1 + efetivas / 30);
}

export interface PontoForca {
  data: DataISO;
  /** 1RM estimado da melhor série do dia, em kg. */
  e1rm: number;
  /** Carga e repetições dessa série. */
  carga: number;
  reps: number;
  /** Soma de carga × repetições do dia. */
  volume: number;
}

const deTrabalho = (series: Serie[]): Serie[] => series.filter((s) => !s.aquecimento);

function porDia(series: Serie[]): [DataISO, Serie[]][] {
  const dias = new Map<DataISO, Serie[]>();
  for (const s of deTrabalho(series)) {
    const lista = dias.get(s.data);
    if (lista) lista.push(s);
    else dias.set(s.data, [s]);
  }
  return [...dias].sort(([a], [b]) => a.localeCompare(b));
}

const volumeDe = (series: Serie[]): number => arredondar(series.reduce((soma, s) => soma + s.carga * s.reps, 0), 2);

/** Melhor série de cada dia. Receba séries de um exercício só. Dia sem 1RM possível fica de fora. */
export function pontosDeForca(series: Serie[]): PontoForca[] {
  return montarPontos(series, () => 0);
}

function montarPontos(series: Serie[], corpo: (data: DataISO) => number): PontoForca[] {
  return porDia(series).flatMap(([data, doDia]) => {
    const extra = corpo(data);
    let melhor: PontoForca | null = null;
    for (const s of doDia) {
      const e1rm = estimar1RM(s.carga + extra, s.reps, s.reserva);
      if (e1rm !== null && (!melhor || e1rm > melhor.e1rm)) melhor = { data, e1rm, carga: s.carga, reps: s.reps, volume: 0 };
    }
    return melhor ? [{ ...melhor, volume: volumeDe(doDia) }] : [];
  });
}

/** Aqui a carga anotada é só o peso extra: o 1RM precisa somar o corpo. */
const COM_PESO_DO_CORPO: ReadonlySet<ExercicioId> = new Set(['barra-fixa']);

/**
 * Pontos de força de um exercício, prontos para gráfico e para nivelDeForca.
 * Na barra fixa soma ao 1RM o peso do corpo daquele dia; carga e volume continuam como anotados.
 */
export function pontosDoExercicio(ex: ExercicioId, series: Serie[], pesos: RegistroPeso[], pesoInicial: number): PontoForca[] {
  const doExercicio = series.filter((s) => s.exercicio === ex);
  return COM_PESO_DO_CORPO.has(ex)
    ? montarPontos(doExercicio, (data) => pesoEm(pesos, data, pesoInicial))
    : montarPontos(doExercicio, () => 0);
}

/** Maior carga de cada dia, com as repetições dela. Serve para exercício de repetição alta, que não tem 1RM. */
export function cargasPorDia(series: Serie[]): { data: DataISO; carga: number; reps: number; volume: number }[] {
  return porDia(series).map(([data, doDia]) => {
    const melhor = doDia.reduce((a, b) => (b.carga > a.carga || (b.carga === a.carga && b.reps > a.reps) ? b : a));
    return { data, carga: melhor.carga, reps: melhor.reps, volume: volumeDe(doDia) };
  });
}

/* ------------------------------------------------------------------ *
 * Tendência e projeção
 * ------------------------------------------------------------------ */

const JANELA_TENDENCIA_DIAS = 84;

export interface TendenciaForca {
  kgPorSemana: number;
  /** Em relação ao nível atual. 1 = 1% por semana. */
  percentualPorSemana: number;
  confianca: 'baixa' | 'media' | 'boa';
}

const mediana = (valores: number[]): number => {
  const v = [...valores].sort((a, b) => a - b);
  const meio = v.length >> 1;
  return v.length % 2 === 1 ? v[meio]! : (v[meio - 1]! + v[meio]!) / 2;
};

/**
 * Reta de Theil-Sen (mediana das inclinações entre todos os pares) nas últimas 12 semanas.
 * Um dia ruim ou um número digitado errado quase não mexe nela.
 */
function ajustarReta(pontos: PontoForca[]): (TendenciaForca & { nivel: number }) | null {
  const emOrdem = [...pontos].sort((a, b) => a.data.localeCompare(b.data));
  const fim = emOrdem.at(-1);
  if (!fim) return null;
  const recentes = emOrdem.filter((p) => diasEntre(p.data, fim.data) <= JANELA_TENDENCIA_DIAS);
  const dias = diasEntre(recentes[0]!.data, fim.data);
  if (recentes.length < 3 || dias < 14) return null;

  const x = recentes.map((p) => -diasEntre(p.data, fim.data) / 7); // semanas até o último treino, que é 0
  const y = recentes.map((p) => p.e1rm);
  const inclinacoes: number[] = [];
  for (let i = 0; i < x.length; i += 1) {
    for (let j = i + 1; j < x.length; j += 1) {
      if (x[j]! > x[i]!) inclinacoes.push((y[j]! - y[i]!) / (x[j]! - x[i]!));
    }
  }
  const kgPorSemana = mediana(inclinacoes);
  const nivel = Math.max(0.1, mediana(y.map((v, i) => v - kgPorSemana * x[i]!)));
  const ruido = mediana(y.map((v, i) => Math.abs(v - nivel - kgPorSemana * x[i]!))) / nivel;

  const confianca =
    recentes.length >= 6 && dias >= 35 && ruido <= 0.04 ? 'boa' : recentes.length >= 4 && dias >= 21 && ruido <= 0.08 ? 'media' : 'baixa';
  return { kgPorSemana, percentualPorSemana: (kgPorSemana / nivel) * 100, confianca, nivel };
}

/** null com menos de 3 dias de treino ou menos de 2 semanas entre o primeiro e o último. */
export function tendenciaForca(pontos: PontoForca[]): TendenciaForca | null {
  const reta = ajustarReta(pontos);
  if (!reta) return null;
  const { kgPorSemana, percentualPorSemana, confianca } = reta;
  return { kgPorSemana, percentualPorSemana, confianca };
}

const GANHO_MAXIMO_SEMANAL = 0.025;
/** A cada 12 semanas o ganho semanal cai pela metade: ninguém progride no ritmo do começo para sempre. */
const MEIA_VIDA_SEMANAS = 12;
/** Erro típico depois de uma semana, por confiança. Cresce com a raiz do tempo. */
const ERRO_SEMANAL = { boa: 0.01, media: 0.015, baixa: 0.025 } as const;

/**
 * 1RM estimado semana a semana. A posição 0 é hoje (min = valor = max) e a última é a semana pedida.
 * Lista vazia quando ainda não há tendência.
 */
export function projetarForca(pontos: PontoForca[], semanas: number): { semana: number; valor: number; min: number; max: number }[] {
  const reta = ajustarReta(pontos);
  if (!reta) return [];
  const inicial = Math.min(GANHO_MAXIMO_SEMANAL, Math.max(-GANHO_MAXIMO_SEMANAL, reta.percentualPorSemana / 100));
  const erro = ERRO_SEMANAL[reta.confianca];

  const saida = [{ semana: 0, valor: reta.nivel, min: reta.nivel, max: reta.nivel }];
  let valor = reta.nivel;
  for (let semana = 1; semana <= semanas; semana += 1) {
    valor *= 1 + inicial * 0.5 ** ((semana - 1) / MEIA_VIDA_SEMANAS);
    const margem = Math.min(0.5, erro * Math.sqrt(semana));
    const teto = reta.nivel * (1 + GANHO_MAXIMO_SEMANAL) ** semana;
    saida.push({ semana, valor, min: valor * (1 - margem), max: Math.max(valor, Math.min(teto, valor * (1 + margem))) });
  }
  return saida;
}

/* ------------------------------------------------------------------ *
 * Volume
 * ------------------------------------------------------------------ */

/** Séries da semana por músculo: 1 no principal, 0,5 no secundário. `semana` pode ser qualquer dia dela. */
export function volumeSemanal(
  series: Serie[],
  exercicios: Partial<Record<ExercicioId, Exercicio>>,
  semana: DataISO,
): Partial<Record<MusculoId, number>> {
  const inicio = inicioSemana(semana);
  const fim = somarDias(inicio, 6);
  const volume: Partial<Record<MusculoId, number>> = {};
  for (const s of deTrabalho(series)) {
    const musculos = exercicios[s.exercicio]?.musculos;
    if (!musculos || s.data < inicio || s.data > fim) continue;
    for (const m of musculos.primarios) volume[m] = (volume[m] ?? 0) + 1;
    for (const m of musculos.secundarios) volume[m] = (volume[m] ?? 0) + 0.5;
  }
  return volume;
}

/**
 * Séries por semana que costumam dar resultado, contando meia série para o músculo secundário.
 * Base: Schoenfeld, Ogborn e Krieger, "Dose-response relationship between weekly resistance training
 * volume and increases in muscle mass" (J Sports Sci, 2017) e Baz-Valle e outros, "A systematic review
 * of the effects of different resistance training volumes on muscle hypertrophy" (J Hum Kinet, 2022).
 * O mínimo é baixo de propósito: quem está nos primeiros anos cresce com pouco. Grupos que trabalham
 * junto nos outros exercícios (antebraço, abdômen) pedem menos.
 */
export const FAIXA_VOLUME: Record<GrupoMuscular, { min: number; max: number }> = {
  peito: { min: 6, max: 20 },
  costas: { min: 8, max: 22 },
  ombros: { min: 6, max: 22 },
  biceps: { min: 6, max: 20 },
  triceps: { min: 6, max: 20 },
  antebraco: { min: 3, max: 16 },
  core: { min: 4, max: 20 },
  gluteos: { min: 5, max: 20 },
  quadriceps: { min: 6, max: 20 },
  posteriores: { min: 6, max: 18 },
  panturrilhas: { min: 6, max: 18 },
};

/** Volume do músculo mais trabalhado de cada grupo. Somar contaria duas vezes a série que pega dois músculos vizinhos. */
export function volumePorGrupo(volume: Partial<Record<MusculoId, number>>): Record<GrupoMuscular, number> {
  const grupos = Object.fromEntries(Object.keys(FAIXA_VOLUME).map((g) => [g, 0])) as Record<GrupoMuscular, number>;
  for (const [id, n] of Object.entries(volume) as [MusculoId, number][]) {
    const { grupo } = MUSCULOS[id];
    grupos[grupo] = Math.max(grupos[grupo], n);
  }
  return grupos;
}

/* ------------------------------------------------------------------ *
 * Níveis de força
 * ------------------------------------------------------------------ */

export interface NivelForca {
  indice: 0 | 1 | 2 | 3 | 4 | 5;
  nome: string;
  /** Próximo nível e o 1RM que ele pede, em kg. null no topo. */
  proximo: { nome: string; kg: number } | null;
  /** Parte do caminho até o próximo nível, de 0 a 1. */
  fracao: number;
}

export const NOMES_NIVEL = ['Recruta', 'Aprendiz', 'Guerreiro', 'Berserker', 'Einherjar', 'Digno do Mjölnir'] as const;

/**
 * 1RM em kg de um homem de 70 kg nos cinco cortes do Strength Level (strengthlevel.com/strength-standards,
 * consultado em 23/12/2026): mais forte que 5%, 20%, 50%, 80% e 95% de quem registra no site.
 * A conta usa a proporção com o peso do corpo. De 65 a 75 kg ela fica a até 4% da tabela original
 * (8% no primeiro corte do desenvolvimento, em que 1 kg já pesa muito).
 * Desenvolvimento: peso de um halter. Barra fixa: corpo mais carga extra (70 kg − 2, + 13, + 31, + 50, + 71).
 */
const REFERENCIA_70KG: Partial<Record<ExercicioId, readonly number[]>> = {
  'supino-reto': [47, 64, 85, 110, 136],
  agachamento: [62, 86, 116, 149, 185],
  'levantamento-terra': [75, 103, 137, 175, 216],
  'desenvolvimento-halteres': [12, 19, 27, 37, 48],
  'remada-curvada': [40, 56, 77, 101, 127],
  'barra-fixa': [68, 83, 101, 120, 141],
};

/**
 * Nível pelo 1RM estimado em relação ao peso do corpo. Na barra fixa, `e1rm` já vem com o corpo somado
 * (use pontosDoExercicio). null para exercício sem referência.
 */
export function nivelDeForca(ex: ExercicioId, e1rm: number, pesoCorporal: number): NivelForca | null {
  const referencia = REFERENCIA_70KG[ex];
  if (!referencia || !(e1rm > 0) || !(pesoCorporal > 0)) return null;
  const cortes = referencia.map((kg) => arredondar((kg / 70) * pesoCorporal, 1));
  const indice = cortes.filter((corte) => e1rm >= corte).length as NivelForca['indice'];
  const alvo = cortes[indice];
  if (alvo === undefined) return { indice, nome: NOMES_NIVEL[indice], proximo: null, fracao: 1 };
  const base = indice === 0 ? 0 : cortes[indice - 1]!;
  return {
    indice,
    nome: NOMES_NIVEL[indice],
    proximo: { nome: NOMES_NIVEL[indice + 1]!, kg: alvo },
    fracao: Math.min(1, Math.max(0, (e1rm - base) / (alvo - base))),
  };
}

/* ------------------------------------------------------------------ *
 * Recordes e duração
 * ------------------------------------------------------------------ */

export interface Recorde {
  exercicio: ExercicioId;
  tipo: 'carga' | 'reps' | '1rm';
  valor: number;
  antes: number;
}

/**
 * Compara as séries de hoje com todas as anteriores do mesmo exercício. A primeira vez não conta como recorde.
 * - `carga`: maior peso já usado.
 * - `reps`: mais repetições do que nunca com esse peso ou com um maior.
 * - `1rm`: maior 1RM estimado. Na barra fixa sem carga extra não aparece: vale o de repetições.
 */
export function recordes(series: Serie[], anteriores: Serie[]): Recorde[] {
  const saida: Recorde[] = [];
  const hoje = deTrabalho(series).filter((s) => s.reps > 0);
  const passado = deTrabalho(anteriores).filter((s) => s.reps > 0);

  for (const exercicio of new Set(hoje.map((s) => s.exercicio))) {
    const novas = hoje.filter((s) => s.exercicio === exercicio);
    const velhas = passado.filter((s) => s.exercicio === exercicio);
    if (velhas.length === 0) continue;

    const cargaNova = Math.max(...novas.map((s) => s.carga));
    const cargaVelha = Math.max(...velhas.map((s) => s.carga));
    if (cargaNova > cargaVelha) saida.push({ exercicio, tipo: 'carga', valor: cargaNova, antes: cargaVelha });

    let reps: Recorde | null = null;
    for (const s of novas) {
      const comparaveis = velhas.filter((v) => v.carga >= s.carga);
      if (comparaveis.length === 0) continue; // peso inédito: já entrou como recorde de carga
      const antes = Math.max(...comparaveis.map((v) => v.reps));
      if (s.reps > antes && (!reps || s.reps - antes > reps.valor - reps.antes)) reps = { exercicio, tipo: 'reps', valor: s.reps, antes };
    }
    if (reps) saida.push(reps);

    const melhor1RM = (lista: Serie[]): number =>
      Math.max(0, ...lista.map((s) => arredondar(estimar1RM(s.carga, s.reps, s.reserva) ?? 0, 1)));
    const novo1RM = melhor1RM(novas);
    const velho1RM = melhor1RM(velhas);
    if (velho1RM > 0 && novo1RM > velho1RM) saida.push({ exercicio, tipo: '1rm', valor: novo1RM, antes: velho1RM });
  }
  return saida;
}

const SEGUNDOS_POR_REP = 4;
/** Sem teto no plano, conta como 8 repetições. */
const REPS_SEM_TETO = 8;
const SEGUNDOS_AQUECIMENTO_GERAL = 5 * 60;
/** Trocar de aparelho, ajustar e pôr as anilhas. */
const SEGUNDOS_TROCA = 60;
/** Duas ou três séries leves, com descanso curto, antes do primeiro exercício pesado. */
const SEGUNDOS_SERIES_LEVES = 4 * 60;

/** Minutos do treino, com aquecimento, séries, descansos e troca de aparelho. */
export function estimarDuracao(
  treino: Treino,
  exercicios: Partial<Record<ExercicioId, Exercicio>>,
  descansos: Partial<Record<ExercicioId, number>>,
): number {
  if (treino.itens.length === 0) return 0;
  const temPesado = treino.itens.some((item) => exercicios[item.exercicio]?.pesado);
  let segundos = SEGUNDOS_AQUECIMENTO_GERAL + (temPesado ? SEGUNDOS_SERIES_LEVES : 0);
  treino.itens.forEach((item, i) => {
    const ex = exercicios[item.exercicio];
    const faixa = ex ? faixaPara(item, ex) : item.faixa;
    const meio = faixa.max === null ? REPS_SEM_TETO : (faixa.min + faixa.max) / 2;
    const serie = meio * (faixa.unidade === 'segundos' ? 1 : SEGUNDOS_POR_REP) * (faixa.porLado ? 2 : 1);
    const descanso = descansos[item.exercicio] ?? ex?.descanso.padrao ?? 90;
    const ultimo = i === treino.itens.length - 1;
    segundos += SEGUNDOS_TROCA + item.series * serie + (item.series - (ultimo ? 1 : 0)) * descanso;
  });
  return Math.round(segundos / 60);
}

/* ------------------------------------------------------------------ *
 * Índice Thor
 * ------------------------------------------------------------------ */

export interface ParteIndice {
  id: string;
  nome: string;
  /** 0 a 100. null = ainda não dá para medir. */
  valor: number | null;
  /** Quanto vale no total agora, em %. O peso das partes sem dado vai para as outras. */
  peso: number;
  detalhe: string;
}

type Nota = Pick<ParteIndice, 'valor' | 'detalhe'>;

interface DadosDoIndice {
  hoje: DataISO;
  sessoes: Sessao[];
  series: Serie[];
  pesos: RegistroPeso[];
  dias: DiaAlimentar[];
  prefs: Preferencias;
}

/** Janela da constância e idade máxima do último treino de um exercício para a força contar. */
const JANELA_INDICE_DIAS = 28;

const limitar = (valor: number, min = 0, max = 100): number => Math.min(max, Math.max(min, valor));
const contar = (n: number, um: string, varios: string): string => `${n} ${n === 1 ? um : varios}`;

/** Nota de 0 a 100 que junta constância (35), força (30), peso no ritmo (20) e alimentação (15). */
export function indiceThor(p: DadosDoIndice): { total: number | null; partes: ParteIndice[] } {
  const partes = [
    { id: 'constancia', nome: 'Constância', peso: 35, ...notaConstancia(p) },
    { id: 'forca', nome: 'Força', peso: 30, ...notaForca(p) },
    { id: 'peso', nome: 'Peso no ritmo', peso: 20, ...notaPeso(p.pesos, p.prefs.perfil, p.hoje) },
    { id: 'alimentacao', nome: 'Alimentação', peso: 15, ...notaAlimentacao(p.dias, p.hoje) },
  ];
  const medidas = partes.filter((x) => x.valor !== null);
  if (medidas.length === 0) return { total: null, partes };

  const soma = medidas.reduce((s, x) => s + x.peso, 0);
  const total = Math.round(medidas.reduce((s, x) => s + x.valor! * x.peso, 0) / soma);
  const pesos = repartir(partes.map((x) => (x.valor === null ? 0 : (x.peso * 100) / soma)));
  return { total, partes: partes.map((x, i) => ({ ...x, peso: pesos[i]! })) };
}

/** Arredonda para inteiros sem perder a soma: o que sobra vai para as maiores frações. */
function repartir(valores: number[]): number[] {
  const inteiros = valores.map((v) => Math.floor(v + 1e-9));
  const sobra = Math.round(valores.reduce((s, v) => s + v, 0)) - inteiros.reduce((s, v) => s + v, 0);
  const porFracao = valores.map((v, i) => ({ i, fracao: v - inteiros[i]! })).sort((a, b) => b.fracao - a.fracao);
  for (const { i } of porFracao.slice(0, sobra)) inteiros[i] = inteiros[i]! + 1;
  return inteiros;
}

/** Treinos feitos ÷ treinos do plano nas últimas 4 semanas, ou desde o primeiro treino. */
function notaConstancia({ hoje, sessoes, series }: DadosDoIndice): Nota {
  const comSerie = new Set(deTrabalho(series).map((s) => s.sessao));
  const feitas = sessoes.filter((s) => s.fim !== null && s.data <= hoje && comSerie.has(s.id)).map((s) => s.data);
  if (feitas.length === 0) return { valor: null, detalhe: 'Conclua o primeiro treino para esta parte contar.' };

  const primeira = feitas.reduce((a, b) => (b < a ? b : a));
  const janela = somarDias(hoje, 1 - JANELA_INDICE_DIAS);
  const inicio = primeira > janela ? primeira : janela;
  const naJanela = feitas.filter((d) => d >= inicio);

  const diasDeTreino = new Set<number>(TREINOS.map((t) => t.diaSemana));
  let doPlano = 0;
  for (let d = inicio; d <= hoje; d = somarDias(d, 1)) {
    // O treino de hoje só entra na conta depois de feito: o dia ainda não acabou.
    if (diasDeTreino.has(diaSemana(d)) && (d !== hoje || naJanela.includes(hoje))) doPlano += 1;
  }
  const alvo = Math.max(1, doPlano);
  const feitos = Math.min(alvo, naJanela.length);
  const periodo = inicio === janela ? 'das últimas 4 semanas' : 'desde que você começou';
  return { valor: Math.round((feitos / alvo) * 100), detalhe: `Você fez ${feitos} dos ${contar(alvo, 'treino', 'treinos')} ${periodo}.` };
}

/** Média entre os exercícios: manter a força vale 50, subir 0,5% por semana ou mais vale 100. */
function notaForca({ hoje, series, pesos, prefs }: DadosDoIndice): Nota {
  const ritmos: number[] = [];
  for (const ex of new Set(deTrabalho(series).map((s) => s.exercicio))) {
    const pontos = pontosDoExercicio(ex, series, pesos, prefs.perfil.pesoInicial);
    const ultimo = pontos.at(-1);
    if (!ultimo || diasEntre(ultimo.data, hoje) > JANELA_INDICE_DIAS) continue;
    const tendencia = tendenciaForca(pontos);
    if (tendencia) ritmos.push(tendencia.percentualPorSemana);
  }
  if (ritmos.length === 0) {
    return { valor: null, detalhe: 'Registre o mesmo exercício em 3 dias, ao longo de 2 semanas, para medir a força.' };
  }
  const valor = Math.round(ritmos.reduce((s, r) => s + limitar(50 + r * 100), 0) / ritmos.length);
  const media = arredondar(ritmos.reduce((s, r) => s + r, 0) / ritmos.length, 1);
  const onde = `em ${contar(ritmos.length, 'exercício', 'exercícios')}`;
  if (media === 0) return { valor, detalhe: `Sua força ficou estável ${onde}.` };
  const verbo = media > 0 ? 'subiu' : 'caiu';
  return { valor, detalhe: `Sua força ${verbo} em média ${formatarNumero(Math.abs(media), 1)}% por semana ${onde}.` };
}

/** 100 dentro do ritmo ideal ou da meta. Fora, desce em linha reta até zero. */
function notaPeso(pesos: RegistroPeso[], perfil: Perfil, hoje: DataISO): Nota {
  const { ritmo } = avaliarPeso({ pesos, ajustes: [], perfil, hoje });
  if (ritmo === null) return { valor: null, detalhe: 'Pese-se 3 vezes por semana, durante 2 semanas, para medir o ritmo.' };

  const { metaMin, metaMax, ganhoSemanalMin: min, ganhoSemanalMax: max } = perfil;
  const media = arredondar(pesoEm(pesos.filter((x) => x.data <= hoje), hoje, perfil.pesoInicial), 1);
  if (media > metaMax) {
    const excesso = arredondar(media - metaMax, 1);
    return { valor: Math.round(limitar(100 - excesso * 25)), detalhe: `Média de ${formatarKg(media)}, ${formatarKg(excesso)} acima do topo da meta.` };
  }
  if (media >= metaMin) {
    return { valor: 100, detalhe: `Média de ${formatarKg(media)}, dentro da meta de ${formatarNumero(metaMin)} a ${formatarKg(metaMax)}.` };
  }
  const nota = ritmo < min ? ritmo / min : ritmo > max ? 1 - (ritmo - max) / max : 1;
  return {
    valor: Math.round(limitar(nota * 100)),
    detalhe: `Ritmo de ${formatarNumero(ritmo)} kg por semana, para um ideal de ${formatarNumero(min)} a ${formatarNumero(max)}.`,
  };
}

/** Metade calorias, metade proteína, nos dias com registro da última semana. Hoje fica fora porque ainda não acabou. */
function notaAlimentacao(dias: DiaAlimentar[], hoje: DataISO): Nota {
  const inicio = somarDias(hoje, -7);
  const comRegistro = dias.filter((d) => d.data >= inicio && d.data < hoje && d.refeicoes.some((r) => r.itens.some((i) => i.feito)));
  if (comRegistro.length === 0) return { valor: null, detalhe: 'Marque o que você comeu para esta parte contar.' };

  const soma = { nota: 0, kcal: 0, proteina: 0 };
  for (const dia of comRegistro) {
    const { feito } = totaisDoDia(dia);
    const kcal = feito.kcal / dia.metaKcal;
    const proteina = feito.proteina / dia.metaProteina;
    // Passar das calorias afasta da meta tanto quanto faltar. Proteína a mais não atrapalha.
    soma.nota += (limitar(1 - Math.abs(1 - kcal), 0, 1) + limitar(proteina, 0, 1)) / 2;
    soma.kcal += kcal;
    soma.proteina += proteina;
  }
  const n = comRegistro.length;
  const porCento = (x: number): string => `${Math.round((x / n) * 100)}%`;
  return {
    valor: Math.round((soma.nota / n) * 100),
    detalhe: `Em ${contar(n, 'dia', 'dias')} com registro na última semana, você comeu ${porCento(soma.kcal)} das calorias e ${porCento(soma.proteina)} da proteína.`,
  };
}
