import { afterEach, describe, expect, it } from 'vitest';
import {
  NOMES_DIA,
  NOMES_DIA_CURTO,
  diaSemana,
  diasEntre,
  ehDataISO,
  formatarData,
  hojeISO,
  inicioSemana,
  somarDias,
} from './datas.ts';

const fusoOriginal = process.env.TZ;
const comFuso = (fuso: string) => {
  process.env.TZ = fuso;
};

afterEach(() => {
  if (fusoOriginal === undefined) delete process.env.TZ;
  else process.env.TZ = fusoOriginal;
});

describe('hojeISO', () => {
  it('usa o dia do aparelho, não o dia em UTC', () => {
    comFuso('America/Sao_Paulo');
    // 22:30 do dia 23 em Brasília já é dia 24 em UTC.
    const noite = new Date('2026-12-24T01:30:00Z');
    expect(noite.toISOString().slice(0, 10)).toBe('2026-12-24');
    expect(hojeISO(noite)).toBe('2026-12-23');
  });

  it('completa mês e dia com zero', () => {
    expect(hojeISO(new Date(2027, 0, 5, 12))).toBe('2027-01-05');
  });

  it('sem argumento devolve uma data válida', () => {
    expect(ehDataISO(hojeISO())).toBe(true);
  });
});

describe('somarDias', () => {
  it('vira o mês e o ano', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDias('2027-01-01', -1)).toBe('2026-12-31');
    expect(somarDias('2026-01-31', 1)).toBe('2026-02-01');
  });

  it('respeita ano bissexto', () => {
    expect(somarDias('2028-02-28', 1)).toBe('2028-02-29');
    expect(somarDias('2027-02-28', 1)).toBe('2027-03-01');
  });

  it('não perde nem repete dia no horário de verão', () => {
    // Brasil, fim do horário de verão: 16/02/2019 teve 25 horas.
    comFuso('America/Sao_Paulo');
    expect(somarDias('2019-02-16', 1)).toBe('2019-02-17');
    expect(somarDias('2018-11-03', 1)).toBe('2018-11-04');
    // Nova York, dias de 23 e 25 horas.
    comFuso('America/New_York');
    expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(300); // o fuso mudou mesmo
    expect(somarDias('2026-03-07', 1)).toBe('2026-03-08');
    expect(somarDias('2026-03-08', 1)).toBe('2026-03-09');
    expect(somarDias('2026-11-01', 1)).toBe('2026-11-02');
  });
});

describe('diasEntre', () => {
  it('conta dias corridos, com sinal', () => {
    expect(diasEntre('2026-12-23', '2026-12-23')).toBe(0);
    expect(diasEntre('2026-12-23', '2027-01-06')).toBe(14);
    expect(diasEntre('2027-01-06', '2026-12-23')).toBe(-14);
  });

  it('dá número inteiro mesmo atravessando o horário de verão', () => {
    comFuso('America/New_York');
    expect(diasEntre('2026-03-01', '2026-03-15')).toBe(14);
    comFuso('America/Sao_Paulo');
    expect(diasEntre('2018-10-28', '2018-11-11')).toBe(14);
  });
});

describe('dia da semana', () => {
  it('0 é domingo e 6 é sábado', () => {
    expect(diaSemana('2026-12-20')).toBe(0);
    expect(diaSemana('2026-12-21')).toBe(1);
    expect(diaSemana('2026-12-26')).toBe(6);
  });

  it('a semana começa na segunda-feira', () => {
    expect(inicioSemana('2026-12-21')).toBe('2026-12-21');
    expect(inicioSemana('2026-12-23')).toBe('2026-12-21');
    // Domingo pertence à semana que começou seis dias antes.
    expect(inicioSemana('2026-12-27')).toBe('2026-12-21');
    expect(inicioSemana('2027-01-01')).toBe('2026-12-28');
  });

  it('os nomes seguem a mesma ordem', () => {
    expect(NOMES_DIA).toHaveLength(7);
    expect(NOMES_DIA_CURTO).toHaveLength(7);
    expect(NOMES_DIA[0]).toBe('Domingo');
    expect(NOMES_DIA_CURTO[0]).toBe('Dom');
    expect(NOMES_DIA[diaSemana('2026-12-22')]).toBe('Terça');
    expect(NOMES_DIA_CURTO[diaSemana('2026-12-26')]).toBe('Sáb');
  });
});

describe('formatarData', () => {
  it('escreve cada estilo em português', () => {
    expect(formatarData('2026-12-03', 'dia-mes')).toBe('03/12');
    expect(formatarData('2026-12-03', 'curta')).toBe('3 dez 2026');
    expect(formatarData('2026-12-23', 'longa')).toBe('quarta-feira, 23 de dezembro');
    expect(formatarData('2026-12-26', 'longa')).toBe('sábado, 26 de dezembro');
    expect(formatarData('2027-03-01', 'longa')).toBe('segunda-feira, 1º de março');
    expect(formatarData('2027-03-01', 'mes-ano')).toBe('março de 2027');
  });
});

describe('ehDataISO', () => {
  it('aceita só datas que existem', () => {
    expect(ehDataISO('2028-02-29')).toBe(true);
    expect(ehDataISO('2027-02-29')).toBe(false);
    expect(ehDataISO('2026-13-01')).toBe(false);
    expect(ehDataISO('2026-1-1')).toBe(false);
    expect(ehDataISO('23/12/2026')).toBe(false);
    expect(ehDataISO(20261223)).toBe(false);
    expect(ehDataISO(undefined)).toBe(false);
  });
});
