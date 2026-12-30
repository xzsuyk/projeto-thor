/**
 * Caixa de peças para montar equipamentos por código.
 * Cada Montagem junta as peças do mesmo material em uma malha só (poucas chamadas de desenho no celular)
 * e guarda as formas simples usadas na conferência de colisão (scripts/qa/fotografar.ts).
 */
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Euler,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { INDICE_OSSO, type V3 } from './esqueleto.ts';
import type { EsqueletoResolvido } from './pose.ts';

const RAD = Math.PI / 180;
export const vec = (v: V3): Vector3 => new Vector3(v[0], v[1], v[2]);
export const soma = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mistura = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const distancia = (a: V3, b: V3): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
export const espelho = (p: V3): V3 => [-p[0], p[1], p[2]];
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Transição suave entre a e b. */
export const rampa = (a: number, b: number, x: number): number => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ *
 * Materiais
 * ------------------------------------------------------------------ */

const TINTAS = {
  /** Estrutura pintada das máquinas. */
  aco: { color: '#4d5868', metalness: 0.45, roughness: 0.42 },
  /** Estrutura em destaque, mais clara. */
  acoClaro: { color: '#8496ab', metalness: 0.55, roughness: 0.36 },
  /** Barras, guias, pegadores e eixos. */
  cromo: { color: '#d4dbe3', metalness: 1, roughness: 0.2 },
  /** Anilhas e placas de carga. */
  ferro: { color: '#2e3743', metalness: 0.45, roughness: 0.5 },
  /** Manoplas, pés e pontas. */
  borracha: { color: '#1c222a', metalness: 0, roughness: 0.8 },
  /** Almofadas. */
  estofado: { color: '#2b3747', metalness: 0, roughness: 0.55 },
  /** Cabo de aço. */
  cabo: { color: '#8d98a5', metalness: 0.75, roughness: 0.4 },
  /** Corda de tríceps. */
  corda: { color: '#b9b2a2', metalness: 0, roughness: 0.95 },
  /** Regulagens, pinos e frisos: o que o usuário mexe na máquina. */
  detalhe: { color: '#4fc3f7', metalness: 0.2, roughness: 0.4 },
  /** Madeira ou borracha clara de plataformas. */
  piso: { color: '#38424f', metalness: 0.1, roughness: 0.85 },
} as const;
export type Tinta = keyof typeof TINTAS;

/**
 * Corpo do atleta como dois segmentos: joelhos–pelve e pelve–cabeça.
 * O que estiver entre a câmera e o corpo fica translúcido. O visualizador atualiza a cada quadro.
 */
export const RECORTE = {
  a: { value: new Vector3(0, 0.5, 0) },
  b: { value: new Vector3(0, 0.95, 0) },
  c: { value: new Vector3(0, 1.65, 0) },
  forca: { value: 0 },
  raio: { value: 0.3 },
  seguir(r: EsqueletoResolvido): void {
    this.a.value.copy(r.pontos.joelhoE).add(r.pontos.joelhoD).multiplyScalar(0.5);
    this.b.value.copy(r.ossos[INDICE_OSSO.quadril].pos);
    this.c.value.copy(r.ossos[INDICE_OSSO.cabeca].pos);
  },
};

/** Menor distância entre o raio da câmera e um segmento do corpo; 1 = bem na frente dele. */
const PERTO_DO_CORPO = /* glsl */ `
float vazar(vec3 dir, float ate, vec3 p, vec3 q) {
  vec3 u = q - p;
  vec3 w = p - cameraPosition;
  float a = dot(u, u);
  float b = dot(u, dir);
  float d = dot(u, w);
  float e = dot(dir, w);
  float s = clamp((b * e - d) / max(a - b * b, 1e-4), 0.0, 1.0);
  vec3 alvo = w + u * s;
  float t = dot(alvo, dir);
  float longe = length(alvo - dir * t);
  return (1.0 - smoothstep(uRaioV * 0.72, uRaioV * 1.1, longe)) * (1.0 - smoothstep(t - 0.3, t - 0.17, ate));
}
`;

