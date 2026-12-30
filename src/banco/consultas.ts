import type {
  AnguloFoto,
  DataISO,
  DiaAlimentar,
  ExercicioId,
  FotoProgresso,
  ItemDia,
  ItemRefeicao,
  Preferencias,
  Refeicao,
  RefeicaoId,
  Serie,
  Sessao,
  TreinoId,
} from '../dominio/tipos.ts';
import { hojeISO, somarDias } from '../logica/datas.ts';
import { aplicarMudancas, criarDia, type MudancaCardapio } from '../logica/nutricao.ts';
import type { SessaoAnterior } from '../logica/progressao.ts';
import { banco, PREFERENCIAS_PADRAO } from './db.ts';
import {
  validarCreatina,
  validarData,
  validarItem,
  validarPeso,
  validarPreferencias,
  validarQuantidade,
  validarRefeicao,
  validarSerie,
  validarTreino,
} from './validar.ts';

/** `crypto.randomUUID` só existe em https. Na rede de casa, em http, monta com o sorteio comum do navegador. */
function novoId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ------------------------------------------------------------------ *
 * Preferências
 * ------------------------------------------------------------------ */

async function preferenciasGuardadas(): Promise<Partial<Preferencias>> {
  const registro = await banco.config.get('preferencias');
  return registro?.chave === 'preferencias' ? registro.valor : {};
}

async function inicioGuardado(): Promise<DataISO | undefined> {
  const registro = await banco.config.get('inicio');
  return registro?.chave === 'inicio' ? registro.valor : undefined;
}

/** Padrão mais o que o usuário mudou. Só lê: serve dentro de consulta observada, onde o Dexie não deixa gravar. */
export async function consultarPreferencias(): Promise<Preferencias> {
  const [guardadas, inicio] = await Promise.all([preferenciasGuardadas(), inicioGuardado()]);
  const padrao = structuredClone(PREFERENCIAS_PADRAO);
  return {
    ...padrao,
    ...guardadas,
    incrementos: { ...padrao.incrementos, ...guardadas.incrementos },
    perfil: { ...padrao.perfil, ...guardadas.perfil, dataInicio: inicio ?? hojeISO() },
  };
}

/** Na primeira vez também grava o dia de início. */
export function lerPreferencias(): Promise<Preferencias> {
  return banco.transaction('rw', banco.config, async () => {
    if ((await inicioGuardado()) === undefined) await banco.config.put({ chave: 'inicio', valor: hojeISO() });
    return consultarPreferencias();
  });
}

/** Grava sem mexer nos dias já criados. Chame dentro de uma transação com `config`. */
async function gravarPreferencias(mudanca: Partial<Preferencias>): Promise<void> {
  const nova = validarPreferencias(mudanca);
  if (nova.perfil) await banco.config.put({ chave: 'inicio', valor: nova.perfil.dataInicio });
  await banco.config.put({ chave: 'preferencias', valor: { ...(await preferenciasGuardadas()), ...nova } });
}

/**
 * Muda só os campos enviados. Para mexer em parte de uma lista ou mapa, passe uma função: ela recebe o valor
 * atual dentro da transação, e duas mudanças ao mesmo tempo não se atropelam.
 * Meta e cardápio novos já valem para o dia de hoje, menos nas refeições em que você mexeu.
 */
export async function salvarPreferencias(
  mudanca: Partial<Preferencias> | ((atual: Preferencias) => Partial<Preferencias>),
): Promise<void> {
  await banco.transaction('rw', banco.config, banco.dias, async () => {
    const antes = await lerPreferencias();
    await gravarPreferencias(typeof mudanca === 'function' ? mudanca(antes) : mudanca);
    await atualizarDias(antes, await consultarPreferencias(), hojeISO());
  });
}

/* ------------------------------------------------------------------ *
 * Treinos
 * ------------------------------------------------------------------ */

