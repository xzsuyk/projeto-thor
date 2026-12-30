/** Gráfico em SVG com o tempo no eixo de baixo. Arrastar o dedo marca o ponto mais perto; a tela mostra o valor em cima. */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import type { DataISO } from '../dominio/tipos.ts';
import { diasEntre, formatarData, somarDias } from '../logica/datas.ts';
import { formatarNumero } from '../logica/texto.ts';
import { vibrar } from '../nucleo/aparelho.ts';

const ORIGEM = '2020-01-01';
/** Posição de uma data no eixo, em dias. */
export const naLinha = (data: DataISO): number => diasEntre(ORIGEM, data);
const dataDe = (x: number): DataISO => somarDias(ORIGEM, x);

export interface Escala {
  x: (v: number) => number;
  y: (v: number) => number;
  esq: number;
  dir: number;
  topo: number;
  base: number;
  larg: number;
  /** Prende a marca do gráfico no recorte: use em clipPath. */
  recorte: string;
}
interface XY {
  x: number;
  y: number;
}
export const linha = (g: Escala, pontos: XY[]): string => pontos.map((p, i) => `${i ? 'L' : 'M'}${g.x(p.x).toFixed(1)} ${g.y(p.y).toFixed(1)}`).join('');
export const faixa = (g: Escala, pontos: { x: number; min: number; max: number }[]): string =>
  `${linha(g, pontos.map((p) => ({ x: p.x, y: p.max })))}${linha(g, pontos.map((p) => ({ x: p.x, y: p.min })).reverse()).replace('M', 'L')}Z`;

/** Três ou quatro números redondos dentro do intervalo. */
function numerosDoEixo(min: number, max: number): number[] {
  const bruto = (max - min) / 3.6;
  const passo = [0.2, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200].find((p) => p >= bruto) ?? 500;
  const saida: number[] = [];
  for (let v = Math.ceil(min / passo) * passo; v <= max + 1e-9; v += passo) saida.push(Math.round(v * 10) / 10);
  return saida;
}

/** Meses quando o período é longo, dias quando é curto. */
function datasDoEixo(de: number, ate: number): { x: number; nome: string }[] {
  const dias = ate - de;
  if (dias <= 75) {
    const passo = Math.max(1, Math.ceil(dias / 7 / 4)) * 7;
    const n = Math.max(0, Math.floor((dias - 6) / passo));
    return Array.from({ length: n + 1 }, (_, i) => ({ x: ate - 5 - (n - i) * passo, nome: formatarData(dataDe(ate - 5 - (n - i) * passo), 'dia-mes') }));
  }
  const pular = Math.ceil(dias / 30.4 / 5);
  const [ano, mes] = dataDe(de).split('-').map(Number);
  return Array.from({ length: Math.ceil(dias / 30) + 1 }, (_, i) => new Date(Date.UTC(ano, mes + i, 1)).toISOString().slice(0, 10))
    .filter((d, i) => i % pular === 0 && naLinha(d) <= ate - dias * 0.04 && naLinha(d) >= de + dias * 0.03)
    .map((d) => ({ x: naLinha(d), nome: `${formatarData(d, 'curta').split(' ')[1]}${d.slice(5, 7) === '01' ? ` ${d.slice(2, 4)}` : ''}` }));
}

interface PropsGrafico {
  altura: number;
  de: number;
  ate: number;
  min: number;
  max: number;
  unidade: string;
  /** Posições em que o dedo para, em ordem. */
  paradas: number[];
  marcado: number | null;
  aoMarcar: (x: number | null) => void;
  /** Resumo para leitor de tela. */
  rotulo: string;
  children: (g: Escala) => ReactNode;
}

