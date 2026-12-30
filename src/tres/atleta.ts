/** O atleta em cena: lê o modelo, pinta pele, short, tênis e músculos, e aplica a pose nos ossos. */
import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  Matrix4,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Vector3,
} from 'three';
import { MUSCULOS_IDS, type MusculoId } from '../dominio/ids.ts';
import { INDICE_OSSO, OSSOS, pivoDe } from './esqueleto.ts';
import type { EsqueletoResolvido } from './pose.ts';

interface Bloco {
  vertices: number;
  indices: number;
  origem: [number, number, number];
  escala: number;
  pos: [number, number];
  nor: [number, number];
  ind: [number, number];
  extra: Record<string, [number, number]>;
  axilas?: FaixaAxila[];
}

/** Trecho contínuo de pontos da axila de um lado e os ossos que mexem nele. */
interface FaixaAxila {
  lado: 'E' | 'D';
  ini: number;
  n: number;
  ossos: number[];
}
interface Axilas {
  faixas: FaixaAxila[];
  total: number;
  mascara: Uint8Array;
  /** Por ponto e osso: posição de repouso pesada e peso, já suavizados (scripts/manequim/axila.ts). */
  vetores: Float32Array;
  /** Triângulos só com pontos da axila. */
  tri: Uint32Array;
}

export interface ModeloAtleta {
  corpo: BufferGeometry;
  maos: Record<'E' | 'D', { fechada: BufferGeometry; aberta: BufferGeometry }>;
  muscIdx: Uint8Array;
  muscPeso: Uint8Array;
  axilas: Axilas;
}

function lerParte(buf: ArrayBuffer, ini: number, b: Bloco): BufferGeometry {
  const g = new BufferGeometry();
  const bruto = new Uint16Array(buf, ini + b.pos[0], b.vertices * 4);
  const pos = new Float32Array(b.vertices * 3);
  for (let i = 0; i < b.vertices; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = b.origem[k] + bruto[i * 4 + k] * b.escala;
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(new Int8Array(buf, ini + b.nor[0], b.nor[1]), 4, true));
  g.setAttribute('marca', new BufferAttribute(new Int8Array(buf, ini + b.extra.marca[0], b.extra.marca[1]), 4, true));
  g.setAttribute('cor', new BufferAttribute(new Uint8Array(buf, ini + b.extra.cor[0], b.extra.cor[1]), 4, true));
  g.setAttribute('misto', new BufferAttribute(new Uint8Array(buf, ini + b.extra.misto[0], b.extra.misto[1]), 4, true));
  g.setAttribute('destaque', new BufferAttribute(new Uint8Array(b.vertices * 4), 4, true));
  g.setAttribute('ossoB', new BufferAttribute(new Uint8Array(b.vertices * 4), 4));
  g.setAttribute('pesoB', new BufferAttribute(new Uint16Array(b.vertices * 4), 4, true));
  g.setAttribute('membrana', new BufferAttribute(new Float32Array(b.vertices * 4), 4));
  g.setAttribute('membranaN', new BufferAttribute(new Float32Array(b.vertices * 3), 3));
  g.setIndex(new BufferAttribute(b.vertices < 65536 ? new Uint16Array(buf, ini + b.ind[0], b.indices) : new Uint32Array(buf, ini + b.ind[0], b.indices), 1));
  return g;
}

/** Prende uma mão inteira ao osso da mão. A direita é o espelho da esquerda. */
function maoDoLado(g0: BufferGeometry, lado: 'E' | 'D'): BufferGeometry {
  const g = g0.clone();
  const n = g.getAttribute('position').count;
  if (lado === 'D') {
    const p = g.getAttribute('position').array as Float32Array;
    for (let i = 0; i < p.length; i += 3) p[i] = -p[i];
    const nor = g.getAttribute('normal').array as Int8Array;
    for (let i = 0; i < nor.length; i += 4) nor[i] = -nor[i];
    const ind = g.getIndex()!.array as Uint16Array;
    for (let i = 0; i < ind.length; i += 3) [ind[i + 1], ind[i + 2]] = [ind[i + 2], ind[i + 1]];
  }
  const idx = new Uint8Array(n * 4);
  const peso = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    idx[i * 4] = INDICE_OSSO[`mao${lado}`];
    peso[i * 4] = 255;
  }
  g.setAttribute('skinIndex', new BufferAttribute(idx, 4));
  g.setAttribute('skinWeight', new BufferAttribute(peso, 4, true));
  return g;
}

