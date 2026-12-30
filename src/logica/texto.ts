/** Números e listas escritos do jeito que aparecem na tela. */

/** Arredonda e tira o ruído de ponto flutuante (67,75 − 67,6 dá 0,15, não 0,15000000000000568). */
export function arredondar(valor: number, casas = 0): number {
  const fator = 10 ** casas;
  const r = Math.round(Number((valor * fator).toPrecision(12))) / fator;
  return r === 0 ? 0 : r;
}

const formatadores = new Map<number, Intl.NumberFormat>();

/** 62.5 → "62,5"; 2900 → "2.900". Corta zeros à direita. */
export function formatarNumero(valor: number, casas = 2): string {
  let f = formatadores.get(casas);
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas });
    formatadores.set(casas, f);
  }
  return f.format(arredondar(valor, casas));
}

/** Primeira letra minúscula ou maiúscula. Sigla fica como está. */
export const minuscula = (t: string): string => t.replace(/^\p{Lu}(?=\p{Ll})/u, (l) => l.toLowerCase());
export const maiuscula = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

export const formatarKg = (kg: number): string => `${formatarNumero(kg)} kg`;

/** 65 → "1:05" */
export const formatarTempo = (segundos: number): string => `${Math.floor(segundos / 60)}:${String(Math.floor(segundos % 60)).padStart(2, '0')}`;

/** ["8", "8", "7"] → "8, 8 e 7". */
export function emLista(itens: readonly (string | number)[]): string {
  if (itens.length < 2) return itens.join('');
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
}
