import type { DataISO, Exercicio, ExercicioId, FaixaReps, Incrementos, ItemTreino, Serie, Treino } from '../dominio/tipos.ts';
import { arredondar, formatarKg } from './texto.ts';

/** Séries de trabalho de um treino passado, na ordem em que foram feitas. */
export interface SessaoAnterior {
  data: DataISO;
  series: Serie[];
}

export interface Sugestao {
  tipo: 'primeira-vez' | 'subir' | 'manter' | 'baixar';
  /** kg para hoje. null = primeira vez: quem escolhe é o usuário. */
  carga: number | null;
  /** kg somados em relação ao treino anterior. 0 quando não sobe. */
  subida: number;
  /** Frase pronta para a tela. */
  motivo: string;
  /**
   * Preenchimento inicial, uma posição por série do plano.
   * reps null = sem número para sugerir (barra fixa: vai até perto da falha).
   */
  series: { carga: number | null; reps: number | null }[];
}

/** Sem teto no plano (barra fixa): com 10 ou mais em todas as séries, entra carga extra. */
export const TETO_SEM_LIMITE = 10;

/** Queda buscada quando a carga está pesada demais. A faixa aceita é de 5 a 10%. */
const QUEDA_ALVO = 0.075;

const PASSO_PADRAO: Record<Exercicio['tipoCarga'], number> = {
  barra: 2.5,
  halter: 2,
  maquina: 5,
  polia: 5,
  'peso-corporal': 1.25,
};

/** Usada quando a alternativa conta de outro jeito, como prancha (segundos) trocada por máquina (repetições). */
const FAIXA_RESERVA: Record<Exercicio['medida'], FaixaReps> = {
  reps: { min: 10, max: 15, unidade: 'reps' },
  segundos: { min: 30, max: 60, unidade: 'segundos' },
};

const positivo = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** Menor subida de carga possível neste exercício, em kg. */
export function menorSubida(ex: Exercicio, inc: Incrementos): number {
  const proprio = inc.porExercicio[ex.id];
  if (positivo(proprio)) return proprio;
  const passo = {
    barra: 2 * inc.menorAnilha, // uma anilha de cada lado
    halter: inc.halter,
    maquina: inc.maquina,
    polia: inc.polia,
    'peso-corporal': inc.menorAnilha,
  }[ex.tipoCarga];
  return positivo(passo) ? passo : PASSO_PADRAO[ex.tipoCarga];
}

/**
 * Faixa que vale para o exercício feito de verdade. É a do plano, menos quando a alternativa
 * conta em outra unidade. `porLado` segue o exercício feito.
 */
export function faixaPara(item: ItemTreino, exercicio: Exercicio): FaixaReps {
  const { min, max, unidade } = exercicio.medida === item.faixa.unidade ? item.faixa : FAIXA_RESERVA[exercicio.medida];
  const porLado = exercicio.unilateral || (exercicio.id === item.exercicio && item.faixa.porLado === true);
  return { min, max, unidade, ...(porLado ? { porLado } : {}) };
}

/** Carga usada na maioria das séries. No empate fica a que apareceu por último. */
function cargaDaMaioria(series: Serie[]): { carga: number; mista: boolean; empate: boolean } {
  const vezes = new Map<number, { n: number; ultima: number }>();
  series.forEach((s, i) => vezes.set(s.carga, { n: (vezes.get(s.carga)?.n ?? 0) + 1, ultima: i }));
  const [primeira, segunda] = [...vezes].sort(([, a], [, b]) => b.n - a.n || b.ultima - a.ultima);
  return { carga: primeira![0], mista: vezes.size > 1, empate: segunda !== undefined && segunda[1].n === primeira![1].n };
}

/** Só treinos com séries de trabalho, sem o aquecimento. */
function treinosDeVerdade(historico: SessaoAnterior[]): SessaoAnterior[] {
  return historico.map((t) => ({ ...t, series: t.series.filter((s) => !s.aquecimento) })).filter((t) => t.series.length > 0);
}

/**
 * Quantas séries ficaram abaixo do piso, e se isso é ruim: metade ou mais.
 * Sem teto (barra fixa) cada série vai até perto da falha e cair no fim é normal, então só a primeira conta.
 */
