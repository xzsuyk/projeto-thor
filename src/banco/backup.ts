import type { AnguloFoto, DataISO, DiaAlimentar, FotoProgresso, Preferencias, RegistroPeso, Serie, Sessao } from '../dominio/tipos.ts';
import { lerPreferencias } from './consultas.ts';
import { banco } from './db.ts';
import {
  ehObjeto,
  lista,
  semRepetir,
  validarData,
  validarDia,
  validarPeso,
  validarPreferencias,
  validarSerie,
  validarSessao,
} from './validar.ts';

/*
 * Arquivo de backup: JSON com { app, versao, exportadoEm, dados }.
 * Quando o formato mudar, some 1 em VERSAO e converta os antigos em `lerArquivo`.
 */

const APP = 'projeto-thor';
const VERSAO = 1;

const ANGULOS: Record<AnguloFoto, true> = { frente: true, lado: true, costas: true };

interface Dados {
  sessoes: Sessao[];
  series: Serie[];
  pesos: RegistroPeso[];
  dias: DiaAlimentar[];
  preferencias: Partial<Preferencias>;
  inicio: DataISO;
  /** null = o arquivo não traz fotos. */
  fotos: FotoProgresso[] | null;
}

export interface ResumoImportacao {
  sessoes: number;
  series: number;
  pesos: number;
  dias: number;
  fotos: number;
}

const TABELAS = [banco.sessoes, banco.series, banco.pesos, banco.dias, banco.fotos, banco.config];

/* ------------------------------------------------------------------ *
 * Exportar
 * ------------------------------------------------------------------ */

export async function exportarBackup({ fotos }: { fotos: boolean }): Promise<Blob> {
  await lerPreferencias(); // garante que o dia de início já está gravado
  const { imagens, ...dados } = await banco.transaction('r', TABELAS, async () => {
    const config = await banco.config.toArray();
    return {
      sessoes: await banco.sessoes.toArray(),
      series: await banco.series.toArray(),
      pesos: await banco.pesos.toArray(),
      dias: await banco.dias.toArray(),
      preferencias: config.find((c) => c.chave === 'preferencias')?.valor ?? {},
      inicio: config.find((c) => c.chave === 'inicio')?.valor,
      imagens: fotos ? await banco.fotos.toArray() : null,
    };
  });

  const partes: BlobPart[] = [];
  if (imagens) {
    // Uma foto por pedaço: juntar tudo em um texto só estoura a memória do celular.
    for (const f of imagens) {
      const texto = JSON.stringify({ ...f, imagem: await paraDataUrl(f.imagem), miniatura: await paraDataUrl(f.miniatura) });
      partes.push(partes.length === 0 ? texto : `,${texto}`);
    }
  }
  const topo = JSON.stringify({ app: APP, versao: VERSAO, exportadoEm: new Date().toISOString() }).slice(0, -1);
  const corpo = JSON.stringify(dados).slice(0, -1);
  return new Blob([topo, ',"dados":', corpo, ...(imagens ? [',"fotos":[', ...partes, ']'] : []), '}}'], { type: 'application/json' });
}

async function paraDataUrl(b: Blob): Promise<string> {
  const bytes = new Uint8Array(await b.arrayBuffer());
  let binario = '';
  for (let i = 0; i < bytes.length; i += 8192) binario += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return `data:${b.type};base64,${btoa(binario)}`;
}

/* ------------------------------------------------------------------ *
 * Ler e conferir
 * ------------------------------------------------------------------ */

const NAO_E_BACKUP = 'Este arquivo não é um backup do Projeto Thor.';

async function lerArquivo(arquivo: Blob): Promise<Dados> {
  let j: unknown;
  try {
    j = JSON.parse(await arquivo.text());
  } catch {
    throw new Error(NAO_E_BACKUP);
  }
  if (!ehObjeto(j) || j.app !== APP) throw new Error(NAO_E_BACKUP);
  if (typeof j.versao !== 'number' || !Number.isInteger(j.versao) || j.versao < 1) {
    throw new Error('A versão deste backup não foi reconhecida.');
  }
  if (j.versao > VERSAO) throw new Error('Este backup foi feito em uma versão mais nova do app. Atualize o app e tente de novo.');
  if (!ehObjeto(j.dados)) throw new Error('Este backup está incompleto.');
  return conferir(j.dados);
}