export function lerModelo(buf: ArrayBuffer): ModeloAtleta {
  const v = new DataView(buf);
  if (String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3)) !== 'THR2') throw new Error('Modelo do atleta inválido.');
  const tj = v.getUint32(4, true);
  const cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, tj))) as Record<'corpo' | 'maoFechada' | 'maoAberta', Bloco>;
  const ini = Math.ceil((8 + tj) / 4) * 4;
  const u8 = (b: [number, number]) => new Uint8Array(buf, ini + b[0], b[1]);
  const u16 = (b: [number, number]) => new Uint16Array(buf, ini + b[0], b[1] / 2);
  const corpo = lerParte(buf, ini, cab.corpo);
  const { ossoIdx, ossoPeso, extras, ossoIdxB, ossoPesoB, axMascara, axVetores } = cab.corpo.extra;
  corpo.setAttribute('skinIndex', new BufferAttribute(u8(ossoIdx), 4));
  corpo.setAttribute('skinWeight', new BufferAttribute(u16(ossoPeso), 4, true));
  const [idxB, pesoB] = [u8(ossoIdxB), u16(ossoPesoB)];
  new Uint32Array(buf, ini + extras[0], extras[1] / 4).forEach((v, k) => {
    for (let j = 0; j < 4; j++) {
      (corpo.getAttribute('ossoB').array as Uint8Array)[v * 4 + j] = idxB[k * 4 + j];
      (corpo.getAttribute('pesoB').array as Uint16Array)[v * 4 + j] = pesoB[k * 4 + j];
    }
  });
  const faixas = cab.corpo.axilas!;
  const total = faixas.reduce((s, f) => s + f.n, 0);
  const ind = corpo.getIndex()!.array;
  const tri: number[] = [];
  for (let i = 0; i < ind.length; i += 3) if (ind[i] < total && ind[i + 1] < total && ind[i + 2] < total) tri.push(ind[i], ind[i + 1], ind[i + 2]);
  const fechada = lerParte(buf, ini, cab.maoFechada);
  const aberta = lerParte(buf, ini, cab.maoAberta);
  return {
    corpo,
    maos: {
      E: { fechada: maoDoLado(fechada, 'E'), aberta: maoDoLado(aberta, 'E') },
      D: { fechada: maoDoLado(fechada, 'D'), aberta: maoDoLado(aberta, 'D') },
    },
    muscIdx: u8(cab.corpo.extra.muscIdx),
    muscPeso: u8(cab.corpo.extra.muscPeso),
    axilas: { faixas, total, mascara: u8(axMascara), vetores: new Float32Array(buf, ini + axVetores[0], axVetores[1] / 4), tri: Uint32Array.from(tri) },
  };
}

let modelo: Promise<ModeloAtleta> | undefined;
/** Carrega uma vez só; as telas seguintes reaproveitam. */
export function carregarModelo(base = import.meta.env.BASE_URL): Promise<ModeloAtleta> {
  modelo ??= fetch(`${base}modelos/atleta.bin`)
    .then((r) => {
      if (!r.ok) throw new Error(`Não deu para abrir o modelo 3D (${r.status}).`);
      return r.arrayBuffer();
    })
    .then(lerModelo)
    .catch((e: unknown) => {
      modelo = undefined;
      throw e;
    });
  return modelo;
}

export const COR_PRIMARIO = '#f0140c';
export const COR_SECUNDARIO = '#ff7a08';

