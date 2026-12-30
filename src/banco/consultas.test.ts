import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiaAlimentar, Refeicao, Serie } from '../dominio/tipos.ts';
import { CARDAPIO_PADRAO, somar } from '../logica/nutricao.ts';
import {
  adicionarExtra,
  apagarPeso,
  apagarSerie,
  atualizarSerie,
  concluirSessao,
  descartarSessao,
  diaAlimentar,
  encerrarEsquecido,
  historicoDoExercicio,
  iniciarSessao,
  lerPreferencias,
  marcarCreatina,
  marcarItem,
  marcarRefeicao,
  mudarQuantidade,
  pedirArmazenamentoFixo,
  registrarPeso,
  registrarSerie,
  removerExtra,
  responderAjuste,
  salvarPreferencias,
  sessaoAberta,
  trocarItem,
} from './consultas.ts';
import { banco } from './db.ts';

const HOJE = '2026-12-23';
const emHoje = (hora: number, minuto = 0): Date => new Date(2026, 11, 23, hora, minuto);
const HORA = 3_600_000;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: emHoje(10) });
  await banco.delete();
  await banco.open();
});
afterEach(() => vi.useRealTimers());

const novaSerie = (sessao: string, parcial: Partial<Serie> = {}): Omit<Serie, 'id' | 'feitaEm'> => ({
  sessao,
  data: HOJE,
  exercicioPlano: 'supino-reto',
  exercicio: 'supino-reto',
  ordem: 1,
  carga: 60,
  reps: 8,
  reserva: null,
  aquecimento: false,
  ...parcial,
});

const refeicao = (dia: { refeicoes: DiaAlimentar['refeicoes'] }, id: string) => dia.refeicoes.find((r) => r.id === id)!;
const doCardapio = (c: Refeicao[], id: string, alimento: string) => c.find((r) => r.id === id)!.itens.find((i) => i.alimento === alimento);

describe('preferências', () => {
  it('na primeira abertura já vêm prontas', async () => {
    const p = await lerPreferencias();
    expect(p).toMatchObject({
      perfil: {
        alturaCm: 181,
        pesoInicial: 67.6,
        dataInicio: HOJE,
        metaMin: 73,
        metaMax: 76,
        prazoMeses: 12,
        ganhoSemanalMin: 0.2,
        ganhoSemanalMax: 0.35,
        academia: 'AllpFit',
      },
      metaKcal: 2900,
      metaProteina: 145,
      creatinaG: 5,
      equipamentos: {},
      incrementos: { menorAnilha: 1.25, halter: 2, maquina: 5, polia: 5, porExercicio: {} },
      barraKg: 20,
      trocas: {},
      descansos: {},
      ajustes: [],
      som: true,
      vibracao: true,
      telaLigada: true,
    });
    expect(p.cardapio).toEqual(CARDAPIO_PADRAO);
  });

  it('a data de início é a do primeiro dia, não a de hoje', async () => {
    await lerPreferencias();
    vi.setSystemTime(new Date(2027, 1, 10));
    expect((await lerPreferencias()).perfil.dataInicio).toBe(HOJE);
  });

  it('salvar uma parte não mexe no resto', async () => {
    await salvarPreferencias({ som: false });
    await salvarPreferencias({ barraKg: 15 });
    expect(await lerPreferencias()).toMatchObject({ som: false, barraKg: 15, vibracao: true, metaKcal: 2900 });
  });

  it('guarda só o que mudou, para um padrão novo chegar a quem não mexeu', async () => {
    await salvarPreferencias({ som: false });
    expect(await banco.config.get('preferencias')).toEqual({ chave: 'preferencias', valor: { som: false } });
  });

  it('aceita função, e duas mudanças ao mesmo tempo não se atropelam', async () => {
    await Promise.all([
      salvarPreferencias((p) => ({ equipamentos: { ...p.equipamentos, 'leg-press': true } })),
      salvarPreferencias((p) => ({ equipamentos: { ...p.equipamentos, hack: false } })),
    ]);
    expect((await lerPreferencias()).equipamentos).toEqual({ 'leg-press': true, hack: false });
  });

  it('recusa valor sem sentido e não grava nada', async () => {
    await expect(salvarPreferencias({ metaKcal: Number.NaN })).rejects.toThrow();
    await expect(salvarPreferencias({ barraKg: -1 })).rejects.toThrow();
    await expect(salvarPreferencias({ trocas: { 'supino-reto': 'nao-existe' as never } })).rejects.toThrow();
    expect(await banco.config.get('preferencias')).toBeUndefined();
  });

  it('mudar a meta nos ajustes já vale para o dia de hoje', async () => {
    await diaAlimentar('2026-12-22');
    await diaAlimentar(HOJE);
    await salvarPreferencias({ metaKcal: 3000, metaProteina: 150 });
    expect(await diaAlimentar(HOJE)).toMatchObject({ metaKcal: 3000, metaProteina: 150 });
    expect(await diaAlimentar('2026-12-22')).toMatchObject({ metaKcal: 2900, metaProteina: 145 }); // ontem fica como foi
  });
});

