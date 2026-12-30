/**
 * Confere uma animação sem abrir navegador: alcance das mãos e pés, corpo atravessando equipamento ou chão,
 * corpo encostado nas almofadas e equipamento atravessando equipamento.
 * Uso: node scripts/qa/conferir.ts <id> [<id> ...] | todos   [--tudo mostra também o que está certo]
 */
import { readFileSync } from 'node:fs';
import { Matrix4, Mesh, Vector3, type BufferGeometry, type Object3D } from 'three';
import { LOTE_DO_EXERCICIO, carregarAnimacao } from '../../src/tres/catalogo.ts';
import type { ExercicioId } from '../../src/dominio/ids.ts';
import { lerModelo } from '../../src/tres/atleta.ts';
import { INDICE_OSSO, OSSOS, pivoDe } from '../../src/tres/esqueleto.ts';
import { Montagem, type Colisor } from '../../src/tres/kit.ts';
import { resolver, type EsqueletoResolvido, type Pose } from '../../src/tres/pose.ts';
import { amostrar, duracao } from '../../src/tres/ritmo.ts';
import type { Exercicio3D } from '../../src/tres/tipos3d.ts';

const b = readFileSync('public/modelos/atleta.bin');
const modelo = lerModelo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);

interface Pele {
  pos: Float32Array;
  idx: Uint8Array;
  peso: ArrayLike<number>;
  passo: number;
}
const peleDe = (g: BufferGeometry, passo: number): Pele => ({
  pos: g.getAttribute('position').array as Float32Array,
  idx: g.getAttribute('skinIndex').array as Uint8Array,
  peso: g.getAttribute('skinWeight').array as ArrayLike<number>,
  passo,
});
const CORPO = peleDe(modelo.corpo, 2);
const PIVOS = OSSOS.map(pivoDe);
/** Parte do corpo a que cada osso pertence, sem lado. */
const REGIAO_DO_OSSO = OSSOS.map((o) => {
  const n = o.replace(/[ED]$/, '');
  return ({ ombroMeio: 'ombro', bracoA: 'braco', bracoM: 'braco', bracoB: 'braco', cotoveloMeio: 'cotovelo', antebracoA: 'antebraco', antebracoM: 'antebraco', antebracoB: 'antebraco', quadrilMeio: 'gluteo', coxaA: 'coxa', coxaB: 'coxa', joelhoMeio: 'joelho', dedos: 'pe' } as Record<string, string>)[n] ?? n;
});
const LIMITE = { duro: 0.004, macio: 0.022, chao: 0.004 };

export interface PontoPele {
  x: number;
  y: number;
  z: number;
  osso: number;
  mao: boolean;
}

function pintar(r: EsqueletoResolvido, pose: Pose): PontoPele[] {
  const m = OSSOS.map((_, i) => new Matrix4().makeRotationFromQuaternion(r.ossos[i].rot).setPosition(r.ossos[i].pos).multiply(new Matrix4().makeTranslation(-PIVOS[i][0], -PIVOS[i][1], -PIVOS[i][2])).elements);
  const saida: PontoPele[] = [];
  const passar = (p: Pele, mao: boolean) => {
    const n = p.pos.length / 3;
    for (let i = 0; i < n; i += p.passo) {
      const [x, y, z] = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]];
      let [sx, sy, sz, sw] = [0, 0, 0, 0];
      let maior = -1;
      let osso = 0;
      for (let k = i * 4; k < i * 4 + 4; k++) {
        const w = p.peso[k];
        if (!w) continue;
        const e = m[p.idx[k]];
        sx += w * (e[0] * x + e[4] * y + e[8] * z + e[12]);
        sy += w * (e[1] * x + e[5] * y + e[9] * z + e[13]);
        sz += w * (e[2] * x + e[6] * y + e[10] * z + e[14]);
        sw += w;
        if (w > maior) {
          maior = w;
          osso = p.idx[k];
        }
      }
      saida.push({ x: sx / sw, y: sy / sw, z: sz / sw, osso, mao });
    }
  };
  passar(CORPO, false);
  for (const l of ['E', 'D'] as const) passar(peleDe((l === 'E' ? pose.maoE : pose.maoD).dedos ? modelo.maos[l].aberta : modelo.maos[l].fechada, 2), true);
  return saida;
}

