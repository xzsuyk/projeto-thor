import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Vistas ortográficas de .tmp/<nome>.bin. ?grade=1 desenha régua de 5 em 5 cm.
const q = new URLSearchParams(location.search);
const W = Number(q.get('w') ?? 1800);
const H = Number(q.get('h') ?? 900);
const alvo = (q.get('alvo') ?? '0,0.92,0').split(',').map(Number);
const altura = Number(q.get('alt') ?? 1.95);
const vistas = (q.get('vistas') ?? '0,35,90,180').split(',').map(Number);
const elev = Number(q.get('elev') ?? 3);

const buf = await (await fetch(`/.tmp/${q.get('nome') ?? 'previa'}.bin?${Date.now()}`)).arrayBuffer();
const [nv, ni, temCor] = new Uint32Array(buf, 0, 3);
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, 12, nv * 3), 3));
g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(buf, 12 + nv * 12, nv * 3), 3));
g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, 12 + nv * 24, ni), 1));
if (temCor) g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(buf, 12 + nv * 24 + ni * 4, nv * 4), 4, true));

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1);
r.setSize(W, H);
r.toneMapping = THREE.ACESFilmicToneMapping;
document.body.append(r.domElement);
const cena = new THREE.Scene();
cena.background = new THREE.Color('#171b22');
cena.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
cena.environmentIntensity = 0.35;
const m = new THREE.Mesh(
  g,
  new THREE.MeshStandardMaterial({ color: temCor ? '#ffffff' : '#aeb6c2', vertexColors: !!temCor, roughness: 0.55, metalness: 0.05, wireframe: q.has('fio') }),
);
cena.add(m);
const sol = new THREE.DirectionalLight('#fff4e6', 2.4);
const contra = new THREE.DirectionalLight('#8fb8ff', 1.6);
cena.add(sol, contra, sol.target, contra.target);
r.setScissorTest(true);
const n = vistas.length;

const regua = document.createElement('canvas');
regua.width = W;
regua.height = H;
regua.style.cssText = 'position:absolute;left:0;top:0';
if (q.has('grade')) document.body.append(regua);
const c2 = regua.getContext('2d')!;
c2.font = '11px sans-serif';

vistas.forEach((ang, i) => {
  const w = W / n;
  const cam = new THREE.OrthographicCamera((-altura * w) / H / 2, (altura * w) / H / 2, altura / 2, -altura / 2, 0.1, 20);
  const a = (ang * Math.PI) / 180;
  const e = (elev * Math.PI) / 180;
  const c = new THREE.Vector3(...(alvo as [number, number, number]));
  cam.position.set(c.x + Math.sin(a) * Math.cos(e) * 5, c.y + Math.sin(e) * 5, c.z + Math.cos(a) * Math.cos(e) * 5);
  if (Math.abs(elev) > 89) cam.up.set(0, 0, -Math.sign(elev));
  cam.lookAt(c);
  sol.position.copy(cam.position).add(new THREE.Vector3(Math.cos(a) * -3, 4, Math.sin(a) * 3));
  sol.target.position.copy(c);
  contra.position.set(c.x - Math.sin(a) * 4 + Math.cos(a) * 3, c.y + 2, c.z - Math.cos(a) * 4 - Math.sin(a) * 3);
  contra.target.position.copy(c);
  r.setViewport(i * w, 0, w, H);
  r.setScissor(i * w, 0, w, H);
  r.render(cena, cam);
  if (!q.has('grade')) return;
  const passo = Number(q.get('grade')) || 5;
  const px = H / altura;
  const dir = [Math.cos(a), -Math.sin(a)];
  const h0 = c.x * dir[0] + c.z * dir[1];
  c2.save();
  c2.beginPath();
  c2.rect(i * w, 0, w, H);
  c2.clip();
  for (let k = -200; k <= 200; k += passo) {
    const forte = k % 10 === 0;
    c2.strokeStyle = forte ? 'rgba(120,220,255,.45)' : 'rgba(120,220,255,.18)';
    c2.fillStyle = '#9fe8ff';
    const X = i * w + w / 2 + (k / 100 - h0) * px;
    if (X > i * w && X < (i + 1) * w) {
      c2.beginPath();
      c2.moveTo(X, 0);
      c2.lineTo(X, H);
      c2.stroke();
      if (forte || altura < 0.7) c2.fillText(String(k), X + 2, H - 4);
    }
    const Y = H / 2 - (k / 100 - c.y) * px;
    if (Y > 0 && Y < H) {
      c2.beginPath();
      c2.moveTo(i * w, Y);
      c2.lineTo((i + 1) * w, Y);
      c2.stroke();
      if (forte || altura < 0.7) c2.fillText(String(k), i * w + 3, Y - 2);
    }
  }
  c2.restore();
});
(window as unknown as { __pronto: boolean }).__pronto = true;
