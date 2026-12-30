import type { EquipamentoId, ExercicioId, MusculoId, TreinoId } from './ids.ts';

export type { EquipamentoId, ExercicioId, MusculoId, TreinoId } from './ids.ts';

/** Data local no formato AAAA-MM-DD. */
export type DataISO = string;
/** Instante em milissegundos (Date.now()). */
export type Instante = number;

/* ------------------------------------------------------------------ *
 * Exercícios e equipamentos
 * ------------------------------------------------------------------ */

export type TipoCarga = 'barra' | 'halter' | 'maquina' | 'polia' | 'peso-corporal';
export type TipoAlternativa = 'maquina' | 'halter' | 'polia';

export type GrupoMuscular =
  | 'peito'
  | 'costas'
  | 'ombros'
  | 'biceps'
  | 'triceps'
  | 'antebraco'
  | 'core'
  | 'gluteos'
  | 'quadriceps'
  | 'posteriores'
  | 'panturrilhas';

export interface Musculo {
  id: MusculoId;
  nome: string;
  grupo: GrupoMuscular;
}

export interface Foto {
  /** Caminho dentro de public/, sem barra inicial. Ex.: fotos/equipamentos/leg-press-1.webp */
  arquivo: string;
  largura: number;
  altura: number;
  /** Descreve o que aparece, em português. Também serve de texto alternativo. */
  legenda: string;
  autor: string;
  /** Ex.: CC BY-SA 4.0, CC0, Domínio público */
  licenca: string;
  licencaUrl: string | null;
  /** Página de origem, para crédito. */
  origem: string;
}

export interface ErroComum {
  erro: string;
  correcao: string;
}

export interface Exercicio {
  id: ExercicioId;
  /** Ex.: Supino reto com barra */
  nome: string;
  /** Ex.: Supino reto */
  nomeCurto: string;
  /** Outros nomes usados na academia. */
  outrosNomes: string[];
  tipoCarga: TipoCarga;
  /** true = pesado (descanso de 2 a 3 min); false = isolado (60 a 90 s). */
  pesado: boolean;
  /** true quando se faz um lado de cada vez. */
  unilateral: boolean;
  medida: 'reps' | 'segundos';
  /** Descanso em segundos. */
  descanso: { min: number; max: number; padrao: number };
  /** Tudo que precisa existir na academia para fazer este exercício. */
  equipamentos: EquipamentoId[];
  musculos: { primarios: MusculoId[]; secundarios: MusculoId[] };
  /** Como ajustar a máquina ou montar o equipamento. */
  ajuste: string[];
  /** Passo a passo da execução. */
  passos: string[];
  respiracao: string;
  /** Sempre três. */
  erros: [ErroComum, ErroComum, ErroComum];
  /** Uma frase curta para lembrar durante a série. */
  dica: string;
  /** Diz qual número anotar. Ex.: Peso total, com a barra. */
  comoAnotarCarga: string;
}

/** Alternativas de um exercício do plano, por tipo de equipamento. */
export type Alternativas = Record<TipoAlternativa, ExercicioId[]>;

export type CategoriaEquipamento = 'peso-livre' | 'banco' | 'polia' | 'maquina' | 'acessorio';

export interface Equipamento {
  id: EquipamentoId;
  nome: string;
  outrosNomes: string[];
  categoria: CategoriaEquipamento;
  paraQueServe: string;
  /** Traços visuais para achar o aparelho no salão. */
  comoReconhecer: string[];
  comoAjustar: string[];
  cuidados: string[];
}

/* ------------------------------------------------------------------ *
 * Plano de treino
 * ------------------------------------------------------------------ */

export interface FaixaReps {
  min: number;
  /** null = sem teto: vai até perto da falha. */
  max: number | null;
  unidade: 'reps' | 'segundos';
  porLado?: boolean;
}

/** Variação escrita no próprio plano ("máquina ou polia", "se não fizer 5, use o graviton"). */
export interface OpcaoDoPlano {
  exercicio: ExercicioId;
  /** Texto do botão. Ex.: Fazer na polia */
  rotulo: string;
  /** Quando vale a pena. Frase completa. */
  quando: string;
  /** Com menos repetições que isso na primeira série do último treino, o app sugere a troca. */
  seMenosDe?: number;
}

export interface ItemTreino {
  /** Exercício original do plano. Trocas ficam em Preferencias.trocas. */
  exercicio: ExercicioId;
  series: number;
  faixa: FaixaReps;
  opcoes?: OpcaoDoPlano[];
}

export interface Treino {
  id: TreinoId;
  nome: string;
  /** 0 = domingo … 6 = sábado */
  diaSemana: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  foco: string;
  itens: ItemTreino[];
}

/* ------------------------------------------------------------------ *
 * Registros guardados no aparelho
 * ------------------------------------------------------------------ */

export interface Sessao {
  id: string;
  treino: TreinoId;
  data: DataISO;
  inicio: Instante;
  /** null enquanto o treino está em andamento. */
  fim: Instante | null;
  notas: string;
}

export interface Serie {
  id: string;
  sessao: string;
  data: DataISO;
  /** Exercício do plano que esta série cumpre. */
  exercicioPlano: ExercicioId;
  /** Exercício feito de verdade (igual ao do plano ou a alternativa escolhida). */
  exercicio: ExercicioId;
  /** 1, 2, 3… na ordem do treino. */
  ordem: number;
  /** kg. Halter: peso de cada um. Peso do corpo: carga extra (0 = sem carga). */
  carga: number;
  /** Repetições, ou segundos quando a medida do exercício é tempo. */
  reps: number;
  /** Repetições que ainda dava para fazer. null = não informou. */
  reserva: number | null;
  aquecimento: boolean;
  feitaEm: Instante;
}

