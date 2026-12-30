import type { AjusteCaloria, DataISO, Perfil, RegistroPeso } from '../dominio/tipos.ts';
import { diasEntre, inicioSemana, somarDias } from './datas.ts';
import { arredondar, formatarKg, formatarNumero } from './texto.ts';

/** Ganho de até isto em 2 semanas conta como peso parado. Perda também conta. */
export const LIMITE_PARADO_KG = 0.15;
/** Acima disto, em cada uma das 3 últimas semanas, o ganho está rápido demais. */
export const LIMITE_RAPIDO_KG = 0.5;
/** Dias de espera depois de responder a uma sugestão, conforme a sugestão seguinte. */
export const ESPERA_DIAS = { 200: 14, [-150]: 21 } as const;
/** Pesagens por semana para a média ser confiável. */
export const PESAGENS_BOAS = 3;
/** Além de 3 anos a previsão não quer dizer nada. */
const LIMITE_PREVISAO_SEMANAS = 156;

export interface AvaliacaoPeso {
  situacao: 'sem-dados' | 'parado' | 'lento' | 'no-ritmo' | 'rapido' | 'muito-rapido' | 'na-meta';
  /** kg por semana, entre a média dos últimos 7 dias e a de 2 semanas antes. */
  ritmo: number | null;
  /** kcal por dia a mudar. null = nada a sugerir agora. */
  sugestao: 200 | -150 | null;
  titulo: string;
  mensagem: string;
  confianca: 'baixa' | 'boa';
}

interface Janela {
  media: number;
  pesagens: number;
}

const media = (pesos: RegistroPeso[]): number => pesos.reduce((s, p) => s + p.kg, 0) / pesos.length;
const dias = (n: number): string => (n === 1 ? '1 dia' : `${n} dias`);

/** Média de cada semana de segunda a domingo, da mais antiga para a mais nova. Semana sem pesagem não aparece. */
export function mediasSemanais(pesos: RegistroPeso[]): { semana: DataISO; media: number; pesagens: number }[] {
  const semanas = new Map<DataISO, RegistroPeso[]>();
  for (const p of pesos) {
    const semana = inicioSemana(p.data);
    semanas.set(semana, [...(semanas.get(semana) ?? []), p]);
  }
  return [...semanas]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([semana, lista]) => ({ semana, media: arredondar(media(lista), 3), pesagens: lista.length }));
}

/** Janela móvel de 7 dias. `n` = 0 termina em `hoje`, 1 termina 7 dias antes, e assim por diante. */
function janela(pesos: RegistroPeso[], hoje: DataISO, n: number): Janela | null {
  const fim = somarDias(hoje, -7 * n);
  const inicio = somarDias(fim, -6);
  const lista = pesos.filter((p) => p.data >= inicio && p.data <= fim);
  return lista.length > 0 ? { media: media(lista), pesagens: lista.length } : null;
}

/** Peso do corpo numa data: média dos 7 dias até ela, ou a pesagem mais próxima que existir. */
export function pesoEm(pesos: RegistroPeso[], data: DataISO, padrao: number): number {
  const naSemana = janela(pesos, data, 0);
  if (naSemana) return naSemana.media;
  const emOrdem = [...pesos].sort((a, b) => a.data.localeCompare(b.data));
  return (emOrdem.findLast((p) => p.data < data) ?? emOrdem[0])?.kg ?? padrao;
}