const VERTICE_TOPO = /* glsl */ `
attribute vec4 marca;
attribute vec4 cor;
attribute vec4 misto;
attribute vec4 destaque;
attribute vec4 ossoB;
attribute vec4 pesoB;
attribute vec4 membrana;
attribute vec3 membranaN;
varying vec3 vRest;
varying vec3 vNRest;
varying vec4 vMarca;
varying vec4 vCor;
varying vec4 vMisto;
varying vec2 vDest;
uniform float uAr;
uniform float uForca;
`;

/** Junta os quatro ossos extras do ombro aos quatro que o three já soma. */
const VERTICE_PELE = /* glsl */ `
mat4 pele = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;
float resto = pesoB.x + pesoB.y + pesoB.z + pesoB.w;
if (resto > 0.0) {
  pele = pele * (1.0 - resto) + pesoB.x * getBoneMatrix(ossoB.x) + pesoB.y * getBoneMatrix(ossoB.y) + pesoB.z * getBoneMatrix(ossoB.z) + pesoB.w * getBoneMatrix(ossoB.w);
}
pele = bindMatrixInverse * pele * bindMatrix;
objectNormal = mix((pele * vec4(objectNormal, 0.0)).xyz, membranaN, membrana.w);
`;

const FRAGMENTO_TOPO = /* glsl */ `
varying vec3 vRest;
varying vec3 vNRest;
varying vec4 vMarca;
varying vec4 vCor;
varying vec4 vMisto;
varying vec2 vDest;
uniform vec3 uPele;
uniform vec3 uCabelo;
uniform vec3 uPano;
uniform vec3 uDetalhe;
uniform vec3 uPrimario;
uniform vec3 uSecundario;
uniform float uMostra;
uniform float uForca;
float gRug;
float gPrim;
float gSec;
float gBrilho;
float gDobra;
float graoPelo(vec3 p) {
  p = fract(floor(p) * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
// Raio na lateral do tênis, em centímetros: distância com sinal até o polígono.
float raioTenis(vec2 p) {
  vec2 v[7];
  v[0] = vec2(4.0, 8.6); v[1] = vec2(0.7, 5.5); v[2] = vec2(2.7, 5.5); v[3] = vec2(0.6, 2.9);
  v[4] = vec2(6.0, 6.6); v[5] = vec2(3.9, 6.6); v[6] = vec2(6.2, 8.6);
  float d = 1e3;
  float s = -1.0;
  vec2 b = v[6];
  for (int i = 0; i < 7; i++) {
    vec2 a = v[i];
    vec2 e = b - a;
    vec2 w = p - a;
    vec2 q = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    d = min(d, dot(q, q));
    if ((a.y > p.y) != (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) s = -s;
    b = a;
  }
  return s * sqrt(d);
}
float corte(float d) {
  float a = fwidth(d) * 0.75 + 1e-4;
  return smoothstep(-a, a, d);
}
`;