function abaixoDoPiso(series: Serie[], faixa: FaixaReps): { n: number; ruim: boolean } {
  const n = series.filter((s) => s.reps < faixa.min).length;
  return { n, ruim: faixa.max === null ? series[0]!.reps < faixa.min : n > 0 && n * 2 >= series.length };
}

/** "Você fez 3 repetições", com 1 e 0 escritos do jeito certo. */
const feitas = (reps: number): string =>
  reps === 0 ? 'Você não completou nenhuma repetição' : `Você fez ${reps} ${reps === 1 ? 'repetição' : 'repetições'}`;

/** Peso que existe, de 5 a 10% mais leve. null quando não dá para baixar. */
function cargaMaisLeve(carga: number, passo: number, corporal: boolean): number | null {
  const menos = Math.max(1, Math.round((carga * QUEDA_ALVO) / passo));
  const nova = arredondar(carga - menos * passo, 2);
  if (nova > 0) return nova;
  return corporal && carga > 0 ? 0 : null;
}

/** Diz a carga de hoje a partir do último treino do mesmo exercício. `historico`: mais recente primeiro. */
export function sugerirCarga(p: {
  item: ItemTreino;
  exercicio: Exercicio;
  historico: SessaoAnterior[];
  incrementos: Incrementos;
}): Sugestao {
  const { item, exercicio, incrementos } = p;
  const faixa = faixaPara(item, exercicio);
  const passo = menorSubida(exercicio, incrementos);
  const total = item.series;
  const teto = faixa.max ?? TETO_SEM_LIMITE;
  /** Repetições de partida. Sem teto não há número honesto para sugerir. */
  const partida = faixa.max === null ? null : faixa.min;

  const corporal = exercicio.tipoCarga === 'peso-corporal';
  const tempo = faixa.unidade === 'segundos';
  const lado = faixa.porLado ? ' de cada lado' : '';
  const quantas = (n: number): string =>
    `${n} ${tempo ? (n === 1 ? 'segundo' : 'segundos') : n === 1 ? 'repetição' : 'repetições'}${lado}`;
  const abaixo = `abaixo de ${quantas(faixa.min)}`;
  const semTeto = faixa.max === null;
  const nasSeries = total === 1 ? 'na série' : `nas ${total} séries`;
  const peso = (kg: number): string => (kg !== 0 ? formatarKg(kg) : corporal ? 'só o peso do corpo' : 'sem carga');
  const repita = (kg: number): string => (corporal && kg === 0 ? 'Repita só com o peso do corpo' : `Repita ${peso(kg)}`);
  const notaGraviton = (sentido: 'menos' | 'mais', kg: number): string =>
    exercicio.id === 'graviton' ? ` No graviton, são ${formatarKg(kg)} a ${sentido} de ajuda.` : '';
  const todas = (carga: number | null, reps: number | null): Sugestao['series'] =>
    Array.from({ length: total }, () => ({ carga, reps }));

  const treinos = treinosDeVerdade(p.historico);
  const ultimo = treinos[0];

  if (!ultimo) {
    const carga = corporal ? 0 : null;
    return { tipo: 'primeira-vez', carga, subida: 0, motivo: motivoPrimeiraVez(), series: todas(carga, partida) };
  }

  const { carga, mista, empate } = cargaDaMaioria(ultimo.series);
  const noTeto = ultimo.series.filter((s) => s.carga === carga && s.reps >= teto).length;

  if (noTeto >= total) {
    const nova = arredondar(carga + passo, 2);
    return { tipo: 'subir', carga: nova, subida: arredondar(nova - carga, 2), motivo: motivoSubir(nova), series: todas(nova, partida) };
  }

  const baixo = abaixoDoPiso(ultimo.series, faixa);
  // Sem carga extra não há o que tirar: quem ajuda a ganhar força é o graviton.
  if (exercicio.id === 'barra-fixa' && carga === 0 && baixo.ruim) return manter(motivoGraviton(ultimo.series[0]!.reps));
  const anterior = treinos[1];
  if (baixo.ruim && anterior && abaixoDoPiso(anterior.series, faixa).ruim) {
    const nova = cargaMaisLeve(carga, passo, corporal);
    if (nova === null) return manter(motivoSemComoBaixar());
    return { tipo: 'baixar', carga: nova, subida: 0, motivo: motivoBaixar(nova), series: todas(nova, partida) };
  }

  return manter(motivoManter());

  function manter(motivo: string): Sugestao {
    const series = Array.from({ length: total }, (_, i) => {
      const feita = ultimo!.series[i];
      if (!feita || feita.carga !== carga) return { carga, reps: partida };
      return { carga, reps: partida === null ? feita.reps : Math.min(teto, Math.max(partida, feita.reps)) };
    });
    return { tipo: 'manter', carga, subida: 0, motivo, series };
  }

  function motivoPrimeiraVez(): string {
    const abre = 'Primeira vez neste exercício.';
    const numero = faixa.min === faixa.max ? `${faixa.min}` : `${faixa.min} a ${faixa.max}`;
    if (tempo) return `${abre} ${corporal ? 'Use só o peso do corpo e segure' : 'Comece leve e segure'} de ${numero} segundos por série.`;
    if (exercicio.id === 'barra-fixa') return `${abre} Use só o peso do corpo e pare 1 ou 2 repetições antes da falha. Se não fizer ${faixa.min}, use o graviton.`;
    if (corporal) return `${abre} Use só o peso do corpo e pare 1 ou 2 repetições antes da falha.`;
    if (semTeto) return `${abre} Escolha ${exercicio.id === 'graviton' ? 'uma ajuda' : 'um peso'} que leve você perto da falha entre 6 e 12 repetições.`;
    return `${abre} Escolha um peso em que você faça ${numero} repetições${lado} e ainda consiga fazer mais 1 ou 2.`;
  }

  function motivoSubir(nova: number): string {
    const feito = `${tempo ? 'Você segurou' : 'Você fez'} ${semTeto ? `${teto} ou mais repetições${lado}` : quantas(teto)} ${nasSeries}`;
    const comQue = corporal && carga === 0 ? (tempo ? '' : ' só com o peso do corpo') : carga === 0 ? ' sem carga' : ` com ${formatarKg(carga)}`;
    const depois = semTeto
      ? 'vá até perto da falha'
      : faixa.min === faixa.max
        ? `faça as mesmas ${quantas(faixa.min)}`
        : `volte a ${quantas(faixa.min)}`;
    let acao = `Suba para ${formatarKg(nova)}`;
    if (corporal && tempo) acao = carga === 0 ? `Coloque uma anilha de ${formatarKg(nova)} nas costas` : `${acao} nas costas`;
    else if (corporal && carga === 0) acao = `Prenda ${formatarKg(nova)} ao corpo`;
    return `${feito}${comQue}. ${acao} e ${depois}.${notaGraviton('menos', arredondar(nova - carga, 2))}`;
  }

  function motivoGraviton(reps: number): string {
    return (
      `${feitas(reps)} na primeira série. Abaixo de ${faixa.min}, use o graviton até ganhar força. ` +
      'Se a academia não tiver um, faça só a descida, bem lenta.'
    );
  }

  /** O que se repetiu nos dois últimos treinos. */
  function motivoDoisTreinos(): string {
    return `Nos dois últimos treinos, ${semTeto ? 'a primeira série' : 'metade das séries ou mais'} ficou ${abaixo}.`;
  }

  function motivoBaixar(nova: number): string {
    const porcento = Math.round((1 - nova / carga) * 100);
    const barraLeve =
      exercicio.tipoCarga === 'barra' && nova < 20 ? ' Se a barra vazia já pesar mais que isso, use uma mais leve ou halteres.' : '';
    return (
      `${motivoDoisTreinos()} ` +
      `Baixe para ${peso(nova)} (${porcento}% a menos) e volte a subir aos poucos.` +
      notaGraviton('mais', arredondar(carga - nova, 2)) +
      barraLeve
    );
  }

  function motivoSemComoBaixar(): string {
    const abre = motivoDoisTreinos();
    if (exercicio.id === 'prancha') return `${abre} Apoie os joelhos no chão até segurar ${quantas(faixa.min)} ${nasSeries}.`;
    if (corporal) return `${abre} Encurte o movimento até completar as séries, depois volte ao completo.`;
    return `${abre} Este já é o menor peso: fique nele e faça só as repetições que saírem bem feitas.`;
  }

  function motivoManter(): string {
    const frases: string[] = [];
    if (mista) {
      const qual = empate ? 'a última carga que você usou' : 'a carga da maioria das séries';
      frases.push(`Você usou cargas diferentes no último treino. A conta usa ${peso(carga)}, ${qual}.`);
    }
    if (ultimo!.series.length < total) {
      frases.push(`Você fez ${ultimo!.series.length} das ${total} séries. ${repita(carga)} e complete todas antes de subir.`);
    } else if (baixo.ruim) {
      const ficaram = baixo.n === 1 ? 'série ficou' : 'séries ficaram';
      const quais = semTeto ? 'A primeira série ficou' : `${baixo.n} das ${ultimo!.series.length} ${ficaram}`;
      frases.push(`${quais} ${abaixo}. ${repita(carga)}.`);
      if (carga > 0) frases.push('Se acontecer de novo no próximo treino, a sugestão será baixar.');
    } else if (semTeto) {
      const proxima = corporal && carga === 0 ? 'entra carga extra' : 'a carga sobe';
      frases.push(`${repita(carga)} e tente passar do último treino. Com ${teto} ou mais repetições${lado} ${nasSeries}, ${proxima}.`);
    } else {
      frases.push(`${repita(carga)} e busque ${quantas(teto)} ${nasSeries}.`);
      const faltou = ultimo!.series.slice(0, total).reduce((soma, s) => soma + Math.max(0, teto - s.reps), 0);
      if (!mista && faltou > 0) frases.push(`${faltou === 1 ? 'Faltou' : 'Faltaram'} ${quantas(faltou).replace(lado, '')} no último treino.`);
    }
    return frases.join(' ');
  }
}

