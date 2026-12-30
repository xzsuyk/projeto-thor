import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FotoProgresso } from '../dominio/tipos.ts';
import { exportarBackup, importarBackup } from './backup.ts';
import {
  concluirSessao,
  diaAlimentar,
  iniciarSessao,
  lerPreferencias,
  marcarRefeicao,
  registrarPeso,
  registrarSerie,
  responderAjuste,
  salvarPreferencias,
} from './consultas.ts';
import { banco } from './db.ts';

const HOJE = '2026-12-23';

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 23, 10) });
  await limpar();
});
afterEach(() => vi.useRealTimers());

async function limpar(): Promise<void> {
  await banco.delete();
  await banco.open();
}

const foto = (id: string): FotoProgresso => ({
  id,
  data: HOJE,
  mes: '2026-12',
  angulo: 'frente',
  imagem: new Blob([new Uint8Array([0, 1, 2, 253, 254, 255])], { type: 'image/webp' }),
  miniatura: new Blob([new Uint8Array([9, 8, 7])], { type: 'image/jpeg' }),
});

/** Um pouco de tudo, como no uso real. */
async function encher(): Promise<void> {
  await salvarPreferencias({ som: false, equipamentos: { 'leg-press': true } });
  const { id } = await iniciarSessao('superior-a', HOJE);
  for (const ordem of [1, 2, 3]) {
    await registrarSerie({ sessao: id, data: HOJE, exercicioPlano: 'supino-reto', exercicio: 'supino-reto', ordem, carga: 60, reps: 8, reserva: 2, aquecimento: false });
  }
  await concluirSessao(id, 'Bom treino.');
  await registrarPeso('2026-12-22', 67.4);
  await registrarPeso(HOJE, 67.6);
  await marcarRefeicao(HOJE, 'cafe', true);
  await responderAjuste(200, 'aceito', HOJE, [{ refeicao: 'almoco', alimento: 'arroz-branco', delta: 80 }]);
  await banco.fotos.add(foto('f1'));
}

async function bytes(b: Blob): Promise<number[]> {
  return [...new Uint8Array(await b.arrayBuffer())];
}

/** Retrato do banco inteiro, com os bytes das fotos, para comparar antes e depois. */
async function retrato(): Promise<unknown> {
  const fotos = await banco.fotos.toArray();
  return {
    sessoes: await banco.sessoes.toArray(),
    series: await banco.series.orderBy('id').toArray(),
    pesos: await banco.pesos.toArray(),
    dias: await banco.dias.toArray(),
    config: await banco.config.toArray(),
    fotos: await Promise.all(fotos.map(async (f) => ({ ...f, imagem: [f.imagem.type, ...(await bytes(f.imagem))], miniatura: [f.miniatura.type, ...(await bytes(f.miniatura))] }))),
  };
}

const ler = async (b: Blob) => JSON.parse(await b.text());
const arquivo = (x: unknown): Blob => new Blob([typeof x === 'string' ? x : JSON.stringify(x)], { type: 'application/json' });

describe('exportarBackup', () => {
  it('leva o cabeçalho e só inclui fotos quando pedido', async () => {
    await encher();
    const sem = await exportarBackup({ fotos: false });
    expect(sem.type).toBe('application/json');
    const j = await ler(sem);
    expect(j).toMatchObject({ app: 'projeto-thor', versao: 1, exportadoEm: new Date(2026, 11, 23, 10).toISOString() });
    expect(j.dados.fotos).toBeUndefined();
    expect(j.dados.series).toHaveLength(3);
    const com = await ler(await exportarBackup({ fotos: true }));
    expect(com.dados.fotos[0].imagem).toBe('data:image/webp;base64,AAEC/f7/');
  });

  it('banco vazio também exporta e volta', async () => {
    const b = await exportarBackup({ fotos: true });
    expect(await importarBackup(b, 'substituir')).toEqual({ sessoes: 0, series: 0, pesos: 0, dias: 0, fotos: 0 });
  });
});

