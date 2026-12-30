/** Visor 3D: exercício animado com controles, ou atleta parado com músculos acesos. */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { NeutralToneMapping, PCFShadowMap, type PerspectiveCamera } from 'three';
import type { ExercicioId } from '../dominio/ids.ts';
import { Icone } from '../ui/Icone.tsx';
import { Palco, type OpcoesPalco } from './palco.ts';
import type { Instantaneo } from './ritmo.ts';

const RESPIRA = { inspira: 'Puxe o ar', solta: 'Solte o ar', prende: 'Segure o ar' } as const;

/**
 * Resolução que este aparelho aguenta sem engasgar. Fica guardada: sem isso, cada exercício aberto recomeçaria lento.
 * A cada abertura do app tenta um degrau acima, para uma queda passageira não valer para sempre.
 */
const TETO = Math.min(devicePixelRatio, 2);
const CHAVE_NITIDEZ = 'thor.nitidez';
let nitidez = TETO;
/** No mínimo de resolução e ainda lento: a sombra passa a ser refeita quadro sim, quadro não. */
let sombraLeve = false;
try {
  const guardada = Number(localStorage.getItem(CHAVE_NITIDEZ));
  if (guardada >= 1) nitidez = Math.min(TETO, guardada + 0.25);
} catch {
  /* sem armazenamento: começa no máximo */
}
function baixarNitidez(media: number): void {
  if (nitidez <= 1) sombraLeve = true;
  nitidez = Math.max(1, nitidez - (media > 0.033 ? 0.5 : 0.25));
  try {
    localStorage.setItem(CHAVE_NITIDEZ, String(nitidez));
  } catch {
    /* só não lembra na próxima vez */
  }
}

/** Desenha no máximo a 60 quadros por segundo e só com o visor na tela. */
function Motor({ palco, visivel }: { palco: RefObject<Palco | null>; visivel: boolean }) {
  const advance = useThree((s) => s.advance);
  const tamanho = useThree((s) => s.size);
  const setDpr = useThree((s) => s.setDpr);
  const antes = useRef(0);
  const medida = useRef({ n: -15, soma: 0 });
  useEffect(() => palco.current?.redesenhar(), [tamanho, palco]);
  useEffect(() => {
    if (!visivel) return;
    let r = 0;
    let ultimo = 0;
    antes.current = 0;
    const passo = (t: number): void => {
      r = requestAnimationFrame(passo);
      if (t - ultimo < 14.5) return;
      ultimo = t;
      advance(t / 1000);
    };
    r = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(r);
  }, [visivel, advance]);
  useFrame(({ gl }) => {
    const agora = performance.now();
    const dt = antes.current ? Math.min(0.1, (agora - antes.current) / 1000) : 1 / 60;
    antes.current = agora;
    palco.current?.quadro(dt);
    // Celular lento: baixa a resolução aos poucos em vez de engasgar.
    const m = medida.current;
    gl.shadowMap.autoUpdate = !sombraLeve;
    if (sombraLeve && m.n % 2 === 0) gl.shadowMap.needsUpdate = true;
    // Os primeiros quadros montam a cena e não contam.
    if (m.n >= 0) m.soma += dt;
    if (++m.n === 25) {
      if (m.soma / 25 > 0.0225 && (nitidez > 1 || !sombraLeve)) {
        baixarNitidez(m.soma / 25);
        setDpr(nitidez);
        palco.current?.redesenhar();
      }
      m.n = 0;
      m.soma = 0;
    }
  }, 1);
  return null;
}