/** Treino parado há mais tempo que isso foi esquecido aberto. */
const LIMITE_ESQUECIDO = 2 * 3_600_000;
/** Duas séries idênticas em menos tempo que isso são um toque duplo. */
const TOQUE_DUPLO = 2000;

async function horaDaUltimaSerie(sessao: string): Promise<number | null> {
  const series = await banco.series.where('sessao').equals(sessao).toArray();
  return series.length === 0 ? null : Math.max(...series.map((s) => s.feitaEm));
}

export function sessaoAberta(): Promise<Sessao | undefined> {
  return banco.sessoes.orderBy('inicio').reverse().filter((s) => s.fim === null).first();
}

/**
 * Abre o treino, ou devolve o que já está aberto hoje. Outro treino esquecido aberto é encerrado na hora da
 * última série; se não tinha nenhuma, some.
 */
export async function iniciarSessao(treino: TreinoId, data: DataISO): Promise<Sessao> {
  validarTreino(treino);
  validarData(data);
  return banco.transaction('rw', banco.sessoes, banco.series, async () => {
    const abertas = await banco.sessoes.filter((s) => s.fim === null).toArray();
    const mesma = abertas.find((s) => s.treino === treino && s.data === data);
    for (const s of abertas) {
      if (s === mesma) continue;
      const ultima = await horaDaUltimaSerie(s.id);
      if (ultima === null) await banco.sessoes.delete(s.id);
      else await banco.sessoes.put({ ...s, fim: Math.max(s.inicio, ultima) });
    }
    if (mesma) return mesma;
    const nova: Sessao = { id: novoId(), treino, data, inicio: Date.now(), fim: null, notas: '' };
    await banco.sessoes.add(nova);
    return nova;
  });
}

/**
 * Fecha treino de outro dia que ficou aberto, com o horário da última série. Sem série nenhuma, some.
 * Devolve o treino fechado, para a tela avisar.
 */
export function encerrarEsquecido(hoje: DataISO): Promise<Sessao | null> {
  return banco.transaction('rw', banco.sessoes, banco.series, async () => {
    const aberta = await sessaoAberta();
    if (!aberta || aberta.data >= hoje) return null;
    const ultima = await horaDaUltimaSerie(aberta.id);
    if (Date.now() - (ultima ?? aberta.inicio) < LIMITE_ESQUECIDO) return null;
    if (ultima === null) {
      await banco.sessoes.delete(aberta.id);
      return null;
    }
    const fechada = { ...aberta, fim: Math.max(aberta.inicio, ultima) };
    await banco.sessoes.put(fechada);
    return fechada;
  });
}

/** Encerra o treino. Em treino já encerrado só muda as notas. */
export async function concluirSessao(id: string, notas?: string): Promise<void> {
  await banco.transaction('rw', banco.sessoes, banco.series, async () => {
    const s = await banco.sessoes.get(id);
    if (!s) throw new Error('Este treino não existe mais.');
    let { fim } = s;
    if (fim === null) {
      const agora = Date.now();
      const ultima = (await horaDaUltimaSerie(id)) ?? s.inicio;
      fim = Math.max(s.inicio, agora - ultima > LIMITE_ESQUECIDO ? ultima : agora);
    }
    await banco.sessoes.put({ ...s, fim, notas: notas ?? s.notas });
  });
}

/** Apaga o treino e as séries dele. */
export async function descartarSessao(id: string): Promise<void> {
  await banco.transaction('rw', banco.sessoes, banco.series, async () => {
    await banco.series.where('sessao').equals(id).delete();
    await banco.sessoes.delete(id);
  });
}

/** Séries do mesmo exercício do plano no mesmo treino. Aquecimento e trabalho têm numeração separada. */
async function mesmaLista(s: Pick<Serie, 'sessao' | 'exercicioPlano' | 'aquecimento'>): Promise<Serie[]> {
  const doTreino = await banco.series.where('sessao').equals(s.sessao).toArray();
  return doTreino
    .filter((x) => x.exercicioPlano === s.exercicioPlano && x.aquecimento === s.aquecimento)
    .sort((a, b) => a.ordem - b.ordem);
}

