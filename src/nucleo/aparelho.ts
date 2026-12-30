/** Recursos do celular: vibração, som, tela ligada. Tudo é opcional e nada quebra se faltar. */

export function vibrar(padrao: number | number[] = 10): void {
  try {
    navigator.vibrate?.(padrao);
  } catch {
    /* navegador sem vibração */
  }
}

let audio: AudioContext | undefined;
/** Chame em um toque do usuário: o navegador só libera som depois disso. */
export function prepararSom(): void {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  } catch {
    /* sem áudio */
  }
}

/** Três bipes curtos, o último mais agudo. */
export function bipar(): void {
  if (!audio) return;
  const t0 = audio.currentTime + 0.02;
  [
    [0, 660],
    [0.2, 660],
    [0.4, 990],
  ].forEach(([dt, hz]) => {
    const o = audio!.createOscillator();
    const g = audio!.createGain();
    o.type = 'triangle';
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t0 + dt);
    g.gain.exponentialRampToValueAtTime(0.35, t0 + dt + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.17);
    o.connect(g).connect(audio!.destination);
    o.start(t0 + dt);
    o.stop(t0 + dt + 0.2);
  });
}

/** Mantém a tela acesa enquanto a função devolvida não for chamada. */
export function manterTelaLigada(): () => void {
  let trava: WakeLockSentinel | undefined;
  let vivo = true;
  const pedir = async (): Promise<void> => {
    if (!vivo || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    try {
      trava = await navigator.wakeLock.request('screen');
      if (!vivo) void trava.release();
    } catch {
      /* bateria fraca ou sem permissão */
    }
  };
  void pedir();
  document.addEventListener('visibilitychange', pedir);
  return () => {
    vivo = false;
    document.removeEventListener('visibilitychange', pedir);
    void trava?.release().catch(() => undefined);
  };
}
