/** Desenha as capas em 3D. Quem chama é scripts/capas.ts, por window.capa(...). */
import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { EXERCICIOS } from '../src/dados/exercicios/index.ts';
import type { ExercicioId } from '../src/dominio/ids.ts';
import { Palco } from '../src/tres/palco.ts';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const gl = new WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
gl.setPixelRatio(1);
gl.toneMapping = NeutralToneMapping;
gl.shadowMap.enabled = true;
gl.shadowMap.type = PCFShadowMap;

async function capa(o: { id: ExercicioId | null; lado: number; u?: number; so?: boolean; perto?: number; larg?: number }): Promise<string> {
  const larg = o.larg ?? o.lado;
  gl.setSize(larg, o.lado);
  const cam = new PerspectiveCamera(26, larg / o.lado, 0.05, 40);
  const palco = new Palco(gl, new Scene(), cam, 2048);
  const musculos = o.id ? EXERCICIOS[o.id].musculos : { primarios: [], secundarios: [] };
  palco.uFixo = o.id ? o.u : undefined;
  palco.semAtleta = !!o.so;
  await palco.carregar(o.id, musculos);
  if (!o.id) {
    palco.enquadrar([0, 1.06, 0]);
    palco.orbita.definir({ azimute: 28, elevacao: 4, altura: 1.92 });
  }
  if (o.perto) palco.orbita.definir({ azimute: palco.orbita.az, elevacao: palco.orbita.el, altura: palco.orbita.altura * o.perto });
  palco.quadro(0);
  palco.redesenhar();
  palco.quadro(0);
  const png = canvas.toDataURL('image/png');
  palco.descartar();
  return png;
}
Object.assign(window, { capa, __pronto: true });