/** Ajuda máxima, em kg, e repetições em cada série no graviton para voltar a tentar a barra fixa. */
const AJUDA_PARA_VOLTAR = 10;
const REPS_PARA_VOLTAR = 8;

/**
 * Troca escrita no próprio plano: barra fixa abaixo de 5 repetições vai para o graviton, e volta quando a força chega.
 * `historico` é do exercício feito agora. `historicoDoOutro` é do outro lado da troca (o graviton para quem está na
 * barra, a barra para quem está no graviton): com ele, um resultado velho não desfaz a troca que você acabou de fazer.
 */
export function sugerirTroca(p: {
  item: ItemTreino;
  exercicio: Exercicio;
  historico: SessaoAnterior[];
  historicoDoOutro?: SessaoAnterior[];
  /** Peso atual em kg. Sem ele não dá para saber quanta ajuda o graviton deu. */
  pesoCorporal?: number | null;
}): { para: ExercicioId; motivo: string } | null {
  const { item, exercicio, pesoCorporal } = p;
  const noPlano = exercicio.id === item.exercicio;
  const opcao = item.opcoes?.find((o) => o.seMenosDe !== undefined && (noPlano || o.exercicio === exercicio.id));
  const [ultimo] = treinosDeVerdade(p.historico);
  if (!opcao || opcao.seMenosDe === undefined || !ultimo) return null;
  const minimo = opcao.seMenosDe;
  const [outro] = treinosDeVerdade(p.historicoDoOutro ?? []);
  const outroMaisNovo = outro !== undefined && outro.data > ultimo.data ? outro : null;

  /** Com carga extra, poucas repetições querem dizer peso demais, não falta de força para o exercício. */
  const fraco = ({ series: [primeira] }: SessaoAnterior): boolean =>
    primeira!.reps < minimo && !(item.exercicio === 'barra-fixa' && primeira!.carga > 0);
  const ajuda = (t: SessaoAnterior): number | null =>
    positivo(pesoCorporal) ? arredondar(pesoCorporal - Math.min(...t.series.map((s) => s.carga)), 2) : null;
  const pronto = (t: SessaoAnterior): boolean => {
    const kg = opcao.exercicio === 'graviton' ? ajuda(t) : null;
    return kg !== null && kg <= AJUDA_PARA_VOLTAR && t.series.length >= item.series && t.series.every((s) => s.reps >= REPS_PARA_VOLTAR);
  };

  if (noPlano) {
    if (!fraco(ultimo) || (outroMaisNovo && pronto(outroMaisNovo))) return null;
    const motivo = `${feitas(ultimo.series[0]!.reps)} ${nomeDe(item.exercicio).em}. Abaixo de ${minimo}, use ${nomeDe(opcao.exercicio).o} até ganhar força.`;
    return { para: opcao.exercicio, motivo };
  }
  if (!pronto(ultimo) || (outroMaisNovo && fraco(outroMaisNovo))) return null;
  const kg = ajuda(ultimo)!;
  const comAjuda = kg > 0 ? `com só ${formatarKg(kg)} de ajuda` : 'sem ajuda';
  return {
    para: item.exercicio,
    motivo: `Você fez ${REPS_PARA_VOLTAR} ou mais repetições em todas as séries, ${comAjuda}. Já dá para voltar ${nomeDe(item.exercicio).a}.`,
  };
}