describe('cardápio novo nos ajustes', () => {
  it('vale para hoje e para os dias seguintes, menos na refeição em que você mexeu', async () => {
    await diaAlimentar('2026-12-22');
    await marcarRefeicao(HOJE, 'almoco', true);
    await diaAlimentar('2026-12-24');
    const cardapio = structuredClone(CARDAPIO_PADRAO);
    for (const r of cardapio) for (const i of r.itens) if (i.alimento === 'arroz-branco') i.quantidade = 111;
    await salvarPreferencias({ cardapio });
    const arroz = async (data: string) =>
      (['almoco', 'jantar'] as const).map(async (r) => refeicao(await diaAlimentar(data), r).itens[0]!.quantidade);
    expect(await Promise.all(await arroz('2026-12-22'))).toEqual([250, 200]);
    expect(await Promise.all(await arroz(HOJE))).toEqual([250, 111]);
    expect(await Promise.all(await arroz('2026-12-24'))).toEqual([111, 111]);
  });
});

describe('sessões', () => {
  it('abre um treino e devolve o mesmo se tocar de novo', async () => {
    expect(await sessaoAberta()).toBeUndefined();
    const a = await iniciarSessao('superior-a', HOJE);
    expect(a).toMatchObject({ treino: 'superior-a', data: HOJE, inicio: emHoje(10).getTime(), fim: null, notas: '' });
    expect(await iniciarSessao('superior-a', HOJE)).toEqual(a);
    expect(await sessaoAberta()).toEqual(a);
    expect(await banco.sessoes.count()).toBe(1);
  });

  it('dois toques seguidos não abrem dois treinos', async () => {
    const [a, b] = await Promise.all([iniciarSessao('superior-a', HOJE), iniciarSessao('superior-a', HOJE)]);
    expect(a.id).toBe(b.id);
    expect(await banco.sessoes.count()).toBe(1);
  });

  it('treino esquecido aberto é encerrado na hora da última série', async () => {
    const velha = await iniciarSessao('superior-a', HOJE);
    vi.setSystemTime(emHoje(10, 40));
    await registrarSerie(novaSerie(velha.id));
    vi.setSystemTime(new Date(2026, 11, 24, 18));
    const nova = await iniciarSessao('superior-b', '2026-12-24');
    expect(nova.id).not.toBe(velha.id);
    expect((await banco.sessoes.get(velha.id))!.fim).toBe(emHoje(10, 40).getTime());
    expect((await sessaoAberta())!.id).toBe(nova.id);
  });

  it('ao abrir o app no dia seguinte, fecha o treino esquecido na hora da última série', async () => {
    const velha = await iniciarSessao('superior-a', HOJE);
    vi.setSystemTime(emHoje(10, 40));
    await registrarSerie(novaSerie(velha.id));
    vi.setSystemTime(new Date(2026, 11, 24, 7));
    expect(await encerrarEsquecido('2026-12-24')).toMatchObject({ id: velha.id, fim: emHoje(10, 40).getTime() });
    expect(await sessaoAberta()).toBeUndefined();
  });

  it('não fecha o treino de hoje nem o que passou da meia-noite em uso', async () => {
    const s = await iniciarSessao('superior-a', HOJE);
    vi.setSystemTime(emHoje(23));
    expect(await encerrarEsquecido(HOJE)).toBeNull();
    await registrarSerie(novaSerie(s.id));
    vi.setSystemTime(new Date(2026, 11, 24, 0, 30));
    expect(await encerrarEsquecido('2026-12-24')).toBeNull();
    expect((await sessaoAberta())!.id).toBe(s.id);
  });

  it('treino esquecido sem nenhuma série some', async () => {
    const velha = await iniciarSessao('superior-a', HOJE);
    await iniciarSessao('inferior-a', HOJE);
    expect(await banco.sessoes.get(velha.id)).toBeUndefined();
  });

  it('concluir marca a hora e guarda as notas', async () => {
    const s = await iniciarSessao('superior-a', HOJE);
    await registrarSerie(novaSerie(s.id));
    vi.setSystemTime(emHoje(11, 5));
    await concluirSessao(s.id, 'Ombro incomodou.');
    expect(await banco.sessoes.get(s.id)).toMatchObject({ fim: emHoje(11, 5).getTime(), notas: 'Ombro incomodou.' });
    expect(await sessaoAberta()).toBeUndefined();
  });

  it('concluir horas depois usa a hora da última série, para não inflar a duração', async () => {
    const s = await iniciarSessao('superior-a', HOJE);
    vi.setSystemTime(emHoje(11));
    await registrarSerie(novaSerie(s.id));
    vi.setSystemTime(emHoje(11).getTime() + 5 * HORA);
    await concluirSessao(s.id);
    expect((await banco.sessoes.get(s.id))!.fim).toBe(emHoje(11).getTime());
  });

  it('editar as notas de um treino já concluído não muda o fim', async () => {
    const s = await iniciarSessao('superior-a', HOJE);
    await registrarSerie(novaSerie(s.id));
    await concluirSessao(s.id, 'a');
    const { fim } = (await banco.sessoes.get(s.id))!;
    vi.setSystemTime(emHoje(20));
    await concluirSessao(s.id, 'b');
    await concluirSessao(s.id);
    expect(await banco.sessoes.get(s.id)).toMatchObject({ fim, notas: 'b' });
  });

  it('descartar apaga o treino e as séries dele, e só dele', async () => {
    const a = await iniciarSessao('superior-a', HOJE);
    await registrarSerie(novaSerie(a.id));
    await concluirSessao(a.id);
    const b = await iniciarSessao('inferior-a', HOJE);
    await registrarSerie(novaSerie(b.id));
    await descartarSessao(b.id);
    expect(await banco.sessoes.toCollection().primaryKeys()).toEqual([a.id]);
    expect((await banco.series.toArray()).map((s) => s.sessao)).toEqual([a.id]);
  });
});