function conferir(d: Record<string, unknown>): Dados {
  const sessoes = lista(d.sessoes, 'O backup está sem a lista de treinos.').map(validarSessao);
  const series = lista(d.series, 'O backup está sem a lista de séries.').map(validarSerie);
  const pesos = lista(d.pesos, 'O backup está sem a lista de pesagens.').map(validarPeso);
  const dias = lista(d.dias, 'O backup está sem a lista de dias de alimentação.').map(validarDia);
  const fotos = d.fotos === undefined ? null : lista(d.fotos, 'A lista de fotos do backup está quebrada.').map(validarFoto);

  semRepetir(sessoes, (s) => s.id, 'treino');
  semRepetir(series, (s) => s.id, 'série');
  semRepetir(pesos, (p) => p.data, 'pesagem no mesmo dia');
  semRepetir(dias, (x) => x.data, 'dia de alimentação');
  if (fotos) semRepetir(fotos, (f) => f.id, 'foto');

  const ids = new Set(sessoes.map((s) => s.id));
  if (series.some((s) => !ids.has(s.sessao))) throw new Error('O backup tem série de um treino que não está no arquivo.');

  return {
    sessoes: encerrarAbertas(sessoes, series),
    series,
    pesos,
    dias,
    preferencias: validarPreferencias(d.preferencias),
    inicio: validarData(d.inicio),
    fotos,
  };
}

/** Treino em andamento no outro aparelho entra encerrado na última série. Sem nenhuma série, não entra. */
function encerrarAbertas(sessoes: Sessao[], series: Serie[]): Sessao[] {
  return sessoes.flatMap((s) => {
    if (s.fim !== null) return [s];
    const horas = series.filter((x) => x.sessao === s.id).map((x) => x.feitaEm);
    return horas.length === 0 ? [] : [{ ...s, fim: Math.max(s.inicio, ...horas) }];
  });
}

function validarFoto(x: unknown): FotoProgresso {
  if (!ehObjeto(x) || typeof x.id !== 'string' || x.id === '') throw new Error('Uma foto do backup está quebrada.');
  if (typeof x.angulo !== 'string' || !Object.hasOwn(ANGULOS, x.angulo)) throw new Error('Uma foto do backup tem um ângulo desconhecido.');
  const data = validarData(x.data);
  return {
    id: x.id,
    data,
    mes: data.slice(0, 7),
    angulo: x.angulo as AnguloFoto,
    imagem: deDataUrl(x.imagem),
    miniatura: deDataUrl(x.miniatura),
  };
}

function deDataUrl(x: unknown): Blob {
  const inicio = typeof x === 'string' ? /^data:(image\/(?:webp|jpeg|png));base64,/.exec(x) : null;
  if (!inicio) throw new Error('Uma foto do backup não é uma imagem.');
  try {
    const binario = atob((x as string).slice(inicio[0].length));
    if (binario.length === 0) throw new Error('vazia');
    return new Blob([Uint8Array.from(binario, (c) => c.charCodeAt(0))], { type: inicio[1] });
  } catch {
    throw new Error('Uma foto do backup está cortada.');
  }
}

/* ------------------------------------------------------------------ *
 * Importar
 * ------------------------------------------------------------------ */

/**
 * - `substituir`: o aparelho fica igual ao arquivo. Se o arquivo não traz fotos, as do aparelho continuam.
 * - `mesclar`: fica o que já existe no aparelho e entra o que falta.
 *
 * Confere o arquivo inteiro antes e grava em uma transação: ou entra tudo, ou nada muda.
 */
export async function importarBackup(arquivo: Blob, modo: 'substituir' | 'mesclar'): Promise<ResumoImportacao> {
  const dados = await lerArquivo(arquivo);
  // A função precisa ser `async`: é assim que o Dexie reconhece os `await` nativos e segura a transação aberta.
  return banco.transaction('rw', TABELAS, async () => (modo === 'substituir' ? await substituir(dados) : await mesclar(dados)));
}

async function substituir(d: Dados): Promise<ResumoImportacao> {
  for (const tabela of TABELAS) if (tabela !== banco.fotos || d.fotos) await tabela.clear();
  await gravarConfig(d.preferencias, d.inicio);
  return acrescentar(d);
}