const proximaOrdem = (series: Serie[]): number => (series.at(-1)?.ordem ?? 0) + 1;

/** A série fica na data do treino, mesmo depois da meia-noite. Se o número já foi usado, recebe o próximo livre. */
export async function registrarSerie(s: Omit<Serie, 'id' | 'feitaEm'>): Promise<Serie> {
  const nova = validarSerie({ ...s, id: novoId(), feitaEm: Date.now() });
  return banco.transaction('rw', banco.sessoes, banco.series, async () => {
    const sessao = await banco.sessoes.get(nova.sessao);
    if (!sessao) throw new Error('Este treino não existe mais.');
    nova.data = sessao.data;
    const irmas = await mesmaLista(nova);
    const repetida = irmas.find(
      (x) =>
        x.ordem === nova.ordem &&
        x.exercicio === nova.exercicio &&
        x.carga === nova.carga &&
        x.reps === nova.reps &&
        nova.feitaEm - x.feitaEm < TOQUE_DUPLO,
    );
    if (repetida) return repetida;
    if (irmas.some((x) => x.ordem === nova.ordem)) nova.ordem = proximaOrdem(irmas);
    await banco.series.add(nova);
    return nova;
  });
}

export async function atualizarSerie(
  id: string,
  mudanca: Partial<Pick<Serie, 'exercicio' | 'carga' | 'reps' | 'reserva' | 'aquecimento'>>,
): Promise<void> {
  await banco.transaction('rw', banco.series, async () => {
    const atual = await banco.series.get(id);
    if (!atual) throw new Error('Esta série não existe mais.');
    const nova = validarSerie({ ...atual, ...mudanca });
    if (nova.aquecimento !== atual.aquecimento) nova.ordem = proximaOrdem(await mesmaLista(nova));
    await banco.series.put(nova);
    if (nova.aquecimento !== atual.aquecimento) await renumerar(atual);
  });
}

/** Apaga a série e fecha o buraco na numeração. */
export async function apagarSerie(id: string): Promise<void> {
  await banco.transaction('rw', banco.series, async () => {
    const serie = await banco.series.get(id);
    if (!serie) return;
    await banco.series.delete(id);
    await renumerar(serie);
  });
}

async function renumerar(s: Pick<Serie, 'sessao' | 'exercicioPlano' | 'aquecimento'>): Promise<void> {
  const series = await mesmaLista(s);
  await banco.series.bulkPut(series.map((x, i) => ({ ...x, ordem: i + 1 })));
}

/**
 * Treinos em que o exercício foi feito, do mais recente para o mais antigo, sem aquecimento.
 * Com `antesDaSessao`, só o que veio antes daquele treino.
 */
export async function historicoDoExercicio(ex: ExercicioId, antesDaSessao?: string): Promise<SessaoAnterior[]> {
  const series = await banco.series.where('exercicio').equals(ex).filter((s) => !s.aquecimento).toArray();
  const porSessao = new Map<string, Serie[]>();
  for (const s of series) porSessao.set(s.sessao, [...(porSessao.get(s.sessao) ?? []), s]);
  const sessoes = await banco.sessoes.bulkGet([...porSessao.keys()]);
  const limite = antesDaSessao === undefined ? undefined : await banco.sessoes.get(antesDaSessao);
  return sessoes
    .filter((s) => s !== undefined)
    .filter((s) => s.id !== antesDaSessao && (!limite || compararSessoes(s, limite) < 0))
    .sort((a, b) => compararSessoes(b, a))
    .map((s) => ({ data: s.data, series: porSessao.get(s.id)!.sort((a, b) => a.ordem - b.ordem) }));
}