const FRAGMENTO_COR = /* glsl */ `
#include <color_fragment>
{
  float material = floor(vMisto.z * 255.0 + 0.5);
  float sombra = vMisto.x;
  float nitido = clamp(1.0 - length(fwidth(vRest)) * 260.0, 0.0, 1.0);
  gPrim = smoothstep(0.16, 0.6, vDest.x) * uMostra;
  gSec = smoothstep(0.18, 0.62, vDest.y) * uMostra * (1.0 - gPrim);
  gBrilho = 0.0;
  vec3 c;
  if (material < 0.5) {
    // pele
    vec3 pele = uPele * vCor.rgb * 1.9921875;
    float g1 = graoPelo(vRest * vec3(850.0, 420.0, 850.0));
    float g2 = graoPelo(vRest * vec3(1300.0));
    pele = mix(pele, uCabelo * 1.25, vCor.a * (0.4 + 0.3 * (g2 - 0.5) * nitido));
    vec3 cabelo = uCabelo * (0.85 + 0.5 * g1 * nitido);
    float fino = step(0.1, vRest.z) * step(vRest.y, 1.76);
    float pelo = corte(vMarca.w + (g2 - 0.5) * mix(0.09, 0.03, fino) * nitido) * vMisto.w;
    c = mix(pele, cabelo, pelo);
    gRug = mix(0.56, 0.82, max(pelo, vCor.a * 0.5));
    c *= mix(vec3(0.5, 0.36, 0.34), vec3(1.0), sombra);
    // Os vãos entre os gomos ficam mais escuros no músculo aceso, para o relevo aparecer.
    float fundo = mix(0.28, 1.0, sombra * sombra);
    c = mix(c, uSecundario * fundo, gSec * 0.86);
    c = mix(c, uPrimario * fundo, gPrim * 0.9);
    // meia
    float meia = corte(vMarca.z);
    vec3 cMeia = vec3(0.80, 0.83, 0.87) * (0.93 + 0.07 * step(0.5, fract(vRest.y * 260.0)) * nitido);
    c = mix(c, cMeia * mix(0.6, 1.0, sombra), meia);
    gRug = mix(gRug, 0.95, meia);
    // short
    float d = min(vMarca.x, vMarca.y);
    float pano = corte(d);
    vec3 cp = uPano * (0.96 + 0.08 * (graoPelo(vRest * vec3(1500.0, 900.0, 1500.0)) - 0.5) * nitido);
    float lateral = 1.0 - smoothstep(0.0105, 0.012, abs(vRest.z + 0.004 - (vRest.y - 0.8) * 0.06));
    lateral *= step(0.115, abs(vRest.x));
    float cos = corte(0.84 - vMarca.x);
    float linha = corte(vMarca.y - 0.2) * corte(0.3 - vMarca.y);
    cp = mix(cp, uDetalhe * 0.85, max(lateral * (1.0 - cos), linha * 0.9));
    cp = mix(cp, uPano * 0.62, cos);
    cp = mix(cp, uSecundario * 0.8, gSec * 0.62);
    cp = mix(cp, uPrimario * 0.85, gPrim * 0.7);
    cp *= mix(vec3(0.45), vec3(1.0), sombra);
    c = mix(c, cp, pano);
    gRug = mix(gRug, 0.9, pano);
    gPrim *= 1.0 - 0.5 * pano;
  } else if (material < 1.5) {
    // tênis
    float sola = corte(vMarca.y);
    vec3 cab = uPano * 1.15 * (0.92 + 0.16 * step(0.5, fract((vRest.x + vRest.z) * 330.0)) * step(0.5, fract((vRest.y - vRest.z) * 330.0)) * nitido);
    // cadarço: faixas atravessadas no peito do pé
    vec2 f = vec2(0.2924, 0.9563);
    vec2 r = vec2(abs(vRest.x) - 0.186, vRest.z + 0.045);
    float u = dot(r, f);
    float w = r.x * f.y - r.y * f.x;
    float zona = smoothstep(0.034, 0.037, u) * (1.0 - smoothstep(0.112, 0.115, u)) * step(0.35, vNRest.y);
    float larg = abs(w + 0.004);
    cab = mix(cab, uPano * 0.55, zona * (1.0 - smoothstep(0.019, 0.021, larg)));
    float faixa = smoothstep(0.24, 0.3, abs(fract(u / 0.0155) - 0.5));
    cab = mix(cab, vec3(0.82, 0.86, 0.92), zona * (1.0 - faixa) * (1.0 - smoothstep(0.0225, 0.0245, larg)));
    float raio = w > 0.012 ? corte(raioTenis(vec2(u, vRest.y) * 100.0)) : 0.0;
    cab = mix(cab, uDetalhe, raio);
    gBrilho = raio * 0.5 * (1.0 - sola);
    vec3 cs = vec3(0.78, 0.81, 0.86);
    cs = mix(cs, uDetalhe * 0.8, corte(0.0095 - vRest.y));
    c = mix(cab, cs, sola) * mix(0.55, 1.0, sombra);
    gRug = mix(0.8, 0.55, sola);
    gPrim = 0.0;
    gSec = 0.0;
  } else {
    // olho
    c = vCor.rgb * vCor.rgb;
    gRug = 0.12;
  }
  diffuseColor.rgb = c;
}
`;