export interface RegistroPeso {
  data: DataISO;
  kg: number;
}

export type AnguloFoto = 'frente' | 'lado' | 'costas';

export interface FotoProgresso {
  id: string;
  data: DataISO;
  /** AAAA-MM */
  mes: string;
  angulo: AnguloFoto;
  imagem: Blob;
  miniatura: Blob;
}

/* ------------------------------------------------------------------ *
 * Alimentação
 * ------------------------------------------------------------------ */

export type GrupoAlimento =
  | 'cereais'
  | 'paes'
  | 'leguminosas'
  | 'carnes'
  | 'ovos'
  | 'laticinios'
  | 'frutas'
  | 'gorduras'
  | 'oleaginosas'
  | 'verduras'
  | 'suplementos';

export interface Alimento {
  id: string;
  nome: string;
  grupo: GrupoAlimento;
  /** Valores por 100 g (ou 100 ml quando unidadeBase = ml). */
  por100: { kcal: number; proteina: number; carbo: number; gordura: number };
  unidadeBase: 'g' | 'ml';
  /** Medida caseira. Ex.: { nome: 'unidade', gramas: 50 } */
  medida?: { nome: string; plural: string; gramas: number };
  /** De onde veio o valor. Ex.: TACO 4ª ed., nº 3 */
  fonte: string;
  /** Critério usado ao calcular a quantidade equivalente. */
  equivalePor: 'kcal' | 'proteina';
  /** Para a lista de compras: como se compra e quantos gramas comprar por grama servido. Ex.: arroz cozido → { nome: 'Arroz cru', fator: 0.38 } */
  compra?: { nome: string; fator: number };
}

export interface ItemRefeicao {
  alimento: string;
  /** g ou ml, conforme unidadeBase do alimento. */
  quantidade: number;
}

export type RefeicaoId = 'cafe' | 'almoco' | 'lanche' | 'jantar' | 'ceia';

export interface Refeicao {
  id: RefeicaoId;
  nome: string;
  /** HH:MM sugerido */
  horario: string;
  itens: ItemRefeicao[];
}

export interface ItemDia extends ItemRefeicao {
  /** Chave estável dentro do dia. */
  chave: string;
  feito: boolean;
  /** Alimento original do plano, quando houve troca. */
  trocadoDe?: ItemRefeicao;
  /** Item somado por fora do plano. */
  extra?: boolean;
}

export interface DiaAlimentar {
  data: DataISO;
  refeicoes: { id: RefeicaoId; nome: string; horario: string; itens: ItemDia[] }[];
  /** g tomados no dia. 0 = não tomou. */
  creatina: number;
  metaKcal: number;
  metaProteina: number;
}

export interface Totais {
  kcal: number;
  proteina: number;
  carbo: number;
  gordura: number;
}

/* ------------------------------------------------------------------ *
 * Ajustes e preferências
 * ------------------------------------------------------------------ */

export interface Perfil {
  alturaCm: number;
  pesoInicial: number;
  dataInicio: DataISO;
  metaMin: number;
  metaMax: number;
  prazoMeses: number;
  ganhoSemanalMin: number;
  ganhoSemanalMax: number;
  academia: string;
}

/** true = tem na unidade, false = não tem, ausente = ainda não marcou. */
export type MarcacaoEquipamentos = Partial<Record<EquipamentoId, boolean>>;

/** Menor subida de carga possível em cada tipo de equipamento, em kg. */
export interface Incrementos {
  /** Menor anilha que existe na academia. Na barra a subida é o dobro disso. */
  menorAnilha: number;
  /** Diferença entre um halter e o próximo. */
  halter: number;
  /** Diferença entre uma placa e a próxima. */
  maquina: number;
  polia: number;
  /** Exceções por exercício, quando a máquina tem passo próprio. */
  porExercicio: Partial<Record<ExercicioId, number>>;
}

export interface AjusteCaloria {
  data: DataISO;
  delta: 200 | -150;
  /** aceito = meta mudou; dispensado = o usuário recusou. */
  resposta: 'aceito' | 'dispensado';
}

/** Item do plano. Leva o treino porque o mesmo exercício pode estar em dois dias. */
export type ChaveSeries = `${TreinoId}/${ExercicioId}`;
export const MAX_SERIES = 8;

export interface Preferencias {
  perfil: Perfil;
  metaKcal: number;
  metaProteina: number;
  creatinaG: number;
  equipamentos: MarcacaoEquipamentos;
  incrementos: Incrementos;
  /** Peso da barra vazia, em kg. */
  barraKg: number;
  /** Trocas permanentes: exercício do plano → alternativa usada no lugar. */
  trocas: Partial<Record<ExercicioId, ExercicioId>>;
  /** Número de séries escolhido pelo usuário, por item do plano. Sem escolha, vale o do plano. */
  series: Partial<Record<ChaveSeries, number>>;
  /** Descanso escolhido pelo usuário, em segundos, por exercício. */
  descansos: Partial<Record<ExercicioId, number>>;
  /** Cardápio padrão, já com trocas permanentes. */
  cardapio: Refeicao[];
  ajustes: AjusteCaloria[];
  som: boolean;
  vibracao: boolean;
  telaLigada: boolean;
}