const cache = new Map<string, MeshStandardMaterial>();
export function tinta(nome: Tinta, some: boolean): MeshStandardMaterial {
  const k = `${nome}${some ? '*' : ''}`;
  let m = cache.get(k);
  if (m) return m;
  const t = TINTAS[nome];
  m = new MeshStandardMaterial({ color: new Color(t.color), metalness: t.metalness, roughness: t.roughness, name: k });
  if (some) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uCorpoA = RECORTE.a;
      s.uniforms.uCorpoB = RECORTE.b;
      s.uniforms.uCorpoC = RECORTE.c;
      s.uniforms.uVazado = RECORTE.forca;
      s.uniforms.uRaioV = RECORTE.raio;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
        .replace('#include <fog_vertex>', '#include <fog_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMundo;\nuniform vec3 uCorpoA;\nuniform vec3 uCorpoB;\nuniform vec3 uCorpoC;\nuniform float uVazado;\nuniform float uRaioV;' + PERTO_DO_CORPO)
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
          if (uVazado > 0.0) {
            vec3 dV = vMundo - cameraPosition;
            float compV = length(dV);
            dV /= compV;
            float some = max(vazar(dV, compV, uCorpoA, uCorpoB), vazar(dV, compV, uCorpoB, uCorpoC)) * uVazado;
            // Transparência por amostras (MSAA): sem ordenar triângulos e sem pontilhado grosso.
            float grao = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
            diffuseColor.a = clamp(1.0 - some * 0.9 + (grao - 0.5) * 0.24 * some, 0.0, 1.0);
            if (diffuseColor.a < 0.06) discard;
          }`,
        );
    };
    m.alphaToCoverage = true;
    m.customProgramCacheKey = () => 'thor-vazado-3';
  }
  cache.set(k, m);
  return m;
}

/* ------------------------------------------------------------------ *
 * Montagem
 * ------------------------------------------------------------------ */

export interface Colisor {
  tipo: 'caixa' | 'cilindro';
  /** Do espaço unitário da forma para o espaço da montagem. */
  matriz: Matrix4;
  /** caixa: meias medidas; cilindro: [raio, meia altura, raio]. */
  meia: V3;
  /** Almofada: a pele pode afundar um pouco. */
  macio: boolean;
  /** Parte que a mão segura: a mão não conta como colisão. */
  pega: boolean;
  nome: string;
}

export interface OpcoesPeca {
  /** Rotação em graus, na ordem X, Y, Z. */
  gira?: V3;
  /** Raio dos cantos. */
  canto?: number;
  /** Não entra na conferência de colisão. */
  fantasma?: boolean;
  pega?: boolean;
  macio?: boolean;
}

const euler = (g?: V3): Quaternion => new Quaternion().setFromEuler(new Euler((g?.[0] ?? 0) * RAD, (g?.[1] ?? 0) * RAD, (g?.[2] ?? 0) * RAD));
const Y = new Vector3(0, 1, 0);

export class Montagem extends Group {
  private readonly pecas = new Map<Tinta, BufferGeometry[]>();
  readonly colisores: Colisor[] = [];
  private readonly some: boolean;
  /** Estrutura parada (não é peça que o atleta move). */
  readonly fixa: boolean;

  private readonly vazadas: readonly Tinta[];

  /**
   * some: true para estruturas fixas, que ficam translúcidas quando tampam o atleta.
   * vazadas: em peça móvel, os materiais que também ficam (anilhas, por exemplo).
   * fixa: peça parada. Use false em `some` e true aqui para o que segura o corpo e precisa aparecer sempre (rolos).
   */
  constructor(nome: string, some = true, vazadas: readonly Tinta[] = [], fixa = some) {
    super();
    this.fixa = fixa;
    this.name = nome;
    this.some = some;
    this.vazadas = vazadas;
  }

  private juntar(t: Tinta, g: BufferGeometry, m: Matrix4): void {
    const s = g.index ? g.toNonIndexed() : g;
    for (const a of Object.keys(s.attributes)) if (a !== 'position' && a !== 'normal') s.deleteAttribute(a);
    s.applyMatrix4(m);
    const l = this.pecas.get(t) ?? [];
    l.push(s);
    this.pecas.set(t, l);
  }

  /** Bloco com cantos arredondados. `tam` é a medida total em X, Y e Z. */
  caixa(t: Tinta, centro: V3, tam: V3, o: OpcoesPeca = {}): this {
    const r = Math.min(o.canto ?? 0.006, Math.min(...tam) * 0.49);
    const m = new Matrix4().compose(vec(centro), euler(o.gira), new Vector3(1, 1, 1));
    this.juntar(t, new RoundedBoxGeometry(tam[0], tam[1], tam[2], r > 0.012 ? 4 : 2, r), m);
    if (!o.fantasma)
      this.colisores.push({ tipo: 'caixa', matriz: m, meia: [tam[0] / 2, tam[1] / 2, tam[2] / 2], macio: o.macio ?? t === 'estofado', pega: !!o.pega, nome: `${this.name}:${t}` });
    return this;
  }

  /** Almofada: bloco estofado com cantos bem redondos e uma base fina de aço embaixo (lado -Y local). */
  almofada(centro: V3, tam: V3, o: OpcoesPeca & { base?: boolean } = {}): this {
    this.caixa('estofado', centro, tam, { canto: Math.min(tam[1] * 0.42, 0.028), macio: true, ...o });
    if (o.base !== false) {
      const q = euler(o.gira);
      const d = new Vector3(0, -tam[1] / 2 - 0.004, 0).applyQuaternion(q).add(vec(centro));
      this.caixa('aco', [d.x, d.y, d.z], [tam[0] * 0.82, 0.012, tam[2] * 0.9], { gira: o.gira, fantasma: true });
    }
    return this;
  }

  /** Cilindro entre dois pontos. */
  tubo(t: Tinta, a: V3, b: V3, raio: number, o: OpcoesPeca & { raioFim?: number; lados?: number } = {}): this {
    const [va, vb] = [vec(a), vec(b)];
    const d = vb.clone().sub(va);
    const L = d.length();
    const m = new Matrix4().compose(va.clone().add(vb).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(Y, d.divideScalar(L)), new Vector3(1, 1, 1));
    this.juntar(t, new CylinderGeometry(o.raioFim ?? raio, raio, L, o.lados ?? (raio > 0.03 ? 24 : 14)), m);
    if (!o.fantasma)
      this.colisores.push({ tipo: 'cilindro', matriz: m, meia: [Math.max(raio, o.raioFim ?? 0), L / 2, raio], macio: o.macio ?? t === 'estofado', pega: !!o.pega, nome: `${this.name}:${t}` });
    return this;
  }

  /** Perfil retangular entre dois pontos, como as colunas das máquinas. `larg` em volta de X local, `prof` no outro lado. */
  perfil(t: Tinta, a: V3, b: V3, larg = 0.06, prof = 0.06, o: OpcoesPeca = {}): this {
    const [va, vb] = [vec(a), vec(b)];
    const d = vb.clone().sub(va);
    const L = d.length();
    d.divideScalar(L);
    // Mantém a face larga alinhada com o mundo.
    const lado = Math.abs(d.x) > 0.95 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0);
    const x = lado.addScaledVector(d, -lado.dot(d)).normalize();
    const m = new Matrix4().makeBasis(x, d, new Vector3().crossVectors(x, d)).setPosition(va.add(vb).multiplyScalar(0.5));
    this.juntar(t, new RoundedBoxGeometry(larg, L, prof, 2, Math.min(o.canto ?? 0.008, larg * 0.3, prof * 0.3)), m);
    if (!o.fantasma) this.colisores.push({ tipo: 'caixa', matriz: m, meia: [larg / 2, L / 2, prof / 2], macio: false, pega: !!o.pega, nome: `${this.name}:${t}` });
    return this;
  }

  /** Tubo curvo que passa pelos pontos. */
  curva(t: Tinta, pontos: V3[], raio: number, o: OpcoesPeca & { tensao?: number } = {}): this {
    const c = new CatmullRomCurve3(pontos.map(vec), false, 'catmullrom', o.tensao ?? 0.35);
    this.juntar(t, new TubeGeometry(c, Math.max(12, pontos.length * 9), raio, 10), new Matrix4());
    if (!o.fantasma)
      for (let i = 0; i + 1 < pontos.length; i++) {
        const [a, b] = [vec(pontos[i]), vec(pontos[i + 1])];
        const d = b.clone().sub(a);
        const L = d.length();
        this.colisores.push({
          tipo: 'cilindro',
          matriz: new Matrix4().compose(a.add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(Y, d.divideScalar(L)), new Vector3(1, 1, 1)),
          meia: [raio, L / 2, raio],
          macio: false,
          pega: !!o.pega,
          nome: `${this.name}:${t}`,
        });
      }
    return this;
  }

  esfera(t: Tinta, centro: V3, raio: number, achata: V3 = [1, 1, 1]): this {
    this.juntar(t, new SphereGeometry(raio, 18, 12), new Matrix4().compose(vec(centro), new Quaternion(), vec(achata)));
    return this;
  }

  /** Peça torneada em volta do eixo dado: perfil em pontos [raio, posição ao longo do eixo]. */
  torno(t: Tinta, centro: V3, eixo: V3, perfil: [number, number][], o: OpcoesPeca & { lados?: number } = {}): this {
    const m = new Matrix4().compose(vec(centro), new Quaternion().setFromUnitVectors(Y, vec(eixo).normalize()), new Vector3(1, 1, 1));
    this.juntar(t, new LatheGeometry(perfil.map(([r, h]) => new Vector2(r, h)), o.lados ?? 40), m);
    if (!o.fantasma) {
      const r = Math.max(...perfil.map((p) => p[0]));
      const hs = perfil.map((p) => p[1]);
      const [h0, h1] = [Math.min(...hs), Math.max(...hs)];
      const mc = m.clone().multiply(new Matrix4().makeTranslation(0, (h0 + h1) / 2, 0));
      this.colisores.push({ tipo: 'cilindro', matriz: mc, meia: [r, (h1 - h0) / 2, r], macio: !!o.macio, pega: !!o.pega, nome: `${this.name}:${t}` });
    }
    return this;
  }

  /** Argola. */
  argola(t: Tinta, centro: V3, eixo: V3, raio: number, fio: number): this {
    const m = new Matrix4().compose(vec(centro), new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), vec(eixo).normalize()), new Vector3(1, 1, 1));
    this.juntar(t, new TorusGeometry(raio, fio, 8, 24), m);
    return this;
  }

  /** Roldana com canal para o cabo. */
  polia(centro: V3, eixo: V3, raio = 0.055): this {
    const e = 0.012;
    this.torno('borracha', centro, eixo, [[0.012, -e], [raio, -e], [raio, -e * 0.7], [raio * 0.86, 0], [raio, e * 0.7], [raio, e], [0.012, e]], { lados: 28 });
    const v = vec(eixo).normalize();
    this.tubo('cromo', [centro[0] - v.x * 0.018, centro[1] - v.y * 0.018, centro[2] - v.z * 0.018], [centro[0] + v.x * 0.018, centro[1] + v.y * 0.018, centro[2] + v.z * 0.018], 0.012, { fantasma: true });
    return this;
  }

  /** Manopla de borracha em volta de um pegador. */
  manopla(a: V3, b: V3, raio = 0.0155): this {
    return this.tubo('borracha', a, b, raio, { pega: true });
  }

  /** Leva a peça inteira: X local ao longo de `eixo`, centro em `ponto`. */
  por(ponto: V3, eixo: V3 = [1, 0, 0], cima: V3 = [0, 1, 0]): this {
    alinhar(this, ponto, eixo, cima);
    return this;
  }

  /** Junta tudo. Chame uma vez, no fim. */
  fechar(): this {
    for (const [t, l] of this.pecas) {
      const g = l.length === 1 ? l[0] : mergeGeometries(l, false);
      const m = new Mesh(g, tinta(t, this.some || this.vazadas.includes(t)));
      m.castShadow = true;
      m.receiveShadow = true;
      this.add(m);
      if (l.length > 1) l.forEach((x) => x.dispose());
    }
    this.pecas.clear();
    return this;
  }
}

/* ------------------------------------------------------------------ *
 * Peças móveis
 * ------------------------------------------------------------------ */

/** Cabo de aço que passa por uma lista de pontos e é redesenhado a cada quadro. */
export class Cabo extends InstancedMesh {
  constructor(maximo = 8, raio = 0.0035, t: Tinta = 'cabo') {
    super(new CylinderGeometry(raio, raio, 1, 7), tinta(t, false), maximo);
    this.frustumCulled = false;
    this.castShadow = true;
    this.name = 'cabo';
  }

  passar(pontos: V3[]): number {
    let total = 0;
    const n = Math.min(pontos.length - 1, this.instanceMatrix.count);
    for (let i = 0; i < n; i++) {
      const [a, b] = [vec(pontos[i]), vec(pontos[i + 1])];
      const d = b.clone().sub(a);
      const L = Math.max(d.length(), 1e-4);
      total += L;
      this.setMatrixAt(i, new Matrix4().compose(a.add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(Y, d.divideScalar(L)), new Vector3(1, L, 1)));
    }
    this.count = n;
    this.instanceMatrix.needsUpdate = true;
    return total;
  }
}

/** Torre de placas com pino. As placas escolhidas sobem junto com o cabo. */
export class Pilha extends Group {
  private readonly movel: Montagem;
  /** Onde o cabo prende, com as placas paradas. */
  readonly topo: V3;

  constructor(o: { base: V3; placas?: number; usadas?: number; larg?: number; prof?: number; altura?: number; vira?: number }) {
    super();
    this.name = 'pilha';
    const n = o.placas ?? 14;
    const usadas = o.usadas ?? 6;
    const [L, P, e] = [o.larg ?? 0.26, o.prof ?? 0.1, 0.026];
    const alt = o.altura ?? 1.75;
    const fixo = new Montagem('pilha-fixa');
    fixo.caixa('aco', [0, 0.03, 0], [L + 0.08, 0.06, P + 0.05]);
    for (const s of [-1, 1]) fixo.tubo('cromo', [s * L * 0.32, 0.05, 0], [s * L * 0.32, alt, 0], 0.01);
    const y0 = 0.075;
    for (let i = 0; i < n - usadas; i++) fixo.caixa('ferro', [0, y0 + e * (i + 0.5), 0], [L, e - 0.0035, P], { canto: 0.004 });
    fixo.fechar();
    const m = new Montagem('pilha-movel');
    for (let i = n - usadas; i < n; i++) m.caixa('ferro', [0, y0 + e * (i + 0.5), 0], [L, e - 0.0035, P], { canto: 0.004 });
    const yt = y0 + e * n;
    m.caixa('acoClaro', [0, yt + 0.022, 0], [L * 0.86, 0.04, P * 0.9]);
    m.tubo('cromo', [0, yt + 0.04, 0], [0, yt + 0.12, 0], 0.012);
    m.tubo('detalhe', [0, y0 + e * (n - usadas + 0.5), P / 2 - 0.02], [0, y0 + e * (n - usadas + 0.5), P / 2 + 0.05], 0.007);
    m.esfera('detalhe', [0, y0 + e * (n - usadas + 0.5), P / 2 + 0.055], 0.015);
    m.fechar();
    this.movel = m;
    this.add(fixo, m);
    this.position.set(...o.base);
    this.rotation.y = (o.vira ?? 0) * RAD;
    this.topo = [o.base[0], o.base[1] + yt + 0.12, o.base[2]];
  }

  subir(h: number): void {
    this.movel.position.y = Math.max(0, h);
  }

  /** Ponta do cabo com as placas na altura atual. */
  get ponta(): V3 {
    return [this.topo[0], this.topo[1] + this.movel.position.y, this.topo[2]];
  }
}

/** Coloca um objeto com o eixo X local ao longo de `eixo`, centrado em `ponto`. `cima` define o giro em volta do eixo. */
export function alinhar(o: Object3D, ponto: V3, eixo: V3, cima: V3 = [0, 1, 0]): void {
  const x = vec(eixo).normalize();
  const c = vec(cima);
  const y = c.addScaledVector(x, -c.dot(x));
  if (y.lengthSq() < 1e-8) y.set(0, 0, 1).addScaledVector(x, -x.z);
  y.normalize();
  o.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y)));
  o.position.set(...ponto);
}
