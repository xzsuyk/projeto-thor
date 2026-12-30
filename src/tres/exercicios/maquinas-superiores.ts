/** Peito, costas, ombros e braços nas máquinas. */
import { Group } from 'three';
import { lerp, type V3 } from './comum.ts';
import type { PosePe, PoseTronco } from '../pose.ts';
import { puxarVoltar } from '../ritmo.ts';
import { simetrica, type Exercicio3D } from '../tipos3d.ts';
import {
  GRAVITON,
  MERGULHO,
  desenvolvimentoSentado,
  elevacaoSentada,
  graviton as torreGraviton,
  mergulhoSentado,
  puxadaDeAnilhas,
  remadaApoiada,
  scottSentado,
  supinoSentado,
  voador,
} from '../equipamentos/maquinas-superiores.ts';

const RAD = Math.PI / 180;

/** Sentado, pés inteiros no chão, à frente dos joelhos o bastante para firmar. */
const peSentado = (z = 0.43, x = 0.19): PosePe => ({ ponto: [x, 0, z], frente: [0.22, 0, 1], joelho: [0.12, 1, 0.4] });

/** Pelve de quem senta em um assento de altura `y`. */
const PELVE_NO_ASSENTO = 0.139;

export const crucifixoMaquina: Exercicio3D = {
  id: 'crucifixo-maquina',
  camera: { azimute: 36, elevacao: 9, altura: 2.5, alvo: [0, 0.96, 0] },
  fases: puxarVoltar({ puxa: 'Feche como em um abraço', volta: 'Abra controlando', tPuxa: 1.5, tVolta: 2.4, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    const maquina = voador(grupo, { assento: 0.5 });
    const tronco: PoseTronco = { pos: [0, 0.5 + PELVE_NO_ASSENTO, 0.025], inclina: -3, coluna: { flex: -4 }, peito: -3 };
    return {
      grupo,
      quadro(u) {
        const g = lerp(3, 103, u);
        const ponto = maquina.abrir(g, 1.01);
        const [c, s] = [Math.cos(g * RAD), Math.sin(g * RAD)];
        return simetrica({
          tronco,
          cabeca: { olhar: [0, 0, 1] },
          mao: { ponto, eixo: [0, 1, 0], cotovelo: [s, -0.45, -c], punho: 6 },
          pe: peSentado(0.44),
          escapula: { avanca: -8, sobe: -4 },
        });
      },
    };
  },
};

export const voadorInvertido: Exercicio3D = {
  id: 'voador-invertido',
  camera: { azimute: 140, elevacao: 12, altura: 2.35, alvo: [0, 1.0, 0.05] },
  fases: puxarVoltar({ puxa: 'Abra os braços', volta: 'Volte devagar', tPuxa: 1.4, tVolta: 2.4, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    const maquina = voador(grupo, { assento: 0.43, inverso: true });
    const tronco: PoseTronco = { pos: [0, 0.434 + PELVE_NO_ASSENTO, -0.026], inclina: 1, coluna: { flex: -3 } };
    return {
      grupo,
      quadro(u) {
        const g = lerp(99, 2, u);
        const ponto = maquina.abrir(g, 1.045);
        const [c, s] = [Math.cos(g * RAD), Math.sin(g * RAD)];
        return simetrica({
          tronco,
          cabeca: { olhar: [0, 0.02, 1] },
          mao: { ponto, eixo: [0, 1, 0], cotovelo: [s, -0.35, -c], punho: 0 },
          pe: { ponto: [0.3, 0, 0.28], frente: [0.45, 0, 1], joelho: [0.5, 1, 0.5] },
          escapula: { avanca: lerp(0, -5, u), sobe: -5 },
        });
      },
    };
  },
};

export const supinoMaquina: Exercicio3D = {
  id: 'supino-maquina',
  camera: { azimute: 48, elevacao: 10, altura: 2.2, alvo: [0, 0.8, 0] },
  fases: puxarVoltar({ puxa: 'Empurre para a frente', volta: 'Volte até o peito', tPuxa: 1.3, tVolta: 2.4 }),
  criar() {
    const grupo = new Group();
    const tronco: PoseTronco = { pos: [0, 0.46 + PELVE_NO_ASSENTO, 0.05], inclina: -8, coluna: { flex: -4 }, peito: -3 };
    const maquina = supinoSentado(grupo, tronco, { assento: 0.46 });
    return {
      grupo,
      quadro(u) {
        const ponto: V3 = maquina.girar(lerp(-10.5, 18.3, u));
        return simetrica({
          tronco,
          cabeca: { olhar: [0, 0, 1] },
          mao: { ponto, eixo: [-1, 0, 0], cotovelo: [1, -0.75, -0.6], punho: 14 },
          pe: peSentado(0.47, 0.2),
          escapula: { avanca: -7, sobe: -6 },
        });
      },
    };
  },
};

export const remadaMaquina: Exercicio3D = {
  id: 'remada-maquina',
  camera: { azimute: 128, elevacao: 12, altura: 2.15, alvo: [0, 0.74, 0.28] },
  fases: puxarVoltar({ puxa: 'Puxe os cotovelos para trás', volta: 'Volte até esticar', tPuxa: 1.3, tVolta: 2.3, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    const maquina = remadaApoiada(grupo, { assento: 0.46, peito: 0.13 });
    const tronco: PoseTronco = { pos: [0, 0.46 + PELVE_NO_ASSENTO, -0.02], inclina: 2, coluna: { flex: -4 } };
    return {
      grupo,
      quadro(u) {
        const g = lerp(14.6, -23, u);
        const ponto = maquina.girar(g);
        return simetrica({
          tronco,
          cabeca: { olhar: [0, 0, 1] },
          mao: { ponto, eixo: [0, Math.cos(g * RAD), Math.sin(g * RAD)], cotovelo: [lerp(0.6, 0.3, u), -0.6, -1] },
          pe: { ponto: [0.19, 0, 0.4], frente: [0.22, 0, 1], joelho: [0.2, 1, 0.4] },
          escapula: { avanca: lerp(8, -14, u), sobe: -5 },
        });
      },
    };
  },
};

export const desenvolvimentoMaquina: Exercicio3D = {
  id: 'desenvolvimento-maquina',
  camera: { azimute: 42, elevacao: 9, altura: 2.3, alvo: [0, 0.92, -0.05] },
  fases: puxarVoltar({ puxa: 'Empurre para cima', volta: 'Desça até os ombros', tPuxa: 1.3, tVolta: 2.3 }),
  criar() {
    const grupo = new Group();
    const tronco: PoseTronco = { pos: [0, 0.46 + PELVE_NO_ASSENTO, 0.04], inclina: -6, coluna: { flex: -3 } };
    const maquina = desenvolvimentoSentado(grupo, tronco, { assento: 0.46 });
    return {
      grupo,
      quadro(u) {
        const ponto = maquina.girar(lerp(-12.5, 34, u));
        return simetrica({
          tronco,
          cabeca: { olhar: [0, 0, 1] },
          mao: { ponto, eixo: [-1, 0, 0], cotovelo: [1, -0.8, 0.25], punho: 10 },
          pe: peSentado(0.44),
        });
      },
    };
  },
};

export const puxadaArticulada: Exercicio3D = {
  id: 'puxada-articulada',
  camera: { azimute: 130, elevacao: 9, altura: 2.5, alvo: [0, 0.94, 0.38] },
  fases: puxarVoltar({ puxa: 'Puxe os cotovelos para baixo', volta: 'Suba até esticar', tPuxa: 1.3, tVolta: 2.3, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    const maquina = puxadaDeAnilhas(grupo, { assento: 0.46, rolos: [0, 0.702, 0.3] });
    return {
      grupo,
      quadro(u) {
        const ponto = maquina.girar(lerp(20.6, -19, u));
        return simetrica({
          tronco: { pos: [0, 0.46 + PELVE_NO_ASSENTO, 0], inclina: lerp(-4, -10, u), coluna: { flex: lerp(-2, -7, u) }, peito: lerp(0, -4, u) },
          cabeca: { olhar: [0, lerp(0.25, 0.08, u), 1] },
          mao: { ponto, eixo: [-1, 0, 0], cotovelo: [0.8, -1, lerp(0.1, -0.2, u)], punho: 4 },
          pe: { ponto: [0.18, 0, 0.42], joelho: [0.12, 1, 0.5] },
          escapula: { sobe: lerp(6, -6, u), avanca: lerp(0, -10, u) },
        });
      },
    };
  },
};

export const gravitonBarra: Exercicio3D = {
  id: 'graviton',
  camera: { azimute: 140, elevacao: 5, altura: 2.95, alvo: [0, 1.24, 0.1] },
  fases: puxarVoltar({ puxa: 'Suba até o queixo passar', volta: 'Desça até esticar', tPuxa: 1.6, tVolta: 2.5, segura: 0.5 }),
  criar() {
    const grupo = new Group();
    const maquina = torreGraviton(grupo);
    // Joelhos parados no apoio: o corpo reto só tomba um pouco para trás, e o rosto não toca na barra.
    const JOELHO = { y: GRAVITON.apoio + 0.055, z: -0.03 };
    return {
      grupo,
      quadro(u) {
        const h = GRAVITON.curso * u;
        maquina.subir(h);
        const a = lerp(3, 10, u) + 3 * Math.sin(Math.PI * u);
        const y = JOELHO.y + h;
        const tronco: PoseTronco = { pos: [0, y + 0.463 * Math.cos(a * RAD), JOELHO.z - 0.463 * Math.sin(a * RAD)], inclina: -a, coluna: { flex: lerp(-2, -5, u) } };
        // Peito do pé solto depois da borda do apoio.
        const p = 46 * RAD;
        const cima: V3 = [0, -Math.sin(p), Math.cos(p)];
        const tornozelo: V3 = [0.13, y - 0.012, JOELHO.z - 0.41];
        return simetrica({
          tronco,
          cabeca: { olhar: [0, lerp(0.2, 0.05, u), 1] },
          mao: { ponto: [0.315, GRAVITON.barra, 0], eixo: [-1, 0, 0], cotovelo: [1, -0.5, lerp(0.3, 0.1, u)] },
          pe: { ponto: [tornozelo[0], tornozelo[1] - cima[1] * 0.106, tornozelo[2] - cima[2] * 0.106], frente: [0.08, -Math.cos(p), -Math.sin(p)], cima, joelho: [0.05, -0.4, 1] },
          escapula: { sobe: lerp(4, -8, u), avanca: lerp(0, -10, u) },
        });
      },
    };
  },
};

export const elevacaoLateralMaquina: Exercicio3D = {
  id: 'elevacao-lateral-maquina',
  camera: { azimute: 38, elevacao: 12, altura: 2.2, alvo: [0, 0.84, -0.05] },
  fases: puxarVoltar({ puxa: 'Abra os braços', volta: 'Desça controlando', tPuxa: 1.3, tVolta: 2.3, segura: 0.6 }),
  criar() {
    const grupo = new Group();
    const tronco: PoseTronco = { pos: [0, 0.46 + PELVE_NO_ASSENTO, 0.03], inclina: -3, coluna: { flex: -3 } };
    const maquina = elevacaoSentada(grupo, tronco, { assento: 0.46 });
    return {
      grupo,
      quadro(u) {
        const g = lerp(18, 88, u);
        const { ponto, eixo } = maquina.abrir(g);
        return simetrica({
          tronco,
          cabeca: { olhar: [0, 0, 1] },
          // O cotovelo aponta para longe do ombro, na linha da alavanca.
          mao: { ponto, eixo, cotovelo: [Math.sin(g * RAD), -Math.cos(g * RAD), -0.6] },
          pe: peSentado(0.44),
          escapula: { sobe: lerp(-3, -9, u) },
        });
      },
    };
  },
};

export const roscaScottMaquina: Exercicio3D = {
  id: 'rosca-scott-maquina',
  camera: { azimute: 58, elevacao: 14, altura: 2.0, alvo: [0, 0.78, 0.15] },
  fases: puxarVoltar({ puxa: 'Dobre os cotovelos', volta: 'Desça bem devagar', tPuxa: 1.4, tVolta: 3, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    const maquina = scottSentado(grupo, { assento: 0.46, assentoZ: -0.17, eixo: { y: 0.9, z: 0.258, raio: 0.337, queda: 38 }, x: 0.2 });
    const tronco: PoseTronco = { pos: [0, 0.46 + PELVE_NO_ASSENTO, -0.192], inclina: 14, coluna: { flex: 1 } };
    return {
      grupo,
      quadro(u) {
        const ponto = maquina.girar(lerp(-10, 102, u));
        return simetrica({
          tronco,
          cabeca: { olhar: [0, -0.05, 1] },
          mao: { ponto, eixo: [1, 0, 0], cotovelo: [0.05, -1, 0.3] },
          pe: { ponto: [0.2, 0, 0.215], frente: [0.22, 0, 1], joelho: [0.3, 1, 0.4] },
          escapula: { avanca: 19, sobe: 0 },
        });
      },
    };
  },
};

export const tricepsMaquina: Exercicio3D = {
  id: 'triceps-maquina',
  camera: { azimute: 112, elevacao: 12, altura: 2.3, alvo: [0, 0.8, -0.3] },
  fases: puxarVoltar({ puxa: 'Empurre para baixo', volta: 'Volte até 90 graus', tPuxa: 1.2, tVolta: 2.3, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    const tronco: PoseTronco = { pos: [0, 0.46 + PELVE_NO_ASSENTO, 0.04], inclina: -6, coluna: { flex: -3 } };
    const maquina = mergulhoSentado(grupo, tronco, { assento: 0.46 });
    return {
      grupo,
      quadro(u) {
        const g = lerp(8.3, -9.7, u);
        const ponto = maquina.girar(g);
        return simetrica({
          tronco,
          cabeca: { olhar: [0, 0, 1] },
          mao: { ponto, eixo: [0, Math.sin((g + MERGULHO.sobe) * RAD), Math.cos((g + MERGULHO.sobe) * RAD)], cotovelo: [0.25, 0, -1], punho: 4 },
          pe: { ponto: [0.15, 0, 0.44], frente: [0.2, 0, 1], joelho: [0, 1, 0.4] },
          escapula: { sobe: -7, avanca: -4 },
        });
      },
    };
  },
};