async function mesclar(d: Dados): Promise<ResumoImportacao> {
  const [sessoes, series, pesos, dias, fotos] = await Promise.all([
    banco.sessoes.toCollection().primaryKeys(),
    banco.series.toArray(),
    banco.pesos.toCollection().primaryKeys(),
    banco.dias.toArray(),
    banco.fotos.toCollection().primaryKeys(),
  ]);

  // O app cria o dia de hoje sozinho. Se ninguém mexeu nele, o do arquivo vale mais.
  const doArquivo = new Map(d.dias.map((x) => [x.data, x]));
  const trocaveis = dias.filter((x) => intocado(x) && doArquivo.has(x.data) && !intocado(doArquivo.get(x.data)!)).map((x) => x.data);
  await banco.dias.bulkDelete(trocaveis);
  const diasQueFicam = new Set(dias.map((x) => x.data).filter((data) => !trocaveis.includes(data)));

  const lugar = (s: Serie): string => `${s.sessao}|${s.exercicioPlano}|${s.aquecimento}|${s.ordem}`;
  const idsDeSerie = new Set(series.map((s) => s.id));
  const lugares = new Set(series.map(lugar));

  await mesclarConfig(d);
  return acrescentar({
    sessoes: semOs(d.sessoes, new Set(sessoes), (s) => s.id),
    series: d.series.filter((s) => !idsDeSerie.has(s.id) && !lugares.has(lugar(s))),
    pesos: semOs(d.pesos, new Set(pesos), (p) => p.data),
    dias: semOs(d.dias, diasQueFicam, (x) => x.data),
    fotos: semOs(d.fotos ?? [], new Set(fotos), (f) => f.id),
  });
}

const semOs = <T>(itens: T[], existentes: ReadonlySet<string>, chave: (item: T) => string): T[] =>
  itens.filter((i) => !existentes.has(chave(i)));

const intocado = (dia: DiaAlimentar): boolean =>
  dia.creatina === 0 && dia.refeicoes.every((r) => r.itens.every((i) => !i.feito && !i.extra && !i.trocadoDe));

async function acrescentar(d: Pick<Dados, 'sessoes' | 'series' | 'pesos' | 'dias' | 'fotos'>): Promise<ResumoImportacao> {
  const fotos = d.fotos ?? [];
  await banco.sessoes.bulkAdd(d.sessoes);
  await banco.series.bulkAdd(d.series);
  await banco.pesos.bulkAdd(d.pesos);
  await banco.dias.bulkAdd(d.dias);
  await banco.fotos.bulkAdd(fotos);
  return { sessoes: d.sessoes.length, series: d.series.length, pesos: d.pesos.length, dias: d.dias.length, fotos: fotos.length };
}

async function gravarConfig(preferencias: Partial<Preferencias>, inicio: DataISO): Promise<void> {
  await banco.config.put({ chave: 'inicio', valor: inicio });
  if (Object.keys(preferencias).length > 0) await banco.config.put({ chave: 'preferencias', valor: preferencias });
}

/** O que você já ajustou neste aparelho vale mais. Listas e mapas se somam. Fica o dia de início mais antigo. */
async function mesclarConfig({ preferencias: doArquivo, inicio }: Dados): Promise<void> {
  const config = await banco.config.toArray();
  const daqui = config.find((c) => c.chave === 'preferencias')?.valor ?? {};
  const inicioDaqui = config.find((c) => c.chave === 'inicio')?.valor;

  const juntas: Partial<Preferencias> = { ...doArquivo, ...daqui };
  if (doArquivo.equipamentos && daqui.equipamentos) juntas.equipamentos = { ...doArquivo.equipamentos, ...daqui.equipamentos };
  if (doArquivo.trocas && daqui.trocas) juntas.trocas = { ...doArquivo.trocas, ...daqui.trocas };
  if (doArquivo.series && daqui.series) juntas.series = { ...doArquivo.series, ...daqui.series };
  if (doArquivo.descansos && daqui.descansos) juntas.descansos = { ...doArquivo.descansos, ...daqui.descansos };
  if (doArquivo.ajustes && daqui.ajustes) {
    const datas = new Set(daqui.ajustes.map((a) => a.data));
    juntas.ajustes = [...daqui.ajustes, ...doArquivo.ajustes.filter((a) => !datas.has(a.data))].sort((a, b) => a.data.localeCompare(b.data));
  }
  await gravarConfig(juntas, inicioDaqui && inicioDaqui < inicio ? inicioDaqui : inicio);
}