/** Onde a pele dobra muito (axila, virilha), a normal calculada pelos ossos pode apontar para dentro. Ali vale a da superfície real. */
const FRAGMENTO_NORMAL = /* glsl */ `
#include <normal_fragment_maps>
{
  vec3 olho = normalize(vViewPosition);
  vec3 real = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
  real *= sign(dot(real, olho) + 1e-5);
  gDobra = 1.0 - smoothstep(0.05, 0.6, dot(normal, real));
  normal = normalize(mix(normal, real, gDobra));
  diffuseColor.rgb *= 1.0 - 0.55 * gDobra;
}
`;

const FRAGMENTO_LUZ = /* glsl */ `
#include <emissivemap_fragment>
{
  float borda = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.2);
  totalEmissiveRadiance += uPrimario * gPrim * (0.1 + 0.2 * uForca) + uSecundario * gSec * 0.07;
  totalEmissiveRadiance += uDetalhe * (borda * 0.16 * (1.0 - gDobra) + gBrilho * 0.55);
}
`;

export interface UniformesAtleta {
  uPele: { value: Color };
  uCabelo: { value: Color };
  uPano: { value: Color };
  uDetalhe: { value: Color };
  uPrimario: { value: Color };
  uSecundario: { value: Color };
  uMostra: { value: number };
  uAr: { value: number };
  uForca: { value: number };
}

export function criarMaterial(): { material: MeshStandardMaterial; uniformes: UniformesAtleta } {
  const uniformes: UniformesAtleta = {
    uPele: { value: new Color('#c79f86') },
    uCabelo: { value: new Color('#1c1715') },
    uPano: { value: new Color('#1b2738') },
    uDetalhe: { value: new Color('#6fd3ff') },
    uPrimario: { value: new Color(COR_PRIMARIO) },
    uSecundario: { value: new Color(COR_SECUNDARIO) },
    uMostra: { value: 1 },
    uAr: { value: 0 },
    uForca: { value: 0 },
  };
  const material = new MeshStandardMaterial({ roughness: 0.6, metalness: 0 });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniformes);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTICE_TOPO}`)
      .replace('#include <skinnormal_vertex>', VERTICE_PELE)
      .replace('#include <skinning_vertex>', 'transformed = mix((pele * vec4(transformed, 1.0)).xyz, membrana.xyz, membrana.w);')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = position + normal * (misto.y * uAr * 0.0075 + destaque.x * uForca * 0.0026);
        vRest = position; vNRest = normal; vMarca = marca; vCor = cor; vMisto = misto; vDest = destaque.xy;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENTO_TOPO}`)
      .replace('#include <color_fragment>', FRAGMENTO_COR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRug;')
      .replace('#include <normal_fragment_maps>', FRAGMENTO_NORMAL)
      .replace('#include <emissivemap_fragment>', FRAGMENTO_LUZ);
  };
  material.customProgramCacheKey = () => 'atleta-thor-5';
  return { material, uniformes };
}

const MAT = new Matrix4();
const PIVO = new Matrix4();

export class Atleta {
  readonly grupo = new Group();
  readonly uniformes: UniformesAtleta;
  readonly corpo: SkinnedMesh;
  private readonly ossos: Bone[];
  private readonly maos: Record<'E' | 'D', { fechada: SkinnedMesh; aberta: SkinnedMesh }>;
  private readonly geoCorpo: BufferGeometry;
  private readonly modelo: ModeloAtleta;
  private readonly material: MeshStandardMaterial;
  private readonly abertas = { E: false, D: false };
  private readonly membrana: BufferAttribute;
  private readonly membranaN: BufferAttribute;