describe('séries', () => {
  it('registra com id e hora', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    const s = await registrarSerie(novaSerie(id, { reserva: 2 }));
    expect(s.feitaEm).toBe(emHoje(10).getTime());
    expect(await banco.series.get(s.id)).toEqual(s);
  });

  it('toque duplo não registra duas vezes', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    const [a, b] = await Promise.all([registrarSerie(novaSerie(id)), registrarSerie(novaSerie(id))]);
    expect(b).toEqual(a);
    expect(await banco.series.count()).toBe(1);
  });

  it('nunca grava por cima de outra série: usa o próximo número livre', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    await registrarSerie(novaSerie(id, { ordem: 1 }));
    await registrarSerie(novaSerie(id, { ordem: 2 }));
    vi.setSystemTime(emHoje(10, 5));
    const s = await registrarSerie(novaSerie(id, { ordem: 1, reps: 6 }));
    expect(s.ordem).toBe(3);
    expect(await banco.series.count()).toBe(3);
  });

  it('aquecimento e série de trabalho têm numeração separada', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    await registrarSerie(novaSerie(id, { aquecimento: true, carga: 20 }));
    const s = await registrarSerie(novaSerie(id));
    expect(s.ordem).toBe(1);
    expect(await banco.series.count()).toBe(2);
  });

  it('recusa número inválido e treino que não existe', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    await expect(registrarSerie(novaSerie(id, { carga: -5 }))).rejects.toThrow(/carga/i);
    await expect(registrarSerie(novaSerie(id, { carga: Number.NaN }))).rejects.toThrow(/carga/i);
    await expect(registrarSerie(novaSerie(id, { reps: 7.5 }))).rejects.toThrow(/repetições/i);
    await expect(registrarSerie(novaSerie(id, { reps: -1 }))).rejects.toThrow(/repetições/i);
    await expect(registrarSerie(novaSerie('outra'))).rejects.toThrow(/treino/i);
    expect(await banco.series.count()).toBe(0);
  });

  it('corrige e apaga', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    const s = await registrarSerie(novaSerie(id));
    await atualizarSerie(s.id, { carga: 62.5, reps: 7, reserva: 1 });
    expect(await banco.series.get(s.id)).toEqual({ ...s, carga: 62.5, reps: 7, reserva: 1 });
    await expect(atualizarSerie(s.id, { carga: -1 })).rejects.toThrow(/carga/i);
    expect((await banco.series.get(s.id))!.carga).toBe(62.5);
    await apagarSerie(s.id);
    expect(await banco.series.count()).toBe(0);
    await expect(atualizarSerie(s.id, { carga: 60 })).rejects.toThrow();
  });
});

