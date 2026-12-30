/** Quais anilhas pôr de cada lado, com desenho. */
import type { CSSProperties } from 'react';
import '../estilos/anilhas.css';
import { montarBarra } from '../logica/anilhas.ts';
import { formatarKg, formatarNumero } from '../logica/texto.ts';

const PADRAO = [20, 15, 10, 5, 2.5, 1.25];
const ALTURA: Record<number, number> = { 20: 1, 15: 0.88, 10: 0.74, 5: 0.56, 2.5: 0.46, 2: 0.42, 1.25: 0.36, 1: 0.34, 0.5: 0.28 };
const anilhasDe = (menor: number): number[] => [...PADRAO.filter((a) => a > menor && !(a === 1.25 && menor === 1)), menor];

export const montar = (total: number, barra: number, menor: number) => montarBarra({ total, barra, anilhas: anilhasDe(menor) });

/** Ponta da barra com as anilhas em escala, de dentro para fora. */
export function DesenhoBarra({ porLado, grande }: { porLado: number[]; grande?: boolean }) {
  return (
    <span className={`barra-ponta${grande ? ' grande' : ''}`} aria-hidden="true">
      <i className="eixo" />
      {porLado.map((kg, i) => (
        <b key={i} style={{ '--h': ALTURA[kg] ?? 0.4 } as CSSProperties}>
          {grande && <span>{formatarNumero(kg)}</span>}
        </b>
      ))}
      <i className="eixo ponta" />
    </span>
  );
}

/** Ex.: 20 + 2,5 de cada lado */
export function textoDaBarra(total: number, barra: number, menor: number): { texto: string; certo: boolean; porLado: number[] } {
  if (total < barra) return { texto: `A barra vazia já pesa ${formatarKg(barra)}`, certo: false, porLado: [] };
  const { porLado, montado, sobra } = montar(total, barra, menor);
  if (sobra !== 0) return { texto: `Com anilhas de ${formatarKg(menor)}, o mais perto é ${formatarKg(montado)}`, certo: false, porLado };
  if (!porLado.length) return { texto: 'Só a barra, sem anilhas', certo: true, porLado };
  return { texto: `${porLado.map((a) => formatarNumero(a)).join(' + ')} de cada lado`, certo: true, porLado };
}
