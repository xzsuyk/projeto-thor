import type { DataISO } from '../dominio/tipos.ts';

/*
 * Datas do app são só o dia (AAAA-MM-DD), sem hora e sem fuso.
 * As contas passam por Date.UTC de propósito: em UTC todo dia tem 24 horas,
 * então horário de verão não come nem repete dia.
 */

const MS_POR_DIA = 86_400_000;

export const NOMES_DIA: string[] = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const NOMES_DIA_CURTO: string[] = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const NOMES_DIA_COMPLETO = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];
const NOMES_MES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const dois = (n: number): string => String(n).padStart(2, '0');

const partes = (data: DataISO): [ano: number, mes: number, dia: number] => {
  const [ano = NaN, mes = NaN, dia = NaN] = data.split('-').map(Number);
  return [ano, mes, dia];
};

const emUTC = (data: DataISO): number => {
  const [ano, mes, dia] = partes(data);
  return Date.UTC(ano, mes - 1, dia);
};

const deUTC = (ms: number): DataISO => new Date(ms).toISOString().slice(0, 10);

/** Dia de hoje no fuso do aparelho. */
export function hojeISO(agora: Date = new Date()): DataISO {
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
}

/** true só para texto AAAA-MM-DD de um dia que existe. */
export function ehDataISO(valor: unknown): valor is DataISO {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const ms = emUTC(valor);
  return Number.isFinite(ms) && deUTC(ms) === valor;
}

export function somarDias(data: DataISO, dias: number): DataISO {
  return deUTC(emUTC(data) + dias * MS_POR_DIA);
}

/** Dias corridos de uma data até a outra. Negativo quando `ate` vem antes. */
export function diasEntre(de: DataISO, ate: DataISO): number {
  return Math.round((emUTC(ate) - emUTC(de)) / MS_POR_DIA);
}

/** 0 = domingo … 6 = sábado. */
export function diaSemana(data: DataISO): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  return new Date(emUTC(data)).getUTCDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

/** Segunda-feira da semana em que a data cai. */
export function inicioSemana(data: DataISO): DataISO {
  return somarDias(data, -((diaSemana(data) + 6) % 7));
}

/**
 * - `dia-mes`: 23/12. Eixo de gráfico e listas apertadas.
 * - `curta`: 23 dez 2026. Listas em que o ano importa.
 * - `longa`: quarta-feira, 23 de dezembro. Título do dia, sem o ano.
 * - `mes-ano`: dezembro de 2026. Fotos do mês e previsão de meta.
 *
 * Sai em minúsculas, como manda o português. Em título, a tela põe a primeira letra maiúscula.
 */
export function formatarData(data: DataISO, estilo: 'dia-mes' | 'curta' | 'longa' | 'mes-ano'): string {
  const [ano, mes, dia] = partes(data);
  const nomeMes = NOMES_MES[mes - 1] ?? '';
  switch (estilo) {
    case 'dia-mes':
      return `${dois(dia)}/${dois(mes)}`;
    case 'curta':
      return `${dia} ${nomeMes.slice(0, 3)} ${ano}`;
    case 'longa':
      return `${NOMES_DIA_COMPLETO[diaSemana(data)]}, ${dia === 1 ? '1º' : dia} de ${nomeMes}`;
    case 'mes-ano':
      return `${nomeMes} de ${ano}`;
  }
}