const compararSessoes = (a: Sessao, b: Sessao): number => a.data.localeCompare(b.data) || a.inicio - b.inicio;

/* ------------------------------------------------------------------ *
 * Peso
 * ------------------------------------------------------------------ */

/** Uma pesagem por dia: a última vale. */
export async function registrarPeso(data: DataISO, kg: number): Promise<void> {
  await banco.pesos.put(validarPeso({ data, kg }));
}

export async function apagarPeso(data: DataISO): Promise<void> {
  await banco.pesos.delete(data);
}

/* ------------------------------------------------------------------ *
 * Alimentação
 * ------------------------------------------------------------------ */

/** O dia gravado, ou um novo a partir do cardápio de agora. */
export async function diaAlimentar(data: DataISO): Promise<DiaAlimentar> {
  validarData(data);
  return banco.transaction('rw', banco.dias, banco.config, async () => {
    const existente = await banco.dias.get(data);
    if (existente) return existente;
    const novo = criarDia(data, await lerPreferencias());
    await banco.dias.add(novo);
    return novo;
  });
}

/** Lê, muda e grava o dia em uma transação só. */
function mudarDia<T>(data: DataISO, mudar: (dia: DiaAlimentar) => T | Promise<T>): Promise<T> {
  return banco.transaction('rw', banco.dias, banco.config, async () => {
    const dia = await diaAlimentar(data);
    const resultado = await mudar(dia);
    await banco.dias.put(dia);
    return resultado;
  });
}

function acharItem(dia: DiaAlimentar, chave: string): { refeicao: DiaAlimentar['refeicoes'][number]; item: ItemDia } {
  for (const refeicao of dia.refeicoes) {
    const item = refeicao.itens.find((i) => i.chave === chave);
    if (item) return { refeicao, item };
  }
  throw new Error('Este alimento não está mais neste dia.');
}

function acharRefeicao(dia: DiaAlimentar, id: RefeicaoId): DiaAlimentar['refeicoes'][number] {
  const refeicao = dia.refeicoes.find((r) => r.id === id);
  if (!refeicao) throw new Error('Esta refeição não está neste dia.');
  return refeicao;
}

export async function marcarItem(data: DataISO, chave: string, feito: boolean): Promise<void> {
  await mudarDia(data, (dia) => {
    acharItem(dia, chave).item.feito = feito;
  });
}

export async function marcarRefeicao(data: DataISO, refeicao: RefeicaoId, feito: boolean): Promise<void> {
  await mudarDia(data, (dia) => {
    for (const item of acharRefeicao(dia, refeicao).itens) item.feito = feito;
  });
}

/** Troca um alimento só neste dia ou, com `sempre`, também no cardápio daquela refeição. */
export async function trocarItem(data: DataISO, chave: string, novo: ItemRefeicao, sempre: boolean): Promise<void> {
  const { alimento, quantidade } = validarItem(novo);
  await mudarDia(data, async (dia) => {
    const { refeicao, item } = acharItem(dia, chave);
    const original = item.trocadoDe ?? { alimento: item.alimento, quantidade: item.quantidade };
    if (sempre) {
      if (item.extra) throw new Error('Este alimento foi somado só neste dia e não faz parte do cardápio.');
      await trocarNoCardapio(data, refeicao.id, chave, original.alimento, { alimento, quantidade });
    }
    item.alimento = alimento;
    item.quantidade = quantidade;
    if (sempre || item.extra || alimento === original.alimento) delete item.trocadoDe;
    else item.trocadoDe = original;
  });
}