export function Grafico({ altura, de, ate, min, max, unidade, paradas, marcado, aoMarcar, rotulo, children }: PropsGrafico) {
  const caixa = useRef<HTMLDivElement>(null);
  const [larg, setLarg] = useState(0);
  const recorte = useId();
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ultimo = useRef<number | null>(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setLarg(Math.round(e.contentRect.width)));
    o.observe(caixa.current!);
    return () => (o.disconnect(), clearTimeout(relogio.current));
  }, []);

  const [esq, dir, topo, base] = [58, larg - 18, 12, altura - 26];
  const g: Escala = { x: (v) => esq + ((v - de) / (ate - de || 1)) * (dir - esq), y: (v) => base - ((v - min) / (max - min || 1)) * (base - topo), esq, dir, topo, base, larg, recorte: `url(#${recorte})` };

  const marcar = (x: number | null): void => {
    if (x === ultimo.current) return;
    ultimo.current = x;
    if (x !== null) vibrar(4);
    aoMarcar(x);
  };
  const seguir = (e: PointerEvent): void => {
    if (!paradas.length) return;
    clearTimeout(relogio.current);
    const px = e.clientX - caixa.current!.getBoundingClientRect().left;
    marcar(paradas.reduce((a, b) => (Math.abs(g.x(b) - px) < Math.abs(g.x(a) - px) ? b : a)));
  };
  const soltarDepois = (): void => {
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => marcar(null), 5000);
  };
  const tecla = (e: KeyboardEvent): void => {
    const passo = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!passo || !paradas.length) return;
    e.preventDefault();
    const i = marcado === null ? paradas.length : paradas.indexOf(marcado);
    marcar(paradas[Math.min(paradas.length - 1, Math.max(0, i + passo))]);
    soltarDepois();
  };
  const numeros = numerosDoEixo(min, max);

  return (
    <div
      ref={caixa}
      className="grafico"
      style={{ height: altura }}
      role="img"
      aria-label={rotulo}
      tabIndex={0}
      onKeyDown={tecla}
      onPointerDown={seguir}
      onPointerMove={(e) => (e.buttons || e.pointerType === 'mouse') && seguir(e)}
      onPointerUp={soltarDepois}
      onPointerLeave={soltarDepois}
      onPointerCancel={() => marcar(null)}
    >
      {larg > 120 && (
        <svg width={larg} height={altura}>
          <clipPath id={recorte}>
            <rect x={esq - 6} y={0} width={larg - esq + 6} height={base + 1} />
          </clipPath>
          {numeros.map((v, i) => (
            <g key={v}>
              <line x1={esq} x2={larg} y1={g.y(v)} y2={g.y(v)} className="grade" />
              <text x={18} y={g.y(v) + 4}>
                {formatarNumero(v, 1)}
                {i === numeros.length - 1 && ` ${unidade}`}
              </text>
            </g>
          ))}
          {datasDoEixo(de, ate).map((t) => (
            <text key={t.x} x={g.x(t.x)} y={altura - 7} textAnchor="middle">
              {t.nome}
            </text>
          ))}
          {marcado !== null && <line x1={g.x(marcado)} x2={g.x(marcado)} y1={topo - 6} y2={base} className="mira" />}
          {children(g)}
        </svg>
      )}
    </div>
  );
}

/** Linha miúda, sem eixo, para listas. */
export function Fagulha({ valores, larg = 62, altura = 26 }: { valores: number[]; larg?: number; altura?: number }) {
  if (valores.length < 2) return <span style={{ width: larg }} />;
  const [min, max] = [Math.min(...valores), Math.max(...valores)];
  const ponto = (v: number, i: number): XY => ({ x: 4 + (i / (valores.length - 1)) * (larg - 8), y: max === min ? altura / 2 : altura - 4 - ((v - min) / (max - min)) * (altura - 8) });
  const p = valores.map(ponto);
  const fim = p[p.length - 1];
  return (
    <svg width={larg} height={altura} className="fagulha" aria-hidden="true">
      <polyline points={p.map((q) => `${q.x},${q.y}`).join(' ')} />
      <circle cx={fim.x} cy={fim.y} r={3} />
    </svg>
  );
}