/** Distância com sinal até a forma, no espaço dela. Negativa = dentro. */
function distanciaForma(c: Colisor, x: number, y: number, z: number): number {
  const [a, h, d] = c.meia;
  if (c.tipo === 'caixa') {
    const [qx, qy, qz] = [Math.abs(x) - a, Math.abs(y) - h, Math.abs(z) - d];
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0);
  }
  const [qr, qy] = [Math.hypot(x, z) - a, Math.abs(y) - h];
  return Math.hypot(Math.max(qr, 0), Math.max(qy, 0)) + Math.min(Math.max(qr, qy), 0);
}

interface Forma {
  c: Colisor;
  inv: Matrix4;
  dono: Object3D;
  chave: string;
  alcance: number;
  centro: Vector3;
}

function formas(raiz: Object3D): Forma[] {
  raiz.updateMatrixWorld(true);
  const l: Forma[] = [];
  raiz.traverse((o) => {
    if (!(o instanceof Montagem) || !o.visible) return;
    o.colisores.forEach((c, i) => {
      const mundo = o.matrixWorld.clone().multiply(c.matriz);
      l.push({ c, inv: mundo.clone().invert(), dono: o, chave: `${c.nome}#${i}`, alcance: Math.hypot(...c.meia), centro: new Vector3().setFromMatrixPosition(mundo) });
    });
  });
  return l;
}

/** Pontos na superfície das peças móveis, para achar equipamento atravessando equipamento. */
function pontosMoveis(raiz: Object3D): { dono: Object3D; pts: Vector3[] }[] {
  const l: { dono: Object3D; pts: Vector3[] }[] = [];
  raiz.traverse((o) => {
    if (!(o instanceof Montagem) || !o.visible || o.colisores.length === 0 || o.fixa) return;
    const pts: Vector3[] = [];
    o.children.forEach((f) => {
      if (!(f instanceof Mesh)) return;
      const p = (f.geometry as BufferGeometry).getAttribute('position');
      for (let i = 0; i < p.count; i += 5) pts.push(new Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(o.matrixWorld));
    });
    l.push({ dono: o, pts });
  });
  return l;
}

export interface Achado {
  grave: boolean;
  texto: string;
}