  constructor(m: ModeloAtleta) {
    this.modelo = m;
    const { material, uniformes } = criarMaterial();
    this.material = material;
    this.uniformes = uniformes;
    this.grupo.name = 'atleta';
    this.ossos = OSSOS.map((n) => {
      const b = new Bone();
      b.name = n;
      b.position.set(...pivoDe(n));
      return b;
    });
    const inversas = OSSOS.map((n) => {
      const p = pivoDe(n);
      return new Matrix4().makeTranslation(-p[0], -p[1], -p[2]);
    });
    this.grupo.add(...this.ossos);
    const esq = new Skeleton(this.ossos, inversas);
    const malha = (g: BufferGeometry): SkinnedMesh => {
      const s = new SkinnedMesh(g, material);
      s.bind(esq, new Matrix4());
      s.frustumCulled = false;
      s.castShadow = true;
      s.receiveShadow = true;
      s.boundingSphere = new Sphere(new Vector3(0, 0.9, 0), 2.5);
      this.grupo.add(s);
      return s;
    };
    // Cada atleta tem o seu destaque de músculos; o resto da geometria é compartilhado.
    this.geoCorpo = new BufferGeometry();
    for (const [n, at] of Object.entries(m.corpo.attributes)) this.geoCorpo.setAttribute(n, at);
    this.geoCorpo.setIndex(m.corpo.getIndex());
    this.geoCorpo.setAttribute('destaque', new BufferAttribute(new Uint8Array(m.corpo.getAttribute('position').count * 4), 4, true));
    const nv = m.corpo.getAttribute('position').count;
    this.membrana = new BufferAttribute(new Float32Array(nv * 4), 4).setUsage(DynamicDrawUsage);
    this.membranaN = new BufferAttribute(new Float32Array(nv * 3), 3).setUsage(DynamicDrawUsage);
    this.membrana.addUpdateRange(0, m.axilas.total * 4);
    this.membranaN.addUpdateRange(0, m.axilas.total * 3);
    this.geoCorpo.setAttribute('membrana', this.membrana);
    this.geoCorpo.setAttribute('membranaN', this.membranaN);
    this.corpo = malha(this.geoCorpo);
    this.maos = {
      E: { fechada: malha(m.maos.E.fechada), aberta: malha(m.maos.E.aberta) },
      D: { fechada: malha(m.maos.D.fechada), aberta: malha(m.maos.D.aberta) },
    };
    this.maoAberta('E', false);
    this.maoAberta('D', false);
  }

  maoAberta(lado: 'E' | 'D', aberta: boolean): void {
    this.maos[lado].aberta.visible = aberta;
    this.maos[lado].fechada.visible = !aberta;
  }

  /** Acende os músculos: principais em vermelho, secundários em laranja. `forca` opcional, de 0 a 1, para mapas de calor. */
  destacar(primarios: readonly MusculoId[], secundarios: readonly MusculoId[] = [], forca?: Partial<Record<MusculoId, number>>): void {
    const p = MUSCULOS_IDS.map((id) => (primarios.includes(id) ? (forca?.[id] ?? 1) : 0));
    const s = MUSCULOS_IDS.map((id) => (secundarios.includes(id) && !primarios.includes(id) ? (forca?.[id] ?? 1) : 0));
    const at = this.geoCorpo.getAttribute('destaque') as BufferAttribute;
    const d = at.array as Uint8Array;
    const { muscIdx, muscPeso } = this.modelo;
    const n = d.length / 4;
    for (let i = 0; i < n; i++) {
      let a = 0;
      let b = 0;
      for (let k = i * 4; k < i * 4 + 4; k++) {
        a += p[muscIdx[k]] * muscPeso[k];
        b += s[muscIdx[k]] * muscPeso[k];
      }
      d[i * 4] = Math.min(255, a);
      d[i * 4 + 1] = Math.min(255, b);
    }
    at.needsUpdate = true;
  }

