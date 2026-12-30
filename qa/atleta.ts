/** Fotografa o atleta parado, de vários ângulos: ?vistas=0,40,90,180&m1=peitoral&m2=triceps&alvo=x,y,z&alt=2&pose=... */
import { Color, PCFShadowMap, NeutralToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import type { MusculoId } from '../src/dominio/ids.ts';
import { Atleta, carregarModelo, lerModelo } from '../src/tres/atleta.ts';
import { COR_FUNDO, criarAmbiente, criarEstudio } from '../src/tres/estudio.ts';
import { resolver, type Pose } from '../src/tres/pose.ts';
import { JUNTA, MAO, PE, espelhar, type V3 } from '../src/tres/esqueleto.ts';

const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => Number(q.get(k) ?? d);
const lista = (k: string) => (q.get(k) ?? '').split(',').filter(Boolean);
const W = innerWidth;
const H = innerHeight;
const gl = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
gl.setPixelRatio(num('dpr', 1));
gl.setSize(W, H);
gl.toneMapping = NeutralToneMapping;
gl.toneMappingExposure = num('exp', 1);
gl.shadowMap.enabled = true;
gl.shadowMap.type = PCFShadowMap;
document.body.append(gl.domElement);

const cena = new Scene();
cena.background = new Color(COR_FUNDO);
cena.environment = criarAmbiente(gl);
cena.environmentIntensity = 0.45;
const estudio = criarEstudio({ sombra: 2048 });
cena.add(estudio.grupo);
const a = new Atleta(q.get('modelo') ? lerModelo(await (await fetch('/.tmp/' + q.get('modelo') + '.bin')).arrayBuffer()) : await carregarModelo('/'));
cena.add(a.grupo);
a.destacar(lista('m1') as MusculoId[], lista('m2') as MusculoId[]);

const grip = (lado: 'E' | 'D'): V3 => espelhar([0, 1, 2].map((k) => JUNTA.punho[k] + MAO.dedos[k] * MAO.pegada.dedos + MAO.palma[k] * MAO.pegada.palma) as unknown as V3, lado);
const pePara = (lado: 'E' | 'D'): V3 => espelhar([JUNTA.tornozelo[0], 0, JUNTA.tornozelo[2]], lado);
const REPOUSO: Pose = {
  tronco: { pos: JUNTA.quadril },
  maoE: { ponto: grip('E'), eixo: MAO.polegar, cotovelo: [0.6, 0, -1] },
  maoD: { ponto: grip('D'), eixo: espelhar(MAO.polegar, 'D'), cotovelo: [-0.6, 0, -1] },
  peE: { ponto: pePara('E'), joelho: [0.2, 0, 1] },
  peD: { ponto: pePara('D'), joelho: [-0.2, 0, 1] },
};
void PE;
const POSES: Record<string, () => Pose> = {
  repouso: () => REPOUSO,
  agacha: () => ({
    tronco: { pos: [0, 0.47, -0.2], inclina: 38, coluna: { flex: 4 } },
    cabeca: { olhar: [0, -0.1, 1] },
    maoE: { ponto: [0.2, 0.98, 0.42], eixo: [-1, 0, 0], cotovelo: [0.7, -1, 0] },
    maoD: { ponto: [-0.2, 0.98, 0.42], eixo: [1, 0, 0], cotovelo: [-0.7, -1, 0] },
    peE: { ponto: [0.19, 0, -0.04], joelho: [0.35, 0.1, 1] },
    peD: { ponto: [-0.19, 0, -0.04], joelho: [-0.35, 0.1, 1] },
  }),
  acima: () => ({
    ...REPOUSO,
    maoE: { ponto: [0.34, 2.07, 0.02], eixo: [-1, 0, 0], cotovelo: [1, 0, 0.3] },
    maoD: { ponto: [-0.34, 2.07, 0.02], eixo: [1, 0, 0], cotovelo: [-1, 0, 0.3] },
  }),
  frente: () => ({
    ...REPOUSO,
    maoE: { ponto: [0.3, 1.44, 0.5], eixo: [-1, 0, 0], cotovelo: [1, -0.2, 0] },
    maoD: { ponto: [-0.3, 1.44, 0.5], eixo: [1, 0, 0], cotovelo: [-1, -0.2, 0] },
  }),
  biceps: () => ({
    ...REPOUSO,
    maoE: { ponto: [0.24, 1.34, 0.26], eixo: [1, 0, 0], cotovelo: [0.1, -1, -0.4] },
    maoD: { ponto: [-0.24, 1.34, 0.26], eixo: [-1, 0, 0], cotovelo: [-0.1, -1, -0.4] },
  }),
};
const pose = (POSES[q.get('pose') ?? 'repouso'] ?? POSES.repouso)();
const r = resolver(pose);
if (r.avisos.length) console.warn(JSON.stringify(r.avisos));
a.aplicar(r, num('ar', 0), num('forca', 0));

const alvo = new Vector3(...((q.get('alvo') ?? '0,0.94,0').split(',').map(Number) as [number, number, number]));
const alt = num('alt', 2.05);
const vistas = (q.get('vistas') ?? '0,40,90,180').split(',').map(Number);
const w = W / vistas.length;
const fov = 24;
gl.setScissorTest(true);
for (let volta = 0; volta < 2; volta++)
  vistas.forEach((g, i) => {
    const cam = new PerspectiveCamera(fov, w / H, 0.05, 40);
    const dist = alt / 2 / Math.tan((fov * Math.PI) / 360);
    const e = (num('elev', 4) * Math.PI) / 180;
    const az = (g * Math.PI) / 180;
    cam.position.set(alvo.x + Math.sin(az) * Math.cos(e) * dist, alvo.y + Math.sin(e) * dist, alvo.z + Math.cos(az) * Math.cos(e) * dist);
    cam.lookAt(alvo);
    estudio.seguir(az);
    gl.setViewport(i * w, 0, w, H);
    gl.setScissor(i * w, 0, w, H);
    gl.render(cena, cam);
  });
(window as unknown as { __pronto: boolean }).__pronto = true;