describe('importarBackup, substituir', () => {
  it('devolve tudo como estava, fotos inclusive', async () => {
    await encher();
    const antes = await retrato();
    const b = await exportarBackup({ fotos: true });
    await limpar();
    expect(await importarBackup(b, 'substituir')).toEqual({ sessoes: 1, series: 3, pesos: 2, dias: 1, fotos: 1 });
    expect(await retrato()).toEqual(antes);
    expect((await lerPreferencias()).metaKcal).toBe(3100);
  });

  it('apaga o que não está no arquivo', async () => {
    await registrarPeso('2026-12-01', 67);
    const b = await exportarBackup({ fotos: false });
    await registrarPeso('2026-12-02', 68);
    await salvarPreferencias({ som: false });
    await importarBackup(b, 'substituir');
    expect((await banco.pesos.toArray()).map((p) => p.data)).toEqual(['2026-12-01']);
    expect((await lerPreferencias()).som).toBe(true);
  });

  it('arquivo sem fotos não apaga as fotos do aparelho', async () => {
    await encher();
    const b = await exportarBackup({ fotos: false });
    await importarBackup(b, 'substituir');
    expect(await banco.fotos.count()).toBe(1);
  });

  it('mantém a data de início do arquivo', async () => {
    const b = await exportarBackup({ fotos: false });
    vi.setSystemTime(new Date(2027, 5, 1));
    await limpar(); // celular novo, meses depois
    await importarBackup(b, 'substituir');
    expect((await lerPreferencias()).perfil.dataInicio).toBe(HOJE);
  });

  it('treino que estava aberto no arquivo entra como concluído', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    vi.setSystemTime(new Date(2026, 11, 23, 10, 30));
    await registrarSerie({ sessao: id, data: HOJE, exercicioPlano: 'supino-reto', exercicio: 'supino-reto', ordem: 1, carga: 60, reps: 8, reserva: null, aquecimento: false });
    const b = await exportarBackup({ fotos: false });
    await limpar();
    await importarBackup(b, 'substituir');
    expect((await banco.sessoes.get(id))!.fim).toBe(new Date(2026, 11, 23, 10, 30).getTime());
  });
});

describe('importarBackup, mesclar', () => {
  it('fica com o que já existe e soma o que falta', async () => {
    await encher();
    const b = await exportarBackup({ fotos: true });
    await limpar();
    await registrarPeso(HOJE, 70); // já existe no arquivo com 67,6
    await registrarPeso('2026-12-20', 67);
    await salvarPreferencias({ som: true, barraKg: 15, equipamentos: { hack: false } });

    expect(await importarBackup(b, 'mesclar')).toEqual({ sessoes: 1, series: 3, pesos: 1, dias: 1, fotos: 1 });
    expect(await banco.pesos.toArray()).toEqual([
      { data: '2026-12-20', kg: 67 },
      { data: '2026-12-22', kg: 67.4 },
      { data: HOJE, kg: 70 },
    ]);
    const p = await lerPreferencias();
    expect(p.som).toBe(true);
    expect(p.barraKg).toBe(15);
    expect(p.metaKcal).toBe(3100); // só o arquivo tinha
    expect(p.equipamentos).toEqual({ hack: false, 'leg-press': true });
    expect(p.ajustes).toHaveLength(1);
  });

  it('dia que o app criou sozinho e ninguém mexeu dá lugar ao do arquivo', async () => {
    await encher();
    const b = await exportarBackup({ fotos: false });
    const cheio = await banco.dias.get(HOJE);
    await limpar();
    await diaAlimentar(HOJE); // celular novo: abriu a tela antes de importar
    expect((await importarBackup(b, 'mesclar')).dias).toBe(1);
    expect(await banco.dias.get(HOJE)).toEqual(cheio);
    await marcarRefeicao(HOJE, 'almoco', true);
    expect((await importarBackup(b, 'mesclar')).dias).toBe(0);
  });

  it('importar o mesmo arquivo duas vezes não duplica nada', async () => {
    await encher();
    const b = await exportarBackup({ fotos: true });
    const antes = await retrato();
    expect(await importarBackup(b, 'mesclar')).toEqual({ sessoes: 0, series: 0, pesos: 0, dias: 0, fotos: 0 });
    expect(await retrato()).toEqual(antes);
  });

  it('não encerra nem duplica o treino em andamento', async () => {
    const { id } = await iniciarSessao('superior-a', HOJE);
    await registrarSerie({ sessao: id, data: HOJE, exercicioPlano: 'supino-reto', exercicio: 'supino-reto', ordem: 1, carga: 60, reps: 8, reserva: null, aquecimento: false });
    const b = await exportarBackup({ fotos: false });
    await importarBackup(b, 'mesclar');
    expect((await banco.sessoes.get(id))!.fim).toBeNull();
  });

  it('fica com a data de início mais antiga', async () => {
    const velho = await exportarBackup({ fotos: false }); // início em 23/12/2026
    vi.setSystemTime(new Date(2027, 5, 1));
    await limpar();
    await importarBackup(velho, 'mesclar');
    expect((await lerPreferencias()).perfil.dataInicio).toBe(HOJE);
  });
});

