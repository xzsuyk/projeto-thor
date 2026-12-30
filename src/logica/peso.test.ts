import { describe, expect, it } from 'vitest';
import type { AjusteCaloria, Perfil, RegistroPeso } from '../dominio/tipos.ts';
import { somarDias } from './datas.ts';
import { avaliarPeso, mediasSemanais, pesoEm, projetarMeta } from './peso.ts';

const HOJE = '2026-12-23';
const perfil: Perfil = {
  alturaCm: 181,
  pesoInicial: 67.6,
  dataInicio: '2026-10-01',
  metaMin: 73,
  metaMax: 76,
  prazoMeses: 12,
  ganhoSemanalMin: 0.2,
  ganhoSemanalMax: 0.35,
  academia: 'AllpFit',
};

/** `medias[0]` é a semana que termina hoje, `medias[1]` a anterior… `porSemana` pesagens iguais em cada janela. */
function pesagens(medias: (number | null)[], porSemana = 3, hoje = HOJE): RegistroPeso[] {
  return medias.flatMap((kg, semana) =>
    kg === null
      ? []
      : Array.from({ length: porSemana }, (_, i) => ({ data: somarDias(hoje, -7 * semana - i * 2), kg })),
  );
}

const avaliar = (pesos: RegistroPeso[], ajustes: AjusteCaloria[] = [], hoje = HOJE, p = perfil) =>
  avaliarPeso({ pesos, ajustes, perfil: p, hoje });

describe('mediasSemanais', () => {
  it('agrupa de segunda a domingo e ordena', () => {
    const medias = mediasSemanais([
      { data: '2026-12-23', kg: 68.4 },
      { data: '2026-12-13', kg: 67.8 }, // domingo
      { data: '2026-12-14', kg: 68 }, // segunda
      { data: '2026-12-20', kg: 68.2 }, // domingo da mesma semana
    ]);
    expect(medias).toEqual([
      { semana: '2026-12-07', media: 67.8, pesagens: 1 },
      { semana: '2026-12-14', media: 68.1, pesagens: 2 },
      { semana: '2026-12-21', media: 68.4, pesagens: 1 },
    ]);
  });

  it('atravessa a virada do ano', () => {
    const medias = mediasSemanais([
      { data: '2026-12-31', kg: 68 },
      { data: '2027-01-02', kg: 69 },
    ]);
    expect(medias).toEqual([{ semana: '2026-12-28', media: 68.5, pesagens: 2 }]);
  });

  it('sem pesagem devolve lista vazia', () => {
    expect(mediasSemanais([])).toEqual([]);
  });
});

describe('avaliarPeso: sem dados', () => {
  it('nenhuma pesagem', () => {
    const a = avaliar([]);
    expect(a).toMatchObject({ situacao: 'sem-dados', ritmo: null, sugestao: null, confianca: 'baixa' });
    expect(a.mensagem.length).toBeGreaterThan(20);
  });

  it('pesagens só desta semana ainda não dão ritmo, e diz quando dá', () => {
    const a = avaliar([
      { data: '2026-12-21', kg: 67.6 },
      { data: '2026-12-23', kg: 67.8 },
    ]);
    expect(a.situacao).toBe('sem-dados');
    expect(a.ritmo).toBeNull();
    expect(a.mensagem).toContain('12 dias'); // a primeira pesagem faz 14 dias em 04/01
  });

  it('parou de se pesar há mais de uma semana', () => {
    const a = avaliar(pesagens([null, 68, 67.8, 67.6]));
    expect(a.situacao).toBe('sem-dados');
    expect(a.sugestao).toBeNull();
    expect(a.mensagem).toContain('7 dias');
  });

  it('ignora pesagem com data no futuro', () => {
    const futuro = [{ data: '2026-12-30', kg: 90 }];
    expect(avaliar([...pesagens([68, 68, 68]), ...futuro])).toEqual(avaliar(pesagens([68, 68, 68])));
  });
});

