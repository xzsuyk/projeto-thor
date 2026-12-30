/**
 * Câmera que gira em volta do atleta. Arrastar para os lados gira; pinça dá zoom; dois dedos para cima e para baixo mudam a altura.
 * Com o visor dentro da página, um dedo para cima ou para baixo continua rolando a tela.
 */
import type { PerspectiveCamera, Vector3 } from 'three';

const RAD = Math.PI / 180;
const limitar = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

export class Orbita {
  az = 0;
  el = 8;
  altura = 2;
  private alvo = { az: 0, el: 8, altura: 2 };
  private inicial = { az: 0, el: 8, altura: 2 };
  private readonly dedos = new Map<number, { x: number; y: number }>();
  private veloz = 0;
  private ultimoToque = 0;
  /** Graus por segundo de giro sozinho. */
  giroSozinho = 0;
  /** Muda quando a pessoa mexe na câmera. */
  aoMexer?: () => void;
  private readonly el0: HTMLElement;

  constructor(el: HTMLElement) {
    this.el0 = el;
    el.addEventListener('pointerdown', this.baixar);
    el.addEventListener('pointermove', this.mover);
    el.addEventListener('pointerup', this.soltar);
    el.addEventListener('pointercancel', this.soltar);
    el.addEventListener('wheel', this.roda, { passive: false });
  }

  /** livre = tela cheia: todos os gestos são da câmera. */
  gestos(livre: boolean): void {
    this.el0.style.touchAction = livre ? 'none' : 'pan-y';
    this.livre = livre;
  }
  private livre = false;

  definir(c: { azimute: number; elevacao: number; altura: number }): void {
    this.inicial = { az: c.azimute, el: c.elevacao, altura: c.altura };
    this.alvo = { ...this.inicial };
    Object.assign(this, { az: c.azimute, el: c.elevacao, altura: c.altura });
  }

  /** Vai até um ângulo pelo caminho mais curto. */
  ir(azimute: number, elevacao = 5, altura = this.inicial.altura): void {
    const d = ((((azimute - this.alvo.az) % 360) + 540) % 360) - 180;
    this.alvo = { az: this.alvo.az + d, el: elevacao, altura };
    this.veloz = 0;
  }
  voltar(): void {
    this.ir(this.inicial.az, this.inicial.el, this.inicial.altura);
  }

  private readonly baixar = (e: PointerEvent): void => {
    this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.veloz = 0;
    if (e.pointerType === 'mouse' || this.livre) this.el0.setPointerCapture(e.pointerId);
    const agora = performance.now();
    if (this.dedos.size === 1) {
      if (agora - this.ultimoToque < 280) this.voltar();
      this.ultimoToque = agora;
    }
  };
  private readonly mover = (e: PointerEvent): void => {
    const p = this.dedos.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (this.dedos.size === 2) {
      const [a, b] = [...this.dedos.values()];
      const antes = Math.hypot(a.x - b.x, a.y - b.y);
      p.x = e.clientX;
      p.y = e.clientY;
      const depois = Math.hypot(a.x - b.x, a.y - b.y);
      this.alvo.altura = limitar(this.alvo.altura * (antes / Math.max(depois, 1)), 0.55, 3.6);
      this.alvo.el = limitar(this.alvo.el + dy * 0.14, -6, 82);
      this.alvo.az -= dx * 0.12;
    } else {
      p.x = e.clientX;
      p.y = e.clientY;
      this.alvo.az -= dx * 0.42;
      this.veloz = this.veloz * 0.6 - dx * 0.42 * 0.4;
      if (this.livre || e.pointerType === 'mouse') this.alvo.el = limitar(this.alvo.el + dy * 0.28, -6, 82);
    }
    if (Math.abs(dx) + Math.abs(dy) > 1) this.aoMexer?.();
  };
  private readonly soltar = (e: PointerEvent): void => {
    if (!this.dedos.delete(e.pointerId)) return;
    if (this.dedos.size === 0 && e.type === 'pointerup') this.alvo.az += limitar(this.veloz * 7, -120, 120);
    this.veloz = 0;
  };
  private readonly roda = (e: WheelEvent): void => {
    if (!this.livre && !e.ctrlKey) return;
    e.preventDefault();
    this.alvo.altura = limitar(this.alvo.altura * Math.exp(e.deltaY * 0.0011), 0.55, 3.6);
    this.aoMexer?.();
  };

  /** Devolve true enquanto a câmera ainda se move. */
  aplicar(cam: PerspectiveCamera, centro: Vector3, dt: number): boolean {
    if (this.giroSozinho && this.dedos.size === 0) this.alvo.az += this.giroSozinho * dt;
    const k = 1 - Math.exp(-dt * 11);
    const d = Math.abs(this.alvo.az - this.az) + Math.abs(this.alvo.el - this.el) + Math.abs(this.alvo.altura - this.altura) * 60;
    this.az += (this.alvo.az - this.az) * k;
    this.el += (this.alvo.el - this.el) * k;
    this.altura += (this.alvo.altura - this.altura) * k;
    const menor = Math.min(1, cam.aspect / 0.8);
    const dist = this.altura / menor / 2 / Math.tan((cam.fov * RAD) / 2);
    const [a, e] = [this.az * RAD, this.el * RAD];
    cam.position.set(centro.x + Math.sin(a) * Math.cos(e) * dist, Math.max(0.06, centro.y + Math.sin(e) * dist), centro.z + Math.cos(a) * Math.cos(e) * dist);
    cam.lookAt(centro);
    return d > 0.02;
  }

  descartar(): void {
    const el = this.el0;
    el.removeEventListener('pointerdown', this.baixar);
    el.removeEventListener('pointermove', this.mover);
    el.removeEventListener('pointerup', this.soltar);
    el.removeEventListener('pointercancel', this.soltar);
    el.removeEventListener('wheel', this.roda);
  }
}