describe('numeração e data das séries', () => {
  it('apagar uma do meio fecha o buraco', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    const [, segunda] = [
      await registrarSerie(novaSerie(id, { ordem: 1, reps: 8 })),
      await registrarSerie(novaSerie(id, { ordem: 2, reps: 7 })),
      await registrarSerie(novaSerie(id, { ordem: 3, reps: 6 })),
    ];
    await apagarSerie(segunda!.id);
    const h = await historicoDoExercicio('supino-reto');
    expect(h[0]!.series.map((s) => [s.ordem, s.reps])).toEqual([[1, 8], [2, 6]]);
  });

  it('virar aquecimento renumera as duas listas', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    const a = await registrarSerie(novaSerie(id, { ordem: 1, carga: 20 }));
    const b = await registrarSerie(novaSerie(id, { ordem: 2 }));
    await atualizarSerie(a.id, { aquecimento: true });
    expect(await banco.series.get(a.id)).toMatchObject({ aquecimento: true, ordem: 1 });
    expect((await banco.series.get(b.id))!.ordem).toBe(1);
  });

  it('série feita depois da meia-noite fica na data do treino', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    expect((await registrarSerie(novaSerie(id, { data: '2026-12-24' }))).data).toBe(HOJE);
  });
});

describe('historicoDoExercicio', () => {
  async function treinar(data: string, cargas: number[], parcial: Partial<Serie> = {}): Promise<string> {
    vi.setSystemTime(new Date(`${data}T18:00:00`));
    const { id } = await iniciarSessao('superior-a', data);
    for (const [i, carga] of cargas.entries()) await registrarSerie(novaSerie(id, { data, ordem: i + 1, carga, ...parcial }));
    await concluirSessao(id);
    return id;
  }

  it('vem agrupado por treino, do mais recente para o mais antigo, com as séries em ordem', async () => {
    await treinar('2026-12-14', [60, 60, 57.5]);
    await treinar('2026-12-07', [55, 55]);
    const h = await historicoDoExercicio('supino-reto');
    expect(h.map((s) => [s.data, s.series.map((x) => x.carga)])).toEqual([
      ['2026-12-14', [60, 60, 57.5]],
      ['2026-12-07', [55, 55]],
    ]);
  });

  it('não mistura aquecimento nem outro exercício', async () => {
    const id = await treinar('2026-12-14', [60]);
    await registrarSerie(novaSerie(id, { data: '2026-12-14', carga: 20, aquecimento: true }));
    await registrarSerie(novaSerie(id, { data: '2026-12-14', exercicio: 'supino-maquina', carga: 40 }));
    expect((await historicoDoExercicio('supino-reto'))[0]!.series.map((s) => s.carga)).toEqual([60]);
    expect((await historicoDoExercicio('supino-maquina'))[0]!.series.map((s) => s.carga)).toEqual([40]);
    expect(await historicoDoExercicio('leg-press')).toEqual([]);
  });

  it('com um treino indicado, mostra só o que veio antes dele', async () => {
    await treinar('2026-12-07', [55]);
    const doMeio = await treinar('2026-12-14', [60]);
    await treinar('2026-12-21', [62.5]);
    expect((await historicoDoExercicio('supino-reto', doMeio)).map((s) => s.data)).toEqual(['2026-12-07']);
  });
});

