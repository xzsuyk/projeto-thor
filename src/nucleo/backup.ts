/** Quando foi o último backup. Fica fora do banco de propósito: importar um backup antigo não muda esta data. */
import type { DataISO } from '../dominio/tipos.ts';
import { diasEntre, ehDataISO } from '../logica/datas.ts';

const CHAVE = 'thor.ultimoBackup';
export const DIAS_LEMBRETE = 30;

export function lerUltimoBackup(): DataISO | null {
  try {
    const d = localStorage.getItem(CHAVE);
    return ehDataISO(d) ? d : null;
  } catch {
    return null;
  }
}
export function gravarUltimoBackup(dia: DataISO): void {
  try {
    localStorage.setItem(CHAVE, dia);
  } catch {
    /* sem espaço para a data: o arquivo já foi entregue */
  }
}
/** Dias desde o último backup ou, se nunca houve, desde o primeiro registro. */
export const diasSemBackup = (hoje: DataISO, primeiroRegistro: DataISO | undefined): number => {
  const desde = lerUltimoBackup() ?? primeiroRegistro;
  return desde ? diasEntre(desde, hoje) : 0;
};