describe('avaliarPeso: parado', () => {
  it('ganho de 0,15 kg em 2 semanas ainda é parado: +200', () => {
    const a = avaliar(pesagens([67.75, 67.7, 67.6]));
    expect(a.situacao).toBe('parado');
    expect(a.sugestao).toBe(200);
    expect(a.ritmo).toBeCloseTo(0.075, 5);
    expect(a.confianca).toBe('boa');
    expect(a.mensagem).toContain('200 kcal');
  });

  it('0,16 kg já não é', () => {
    const a = avaliar(pesagens([67.76, 67.7, 67.6]));
    expect(a.situacao).toBe('lento');
    expect(a.sugestao).toBeNull();
  });

  it('peso caindo também pede mais comida', () => {
    const a = avaliar(pesagens([67, 67.3, 67.6]));
    expect(a.situacao).toBe('parado');
    expect(a.sugestao).toBe(200);
    expect(a.ritmo).toBeCloseTo(-0.3, 5);
    expect(a.titulo.toLowerCase()).toContain('caindo');
  });

  it('uma pesagem por semana basta, com confiança baixa e aviso', () => {
    const a = avaliar(pesagens([67.6, 67.7, 67.6], 1));
    expect(a.sugestao).toBe(200);
    expect(a.confianca).toBe('baixa');
    expect(a.mensagem).toContain('3 vezes');
  });

  it('semana do meio sem pesagem não impede a conta de 2 semanas', () => {
    const a = avaliar(pesagens([67.6, null, 67.6]));
    expect(a.situacao).toBe('parado');
    expect(a.sugestao).toBe(200);
  });

  it('acima da meta máxima não sugere comer mais', () => {
    const a = avaliar(pesagens([76.4, 76.4, 76.4]));
    expect(a.situacao).toBe('na-meta');
    expect(a.sugestao).toBeNull();
  });

  it('dentro da meta ainda oferece, mas deixa claro que pode parar ali', () => {
    const a = avaliar(pesagens([74, 74, 74]));
    expect(a.situacao).toBe('parado');
    expect(a.sugestao).toBe(200);
    expect(a.mensagem).toContain('meta');
  });
});

describe('avaliarPeso: ritmo', () => {
  it('dentro do ideal', () => {
    const a = avaliar(pesagens([68.2, 67.9, 67.6]));
    expect(a).toMatchObject({ situacao: 'no-ritmo', sugestao: null });
    expect(a.ritmo).toBeCloseTo(0.3, 5);
  });

  it('os limites do ideal contam como dentro', () => {
    expect(avaliar(pesagens([68, 67.8, 67.6])).situacao).toBe('no-ritmo');
    expect(avaliar(pesagens([68.3, 68, 67.6])).situacao).toBe('no-ritmo');
  });

  it('rápido, mas ainda sem três semanas acima de 0,5', () => {
    const a = avaliar(pesagens([69, 68.3, 67.6]));
    expect(a.situacao).toBe('rapido');
    expect(a.sugestao).toBeNull();
  });

  it('chegou à meta', () => {
    const a = avaliar(pesagens([73.4, 73.1, 72.8]));
    expect(a.situacao).toBe('na-meta');
    expect(a.sugestao).toBeNull();
  });
});

describe('avaliarPeso: rápido demais', () => {
  it('mais de 0,5 kg em cada uma das 3 últimas semanas: −150', () => {
    const a = avaliar(pesagens([69.4, 68.8, 68.2, 67.6]));
    expect(a.situacao).toBe('muito-rapido');
    expect(a.sugestao).toBe(-150);
    expect(a.confianca).toBe('boa');
    expect(a.mensagem).toContain('150 kcal');
  });

  it('0,5 kg exato não passa do limite', () => {
    const a = avaliar(pesagens([69.1, 68.6, 68.1, 67.6]));
    expect(a.situacao).toBe('rapido');
    expect(a.sugestao).toBeNull();
  });

  it('uma semana mais calma no meio cancela', () => {
    expect(avaliar(pesagens([69.6, 69, 68.7, 67.6])).sugestao).toBeNull();
  });

  it('exige pesagem nas quatro janelas', () => {
    expect(avaliar(pesagens([69.4, null, 68.2, 67.6])).sugestao).toBeNull();
    expect(avaliar(pesagens([69.4, 68.8, 68.2])).sugestao).toBeNull();
  });

  it('também vale acima da meta', () => {
    expect(avaliar(pesagens([78, 77.4, 76.8, 76.2])).sugestao).toBe(-150);
  });
});