describe('peso', () => {
  it('uma pesagem por dia: a última vale', async () => {
    await registrarPeso(HOJE, 67.6);
    await registrarPeso(HOJE, 67.849);
    expect(await banco.pesos.toArray()).toEqual([{ data: HOJE, kg: 67.85 }]);
    await apagarPeso(HOJE);
    expect(await banco.pesos.count()).toBe(0);
  });

  it('recusa peso e data impossíveis', async () => {
    for (const kg of [0, -70, 676, Number.NaN]) await expect(registrarPeso(HOJE, kg)).rejects.toThrow(/peso/i);
    await expect(registrarPeso('2026-02-30', 70)).rejects.toThrow(/data/i);
    expect(await banco.pesos.count()).toBe(0);
  });
});

describe('dia alimentar', () => {
  it('nasce do cardápio na primeira leitura e fica gravado', async () => {
    const dia = await diaAlimentar(HOJE);
    expect(dia.refeicoes.map((r) => r.id)).toEqual(['cafe', 'almoco', 'lanche', 'jantar', 'ceia']);
    expect(await banco.dias.get(HOJE)).toEqual(dia);
    expect(await diaAlimentar(HOJE)).toEqual(dia);
  });

  it('marca item e refeição, mesmo com toques ao mesmo tempo', async () => {
    const dia = await diaAlimentar(HOJE);
    const chaves = refeicao(dia, 'cafe').itens.map((i) => i.chave);
    await Promise.all(chaves.map((c) => marcarItem(HOJE, c, true)));
    expect(refeicao(await diaAlimentar(HOJE), 'cafe').itens.every((i) => i.feito)).toBe(true);
    await marcarRefeicao(HOJE, 'cafe', false);
    await marcarRefeicao(HOJE, 'almoco', true);
    const depois = await diaAlimentar(HOJE);
    expect(refeicao(depois, 'cafe').itens.some((i) => i.feito)).toBe(false);
    expect(refeicao(depois, 'almoco').itens.every((i) => i.feito)).toBe(true);
  });

  it('dá para marcar um dia que ainda não foi aberto', async () => {
    await marcarRefeicao(HOJE, 'cafe', true);
    expect(refeicao(await diaAlimentar(HOJE), 'cafe').itens.every((i) => i.feito)).toBe(true);
  });

  it('chave que não existe é erro, não silêncio', async () => {
    await expect(marcarItem(HOJE, 'cafe-99', true)).rejects.toThrow();
  });

  it('troca só hoje: o cardápio continua igual e dá para desfazer', async () => {
    const chave = refeicao(await diaAlimentar(HOJE), 'almoco').itens[0]!.chave;
    await trocarItem(HOJE, chave, { alimento: 'macarrao', quantidade: 200 }, false);
    const trocado = refeicao(await diaAlimentar(HOJE), 'almoco').itens[0]!;
    expect(trocado).toMatchObject({ chave, alimento: 'macarrao', quantidade: 200, trocadoDe: { alimento: 'arroz-branco', quantidade: 250 } });
    // a segunda troca ainda lembra do original
    await trocarItem(HOJE, chave, { alimento: 'batata', quantidade: 600 }, false);
    expect(refeicao(await diaAlimentar(HOJE), 'almoco').itens[0]!.trocadoDe).toEqual({ alimento: 'arroz-branco', quantidade: 250 });
    expect((await lerPreferencias()).cardapio).toEqual(CARDAPIO_PADRAO);
    // voltar ao original limpa a marca de troca
    await trocarItem(HOJE, chave, { alimento: 'arroz-branco', quantidade: 250 }, false);
    expect(refeicao(await diaAlimentar(HOJE), 'almoco').itens[0]).toEqual({ alimento: 'arroz-branco', quantidade: 250, chave, feito: false });
  });

  it('troca permanente muda o cardápio daquela refeição e os próximos dias', async () => {
    await diaAlimentar('2026-12-22');
    const chave = refeicao(await diaAlimentar(HOJE), 'almoco').itens[0]!.chave;
    await trocarItem(HOJE, chave, { alimento: 'macarrao', quantidade: 200 }, true);

    const { cardapio } = await lerPreferencias();
    expect(doCardapio(cardapio, 'almoco', 'macarrao')!.quantidade).toBe(200);
    expect(doCardapio(cardapio, 'almoco', 'arroz-branco')).toBeUndefined();
    expect(doCardapio(cardapio, 'jantar', 'arroz-branco')!.quantidade).toBe(200); // o jantar não foi trocado

    const hoje = refeicao(await diaAlimentar(HOJE), 'almoco').itens[0]!;
    expect(hoje.alimento).toBe('macarrao');
    expect(hoje.trocadoDe).toBeUndefined(); // agora ele é o plano
    expect(refeicao(await diaAlimentar('2026-12-24'), 'almoco').itens[0]!.alimento).toBe('macarrao');
    expect(refeicao(await diaAlimentar('2026-12-22'), 'almoco').itens[0]!.alimento).toBe('arroz-branco'); // o passado não muda
  });

  it('troca permanente depois de uma troca só de hoje acha o original no cardápio', async () => {
    const chave = refeicao(await diaAlimentar(HOJE), 'almoco').itens[0]!.chave;
    await trocarItem(HOJE, chave, { alimento: 'batata', quantidade: 600 }, false);
    await trocarItem(HOJE, chave, { alimento: 'macarrao', quantidade: 200 }, true);
    const { cardapio } = await lerPreferencias();
    expect(cardapio.find((r) => r.id === 'almoco')!.itens.map((i) => i.alimento)).toEqual(['macarrao', 'feijao-carioca', 'frango-grelhado', 'salada', 'azeite']);
  });

  it('recusa alimento desconhecido e quantidade sem sentido', async () => {
    const chave = refeicao(await diaAlimentar(HOJE), 'almoco').itens[0]!.chave;
    await expect(trocarItem(HOJE, chave, { alimento: 'pedra', quantidade: 10 }, true)).rejects.toThrow(/alimento/i);
    await expect(mudarQuantidade(HOJE, chave, 0)).rejects.toThrow(/quantidade/i);
    await expect(mudarQuantidade(HOJE, chave, Number.NaN)).rejects.toThrow(/quantidade/i);
    expect((await lerPreferencias()).cardapio).toEqual(CARDAPIO_PADRAO);
  });

  it('muda a quantidade só hoje ou para sempre', async () => {
    const chave = refeicao(await diaAlimentar(HOJE), 'almoco').itens[0]!.chave;
    await mudarQuantidade(HOJE, chave, 300);
    expect(refeicao(await diaAlimentar(HOJE), 'almoco').itens[0]!.quantidade).toBe(300);
    expect(doCardapio((await lerPreferencias()).cardapio, 'almoco', 'arroz-branco')!.quantidade).toBe(250);
    await mudarQuantidade(HOJE, chave, 280, true);
    expect(doCardapio((await lerPreferencias()).cardapio, 'almoco', 'arroz-branco')!.quantidade).toBe(280);
  });

  it('soma e tira item por fora do plano', async () => {
    const antes = await diaAlimentar(HOJE);
    const chave = await adicionarExtra(HOJE, 'lanche', { alimento: 'whey', quantidade: 30 });
    const extra = refeicao(await diaAlimentar(HOJE), 'lanche').itens.at(-1);
    expect(extra).toEqual({ alimento: 'whey', quantidade: 30, chave, feito: true, extra: true });
    await removerExtra(HOJE, chave);
    expect(await diaAlimentar(HOJE)).toEqual(antes);
    await expect(removerExtra(HOJE, 'lanche-0')).rejects.toThrow(); // item do plano não se apaga
  });

  it('creatina do dia', async () => {
    await marcarCreatina(HOJE, 5);
    expect((await diaAlimentar(HOJE)).creatina).toBe(5);
    await marcarCreatina(HOJE, 0);
    expect((await diaAlimentar(HOJE)).creatina).toBe(0);
    await expect(marcarCreatina(HOJE, -1)).rejects.toThrow(/creatina/i);
  });
});