  aplicar(r: EsqueletoResolvido, ar = 0, contracao = 0): void {
    for (let i = 0; i < this.ossos.length; i++) {
      this.ossos[i].position.copy(r.ossos[i].pos);
      this.ossos[i].quaternion.copy(r.ossos[i].rot);
    }
    this.abrirAxilas(r);
    this.uniformes.uAr.value = ar;
    this.uniformes.uForca.value = contracao;
  }

  /** Troca a dobra da axila pela membrana lisa conforme o braço sobe. */
  private abrirAxilas(r: EsqueletoResolvido): void {
    const { faixas, mascara, vetores, tri } = this.modelo.axilas;
    const p = this.membrana.array as Float32Array;
    const n = this.membranaN.array as Float32Array;
    let v = 0;
    let mudou = false;
    for (const f of faixas) {
      const x = Math.min(1, Math.max(0, (r.angulos[`ombro${f.lado}`] - 38) / 47));
      const k = x * x * (3 - 2 * x);
      const C = f.ossos.length * 4;
      // Já estava fechada e continua: nada a fazer.
      if (k === 0 && p[f.ini * 4 + 3] === 0 && !this.abertas[f.lado]) {
        v += f.n * C;
        continue;
      }
      this.abertas[f.lado] = k > 0;
      mudou = true;
      const M = f.ossos.map((b) => {
        const [a, c, d] = pivoDe(OSSOS[b]);
        return MAT.makeRotationFromQuaternion(r.ossos[b].rot).setPosition(r.ossos[b].pos).multiply(PIVO.makeTranslation(-a, -c, -d)).elements.slice();
      });
      // Laço quente: números soltos em vez de vetores, para não criar lixo a cada quadro.
      for (let i = f.ini; i < f.ini + f.n; i++) {
        let sx = 0;
        let sy = 0;
        let sz = 0;
        for (let j = 0; j < M.length; j++, v += 4) {
          const m = M[j];
          const a = vetores[v];
          const b = vetores[v + 1];
          const c = vetores[v + 2];
          const d = vetores[v + 3];
          sx += m[0] * a + m[4] * b + m[8] * c + m[12] * d;
          sy += m[1] * a + m[5] * b + m[9] * c + m[13] * d;
          sz += m[2] * a + m[6] * b + m[10] * c + m[14] * d;
        }
        p[i * 4] = sx;
        p[i * 4 + 1] = sy;
        p[i * 4 + 2] = sz;
        p[i * 4 + 3] = (mascara[i] / 255) * k;
        n[i * 3] = n[i * 3 + 1] = n[i * 3 + 2] = 0;
      }
    }
    if (!mudou) return;
    for (let t = 0; t < tri.length; t += 3) {
      const a = tri[t];
      const b = tri[t + 1];
      const c = tri[t + 2];
      const ax = p[a * 4];
      const ay = p[a * 4 + 1];
      const az = p[a * 4 + 2];
      const ux = p[b * 4] - ax;
      const uy = p[b * 4 + 1] - ay;
      const uz = p[b * 4 + 2] - az;
      const wx = p[c * 4] - ax;
      const wy = p[c * 4 + 1] - ay;
      const wz = p[c * 4 + 2] - az;
      const nx = uy * wz - uz * wy;
      const ny = uz * wx - ux * wz;
      const nz = ux * wy - uy * wx;
      for (let j = t; j < t + 3; j++) {
        const q = tri[j] * 3;
        n[q] += nx;
        n[q + 1] += ny;
        n[q + 2] += nz;
      }
    }
    for (let i = 0; i < this.modelo.axilas.total * 3; i += 3) {
      const d = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1;
      n[i] /= d;
      n[i + 1] /= d;
      n[i + 2] /= d;
    }
    this.membrana.needsUpdate = true;
    this.membranaN.needsUpdate = true;
  }

  descartar(): void {
    this.geoCorpo.dispose();
    this.material.dispose();
    this.corpo.skeleton.dispose();
  }
}