export function avaliarPeso(p: {
  pesos: RegistroPeso[];
  ajustes: AjusteCaloria[];
  perfil: Perfil;
  hoje: DataISO;
}): AvaliacaoPeso {
  const { perfil, hoje } = p;
  const pesos = p.pesos.filter((x) => x.data <= hoje);
  const [atual, ha1, ha2, ha3] = [0, 1, 2, 3].map((n) => janela(pesos, hoje, n));
  if (!atual || !ha2) return semDados(pesos, hoje);

  const ganho = arredondar(atual.media - ha2.media, 3);
  const ritmo = arredondar(ganho / 2, 4);
  const ideal = `${formatarNumero(perfil.ganhoSemanalMin)} a ${formatarNumero(perfil.ganhoSemanalMax)}`;
  const meta = `${formatarNumero(perfil.metaMin)} a ${formatarKg(perfil.metaMax)}`;
  const mediaAtual = arredondar(atual.media, 1);

  const responder = (
    situacao: AvaliacaoPeso['situacao'],
    titulo: string,
    mensagem: string,
    janelas: Janela[] = [atual, ha2],
    sugestao: AvaliacaoPeso['sugestao'] = null,
  ): AvaliacaoPeso => {
    const boa = janelas.every((j) => j.pesagens >= PESAGENS_BOAS);
    const aviso = boa ? '' : ' São poucas pesagens: pese-se 3 vezes por semana para ter mais certeza.';
    return { situacao, ritmo, sugestao, titulo, mensagem: mensagem + aviso, confianca: boa ? 'boa' : 'baixa' };
  };

  if (ha1 && ha3) {
    const quatro = [atual, ha1, ha2, ha3];
    const semanas = [0, 1, 2].map((i) => arredondar(quatro[i]!.media - quatro[i + 1]!.media, 3));
    if (semanas.every((kg) => kg > LIMITE_RAPIDO_KG)) {
      const fato = 'A média subiu mais de 0,5 kg em cada uma das 3 últimas semanas.';
      const espera = esperar(p.ajustes, hoje, -150);
      return espera
        ? responder('muito-rapido', 'Subindo rápido demais', `${fato} ${espera}`, quatro)
        : responder(
            'muito-rapido',
            'Subindo rápido demais',
            `${fato} Nesse ritmo, boa parte tende a ser gordura. Tire 150 kcal por dia e compare de novo em 3 semanas.`,
            quatro,
            -150,
          );
    }
  }

  if (atual.media > perfil.metaMax) {
    return responder(
      'na-meta',
      'Você passou da meta',
      `Média dos últimos 7 dias: ${formatarKg(mediaAtual)}, acima do topo da meta, ${formatarKg(perfil.metaMax)}. Agora é hora de manter: não aumente as calorias.`,
    );
  }

  if (ganho <= LIMITE_PARADO_KG) {
    const titulo = ganho < -LIMITE_PARADO_KG ? 'Peso caindo' : 'Peso parado';
    const variacao = ganho === 0 ? 'não mudou' : `foi de ${formatarNumero(ha2.media)} para ${formatarKg(atual.media)}`;
    const fato = `Em 2 semanas, a média ${variacao}.`;
    const espera = esperar(p.ajustes, hoje, 200);
    if (espera) return responder('parado', titulo, `${fato} ${espera}`);
    const naMeta = atual.media >= perfil.metaMin;
    const acao = naMeta
      ? `Você já está na meta de ${meta}. Para continuar subindo, some 200 kcal por dia. Para ficar como está, dispense esta sugestão.`
      : 'Some 200 kcal por dia e compare de novo em 2 semanas.';
    return responder('parado', titulo, `${fato} ${acao}`, undefined, 200);
  }

  if (atual.media >= perfil.metaMin) {
    return responder('na-meta', 'Você chegou à meta', `Média dos últimos 7 dias: ${formatarKg(mediaAtual)}, dentro da meta de ${meta}.`);
  }

  const fato = `Ritmo de ${formatarNumero(ritmo)} kg por semana`;
  if (ritmo < perfil.ganhoSemanalMin) {
    return responder('lento', 'Subindo devagar', `${fato}. O ideal é de ${ideal}. Confira se você está comendo tudo o que está no plano.`);
  }
  if (ritmo <= perfil.ganhoSemanalMax) {
    return responder('no-ritmo', 'No ritmo certo', `${fato}, dentro do ideal de ${ideal}. Continue assim.`);
  }
  return responder(
    'rapido',
    'Subindo rápido',
    `${fato}, acima do ideal de ${ideal}. Se passar de 0,5 kg por semana durante 3 semanas, o app sugere comer um pouco menos.`,
  );
}

