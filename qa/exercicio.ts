/**
 * Folha de contato de um exercício: frente e lado, no início, meio e fim, mais a câmera do app.
 * ?id=supino-reto&us=0,0.5,1&vistas=0,90&camera=1&altura=2.2&alvo=x,y,z&so=1 (só o equipamento)
 */
import { Color, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import type { ExercicioId } from '../src/dominio/ids.ts';
import { EXERCICIOS } from '../src/dados/exercicios/index.ts';
import { Atleta, carregarModelo } from '../src/tres/atleta.ts';
import { carregarAnimacao } from '../src/tres/catalogo.ts';
import { COR_FUNDO, criarAmbiente, criarEstudio } from '../src/tres/estudio.ts';
import { RECORTE } from '../src/tres/kit.ts';
import { resolver } from '../src/tres/pose.ts';
import { amostrar, type Instantaneo } from '../src/tres/ritmo.ts';

const q = new URLSearchParams(location.search);
const id = q.get('id') as ExercicioId;
const ex = await carregarAnimacao(id);
const nums = (k: string, d: string) => (q.get(k) ?? d).split(',').map(Number);
const us = nums('us', '0,0.5,1');
const vistas = nums('vistas', '0,90');
const comCamera = q.get('camera') !== '0';
const [W, H] = [innerWidth, innerHeight];
const gl = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
gl.setPixelRatio(1);
gl.setSize(W, H);
gl.toneMapping = NeutralToneMapping;
gl.shadowMap.enabled = true;
gl.shadowMap.type = PCFShadowMap;
document.body.append(gl.domElement);
document.getElementById('r')!.textContent = `${id}   colunas: u=${us.join(', ')}   linhas: ${vistas.map((v) => `${v}°`).join(', ')}${comCamera ? '   última coluna: câmera do app' : ''}`;

const cena = new Scene();
cena.background = new Color(COR_FUNDO);
cena.environment = criarAmbiente(gl);
cena.environmentIntensity = 0.45;
const estudio = criarEstudio({ sombra: 2048 });
cena.add(estudio.grupo);
const atleta = new Atleta(await carregarModelo('/'));
cena.add(atleta.grupo);
atleta.grupo.visible = q.get('so') !== '1';
const m = EXERCICIOS[id].musculos;
atleta.destacar(m.primarios, m.secundarios);
const palco = ex.criar();
cena.add(palco.grupo);

const inst = (u: number): Instantaneo => ({ ...amostrar(ex.fases, 0), u });
palco.quadro(ex.fases[0].de, inst(ex.fases[0].de));
const por = (u: number) => {
  const pose = palco.quadro(u, inst(u));
  const r = resolver(pose);
  atleta.maoAberta('E', !!pose.maoE.dedos);
  atleta.maoAberta('D', !!pose.maoD.dedos);
  atleta.aplicar(r, 0.5, 0.6);
  RECORTE.seguir(r);
  palco.depois?.(r, u);
};

const colunas = us.length + (comCamera ? 1 : 0);
const w = W / colunas;
const h = H / vistas.length;
const fov = 26;
const alvoP = q.get('alvo') ? (nums('alvo', '') as [number, number, number]) : ex.camera.alvo;
const alvo = new Vector3(...alvoP);
const altura = Number(q.get('altura') ?? ex.camera.altura);
gl.setScissorTest(true);
const tirar = (col: number, lin: number, az: number, el: number) => {
  const cam = new PerspectiveCamera(fov, w / h, 0.05, 40);
  const menor = Math.min(1, w / h / 0.8);
  const dist = altura / menor / 2 / Math.tan((fov * Math.PI) / 360);
  const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180];
  cam.position.set(alvo.x + Math.sin(a) * Math.cos(e) * dist, alvo.y + Math.sin(e) * dist, alvo.z + Math.cos(a) * Math.cos(e) * dist);
  cam.lookAt(alvo);
  estudio.seguir(a);
  RECORTE.forca.value = q.get('vazado') === '0' ? 0 : 1;
  gl.setViewport(col * w, H - (lin + 1) * h, w, h);
  gl.setScissor(col * w, H - (lin + 1) * h, w, h);
  gl.render(cena, cam);
};
for (let volta = 0; volta < 2; volta++) {
  us.forEach((u, c) => {
    por(u);
    vistas.forEach((v, l) => tirar(c, l, v, 4));
  });
  if (comCamera)
    vistas.forEach((_, l) => {
      por(l === 0 ? us[0] : us[us.length - 1]);
      tirar(us.length, l, ex.camera.azimute, ex.camera.elevacao);
    });
}
(window as unknown as { __pronto: boolean }).__pronto = true;