describe('arquivo ruim', () => {
  const serie = { id: 'x1', sessao: 's1', data: HOJE, exercicioPlano: 'supino-reto', exercicio: 'supino-reto', ordem: 1, carga: 60, reps: 8, reserva: null, aquecimento: false, feitaEm: 5 };
  const sessao = { id: 's1', treino: 'superior-a', data: HOJE, inicio: 1, fim: 9, notas: '' };
  const base = (dados: Record<string, unknown> = {}, topo: Record<string, unknown> = {}) => ({
    app: 'projeto-thor',
    versao: 1,
    exportadoEm: '2026-12-23T13:00:00.000Z',
    dados: { sessoes: [], series: [], pesos: [], dias: [], preferencias: {}, inicio: HOJE, ...dados },
    ...topo,
  });

  const casos: [nome: string, conteudo: unknown, mensagem: RegExp][] = [
    ['não é JSON', 'isto não é um backup', /não é um backup/i],
    ['arquivo vazio', '', /não é um backup/i],
    ['JSON de outro app', { app: 'outro', versao: 1, dados: {} }, /não é um backup/i],
    ['JSON que é só uma lista', [1, 2], /não é um backup/i],
    ['null', 'null', /não é um backup/i],
    ['versão mais nova', base({}, { versao: 2 }), /versão mais nova/i],
    ['versão sem sentido', base({}, { versao: 'um' }), /versão/i],
    ['versão zero', base({}, { versao: 0 }), /versão/i],
    ['sem os dados', base({}, { dados: null }), /incompleto/i],
    ['lista faltando', base({ series: undefined }), /séries/i],
    ['data que não existe', base({ pesos: [{ data: '2026-02-30', kg: 70 }] }), /data/i],
    ['peso em texto', base({ pesos: [{ data: HOJE, kg: '70' }] }), /peso/i],
    ['peso impossível', base({ pesos: [{ data: HOJE, kg: 7000 }] }), /peso/i],
    ['pesagem repetida', base({ pesos: [{ data: HOJE, kg: 70 }, { data: HOJE, kg: 71 }] }), /repetid/i],
    ['exercício desconhecido', base({ sessoes: [sessao], series: [{ ...serie, exercicio: 'supino-lunar' }] }), /exercício/i],
    ['treino desconhecido', base({ sessoes: [{ ...sessao, treino: 'superior-z' }] }), /treino/i],
    ['série sem treino', base({ series: [serie] }), /treino/i],
    ['carga negativa', base({ sessoes: [sessao], series: [{ ...serie, carga: -1 }] }), /carga/i],
    ['repetições quebradas', base({ sessoes: [sessao], series: [{ ...serie, reps: 7.5 }] }), /repetições/i],
    ['id repetido', base({ sessoes: [sessao, sessao] }), /repetid/i],
    ['dia sem refeições', base({ dias: [{ data: HOJE, creatina: 0, metaKcal: 2900, metaProteina: 145 }] }), /refeiç/i],
    ['meta sem sentido', base({ preferencias: { metaKcal: -5 } }), /calorias/i],
    ['preferência de tipo errado', base({ preferencias: { som: 'sim' } }), /som/i],
    ['foto que não é imagem', base({ fotos: [{ id: 'f', data: HOJE, mes: '2026-12', angulo: 'frente', imagem: 'data:text/html;base64,PGI+', miniatura: 'data:image/webp;base64,AAEC' }] }), /foto/i],
    ['foto cortada', base({ fotos: [{ id: 'f', data: HOJE, mes: '2026-12', angulo: 'frente', imagem: 'data:image/webp;base64,@@@', miniatura: 'data:image/webp;base64,AAEC' }] }), /foto/i],
    ['ângulo desconhecido', base({ fotos: [{ id: 'f', data: HOJE, mes: '2026-12', angulo: 'cima', imagem: 'data:image/webp;base64,AAEC', miniatura: 'data:image/webp;base64,AAEC' }] }), /foto/i],
  ];

  it.each(casos)('%s: avisa e não mexe em nada', async (_, conteudo, mensagem) => {
    await encher();
    const antes = await retrato();
    for (const modo of ['substituir', 'mesclar'] as const) {
      await expect(importarBackup(arquivo(conteudo), modo)).rejects.toThrow(mensagem);
    }
    expect(await retrato()).toEqual(antes);
  });

  it('o arquivo base destes testes é válido', async () => {
    await expect(importarBackup(arquivo(base({ sessoes: [sessao], series: [serie] })), 'substituir')).resolves.toMatchObject({ sessoes: 1, series: 1 });
  });

  it('falha no meio da gravação desfaz tudo', async () => {
    await encher();
    const antes = await retrato();
    const b = await exportarBackup({ fotos: false });
    const falha = vi.spyOn(banco.dias, 'bulkAdd').mockImplementation(() => {
      throw new Error('disco cheio');
    });
    await expect(importarBackup(b, 'substituir')).rejects.toThrow('disco cheio');
    falha.mockRestore();
    expect(await retrato()).toEqual(antes);
  });

  it('campos desconhecidos são ignorados, não gravados', async () => {
    const b = arquivo(base({ pesos: [{ data: HOJE, kg: 70, lixo: '<script>' }] }));
    await importarBackup(b, 'substituir');
    expect(await banco.pesos.get(HOJE)).toEqual({ data: HOJE, kg: 70 });
  });
});