function Preparar({ id, opcoes, aoCriar, aoPronto, aoFalhar }: { id: ExercicioId | null; opcoes: OpcoesPalco; aoCriar: (p: Palco | null) => void; aoPronto: () => void; aoFalhar: (e: unknown) => void }) {
  const gl = useThree((s) => s.gl);
  const cena = useThree((s) => s.scene);
  const cam = useThree((s) => s.camera) as PerspectiveCamera;
  useEffect(() => {
    let vivo = true;
    const p = new Palco(gl, cena, cam);
    aoCriar(p);
    p.carregar(id, opcoes).then(
      () => vivo && aoPronto(),
      (e: unknown) => vivo && aoFalhar(e),
    );
    return () => {
      vivo = false;
      aoCriar(null);
      p.descartar();
    };
    // As opções entram por `pintar` quando mudam depois.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, cena, cam, id]);
  return null;
}

export interface PropsVisor extends OpcoesPalco {
  /** null = atleta parado. */
  id: ExercicioId | null;
  altura: number | string;
  /** Imagem mostrada até o 3D ficar pronto. */
  capa?: string;
  /** 'poucos' mostra só a fase e a tela cheia; os outros botões aparecem com ela aberta. */
  controles?: boolean | 'poucos';
  /** Segundos sem toque até a animação pausar sozinha, para poupar bateria. */
  pausaApos?: number;
  /** Começa mostrando só o equipamento. */
  soEquipamento?: boolean;
  /** Graus por segundo de giro sozinho. */
  gira?: number;
  /** Enquadramento do atleta parado. */
  enquadre?: { centro: [number, number, number]; altura: number; azimute?: number };
  rotulo?: string;
  children?: React.ReactNode;
}

export function Visor({ id, altura, capa, controles = false, pausaApos, soEquipamento = false, gira = 0, enquadre, primarios, secundarios, forca, rotulo, children }: PropsVisor) {
  const palco = useRef<Palco | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const fase = useRef<HTMLParagraphElement>(null);
  const ar = useRef<HTMLParagraphElement>(null);
  const folego = useRef<HTMLSpanElement>(null);
  const [pronto, setPronto] = useState(false);
  const [falha, setFalha] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [visivel, setVisivel] = useState(true);
  const [tocando, setTocando] = useState(true);
  const [lento, setLento] = useState(1);
  const [vista, setVista] = useState<number | null>(null);
  const [so, setSo] = useState(soEquipamento);
  const [cheio, setCheio] = useState(false);

  useEffect(() => {
    setPronto(false);
    setFalha(false);
    setVista(null);
  }, [id, tentativa]);

  useEffect(() => {
    const el = caixa.current!;
    let naTela = true;
    const ver = (): void => setVisivel(naTela && document.visibilityState === 'visible');
    const o = new IntersectionObserver(([e]) => {
      naTela = e.isIntersecting;
      ver();
    });
    o.observe(el);
    document.addEventListener('visibilitychange', ver);
    return () => {
      o.disconnect();
      document.removeEventListener('visibilitychange', ver);
    };
  }, []);

  // Tela acesa por uma hora de treino: sem ninguém mexendo, o 3D para de gastar bateria.
  const [toques, setToques] = useState(0);
  const [dorme, setDorme] = useState(false);
  useEffect(() => {
    setDorme(false);
    if (!pausaApos || !pronto || !tocando || cheio) return;
    const t = setTimeout(() => setDorme(true), pausaApos * 1000);
    return () => clearTimeout(t);
  }, [pausaApos, pronto, tocando, cheio, toques, id]);

  const chave = JSON.stringify([primarios, secundarios, forca]);
  useEffect(() => palco.current?.pintar({ primarios, secundarios, forca }), [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const p = palco.current;
    if (!p) return;
    p.tocando = tocando;
    p.velocidade = lento;
    p.semAtleta = so;
    p.orbita.giroSozinho = gira;
    p.orbita.gestos(cheio);
    p.redesenhar();
  }, [tocando, lento, so, gira, cheio, pronto]);

  const andar = useRef({ indice: -1 });
  const criar = (p: Palco | null): void => {
    palco.current = p;
    if (!p) return;
    andar.current.indice = -1;
    p.semAtleta = so;
    p.orbita.aoMexer = () => setVista(null);
    p.aoAndar = (i: Instantaneo) => {
      folego.current?.style.setProperty('--ar', i.ar.toFixed(3));
      if (!fase.current || !ar.current || (i.indice === andar.current.indice && fase.current.textContent)) return;
      andar.current.indice = i.indice;
      fase.current.textContent = i.fase.nome;
      ar.current.textContent = RESPIRA[i.fase.ar];
    };
  };
  const ficouPronto = (): void => {
    if (!id && enquadre) {
      palco.current?.enquadrar(enquadre.centro);
      palco.current?.orbita.definir({ azimute: enquadre.azimute ?? 24, elevacao: 4, altura: enquadre.altura });
    }
    setPronto(true);
  };
  const ver = (v: number): void => {
    setVista(v);
    palco.current?.orbita.ir(v);
  };

  // O voltar do Android e a tecla Esc saem da tela cheia em vez de sair da tela.
  useEffect(() => {
    const Vigia = (window as { CloseWatcher?: new () => { onclose: (() => void) | null; destroy(): void } }).CloseWatcher;
    if (!cheio || !Vigia) return;
    const v = new Vigia();
    v.onclose = () => setCheio(false);
    return () => v.destroy();
  }, [cheio]);

  const poucos = controles === 'poucos' && !cheio;
  return (
    <div ref={caixa} className={`visor${cheio ? ' cheio' : ''}`} style={{ height: altura } as CSSProperties} data-pronto={pronto ? '1' : '0'} role="group" aria-label={rotulo ?? 'Animação em 3D'} onPointerDown={pausaApos ? () => setToques((n) => n + 1) : undefined}>
      {capa && <img className="capa" src={capa} alt="" />}
      {!falha && (
        <div className="tela3d">
          <Canvas
            key={tentativa}
            frameloop="never"
            dpr={nitidez}
            shadows={{ type: PCFShadowMap }}
            camera={{ fov: 26, near: 0.05, far: 40 }}
            gl={{ antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.toneMapping = NeutralToneMapping;
              gl.domElement.addEventListener('webglcontextlost', () => setFalha(true));
            }}
            fallback={null}
          >
            <Preparar id={id} opcoes={{ primarios, secundarios, forca }} aoCriar={criar} aoPronto={ficouPronto} aoFalhar={() => setFalha(true)} />
            <Motor palco={palco} visivel={visivel && !dorme} />
          </Canvas>
        </div>
      )}
      {!pronto && !falha && !capa && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
          <span className="gira" />
        </div>
      )}
      {falha && (
        <div className="pilha" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 24 }}>
          <p className="apoio">O 3D não abriu neste momento.</p>
          <button className="botao placa pequeno" onClick={() => (setFalha(false), setTentativa((n) => n + 1))}>
            Tentar de novo
          </button>
        </div>
      )}
      {id && controles && pronto && !so && !dorme && (
        <div className="fase linha" style={{ '--g': '10px' } as CSSProperties} aria-live="off">
          <span className="folego" ref={folego} />
          <div>
            <p className="forte" ref={fase} />
            <p className="miudo" ref={ar} />
          </div>
        </div>
      )}
      {children}
      {dorme && (
        <button className="acordar" aria-label="Tocar a animação" onClick={() => setToques((n) => n + 1)}>
          <Icone nome="tocar" tamanho={26} />
        </button>
      )}
      {controles && pronto && (
        <>
          <div className="grupo alto">
            {id && !poucos && (
              <button aria-pressed={so} aria-label="Mostrar só o equipamento" onClick={() => setSo(!so)}>
                <Icone nome="maquina" tamanho={21} />
              </button>
            )}
            <button aria-label={cheio ? 'Sair da tela cheia' : 'Tela cheia'} onClick={() => setCheio(!cheio)}>
              <Icone nome={cheio ? 'fechar' : 'expandir'} tamanho={20} />
            </button>
          </div>
          {!poucos && <div className="controles">
            {id && <div className="grupo">
              <button aria-label={tocando ? 'Pausar' : 'Continuar'} onClick={() => setTocando(!tocando)}>
                <Icone nome={tocando ? 'pausa' : 'tocar'} tamanho={22} />
              </button>
              <button aria-pressed={lento !== 1} aria-label="Câmera lenta" onClick={() => setLento(lento === 1 ? 0.5 : lento === 0.5 ? 0.25 : 1)}>
                {lento === 1 ? '1×' : lento === 0.5 ? '½×' : '¼×'}
              </button>
            </div>}
            <div className="grupo">
              {(
                [
                  ['Frente', 0],
                  ['Lado', 90],
                  ['Costas', 180],
                ] as const
              ).map(([n, g]) => (
                <button key={n} aria-pressed={vista === g} onClick={() => ver(g)}>
                  {n}
                </button>
              ))}
            </div>
          </div>}
        </>
      )}
    </div>
  );
}