async function trocarNoCardapio(data: DataISO, refeicao: RefeicaoId, chave: string, de: string, para: ItemRefeicao): Promise<void> {
  const antes = await lerPreferencias();
  const cardapio = structuredClone(antes.cardapio);
  const itens = cardapio.find((r) => r.id === refeicao)?.itens ?? [];
  // A chave guarda a posição. Ela desempata quando o mesmo alimento aparece duas vezes na refeição.
  const posicao = itens.findIndex((i, n) => i.alimento === de && chave === `${refeicao}-${n}`);
  const n = posicao >= 0 ? posicao : itens.findIndex((i) => i.alimento === de);
  if (n < 0) throw new Error('Este alimento não está mais no cardápio. Faça a troca só neste dia.');
  itens[n] = para;
  await gravarPreferencias({ cardapio });
  const seguinte = somarDias(data, 1);
  const hoje = hojeISO();
  await atualizarDias(antes, { ...antes, cardapio }, seguinte > hoje ? seguinte : hoje, data);
}

/** Muda a quantidade só neste dia ou, com `sempre`, também no cardápio. */
export async function mudarQuantidade(data: DataISO, chave: string, quantidade: number, sempre = false): Promise<void> {
  const nova = validarQuantidade(quantidade);
  await banco.transaction('rw', banco.dias, banco.config, async () => {
    const { item } = acharItem(await diaAlimentar(data), chave);
    if (sempre) return trocarItem(data, chave, { alimento: item.alimento, quantidade: nova }, true);
    return mudarDia(data, (dia) => {
      acharItem(dia, chave).item.quantidade = nova;
    });
  });
}

/** Soma um alimento por fora do plano, já marcado como comido. Devolve a chave dele. */
export async function adicionarExtra(data: DataISO, refeicao: RefeicaoId, novo: ItemRefeicao): Promise<string> {
  validarRefeicao(refeicao);
  const item = validarItem(novo);
  return mudarDia(data, (dia) => {
    const chave = `extra-${novoId()}`;
    acharRefeicao(dia, refeicao).itens.push({ ...item, chave, feito: true, extra: true });
    return chave;
  });
}

export async function removerExtra(data: DataISO, chave: string): Promise<void> {
  await mudarDia(data, (dia) => {
    const { refeicao, item } = acharItem(dia, chave);
    if (!item.extra) throw new Error('Só dá para remover o que foi somado por fora do plano.');
    refeicao.itens = refeicao.itens.filter((i) => i !== item);
  });
}

/** g de creatina do dia. 0 = não tomou. */
export async function marcarCreatina(data: DataISO, g: number): Promise<void> {
  const gramas = validarCreatina(g);
  await mudarDia(data, (dia) => {
    dia.creatina = gramas;
  });
}

const intocada = (r: DiaAlimentar['refeicoes'][number], plano: Refeicao | undefined): boolean =>
  plano !== undefined &&
  r.itens.length === plano.itens.length &&
  r.itens.every((i, n) => {
    const p = plano.itens[n]!;
    return !i.feito && !i.extra && !i.trocadoDe && i.alimento === p.alimento && i.quantidade === p.quantidade;
  });

/** Leva meta e cardápio novos aos dias já criados de `desde` em diante. Refeição em que você mexeu fica como está. */
async function atualizarDias(antes: Preferencias, depois: Preferencias, desde: DataISO, menos?: DataISO): Promise<void> {
  const mesmaMeta = depois.metaKcal === antes.metaKcal && depois.metaProteina === antes.metaProteina;
  if (mesmaMeta && JSON.stringify(depois.cardapio) === JSON.stringify(antes.cardapio)) return;
  const dias = await banco.dias.where('data').aboveOrEqual(desde).toArray();
  for (const dia of dias) {
    if (dia.data === menos) continue;
    if (depois.metaKcal !== antes.metaKcal) dia.metaKcal = depois.metaKcal;
    if (depois.metaProteina !== antes.metaProteina) dia.metaProteina = depois.metaProteina;
    const novas = criarDia(dia.data, depois).refeicoes;
    const mexidas = dia.refeicoes.filter((r) => !intocada(r, antes.cardapio.find((c) => c.id === r.id)));
    dia.refeicoes = [
      ...novas.map((r) => mexidas.find((m) => m.id === r.id) ?? r),
      ...mexidas.filter((m) => !novas.some((r) => r.id === m.id)),
    ];
    await banco.dias.put(dia);
  }
}

