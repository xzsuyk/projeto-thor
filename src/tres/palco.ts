/** Junta estúdio, atleta e equipamento em uma cena e avança o tempo. O React só liga e desliga. */
import { Color, Mesh, Vector3, type BufferGeometry, type PerspectiveCamera, type Scene, type Texture, type WebGLRenderer } from 'three';
import type { ExercicioId, MusculoId } from '../dominio/ids.ts';
import { Atleta, carregarModelo } from './atleta.ts';
import { carregarAnimacao } from './catalogo.ts';
import { COR_FUNDO, criarAmbiente, criarEstudio, type Estudio } from './estudio.ts';
import { JUNTA, MAO, espelhar, type V3 } from './esqueleto.ts';
import { Montagem, RECORTE, vec } from './kit.ts';
import { Orbita } from './orbita.ts';
import { resolver, type Pose } from './pose.ts';
import { amostrar, type Instantaneo } from './ritmo.ts';
import { simetrica, type Cena3D, type Exercicio3D } from './tipos3d.ts';

const PEGA_REPOUSO = [0, 1, 2].map((k) => JUNTA.punho[k] + MAO.dedos[k] * MAO.pegada.dedos + MAO.palma[k] * MAO.pegada.palma) as unknown as V3;

/** Em pé, firme, só respirando. */
export function poseParado(t: number): Pose {
  const balanco = Math.sin(t * 0.55) * 0.004;
  const p = simetrica({
    tronco: { pos: [balanco, JUNTA.quadril[1] - 0.002, JUNTA.quadril[2]], coluna: { flex: -2, lado: balanco * 120 }, peito: -2 },
    cabeca: { giro: Math.sin(t * 0.21) * 7, flex: Math.sin(t * 0.33) * 1.5 },
    mao: { ponto: PEGA_REPOUSO, eixo: MAO.polegar, cotovelo: [0.6, 0, -1] },
    pe: { ponto: [JUNTA.tornozelo[0], 0, JUNTA.tornozelo[2]], joelho: [0.2, 0, 1] },
  });
  p.maoE.ponto = [PEGA_REPOUSO[0] + balanco * 1.6, PEGA_REPOUSO[1], PEGA_REPOUSO[2]];
  p.maoD.ponto = espelhar([PEGA_REPOUSO[0] - balanco * 1.6, PEGA_REPOUSO[1], PEGA_REPOUSO[2]], 'D');
  return p;
}

export interface OpcoesPalco {
  primarios: readonly MusculoId[];
  secundarios: readonly MusculoId[];
  forca?: Partial<Record<MusculoId, number>>;
}

export class Palco {
  readonly orbita: Orbita;
  velocidade = 1;
  tocando = true;
  /** Prende a animação em um ponto. Usado para tirar as capas. */
  uFixo?: number;
  /** Mostra só o equipamento. */
  semAtleta = false;
  /** Chamado a cada quadro desenhado com exercício. */
  aoAndar?: (i: Instantaneo) => void;
  private readonly gl: WebGLRenderer;
  private readonly cena: Scene;
  private readonly cam: PerspectiveCamera;
  private readonly estudio: Estudio;
  private readonly ambiente: Texture;
  private readonly centro = new Vector3(0, 0.95, 0);
  private atleta?: Atleta;
  private ex?: Exercicio3D;
  private equipamento?: Cena3D;
  private tempo = 0;
  private sujo = 3;
  private vivo = true;

  constructor(gl: WebGLRenderer, cena: Scene, cam: PerspectiveCamera, sombra = 1024) {
    this.gl = gl;
    this.cena = cena;
    this.cam = cam;
    cena.background = new Color(COR_FUNDO);
    this.ambiente = criarAmbiente(gl);
    cena.environment = this.ambiente;
    cena.environmentIntensity = 0.45;
    this.estudio = criarEstudio({ sombra });
    cena.add(this.estudio.grupo);
    this.orbita = new Orbita(gl.domElement);
    this.orbita.gestos(false);
  }

  /** Carrega um exercício, ou o atleta parado quando `id` é null. */
  async carregar(id: ExercicioId | null, o: OpcoesPalco): Promise<void> {
    const [modelo, ex] = await Promise.all([carregarModelo(), id ? carregarAnimacao(id) : undefined]);
    if (!this.vivo) return;
    this.atleta = new Atleta(modelo);
    this.pintar(o);
    this.cena.add(this.atleta.grupo);
    if (ex) {
      this.ex = ex;
      this.equipamento = ex.criar();
      this.cena.add(this.equipamento.grupo);
      this.centro.copy(vec(ex.camera.alvo));
      this.orbita.definir(ex.camera);
      const u = ex.fases[0].de;
      this.equipamento.quadro(u, { ...amostrar(ex.fases, 0), u });
    } else this.orbita.definir({ azimute: 24, elevacao: 5, altura: 2.02 });
    this.quadro(0, false);
    // Prepara os programas da placa de vídeo sem travar a tela.
    await this.gl.compileAsync(this.cena, this.cam).catch(() => undefined);
    this.sujo = 3;
  }

  pintar(o: OpcoesPalco): void {
    this.atleta?.destacar(o.primarios, o.secundarios, o.forca);
    this.sujo = 3;
  }
  enquadrar(centro: V3): void {
    this.centro.copy(vec(centro));
    this.sujo = 3;
  }
  redesenhar(): void {
    this.sujo = 3;
  }

  /** Avança e desenha. Parado e sem ninguém mexendo na câmera, não gasta bateria. */
  quadro(dt: number, desenhar = true): void {
    const mexeu = this.orbita.aplicar(this.cam, this.centro, dt);
    const anda = this.tocando || !this.ex;
    if (!mexeu && !anda && this.sujo <= 0) return;
    this.sujo--;
    if (anda) this.tempo += dt * this.velocidade;
    this.estudio.seguir((this.orbita.az * Math.PI) / 180);
    if (this.atleta) {
      if (this.ex && this.equipamento) {
        const i = amostrar(this.ex.fases, this.tempo);
        if (this.uFixo !== undefined) i.u = this.uFixo;
        const pose = this.equipamento.quadro(i.u, i);
        const r = resolver(pose);
        this.atleta.maoAberta('E', !!pose.maoE.dedos);
        this.atleta.maoAberta('D', !!pose.maoD.dedos);
        this.atleta.aplicar(r, i.ar, i.contracao);
        this.equipamento.depois?.(r, i.u);
        RECORTE.seguir(r);
        this.aoAndar?.(i);
      } else {
        const ar = 0.5 - 0.5 * Math.cos(this.tempo * 1.5);
        this.atleta.aplicar(resolver(poseParado(this.tempo)), ar, 0.25 + 0.25 * Math.sin(this.tempo * 0.9));
      }
      this.atleta.grupo.visible = !this.semAtleta;
    }
    RECORTE.forca.value = this.semAtleta ? 0 : 1;
    if (desenhar) this.gl.render(this.cena, this.cam);
  }

  descartar(): void {
    this.vivo = false;
    this.orbita.descartar();
    this.atleta?.descartar();
    this.equipamento?.grupo.traverse((o) => {
      if (o instanceof Montagem || !(o instanceof Mesh)) return;
      (o.geometry as BufferGeometry).dispose();
    });
    this.estudio.descartar();
    this.ambiente.dispose();
    this.cena.clear();
  }
}
