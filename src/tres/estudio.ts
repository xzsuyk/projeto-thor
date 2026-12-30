/** Luz, chão e fundo. O mesmo estúdio aparece em todas as telas com 3D. */
import {
  BackSide,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three';

export const COR_FUNDO = '#0b1017';

/** Reflexos para o metal: caixas de luz em volta, sem baixar nenhuma imagem. */
export function criarAmbiente(gl: WebGLRenderer): Texture {
  const cena = new Scene();
  const caixa = new Mesh(new SphereGeometry(10, 16, 12), new MeshBasicMaterial({ color: '#0d141d', side: BackSide }));
  cena.add(caixa);
  const luz = (cor: string, forca: number, x: number, y: number, z: number, l: number, a: number) => {
    const m = new Mesh(new PlaneGeometry(l, a), new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca) }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    cena.add(m);
  };
  luz('#ffffff', 9, 0, 8, 1, 7, 3);
  luz('#fff2e2', 5, -6, 3, 5, 3, 5);
  luz('#7fc4ff', 7, 6, 2.5, -5, 2, 6);
  luz('#7fc4ff', 3, -7, 1, -4, 2, 5);
  const g = new PMREMGenerator(gl);
  const t = g.fromScene(cena, 0.035).texture;
  g.dispose();
  cena.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      (o.material as MeshBasicMaterial).dispose();
    }
  });
  return t;
}

export interface Estudio {
  grupo: Group;
  principal: DirectionalLight;
  /** Gira as luzes junto com a câmera (ângulo em radianos): o lado que se vê fica sempre bem iluminado. */
  seguir(azimute: number): void;
  descartar(): void;
}

export function criarEstudio(opcoes: { sombra?: number; chao?: boolean } = {}): Estudio {
  const grupo = new Group();
  grupo.name = 'estudio';
  const principal = new DirectionalLight('#fff4e8', 2.7);
  principal.position.set(-1.7, 3.6, 2.6);
  principal.target.position.set(0, 0.7, 0);
  principal.castShadow = true;
  const s = principal.shadow;
  s.mapSize.set(opcoes.sombra ?? 1024, opcoes.sombra ?? 1024);
  s.camera.left = -1.7;
  s.camera.right = 1.7;
  s.camera.top = 1.9;
  s.camera.bottom = -1.7;
  s.camera.near = 0.5;
  s.camera.far = 8;
  s.bias = -0.0011;
  s.normalBias = 0.03;
  s.radius = 5;
  s.intensity = 0.85;
  const contra = new DirectionalLight('#7cc7ff', 2.6);
  contra.position.set(2.4, 2.4, -3);
  const lateral = new DirectionalLight('#8fb6e8', 0.7);
  lateral.position.set(3, 1.2, 2);
  const luzes = new Group();
  luzes.add(principal, principal.target, contra, lateral);
  grupo.add(luzes, new HemisphereLight('#c9dcf5', '#2a2320', 0.85));

  let chao: Mesh | undefined;
  if (opcoes.chao !== false) {
    // Borracha de academia com um círculo de luz; some aos poucos no fundo.
    const m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uFundo: { value: new Color(COR_FUNDO) } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec2 vP;
        uniform vec3 uFundo;
        float gr(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        void main(){
          float r = length(vP);
          vec3 c = mix(vec3(0.028, 0.038, 0.054), uFundo * 0.5, smoothstep(0.2, 2.6, r));
          float nit = clamp(1.0 - fwidth(vP.x) * 160.0, 0.0, 1.0);
          float g = gr(floor(vP * 170.0));
          c += (step(0.93, g) * 0.03 - step(g, 0.05) * 0.01) * nit * (1.0 - smoothstep(0.6, 2.2, r));
          gl_FragColor = vec4(c, 1.0 - smoothstep(1.9, 3.1, r));
          #include <colorspace_fragment>
        }`,
    });
    chao = new Mesh(new PlaneGeometry(7, 7), m);
    chao.rotation.x = -Math.PI / 2;
    chao.renderOrder = -2;
    const sombra = new Mesh(new PlaneGeometry(6, 6), criarSombra());
    sombra.rotation.x = -Math.PI / 2;
    sombra.position.y = 0.0006;
    sombra.receiveShadow = true;
    sombra.renderOrder = -1;
    grupo.add(chao, sombra);
  }
  return {
    grupo,
    principal,
    seguir(az) {
      luzes.rotation.y = az;
    },
    descartar() {
      grupo.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          (o.material as ShaderMaterial).dispose();
        }
      });
      principal.shadow.dispose();
    },
  };
}

const criarSombra = (): ShadowMaterial => {
  const m = new ShadowMaterial({ color: '#000308', opacity: 0.62 });
  m.depthWrite = false;
  return m;
};