/**
 * Resposta à sugestão de calorias. Aceita: muda a meta, o cardápio e o que falta comer no dia.
 * Um aceite por dia; dá para aceitar depois de ter dispensado.
 */
export async function responderAjuste(
  delta: 200 | -150,
  resposta: 'aceito' | 'dispensado',
  data: DataISO,
  mudancas: MudancaCardapio[] = [],
): Promise<void> {
  validarData(data);
  await banco.transaction('rw', banco.config, banco.dias, async () => {
    const antes = await lerPreferencias();
    if (antes.ajustes.some((a) => a.data === data && a.resposta === 'aceito')) return;
    const ajustes = [...antes.ajustes.filter((a) => a.data !== data), { data, delta, resposta }];
    if (resposta === 'dispensado') return gravarPreferencias({ ajustes });
    await gravarPreferencias({
      ajustes,
      metaKcal: antes.metaKcal + delta,
      ...(mudancas.length > 0 ? { cardapio: aplicarMudancas(antes.cardapio, mudancas) } : {}),
    });
    await atualizarDias(antes, await consultarPreferencias(), data);
  });
}

/* ------------------------------------------------------------------ *
 * Fotos
 * ------------------------------------------------------------------ */

const LADO_IMAGEM = 1400;
const LADO_MINIATURA = 360;

/** Reduz a foto no próprio aparelho e guarda. Nada sai daqui. */
export async function guardarFoto(arquivo: File, angulo: AnguloFoto, data: DataISO): Promise<FotoProgresso> {
  validarData(data);
  let original: ImageBitmap;
  try {
    original = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Não consegui abrir esta foto. Tente uma imagem JPG, PNG ou WebP.');
  }
  try {
    const foto: FotoProgresso = {
      // A hora na frente desempata duas fotos do mesmo dia: a mais nova fica por último.
      id: `${Date.now()}-${novoId()}`,
      data,
      mes: data.slice(0, 7),
      angulo,
      imagem: await reduzir(original, LADO_IMAGEM, 0.85),
      miniatura: await reduzir(original, LADO_MINIATURA, 0.75),
    };
    await banco.fotos.add(foto);
    return foto;
  } finally {
    original.close();
  }
}

async function reduzir(original: ImageBitmap, maiorLado: number, qualidade: number): Promise<Blob> {
  const escala = Math.min(1, maiorLado / Math.max(original.width, original.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(original.width * escala));
  canvas.height = Math.max(1, Math.round(original.height * escala));
  const pincel = canvas.getContext('2d');
  if (!pincel) throw new Error('O navegador não conseguiu preparar a foto.');
  pincel.imageSmoothingQuality = 'high';
  pincel.drawImage(original, 0, 0, canvas.width, canvas.height);
  const converter = (tipo: string) => new Promise<Blob | null>((pronto) => canvas.toBlob(pronto, tipo, qualidade));
  // O Safari não grava webp e devolve png, que fica enorme: nesse caso vai jpeg.
  const webp = await converter('image/webp');
  const blob = webp?.type === 'image/webp' ? webp : await converter('image/jpeg');
  if (!blob) throw new Error('O navegador não conseguiu preparar a foto.');
  return blob;
}

export async function apagarFoto(id: string): Promise<void> {
  await banco.fotos.delete(id);
}

/* ------------------------------------------------------------------ *
 * Armazenamento
 * ------------------------------------------------------------------ */

/** Pede ao navegador para não apagar os dados quando faltar espaço. true = garantido. */
export async function pedirArmazenamentoFixo(): Promise<boolean> {
  try {
    const { storage } = navigator;
    if (typeof storage?.persist !== 'function') return false;
    return (await storage.persisted?.()) || (await storage.persist());
  } catch {
    return false;
  }
}