function semDados(pesos: RegistroPeso[], hoje: DataISO): AvaliacaoPeso {
  const responder = (titulo: string, mensagem: string): AvaliacaoPeso => ({
    situacao: 'sem-dados',
    ritmo: null,
    sugestao: null,
    titulo,
    mensagem,
    confianca: 'baixa',
  });
  if (pesos.length === 0) {
    return responder('Falta o seu peso', 'Pese-se de manhã, em jejum, 3 vezes por semana. A média da semana mostra se você está subindo no ritmo certo.');
  }
  const datas = pesos.map((x) => x.data).sort();
  const parado = diasEntre(datas.at(-1)!, hoje);
  if (parado >= 7) {
    return responder('Faltam pesagens recentes', `Sua última pesagem foi há ${dias(parado)}. Pese-se hoje para a média voltar a valer.`);
  }
  // A comparação precisa de uma pesagem com 14 dias ou mais. A mais antiga das duas últimas semanas chega lá primeiro.
  const base = datas.find((d) => diasEntre(d, hoje) < 14)!;
  const falta = 14 - diasEntre(base, hoje);
  return responder(
    'Juntando pesagens',
    `O app compara a média desta semana com a de 2 semanas antes. Continue se pesando: a comparação sai em ${dias(falta)}.`,
  );
}

/** Frase de espera, ou null quando a sugestão já pode aparecer. */
function esperar(ajustes: AjusteCaloria[], hoje: DataISO, sugestao: 200 | -150): string | null {
  const ultima = ajustes
    .map((a) => a.data)
    .filter((d) => d <= hoje)
    .sort()
    .at(-1);
  if (!ultima) return null;
  const passados = diasEntre(ultima, hoje);
  const faltam = ESPERA_DIAS[sugestao] - passados;
  if (faltam <= 0) return null;
  const quando = passados === 0 ? 'hoje' : `há ${dias(passados)}`;
  return `Você respondeu à última sugestão ${quando}. Espere mais ${dias(faltam)} antes de mudar as calorias de novo.`;
}

/**
 * - `ritmoAtual`: o mesmo ritmo de `avaliarPeso`.
 * - `chegadaMin` e `chegadaMax`: quando a média chega ao começo (metaMin) e ao topo (metaMax) da meta
 *   nesse ritmo. null quando o peso não está subindo ou a data passa de 3 anos.
 * - `faixa`: corredor ideal desde o primeiro dia, semana a semana, até o fim do prazo.
 *   Sobe entre ganhoSemanalMin e ganhoSemanalMax e para na meta.
 */
export function projetarMeta(p: { pesos: RegistroPeso[]; perfil: Perfil; hoje: DataISO }): {
  ritmoAtual: number | null;
  chegadaMin: DataISO | null;
  chegadaMax: DataISO | null;
  faixa: { semana: number; data: DataISO; min: number; max: number }[];
} {
  const { perfil, hoje } = p;
  const { ritmo } = avaliarPeso({ pesos: p.pesos, ajustes: [], perfil, hoje });
  const atual = janela(p.pesos, hoje, 0);

  const chegada = (meta: number): DataISO | null => {
    if (ritmo === null || !atual) return null;
    if (atual.media >= meta) return hoje;
    if (ritmo <= 0) return null;
    const semanas = (meta - atual.media) / ritmo;
    return semanas > LIMITE_PREVISAO_SEMANAS ? null : somarDias(hoje, Math.ceil(arredondar(semanas * 7, 3)));
  };

  const semanas = Math.round((perfil.prazoMeses * 52) / 12);
  const faixa = Array.from({ length: semanas + 1 }, (_, semana) => ({
    semana,
    data: somarDias(perfil.dataInicio, semana * 7),
    min: arredondar(Math.min(perfil.metaMin, perfil.pesoInicial + semana * perfil.ganhoSemanalMin), 3),
    max: arredondar(Math.min(perfil.metaMax, perfil.pesoInicial + semana * perfil.ganhoSemanalMax), 3),
  }));

  return { ritmoAtual: ritmo, chegadaMin: chegada(perfil.metaMin), chegadaMax: chegada(perfil.metaMax), faixa };
}