describe('responderAjuste', () => {
  const maisArroz = [
    { refeicao: 'almoco' as const, alimento: 'arroz-branco', delta: 80 },
    { refeicao: 'jantar' as const, alimento: 'arroz-branco', delta: 80 },
  ];

  it('aceito: muda a meta, o cardápio e registra', async () => {
    await responderAjuste(200, 'aceito', HOJE, maisArroz);
    const p = await lerPreferencias();
    expect(p.metaKcal).toBe(3100);
    expect(doCardapio(p.cardapio, 'almoco', 'arroz-branco')!.quantidade).toBe(330);
    expect(p.ajustes).toEqual([{ data: HOJE, delta: 200, resposta: 'aceito' }]);
    const soma = somar(p.cardapio.flatMap((r) => r.itens)).kcal;
    expect(soma).toBeGreaterThan(3080);
    expect(soma).toBeLessThan(3140);
  });

  it('aceito no meio do dia: o que já foi comido fica, o resto muda', async () => {
    await marcarRefeicao(HOJE, 'almoco', true);
    await responderAjuste(200, 'aceito', HOJE, maisArroz);
    const dia = await diaAlimentar(HOJE);
    expect(dia.metaKcal).toBe(3100);
    expect(refeicao(dia, 'almoco').itens[0]).toMatchObject({ quantidade: 250, feito: true });
    expect(refeicao(dia, 'jantar').itens[0]).toMatchObject({ quantidade: 280, feito: false });
  });

  it('refeição em que você mexeu hoje não é refeita', async () => {
    const chave = refeicao(await diaAlimentar(HOJE), 'jantar').itens[0]!.chave;
    await mudarQuantidade(HOJE, chave, 150);
    await adicionarExtra(HOJE, 'almoco', { alimento: 'whey', quantidade: 30 });
    await responderAjuste(200, 'aceito', HOJE, maisArroz);
    const dia = await diaAlimentar(HOJE);
    expect(refeicao(dia, 'jantar').itens[0]!.quantidade).toBe(150);
    expect(refeicao(dia, 'almoco').itens.at(-1)!.alimento).toBe('whey');
  });

  it('−150 também funciona, e sem mudanças escolhidas só a meta muda', async () => {
    await responderAjuste(-150, 'aceito', HOJE);
    const p = await lerPreferencias();
    expect(p.metaKcal).toBe(2750);
    expect(p.cardapio).toEqual(CARDAPIO_PADRAO);
  });

  it('dispensado: só registra', async () => {
    await responderAjuste(200, 'dispensado', HOJE, maisArroz);
    const p = await lerPreferencias();
    expect(p.metaKcal).toBe(2900);
    expect(p.cardapio).toEqual(CARDAPIO_PADRAO);
    expect(p.ajustes).toEqual([{ data: HOJE, delta: 200, resposta: 'dispensado' }]);
  });

  it('toque duplo não soma duas vezes', async () => {
    await Promise.all([responderAjuste(200, 'aceito', HOJE, maisArroz), responderAjuste(200, 'aceito', HOJE, maisArroz)]);
    const p = await lerPreferencias();
    expect(p.metaKcal).toBe(3100);
    expect(p.ajustes).toHaveLength(1);
  });

  it('dá para aceitar depois de dispensar no mesmo dia', async () => {
    await responderAjuste(200, 'dispensado', HOJE);
    await responderAjuste(200, 'aceito', HOJE, maisArroz);
    const p = await lerPreferencias();
    expect(p.metaKcal).toBe(3100);
    expect(p.ajustes).toEqual([{ data: HOJE, delta: 200, resposta: 'aceito' }]);
  });
});

describe('pedirArmazenamentoFixo', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sem suporte no navegador devolve false, sem erro', async () => {
    vi.stubGlobal('navigator', {});
    expect(await pedirArmazenamentoFixo()).toBe(false);
  });

  it('não pede de novo quando já está garantido', async () => {
    const persist = vi.fn(async () => true);
    vi.stubGlobal('navigator', { storage: { persisted: async () => true, persist } });
    expect(await pedirArmazenamentoFixo()).toBe(true);
    expect(persist).not.toHaveBeenCalled();
    vi.stubGlobal('navigator', { storage: { persisted: async () => false, persist } });
    expect(await pedirArmazenamentoFixo()).toBe(true);
    expect(persist).toHaveBeenCalledOnce();
  });
});