describe('avaliarPeso: espera depois de uma resposta', () => {
  const parado = pesagens([67.6, 67.6, 67.6, 67.6]);
  const rapido = pesagens([69.4, 68.8, 68.2, 67.6]);
  const resposta = (dias: number, delta: 200 | -150, r: 'aceito' | 'dispensado' = 'aceito'): AjusteCaloria => ({
    data: somarDias(HOJE, -dias),
    delta,
    resposta: r,
  });

  it('+200 espera 14 dias, aceito ou dispensado', () => {
    expect(avaliar(parado, [resposta(13, 200)]).sugestao).toBeNull();
    expect(avaliar(parado, [resposta(14, 200)]).sugestao).toBe(200);
    expect(avaliar(parado, [resposta(13, 200, 'dispensado')]).sugestao).toBeNull();
    expect(avaliar(parado, [resposta(14, 200, 'dispensado')]).sugestao).toBe(200);
  });

  it('−150 espera 21 dias', () => {
    expect(avaliar(rapido, [resposta(20, -150)]).sugestao).toBeNull();
    expect(avaliar(rapido, [resposta(21, -150)]).sugestao).toBe(-150);
  });

  it('a situação continua visível durante a espera, com o prazo', () => {
    const a = avaliar(parado, [resposta(5, 200)]);
    expect(a.situacao).toBe('parado');
    expect(a.sugestao).toBeNull();
    expect(a.mensagem).toContain('9 dias');
  });

  it('conta a partir da última resposta, em qualquer ordem da lista', () => {
    expect(avaliar(parado, [resposta(3, 200), resposta(40, 200)]).sugestao).toBeNull();
    expect(avaliar(parado, [resposta(40, 200), resposta(3, 200)]).sugestao).toBeNull();
  });

  it('resposta com data no futuro não trava as sugestões', () => {
    expect(avaliar(parado, [resposta(-30, 200)]).sugestao).toBe(200);
  });
});

describe('pesoEm', () => {
  const pesos = [
    { data: '2026-12-01', kg: 67 },
    { data: '2026-12-15', kg: 68 },
    { data: '2026-12-17', kg: 69 },
  ];

  it('usa a média dos 7 dias até a data', () => {
    expect(pesoEm(pesos, '2026-12-18', 60)).toBe(68.5);
  });

  it('sem pesagem na semana usa a última conhecida', () => {
    expect(pesoEm(pesos, '2026-12-12', 60)).toBe(67);
  });

  it('antes da primeira usa a primeira; sem nenhuma, o padrão', () => {
    expect(pesoEm(pesos, '2026-11-01', 60)).toBe(67);
    expect(pesoEm([], '2026-11-01', 60)).toBe(60);
  });
});

describe('projetarMeta', () => {
  it('diz quando chega ao começo e ao fim da meta no ritmo atual', () => {
    // 68,2 kg subindo 0,3 por semana: faltam 4,8 e 7,8 kg.
    const p = projetarMeta({ pesos: pesagens([68.2, 67.9, 67.6]), perfil, hoje: HOJE });
    expect(p.ritmoAtual).toBeCloseTo(0.3, 5);
    expect(p.chegadaMin).toBe(somarDias(HOJE, 16 * 7));
    expect(p.chegadaMax).toBe(somarDias(HOJE, 26 * 7));
  });

  it('parado ou caindo não tem data', () => {
    expect(projetarMeta({ pesos: pesagens([67.6, 67.6, 67.6]), perfil, hoje: HOJE })).toMatchObject({ chegadaMin: null, chegadaMax: null });
    const caindo = projetarMeta({ pesos: pesagens([67, 67.3, 67.6]), perfil, hoje: HOJE });
    expect(caindo.ritmoAtual).toBeCloseTo(-0.3, 5);
    expect(caindo.chegadaMin).toBeNull();
  });

  it('ritmo quase zero não promete data para daqui a décadas', () => {
    expect(projetarMeta({ pesos: pesagens([67.62, 67.6, 67.6]), perfil, hoje: HOJE }).chegadaMin).toBeNull();
  });

  it('sem pesagem suficiente devolve null e mesmo assim mostra a faixa ideal', () => {
    const p = projetarMeta({ pesos: [], perfil, hoje: HOJE });
    expect(p).toMatchObject({ ritmoAtual: null, chegadaMin: null, chegadaMax: null });
    expect(p.faixa.length).toBeGreaterThan(50);
  });

  it('quem já chegou ao começo da meta só espera o fim', () => {
    const p = projetarMeta({ pesos: pesagens([74.2, 73.9, 73.6]), perfil, hoje: HOJE });
    expect(p.chegadaMin).toBe(HOJE);
    expect(p.chegadaMax).toBe(somarDias(HOJE, 6 * 7));
  });

  it('a faixa ideal parte do peso inicial e para na meta', () => {
    const { faixa } = projetarMeta({ pesos: [], perfil, hoje: HOJE });
    expect(faixa[0]).toEqual({ semana: 0, data: '2026-10-01', min: 67.6, max: 67.6 });
    expect(faixa[10]!.min).toBeCloseTo(69.6, 5);
    expect(faixa[10]!.max).toBeCloseTo(71.1, 5);
    expect(faixa[10]!.data).toBe('2026-12-10');
    expect(faixa.at(-1)!.min).toBe(73);
    expect(faixa.at(-1)!.max).toBe(76);
    expect(faixa.at(-1)!.semana).toBe(52);
    expect(faixa.every((f) => f.min <= f.max)).toBe(true);
  });
});