export function conferir(ex: Exercicio3D, tudo = false): Achado[] {
  const cena = ex.criar();
  const total = duracao(ex.fases);
  const N = 12;
  const avisos = new Map<string, { v: number; t: number; texto: string }>();
  const toque = new Map<string, { d: number; t: number; osso: string; macio: boolean; p: string; pega: boolean; regioes: Record<string, number> }>();
  const choque = new Map<string, { d: number; t: number }>();
  let chao = { d: 1, t: 0, osso: '' };
  let salto = 0;
  let anterior: EsqueletoResolvido | undefined;
  const passoT = total / N;
  // Aquece: a primeira chamada define as placas paradas.
  cena.quadro(ex.fases[0].de, amostrar(ex.fases, 0));
  for (let k = 0; k < N; k++) {
    const t = k * passoT;
    const i = amostrar(ex.fases, t);
    const pose = cena.quadro(i.u, i);
    const r = resolver(pose);
    cena.depois?.(r, i.u);
    for (const a of r.avisos) {
      const o = avisos.get(a.parte + a.texto);
      if (!o || Math.abs(a.valor) > Math.abs(o.v)) avisos.set(a.parte + a.texto, { v: a.valor, t: i.u, texto: `${a.parte}: ${a.texto}` });
    }
    const pele = pintar(r, pose);
    for (const p of pele) if (p.y < chao.d) chao = { d: p.y, t: i.u, osso: OSSOS[p.osso] };
    const fs = formas(cena.grupo);
    for (const f of fs) {
      const e = f.inv.elements;
      const lim = (f.alcance + 0.03) ** 2;
      for (const p of pele) {
        if (p.mao && f.c.pega) continue;
        const [dx, dy, dz] = [p.x - f.centro.x, p.y - f.centro.y, p.z - f.centro.z];
        if (dx * dx + dy * dy + dz * dz > lim) continue;
        const d = distanciaForma(f.c, e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12], e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13], e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14]);
        if (d > 0.06) continue;
        let o = toque.get(f.chave);
        if (!o) toque.set(f.chave, (o = { d: 1, t: 0, osso: '', macio: f.c.macio, pega: f.c.pega, p: '', regioes: {} }));
        const rg = REGIAO_DO_OSSO[p.osso];
        if (d < (o.regioes[rg] ?? 1)) o.regioes[rg] = d;
        if (d < o.d) Object.assign(o, { d, t: i.u, osso: OSSOS[p.osso], p: [p.x, p.y, p.z].map((v) => v.toFixed(2)).join(' ') });
      }
    }
    for (const m of pontosMoveis(cena.grupo))
      for (const f of fs) {
        if (f.dono === m.dono) continue;
        const e = f.inv.elements;
        for (const p of m.pts) {
          if (p.distanceToSquared(f.centro) > (f.alcance + 0.01) ** 2) continue;
          const d = distanciaForma(f.c, e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12], e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13], e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14]);
          const ch = `${m.dono.name} em ${f.chave}`;
          const o = choque.get(ch);
          if (d < -0.003 && (!o || d < o.d)) choque.set(ch, { d, t: i.u });
        }
      }
    if (anterior) for (const j of ['punhoE', 'punhoD', 'joelhoE', 'joelhoD', 'cotoveloE', 'cotoveloD'] as const) salto = Math.max(salto, r.pontos[j].distanceTo(anterior.pontos[j]) / passoT);
    anterior = r;
  }
  const cm = (v: number) => `${(v * 100).toFixed(1)} cm`;
  const l: Achado[] = [];
  for (const a of avisos.values()) l.push({ grave: true, texto: `${a.texto}: ${a.v.toFixed(3)} (u=${a.t.toFixed(2)})` });
  for (const [n, o] of [...toque].sort((x, y) => x[1].d - y[1].d)) {
    const lim = o.macio ? LIMITE.macio : LIMITE.duro;
    const grave = o.d < -lim;
    const partes = Object.entries(o.regioes).sort((a, b) => a[1] - b[1]).map(([r, d]) => `${r} ${(d * 100).toFixed(1)}`).join(', ');
    if (grave || o.macio || tudo) l.push({ grave, texto: `${grave ? 'ATRAVESSA' : o.d < 0.004 ? 'encosta' : 'perto'} ${n}: ${cm(o.d)} (${o.osso}, u=${o.t.toFixed(2)}, em ${o.p}) | menor distância por parte, em cm: ${partes}` });
  }
  for (const [n, o] of choque) l.push({ grave: true, texto: `equipamento em equipamento: ${n}: ${cm(o.d)} (u=${o.t.toFixed(2)})` });
  if (chao.d < -LIMITE.chao) l.push({ grave: true, texto: `abaixo do chão: ${cm(chao.d)} (${chao.osso}, u=${chao.t.toFixed(2)})` });
  else l.push({ grave: false, texto: `ponto mais baixo do corpo: ${cm(chao.d)} (${chao.osso})` });
  if (salto > 3.2) l.push({ grave: true, texto: `movimento brusco: ${salto.toFixed(1)} m/s` });
  return l;
}
void INDICE_OSSO;

const args = process.argv.slice(2);
const tudo = args.includes('--tudo');
const pedidos = args.filter((a) => !a.startsWith('--'));
const ids = (pedidos[0] === 'todos' ? Object.keys(LOTE_DO_EXERCICIO) : pedidos) as ExercicioId[];
const lista = await Promise.all(
  ids.map((id) =>
    carregarAnimacao(id).catch((e: unknown) => {
      if (!String(e).includes('sem animação')) console.log(String(e).slice(0, 400));
      return undefined;
    }),
  ),
);
let graves = 0;
for (const [k, e] of lista.entries()) {
  if (!e) {
    console.log(`${ids[k]}: SEM ANIMAÇÃO`);
    graves++;
    continue;
  }
  const l = conferir(e, tudo);
  const g = l.filter((x) => x.grave);
  graves += g.length;
  console.log(`\n${e.id}: ${g.length ? `${g.length} problema(s)` : 'ok'}`);
  for (const x of l) console.log(`  ${x.grave ? '!!' : '  '} ${x.texto}`);
}
process.exitCode = graves ? 1 : 0;