/** Nome com artigo, para encaixar na frase. */
function nomeDe(id: ExercicioId): { o: string; em: string; a: string } {
  if (id === 'barra-fixa') return { o: 'a barra fixa', em: 'na barra fixa', a: 'à barra fixa' };
  if (id === 'graviton') return { o: 'o graviton', em: 'no graviton', a: 'ao graviton' };
  return { o: 'a outra opção', em: 'neste exercício', a: 'ao exercício do plano' };
}

/* ------------------------------------------------------------------ *
 * Aquecimento
 * ------------------------------------------------------------------ */

/** Índice do primeiro exercício pesado do treino, contando as trocas: é antes dele que entram as séries leves. */
export function primeiroPesado(treino: Treino, exercicioFeito: (item: ItemTreino) => Exercicio): number | null {
  const i = treino.itens.findIndex((item) => exercicioFeito(item).pesado);
  return i < 0 ? null : i;
}

/**
 * De 2 a 3 séries leves antes de um exercício pesado, da mais leve para a mais pesada, só com pesos que existem.
 * Lista vazia para isolado e para carga desconhecida. O plano pede isso só no primeiro pesado do treino: veja `primeiroPesado`.
 */
export function aquecimento(p: {
  exercicio: Exercicio;
  carga: number;
  barraKg: number;
  incrementos: Incrementos;
}): { carga: number; reps: number }[] {
  const { exercicio, carga, barraKg } = p;
  if (!exercicio.pesado || exercicio.medida === 'segundos' || !Number.isFinite(carga) || carga < 0) return [];
  if (exercicio.tipoCarga === 'peso-corporal') return duas(0, carga > 0 ? [5, 3] : [3, 2]);
  if (carga === 0) return [];

  const passo = menorSubida(exercicio, p.incrementos);
  if (exercicio.tipoCarga === 'barra') {
    if (carga <= barraKg) return duas(carga, [5, 3]);
    const montavel = (parte: number): number =>
      arredondar(barraKg + Math.max(0, Math.round((carga * parte - barraKg) / passo)) * passo, 2);
    const series = [{ carga: barraKg, reps: 10 }];
    for (const [kg, reps] of [[montavel(0.5), 6], [montavel(0.75), 3]] as const) {
      if (kg > series.at(-1)!.carga && kg < carga) series.push({ carga: kg, reps });
    }
    return series.length > 1 ? series : duas(barraKg, [10, 5]);
  }

  /** Desce da carga de trabalho de passo em passo, porque a placa ou o halter de cima existe com certeza. */
  const abaixo = (parte: number): number => {
    const passos = Math.max(1, Math.round((carga * (1 - parte)) / passo));
    return arredondar(carga - Math.min(passos, Math.ceil(carga / passo) - 1) * passo, 2);
  };
  const metade = abaixo(0.5);
  if (metade >= carga) return duas(carga, [5, 3]);
  return [
    { carga: metade, reps: 10 },
    { carga: abaixo(0.75), reps: 5 },
  ];
}

const duas = (carga: number, [primeira, segunda]: [number, number]): { carga: number; reps: number }[] => [
  { carga, reps: primeira },
  { carga, reps: segunda },
];
