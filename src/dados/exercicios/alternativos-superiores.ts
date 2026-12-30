import type { ExercicioAlternativoId } from '../../dominio/ids.ts';
import type { Exercicio } from '../../dominio/tipos.ts';

/** Exercício pesado: 2 a 3 minutos. */
const descansoPesado = (padrao: number) => ({ min: 120, max: 180, padrao });
/** Exercício isolado: 60 a 90 segundos. */
const descansoIsolado = (padrao: number) => ({ min: 60, max: 90, padrao });

const CARGA_PLACAS = 'O peso da placa onde o pino está. Se ela só tiver um número de ordem, anote esse número e use sempre o mesmo aparelho.';
const CARGA_PLACAS_OU_ANILHAS = 'O peso da placa onde o pino está. Se a máquina usa anilhas, anote a soma dos dois lados.';
const CARGA_POLIA_DUPLA =
  'O peso da placa de um lado. Use a mesma placa nos dois. Se ela só tiver um número de ordem, anote esse número.';
const CARGA_SMITH =
  'Peso total: a barra do Smith mais as anilhas dos dois lados. Se a barra não tiver etiqueta de peso, conte sempre o mesmo valor da barra comum.';
const CARGA_UM_HALTER = 'Peso do halter. É um só para as duas mãos.';
const cargaHalter = (kg: number) => `Peso de um halter. Com dois de ${kg} kg, anote ${kg}.`;

/** Alternativas de peito, costas, ombros, trapézio e braços. */
export const ALTERNATIVOS_SUPERIORES = {
  /* ---------------- peito ---------------- */

  'supino-maquina': {
    id: 'supino-maquina',
    nome: 'Supino sentado na máquina',
    nomeCurto: 'Supino máquina',
    outrosNomes: ['Supino vertical', 'Supino articulado', 'Chest press'],
    tipoCarga: 'maquina',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['supino-maquina'],
    musculos: {
      primarios: ['peitoral'],
      secundarios: ['peitoral-superior', 'deltoide-anterior', 'triceps'],
    },
    ajuste: [
      'Regule o assento até as pegadas ficarem na linha do meio do peito.',
      'Se houver regulagem do ponto de partida, comece com as mãos ao lado do peito, sem forçar os ombros.',
      'Coloque o pino na placa escolhida. Se a máquina usa anilhas, deixe os dois lados iguais.',
      'Se houver pedal, pise nele para trazer as pegadas. Solte devagar depois de esticar os braços.',
    ],
    passos: [
      'Sente-se com a cabeça, as costas e o quadril no encosto. Os pés ficam inteiros no chão.',
      'Leve os ombros para trás e para baixo, estufe o peito e segure as pegadas com os punhos retos.',
      'Empurre para a frente até quase esticar os braços, sem deixar os ombros irem junto.',
      'Segure um instante, apertando o peito.',
      'Volte em 2 a 3 segundos até as mãos chegarem ao lado do peito, sem deixar as placas baterem.',
      'No fim, use o pedal, se houver, e devolva o peso devagar.',
    ],
    respiracao: 'Solte o ar enquanto empurra. Inspire na volta.',
    erros: [
      {
        erro: 'Sentar baixo demais, com as pegadas na altura dos ombros.',
        correcao: 'Suba o assento até as pegadas ficarem na linha do meio do peito.',
      },
      {
        erro: 'Abrir os cotovelos na linha dos ombros.',
        correcao: 'Deixe os cotovelos um pouco abaixo dos ombros. Assim a articulação sofre menos.',
      },
      {
        erro: 'Empurrar com os ombros no fim do movimento.',
        correcao: 'Mantenha os ombros para trás e pare antes de travar os cotovelos.',
      },
    ],
    dica: 'Ombros para trás, cotovelos um pouco abaixo deles.',
    comoAnotarCarga: CARGA_PLACAS_OU_ANILHAS,
  },

  'supino-reto-halteres': {
    id: 'supino-reto-halteres',
    nome: 'Supino reto com halteres',
    nomeCurto: 'Supino com halteres',
    outrosNomes: ['Supino com halter no banco plano', 'Supino livre com halteres'],
    tipoCarga: 'halter',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(150),
    equipamentos: ['banco-ajustavel', 'halteres'],
    musculos: {
      primarios: ['peitoral'],
      secundarios: ['peitoral-superior', 'deltoide-anterior', 'triceps'],
    },
    ajuste: [
      'Deixe o encosto na posição plana e empurre com a mão, para ver se ele travou.',
      'Ponha o banco em um lugar com espaço livre dos dois lados.',
      'Pegue dois halteres com o mesmo número. A soma dos dois costuma ficar abaixo da carga do supino com barra.',
    ],
    passos: [
      'Sente-se na ponta do banco com os halteres em pé sobre as coxas, perto dos joelhos.',
      'Deite-se e use os joelhos para ajudar a levar os halteres até o lado do peito.',
      'Firme os pés no chão, leve os ombros para trás e estufe o peito.',
      'Empurre até esticar os braços, com os halteres em cima dos ombros.',
      'Desça em 2 a 3 segundos até a altura do peito, com os cotovelos a uns 60 graus do tronco.',
      'No fim, traga os halteres ao peito, apoie nas coxas e sente-se. Não jogue no chão.',
    ],
    respiracao: 'Inspire enquanto os halteres descem. Solte o ar enquanto empurra.',
    erros: [
      {
        erro: 'Bater um halter no outro no alto.',
        correcao: 'Pare com os halteres separados, cada um em cima do seu ombro.',
      },
      {
        erro: 'Abrir os cotovelos na linha dos ombros.',
        correcao: 'Feche os cotovelos até uns 60 graus do tronco. Assim o ombro sofre menos.',
      },
      {
        erro: 'Dobrar os punhos para trás.',
        correcao: 'Deixe o halter em cima do antebraço, com o punho reto.',
      },
    ],
    dica: 'Punho em cima do cotovelo, ombros presos no banco.',
    comoAnotarCarga: cargaHalter(14),
  },

  crossover: {
    id: 'crossover',
    nome: 'Crossover na altura do peito',
    nomeCurto: 'Crossover',
    outrosNomes: ['Cross over', 'Crucifixo em pé na polia', 'Cruzamento de cabos'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['peitoral'],
      secundarios: ['peitoral-superior', 'deltoide-anterior'],
    },
    ajuste: [
      'Regule as duas polias na altura do peito, no mesmo furo dos dois lados.',
      'Prenda uma alça em cada cabo e confira se o gancho fechou.',
      'Coloque o pino na mesma placa dos dois lados.',
      'Fique no meio das colunas e dê um passo à frente, até os cabos ficarem esticados.',
    ],
    passos: [
      'Segure as alças, avance um pé e incline um pouco o tronco para a frente.',
      'Abra os braços na altura do peito, com os cotovelos um pouco dobrados.',
      'Leve as mãos para a frente, em arco, até uma encontrar a outra na altura do peito.',
      'Segure 1 segundo, apertando o peito.',
      'Abra em 2 a 3 segundos até sentir o peito esticar. As mãos não passam da linha dos ombros.',
    ],
    respiracao: 'Solte o ar enquanto junta as mãos. Inspire enquanto abre os braços.',
    erros: [
      {
        erro: 'Dobrar e esticar os cotovelos, como em um supino.',
        correcao: 'Mantenha a mesma dobra leve do começo ao fim. Só os ombros se movem.',
      },
      {
        erro: 'Abrir demais, com as mãos atrás do corpo.',
        correcao: 'Pare quando as mãos chegarem à linha dos ombros. Passar daí força a frente do ombro.',
      },
      {
        erro: 'Balançar o tronco para puxar o peso.',
        correcao: 'Trave o abdômen e deixe o tronco parado. Se não der, tire peso.',
      },
    ],
    dica: 'Como abraçar uma árvore: cotovelos fixos, mãos se encontrando.',
    comoAnotarCarga: CARGA_POLIA_DUPLA,
  },

  'crucifixo-halteres': {
    id: 'crucifixo-halteres',
    nome: 'Crucifixo reto com halteres',
    nomeCurto: 'Crucifixo com halteres',
    outrosNomes: ['Crucifixo no banco plano', 'Crucifixo deitado', 'Abertura com halteres'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['banco-ajustavel', 'halteres'],
    musculos: {
      primarios: ['peitoral'],
      secundarios: ['peitoral-superior', 'deltoide-anterior'],
    },
    ajuste: [
      'Deixe o encosto na posição plana e empurre com a mão, para ver se ele travou.',
      'Ponha o banco em um lugar com espaço livre dos dois lados.',
      'Pegue dois halteres com o mesmo número, bem mais leves que os do supino. Com os braços abertos, o peso parece muito maior.',
    ],
    passos: [
      'Sente-se com os halteres sobre as coxas, deite-se e leve os dois até o lado do peito.',
      'Empurre até os halteres ficarem em cima do peito, com as palmas viradas uma para a outra.',
      'Firme os pés no chão, leve os ombros para trás e dobre um pouco os cotovelos. Essa dobra não muda durante a série.',
      'Abra os braços em arco, em 2 a 3 segundos, até os cotovelos chegarem à altura do banco.',
      'Feche pelo mesmo arco, apertando o peito, até os halteres quase se encostarem.',
      'No fim, dobre os cotovelos, traga os halteres ao peito, apoie nas coxas e sente-se.',
    ],
    respiracao: 'Inspire enquanto abre os braços. Solte o ar enquanto fecha.',
    erros: [
      {
        erro: 'Dobrar os cotovelos na descida e virar um supino.',
        correcao: 'Mantenha a mesma dobra leve do começo ao fim. Se não conseguir, use halteres mais leves.',
      },
      {
        erro: 'Descer os cotovelos abaixo da linha do banco.',
        correcao: 'Pare na altura do banco. Passar daí força a frente do ombro.',
      },
      {
        erro: 'Abrir com os braços totalmente esticados.',
        correcao: 'Dobre um pouco os cotovelos. Assim o peso fica no peito, não na articulação.',
      },
    ],
    dica: 'Como abraçar uma árvore: cotovelos fixos, descida lenta.',
    comoAnotarCarga: cargaHalter(8),
  },

  'supino-inclinado-smith': {
    id: 'supino-inclinado-smith',
    nome: 'Supino inclinado no Smith',
    nomeCurto: 'Supino inclinado Smith',
    outrosNomes: ['Supino inclinado na barra guiada', 'Supino inclinado guiado'],
    tipoCarga: 'barra',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(150),
    equipamentos: ['smith', 'banco-ajustavel', 'anilhas'],
    musculos: {
      primarios: ['peitoral-superior'],
      secundarios: ['peitoral', 'deltoide-anterior', 'triceps'],
    },
    ajuste: [
      'Deixe o encosto a 30 graus e empurre com a mão, para ver se ele travou.',
      'Com a barra vazia, mova o banco até ela descer na parte de cima do peito.',
      'Deixe a barra em um gancho que você alcance deitado, com os braços quase esticados.',
      'Ponha as travas de segurança um pouco abaixo do peito estufado. Coloque o mesmo peso dos dois lados.',
    ],
    passos: [
      'Deite-se com as costas no encosto e os pés firmes no chão. Leve os ombros para trás.',
      'Segure a barra com as mãos um pouco mais abertas que os ombros e os punhos retos.',
      'Estique os braços e gire a barra para soltar os ganchos.',
      'Desça em 2 a 3 segundos até tocar de leve a parte de cima do peito.',
      'Empurre até quase esticar os braços.',
      'No fim, gire a barra para travar e confira os dois ganchos antes de soltar.',
    ],
    respiracao: 'Inspire enquanto a barra desce. Solte o ar enquanto empurra.',
    erros: [
      {
        erro: 'Deixar o encosto alto demais.',
        correcao: 'Fique em 30 graus. Com o encosto alto, o ombro faz o trabalho do peito.',
      },
      {
        erro: 'Descer a barra na direção do pescoço.',
        correcao: 'Trave a barra e mova o banco até ela descer na parte de cima do peito.',
      },
      {
        erro: 'Abrir os cotovelos na linha dos ombros.',
        correcao: 'Deixe os cotovelos embaixo da barra, a uns 60 graus do tronco.',
      },
    ],
    dica: 'Barra no alto do peito, cotovelos embaixo dela.',
    comoAnotarCarga: CARGA_SMITH,
  },

  'crossover-baixo': {
    id: 'crossover-baixo',
    nome: 'Crossover com polias baixas',
    nomeCurto: 'Crossover baixo',
    outrosNomes: ['Crossover de baixo para cima', 'Crucifixo na polia baixa', 'Crossover para peito superior'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['peitoral-superior'],
      secundarios: ['peitoral', 'deltoide-anterior'],
    },
    ajuste: [
      'Desça as duas polias até o ponto mais baixo.',
      'Prenda uma alça em cada cabo e confira se o gancho fechou.',
      'Coloque o pino na mesma placa dos dois lados. Use menos peso do que no crossover na altura do peito.',
      'Fique no meio das colunas e dê um passo à frente, até os cabos ficarem esticados.',
    ],
    passos: [
      'Segure as alças com os braços abertos para baixo e as palmas viradas para a frente.',
      'Avance um pé, estufe o peito e trave o abdômen.',
      'Suba as mãos em arco, para a frente e para o centro, com os cotovelos um pouco dobrados.',
      'Junte as mãos na altura dos ombros e segure 1 segundo, apertando o peito.',
      'Desça em 2 a 3 segundos pelo mesmo caminho.',
    ],
    respiracao: 'Solte o ar enquanto sobe as mãos. Inspire enquanto elas descem.',
    erros: [
      {
        erro: 'Dobrar os cotovelos e virar uma rosca.',
        correcao: 'Mantenha a mesma dobra leve e mova o braço inteiro.',
      },
      {
        erro: 'Subir as mãos acima da cabeça.',
        correcao: 'Pare entre os ombros e o queixo. Mais alto, o ombro faz o trabalho do peito.',
      },
      {
        erro: 'Encolher os ombros na subida.',
        correcao: 'Deixe os ombros baixos e o peito aberto. Se não der, tire peso.',
      },
    ],
    dica: 'De baixo para cima, em arco, até a altura dos ombros.',
    comoAnotarCarga: CARGA_POLIA_DUPLA,
  },

  /* ---------------- costas ---------------- */

  'remada-maquina': {
    id: 'remada-maquina',
    nome: 'Remada na máquina com apoio no peito',
    nomeCurto: 'Remada máquina',
    outrosNomes: ['Remada articulada', 'Remada sentada na máquina', 'Remada com peito apoiado'],
    tipoCarga: 'maquina',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['remada-maquina'],
    musculos: {
      primarios: ['dorsal', 'trapezio-medio'],
      secundarios: ['redondo', 'deltoide-posterior', 'biceps'],
    },
    ajuste: [
      'Regule o assento até as pegadas ficarem na altura da parte de baixo do peito.',
      'Regule a almofada do peito até você alcançar as pegadas com os braços esticados.',
      'Nesse ponto, o peso já deve estar suspenso. Se não estiver, afaste mais a almofada das pegadas.',
      'Coloque o pino na placa escolhida. Se a máquina usa anilhas, deixe os dois lados iguais.',
    ],
    passos: [
      'Encoste o peito na almofada e firme os pés no chão ou nos apoios.',
      'Segure as pegadas com os braços esticados e abaixe os ombros, longe das orelhas.',
      'Puxe os cotovelos para trás, perto do corpo, até as mãos chegarem ao lado das costelas.',
      'Junte as escápulas, os ossos atrás dos ombros, e segure 1 segundo.',
      'Volte em 2 a 3 segundos até esticar os braços, sem deixar as placas baterem.',
    ],
    respiracao: 'Solte o ar enquanto puxa. Inspire na volta.',
    erros: [
      {
        erro: 'Tirar o peito da almofada para puxar.',
        correcao: 'Mantenha o peito encostado. Se ele sair, tire peso.',
      },
      {
        erro: 'Puxar com os ombros encolhidos.',
        correcao: 'Abaixe os ombros antes de puxar e pense em levar os cotovelos para trás.',
      },
      {
        erro: 'Soltar o peso na volta.',
        correcao: 'Conte 2 a 3 segundos até esticar os braços.',
      },
    ],
    dica: 'Peito na almofada, cotovelos para trás.',
    comoAnotarCarga: CARGA_PLACAS_OU_ANILHAS,
  },

  'remada-unilateral': {
    id: 'remada-unilateral',
    nome: 'Remada unilateral com halter',
    nomeCurto: 'Remada unilateral',
    outrosNomes: ['Serrote', 'Remada serrote', 'Remada com um braço no banco'],
    tipoCarga: 'halter',
    pesado: true,
    unilateral: true,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['banco-ajustavel', 'halteres'],
    musculos: {
      primarios: ['dorsal', 'trapezio-medio'],
      secundarios: ['redondo', 'deltoide-posterior', 'biceps'],
    },
    ajuste: [
      'Deixe o encosto na posição plana e empurre com a mão, para ver se ele travou.',
      'Deixe o halter no chão, ao lado do banco, na linha do ombro.',
      'Apoie no banco o joelho e a mão do mesmo lado. O outro pé fica no chão, um pouco para fora.',
    ],
    passos: [
      'Incline o tronco até ele ficar quase paralelo ao chão, com as costas retas e o olhar no banco.',
      'Pegue o halter e deixe o braço esticado, embaixo do ombro, com a palma virada para o corpo.',
      'Puxe o cotovelo para cima e para trás, na direção do quadril, rente ao corpo.',
      'Segure um instante quando o halter chegar ao lado da cintura.',
      'Desça em 2 a 3 segundos até esticar o braço.',
      'Faça todas as repetições de um lado e troque. Comece pelo mais fraco.',
    ],
    respiracao: 'Solte o ar enquanto puxa. Inspire enquanto o halter desce.',
    erros: [
      {
        erro: 'Girar o tronco para levantar o halter.',
        correcao: 'Mantenha os dois ombros na mesma altura. Se o corpo girar, tire peso.',
      },
      {
        erro: 'Puxar o halter para o peito, com o cotovelo aberto.',
        correcao: 'Leve o cotovelo na direção do quadril, rente às costelas.',
      },
      {
        erro: 'Arredondar as costas.',
        correcao: 'Estufe o peito e deixe a coluna reta, da cabeça ao quadril.',
      },
    ],
    dica: 'Cotovelo na direção do bolso de trás.',
    comoAnotarCarga: 'Peso do halter. As repetições são de cada lado.',
  },

  'remada-unilateral-polia': {
    id: 'remada-unilateral-polia',
    nome: 'Remada unilateral em pé na polia',
    nomeCurto: 'Remada unilateral polia',
    outrosNomes: ['Remada com um braço no cabo', 'Remada unilateral no crossover'],
    tipoCarga: 'polia',
    pesado: true,
    unilateral: true,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['dorsal', 'trapezio-medio'],
      secundarios: ['redondo', 'deltoide-posterior', 'biceps', 'obliquos'],
    },
    ajuste: [
      'Regule a polia na altura do umbigo.',
      'Prenda uma alça no cabo e confira se o gancho fechou.',
      'Escolha a placa e empurre o pino até o fim.',
      'Fique de frente para a coluna e dê um ou dois passos para trás, até o cabo ficar esticado com o braço à frente.',
    ],
    passos: [
      'Deixe à frente o pé contrário ao braço que puxa e dobre um pouco os joelhos.',
      'Trave o abdômen e comece com o braço esticado, com a palma virada para dentro.',
      'Abaixe o ombro e puxe o cotovelo para trás, rente ao corpo, até a mão chegar ao lado da cintura.',
      'Segure 1 segundo, com o peito virado para a polia.',
      'Volte em 2 a 3 segundos até esticar o braço.',
      'Faça todas as repetições de um lado. Depois troque o braço e o pé da frente.',
    ],
    respiracao: 'Solte o ar enquanto puxa. Inspire na volta.',
    erros: [
      {
        erro: 'Girar o tronco junto com o braço.',
        correcao: 'Mantenha o peito virado para a polia. Se ele girar, tire peso.',
      },
      {
        erro: 'Jogar o corpo para trás para puxar.',
        correcao: 'Deixe o tronco parado e o peso do corpo no meio dos pés.',
      },
      {
        erro: 'Puxar com o ombro encolhido.',
        correcao: 'Abaixe o ombro antes de dobrar o cotovelo.',
      },
    ],
    dica: 'Peito para a polia, cotovelo para trás.',
    comoAnotarCarga: `${CARGA_PLACAS} As repetições são de cada lado.`,
  },

  'puxada-articulada': {
    id: 'puxada-articulada',
    nome: 'Puxada na máquina articulada',
    nomeCurto: 'Puxada articulada',
    outrosNomes: ['Puxador articulado', 'Puxada na máquina de anilhas'],
    tipoCarga: 'maquina',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['puxada-articulada', 'anilhas'],
    musculos: {
      primarios: ['dorsal'],
      secundarios: ['redondo', 'biceps', 'trapezio-medio', 'trapezio-inferior'],
    },
    ajuste: [
      'Regule o assento até você alcançar as pegadas com os braços esticados.',
      'Baixe o rolo até ele firmar as coxas, com os pés inteiros no chão.',
      'Se a máquina usa anilhas, deixe os dois lados iguais. Se usa placas, empurre o pino até o fim.',
    ],
    passos: [
      'Segure as pegadas e encaixe as coxas embaixo do rolo.',
      'Estufe o peito e deixe os braços esticados, com o tronco quase reto.',
      'Abaixe os ombros, longe das orelhas, antes de dobrar os cotovelos.',
      'Puxe os cotovelos para baixo até as mãos chegarem perto da altura dos ombros.',
      'Segure 1 segundo e volte em 2 a 3 segundos, até esticar os braços.',
      'No fim, acompanhe as pegadas até o peso apoiar. Cuidado com a cabeça ao se levantar.',
    ],
    respiracao: 'Solte o ar enquanto puxa. Inspire enquanto os braços sobem.',
    erros: [
      {
        erro: 'Jogar o tronco para trás a cada puxada.',
        correcao: 'Deixe o tronco parado, só um pouco inclinado. Se precisar de balanço, tire peso.',
      },
      {
        erro: 'Puxar com os ombros encolhidos.',
        correcao: 'Comece cada repetição abaixando os ombros. Só depois dobre os cotovelos.',
      },
      {
        erro: 'Voltar só até a metade.',
        correcao: 'Suba até os braços ficarem retos, segurando o peso na volta.',
      },
    ],
    dica: 'Ombros longe das orelhas, cotovelos para as costelas.',
    comoAnotarCarga: 'Soma das anilhas dos dois lados. Se a máquina usa placas, anote o peso da placa onde o pino está.',
  },

  graviton: {
    id: 'graviton',
    nome: 'Barra fixa com ajuda no graviton',
    nomeCurto: 'Graviton',
    outrosNomes: ['Barra fixa assistida', 'Gráviton', 'Gravitron', 'Barra com ajuda'],
    tipoCarga: 'maquina',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(150),
    equipamentos: ['graviton'],
    musculos: {
      primarios: ['dorsal'],
      secundarios: ['redondo', 'biceps', 'trapezio-inferior', 'antebraco'],
    },
    ajuste: [
      'A placa marcada ajuda você a subir. Mais placa deixa mais fácil. Menos placa deixa mais difícil.',
      'Na primeira vez, marque cerca de metade do seu peso. Acerte depois da primeira série.',
      'Suba pelos degraus, segure a barra e só então apoie um joelho de cada vez.',
      'Use as pegadas largas, com as palmas viradas para a frente e as mãos um pouco mais abertas que os ombros.',
    ],
    passos: [
      'Com os dois joelhos no apoio, desça até esticar os braços. O corpo fica reto, dos joelhos aos ombros.',
      'Trave o abdômen e abaixe os ombros, longe das orelhas.',
      'Puxe os cotovelos para baixo até o queixo passar das mãos.',
      'Segure um instante no alto, com o peito aberto.',
      'Desça em 2 a 3 segundos até esticar os braços por completo.',
      'No fim, suba, ponha um pé no degrau e só então tire o outro joelho. O apoio vazio sobe com força.',
    ],
    respiracao: 'Solte o ar enquanto sobe. Inspire enquanto desce.',
    erros: [
      {
        erro: 'Marcar mais placa para ficar mais pesado.',
        correcao: 'Aqui é o contrário. Para progredir, marque menos placa.',
      },
      {
        erro: 'Parar a descida na metade.',
        correcao: 'Desça até esticar os braços. Se não conseguir subir de novo, marque mais ajuda.',
      },
      {
        erro: 'Dobrar o quadril e balançar o corpo.',
        correcao: 'Aperte os glúteos e deixe joelhos, quadril e ombros na mesma linha.',
      },
    ],
    dica: 'Menos placa, mais difícil. Cotovelos para baixo.',
    comoAnotarCarga:
      'Anote o seu peso menos a placa de ajuda. Com 68 kg de corpo e placa de 30, anote 38. Quando o app sugerir subir, marque uma placa a menos.',
  },

  'pullover-halter': {
    id: 'pullover-halter',
    nome: 'Pullover deitado com halter',
    nomeCurto: 'Pullover',
    outrosNomes: ['Pull-over', 'Pullover no banco', 'Pullover com halter'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(90),
    equipamentos: ['banco-ajustavel', 'halteres'],
    musculos: {
      primarios: ['dorsal', 'peitoral'],
      secundarios: ['redondo', 'triceps', 'serratil'],
    },
    ajuste: [
      'Deixe o encosto na posição plana e empurre com a mão, para ver se ele travou.',
      'Deite-se ao longo do banco, com a cabeça apoiada, perto da ponta.',
      'Deixe os pés inteiros no chão. Se a lombar arquear, apoie os pés em um degrau.',
      'Confira se as pontas do halter estão firmes. Ele passa por cima do seu rosto.',
    ],
    passos: [
      'Segure um halter em pé, com as palmas por baixo da ponta de cima e os polegares em volta do cabo.',
      'Estique os braços em cima do peito e dobre um pouco os cotovelos. Essa dobra não muda.',
      'Trave o abdômen e leve o halter para trás da cabeça em 3 segundos.',
      'Pare quando os braços ficarem na linha do tronco, ou antes, se a lombar arquear.',
      'Volte pelo mesmo caminho até o halter ficar em cima do peito.',
    ],
    respiracao: 'Inspire enquanto leva o halter para trás. Solte o ar na volta.',
    erros: [
      {
        erro: 'Dobrar e esticar os cotovelos.',
        correcao: 'Mantenha a mesma dobra leve do começo ao fim. Só os ombros se movem.',
      },
      {
        erro: 'Arquear a lombar para descer mais.',
        correcao: 'Trave o abdômen, abaixe as costelas e desça menos.',
      },
      {
        erro: 'Usar peso demais e perder o controle atrás da cabeça.',
        correcao: 'Comece leve. Suba a carga só quando controlar a descida inteira.',
      },
    ],
    dica: 'Cotovelos firmes, costelas baixas.',
    comoAnotarCarga: CARGA_UM_HALTER,
  },

  'pulldown-braco-reto': {
    id: 'pulldown-braco-reto',
    nome: 'Puxada com braços retos na polia alta',
    nomeCurto: 'Puxada braço reto',
    outrosNomes: ['Pulldown com braço reto', 'Pullover na polia', 'Pulldown em pé'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['dorsal'],
      secundarios: ['redondo', 'triceps', 'deltoide-posterior', 'abdomen'],
    },
    ajuste: [
      'Suba a polia até o ponto mais alto da coluna e confira se o pino encaixou no furo.',
      'Prenda no cabo a barra curta da polia e confira se o gancho fechou.',
      'Escolha uma placa leve. Com os braços retos, pouco peso já trabalha as costas.',
      'Fique de frente para a coluna e dê um ou dois passos para trás, até o cabo ficar esticado com os braços no alto.',
    ],
    passos: [
      'Segure a barra com as palmas viradas para baixo e as mãos na largura dos ombros.',
      'Dobre um pouco os joelhos, incline o tronco para a frente e trave o abdômen.',
      'Comece com os braços quase retos e as mãos acima da altura dos olhos.',
      'Leve a barra até as coxas, em arco, sem dobrar os cotovelos.',
      'Segure 1 segundo, apertando as costas.',
      'Volte em 2 a 3 segundos até sentir a lateral das costas esticar.',
    ],
    respiracao: 'Solte o ar enquanto desce a barra. Inspire na volta.',
    erros: [
      {
        erro: 'Dobrar os cotovelos e empurrar com o tríceps.',
        correcao: 'Deixe os braços quase retos, sempre no mesmo ângulo.',
      },
      {
        erro: 'Descer o tronco junto com a barra.',
        correcao: 'Deixe o tronco parado. Só os braços se movem.',
      },
      {
        erro: 'Encolher os ombros na volta.',
        correcao: 'Deixe os braços subirem, mas mantenha os ombros longe das orelhas.',
      },
    ],
    dica: 'Braços retos, barra até as coxas, tronco parado.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  /* ---------------- ombros ---------------- */

  'desenvolvimento-maquina': {
    id: 'desenvolvimento-maquina',
    nome: 'Desenvolvimento sentado na máquina',
    nomeCurto: 'Desenvolvimento máquina',
    outrosNomes: ['Shoulder press', 'Desenvolvimento articulado', 'Máquina de ombros'],
    tipoCarga: 'maquina',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['desenvolvimento-maquina'],
    musculos: {
      primarios: ['deltoide-anterior', 'deltoide-lateral'],
      secundarios: ['triceps', 'trapezio-superior', 'serratil'],
    },
    ajuste: [
      'Regule o assento até as pegadas ficarem na altura dos ombros ou um pouco acima.',
      'Encoste as costas e a cabeça no encosto, com os pés inteiros no chão.',
      'Se o ombro incomodar, use a pegada com as palmas viradas uma para a outra.',
      'Coloque o pino na placa escolhida. Se a máquina usa anilhas, deixe os dois lados iguais.',
    ],
    passos: [
      'Segure as pegadas com os punhos retos e os cotovelos embaixo das mãos.',
      'Trave o abdômen e mantenha as costas no encosto.',
      'Empurre para cima até quase esticar os braços.',
      'Desça em 2 a 3 segundos até as mãos voltarem à altura dos ombros.',
      'Empurre de novo antes de as placas baterem.',
    ],
    respiracao: 'Solte o ar enquanto empurra para cima. Inspire enquanto desce.',
    erros: [
      {
        erro: 'Arquear a lombar para empurrar.',
        correcao: 'Trave o abdômen e mantenha as costas no encosto. Se ainda arquear, tire peso.',
      },
      {
        erro: 'Sentar alto demais, com as mãos começando abaixo dos ombros.',
        correcao: 'Baixe o assento até as pegadas ficarem na altura dos ombros.',
      },
      {
        erro: 'Descer só até a metade.',
        correcao: 'Volte até a altura dos ombros em toda repetição. Se não der, tire peso.',
      },
    ],
    dica: 'Punho em cima do cotovelo, costas no encosto.',
    comoAnotarCarga: CARGA_PLACAS_OU_ANILHAS,
  },

  'desenvolvimento-em-pe': {
    id: 'desenvolvimento-em-pe',
    nome: 'Desenvolvimento em pé com halteres',
    nomeCurto: 'Desenvolvimento em pé',
    outrosNomes: ['Desenvolvimento militar com halteres', 'Press militar com halteres'],
    tipoCarga: 'halter',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(150),
    equipamentos: ['halteres'],
    musculos: {
      primarios: ['deltoide-anterior', 'deltoide-lateral'],
      secundarios: ['triceps', 'trapezio-superior', 'serratil', 'abdomen'],
    },
    ajuste: [
      'Pegue dois halteres com o mesmo número, mais leves do que os do desenvolvimento sentado.',
      'Fique em um lugar com espaço livre acima da cabeça e dos lados.',
      'Deixe os pés na largura do quadril e os joelhos soltos.',
    ],
    passos: [
      'Leve um halter de cada vez até o ombro, com um impulso leve das pernas.',
      'Vire as palmas para a frente, com os cotovelos embaixo dos punhos e um pouco à frente do corpo.',
      'Aperte os glúteos e trave o abdômen, para a lombar não arquear.',
      'Empurre para cima até esticar os braços, com os halteres em cima dos ombros.',
      'Desça em 2 a 3 segundos até os halteres ficarem na altura das orelhas.',
      'No fim, desça os halteres até os ombros e depois até o lado do corpo.',
    ],
    respiracao: 'Inspire com os halteres embaixo. Solte o ar enquanto empurra.',
    erros: [
      {
        erro: 'Inclinar o tronco para trás.',
        correcao: 'Aperte os glúteos e o abdômen. Se ainda inclinar, use halteres mais leves.',
      },
      {
        erro: 'Dar impulso com as pernas em cada repetição.',
        correcao: 'Deixe os joelhos parados. O impulso só serve para levar os halteres aos ombros.',
      },
      {
        erro: 'Empurrar os halteres para a frente.',
        correcao: 'Suba em linha reta e termine com as mãos em cima dos ombros.',
      },
    ],
    dica: 'Glúteos apertados, halteres retos para cima.',
    comoAnotarCarga: cargaHalter(10),
  },

  'desenvolvimento-polia': {
    id: 'desenvolvimento-polia',
    nome: 'Desenvolvimento em pé na polia dupla',
    nomeCurto: 'Desenvolvimento polia',
    outrosNomes: ['Desenvolvimento no crossover', 'Desenvolvimento com cabos'],
    tipoCarga: 'polia',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['deltoide-anterior', 'deltoide-lateral'],
      secundarios: ['triceps', 'trapezio-superior', 'serratil', 'abdomen'],
    },
    ajuste: [
      'Desça as duas polias até o ponto mais baixo.',
      'Prenda uma alça em cada cabo e confira se o gancho fechou.',
      'Coloque o pino na mesma placa dos dois lados. Comece leve.',
      'Fique no meio das colunas, meio passo à frente dos cabos.',
    ],
    passos: [
      'Dobre os joelhos, pegue uma alça de cada vez e leve as mãos até a altura dos ombros.',
      'Deixe os pés na largura do quadril, as palmas para a frente e os cotovelos embaixo das mãos.',
      'Aperte os glúteos e trave o abdômen.',
      'Empurre para cima até quase esticar os braços, aproximando um pouco as mãos.',
      'Desça em 2 a 3 segundos, segurando o cabo, até as mãos voltarem à altura dos ombros.',
      'No fim, dobre os joelhos para devolver as alças.',
    ],
    respiracao: 'Inspire com as mãos embaixo. Solte o ar enquanto empurra.',
    erros: [
      {
        erro: 'Deixar os cabos puxarem as mãos para os lados.',
        correcao: 'Mantenha os antebraços na vertical, com as mãos em cima dos cotovelos.',
      },
      {
        erro: 'Inclinar o tronco para trás.',
        correcao: 'Aperte os glúteos e o abdômen. Se ainda inclinar, tire peso.',
      },
      {
        erro: 'Descer rápido, levado pelo peso.',
        correcao: 'Conte 2 a 3 segundos em cada descida.',
      },
    ],
    dica: 'Antebraços na vertical do começo ao fim.',
    comoAnotarCarga: CARGA_POLIA_DUPLA,
  },

  'elevacao-lateral-maquina': {
    id: 'elevacao-lateral-maquina',
    nome: 'Elevação lateral sentado na máquina',
    nomeCurto: 'Elevação lateral máquina',
    outrosNomes: ['Máquina de ombro lateral', 'Abdução de ombros na máquina', 'Lateral raise'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(60),
    equipamentos: ['elevacao-lateral-maquina'],
    musculos: {
      primarios: ['deltoide-lateral'],
      secundarios: ['deltoide-anterior', 'trapezio-superior'],
    },
    ajuste: [
      'Regule o assento até os ombros ficarem na linha do eixo em que as alavancas giram.',
      'Encoste a parte de fora dos braços nas almofadas, com os cotovelos dobrados.',
      'Se houver apoio para as costas ou para o peito, encoste-se nele.',
      'Escolha uma placa leve e empurre o pino até o fim.',
    ],
    passos: [
      'Sente-se com o tronco reto, os pés no chão e os ombros baixos.',
      'Segure as pegadas de leve. Quem faz força são os braços contra as almofadas.',
      'Abra os braços para os lados até os cotovelos chegarem à altura dos ombros.',
      'Segure um instante no alto.',
      'Desça em 2 a 3 segundos, sem deixar as placas baterem.',
    ],
    respiracao: 'Solte o ar enquanto abre os braços. Inspire enquanto eles descem.',
    erros: [
      {
        erro: 'Deixar os ombros fora da linha do eixo.',
        correcao: 'Suba ou baixe o assento até o eixo apontar para o meio do ombro.',
      },
      {
        erro: 'Encolher os ombros para subir o peso.',
        correcao: 'Mantenha os ombros longe das orelhas. Se não der, tire peso.',
      },
      {
        erro: 'Puxar com as mãos.',
        correcao: 'Afrouxe as mãos e empurre as almofadas com os braços.',
      },
    ],
    dica: 'Empurre com os braços, ombros baixos.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'elevacao-lateral-sentado': {
    id: 'elevacao-lateral-sentado',
    nome: 'Elevação lateral sentado com halteres',
    nomeCurto: 'Elevação lateral sentado',
    outrosNomes: ['Elevação lateral no banco', 'Abdução de ombros sentado'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['banco-ajustavel', 'halteres'],
    musculos: {
      primarios: ['deltoide-lateral'],
      secundarios: ['deltoide-anterior', 'trapezio-superior'],
    },
    ajuste: [
      'Deixe o encosto quase em pé, entre 80 e 90 graus, e empurre com a mão, para ver se ele travou.',
      'Escolha halteres mais leves do que os que você usa em pé. Sentado, não dá para usar impulso.',
      'Ponha o banco em um lugar com espaço livre para abrir os braços dos dois lados.',
    ],
    passos: [
      'Sente-se com as costas no encosto, os pés no chão e os braços soltos ao lado do corpo.',
      'Vire as palmas para dentro e dobre um pouco os cotovelos. Essa dobra não muda durante a série.',
      'Abra os braços para os lados e um pouco para a frente.',
      'Pare quando os cotovelos chegarem à altura dos ombros.',
      'Desça em 2 a 3 segundos até perto do banco e suba de novo, sem balançar.',
    ],
    respiracao: 'Solte o ar enquanto abre os braços. Inspire enquanto eles descem.',
    erros: [
      {
        erro: 'Tirar as costas do encosto para dar impulso.',
        correcao: 'Mantenha as costas apoiadas. Se não subir, use halteres mais leves.',
      },
      {
        erro: 'Subir as mãos mais alto que os cotovelos.',
        correcao: 'Suba mão e cotovelo juntos, na mesma altura.',
      },
      {
        erro: 'Encolher os ombros na direção das orelhas.',
        correcao: 'Mantenha os ombros baixos e pense em levar as mãos para longe do corpo.',
      },
    ],
    dica: 'Mãos para longe, costas no encosto.',
    comoAnotarCarga: cargaHalter(5),
  },

  'elevacao-lateral-polia': {
    id: 'elevacao-lateral-polia',
    nome: 'Elevação lateral unilateral na polia',
    nomeCurto: 'Elevação lateral polia',
    outrosNomes: ['Elevação lateral no cabo', 'Elevação lateral no crossover'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: true,
    medida: 'reps',
    descanso: descansoIsolado(60),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['deltoide-lateral'],
      secundarios: ['deltoide-anterior', 'trapezio-superior'],
    },
    ajuste: [
      'Desça a polia até o ponto mais baixo.',
      'Prenda uma alça no cabo e confira se o gancho fechou.',
      'Escolha uma placa leve e empurre o pino até o fim.',
      'Fique de lado para a coluna e pegue a alça com a mão mais longe dela. O cabo passa na frente do corpo.',
    ],
    passos: [
      'Afaste-se um passo, até o cabo ficar esticado com a mão na frente das coxas.',
      'Fique reto, trave o abdômen e apoie a outra mão na coluna ou na cintura.',
      'Dobre um pouco o cotovelo e abra o braço para o lado, até a altura do ombro.',
      'Segure um instante, com o ombro baixo.',
      'Desça em 2 a 3 segundos, sem deixar o cabo puxar o braço de uma vez.',
      'Faça todas as repetições, vire-se e troque de braço.',
    ],
    respiracao: 'Solte o ar enquanto abre o braço. Inspire enquanto ele desce.',
    erros: [
      {
        erro: 'Inclinar o corpo para ajudar a subir.',
        correcao: 'Fique reto. Se o corpo inclinar, tire peso.',
      },
      {
        erro: 'Dobrar o cotovelo na subida.',
        correcao: 'Mantenha a mesma dobra leve do começo ao fim.',
      },
      {
        erro: 'Encolher o ombro junto com o braço.',
        correcao: 'Abaixe o ombro antes de começar e pare com o braço na altura dele.',
      },
    ],
    dica: 'O braço sobe, o ombro fica baixo.',
    comoAnotarCarga: `${CARGA_PLACAS} As repetições são de cada braço.`,
  },

  'voador-invertido': {
    id: 'voador-invertido',
    nome: 'Crucifixo inverso no voador',
    nomeCurto: 'Voador invertido',
    outrosNomes: ['Peck deck invertido', 'Voador dorsal', 'Crucifixo inverso na máquina'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(60),
    equipamentos: ['voador'],
    musculos: {
      primarios: ['deltoide-posterior'],
      secundarios: ['trapezio-medio', 'trapezio-inferior'],
    },
    ajuste: [
      'No alto da máquina, mude o pino de cada braço até as pegadas ficarem quase juntas à sua frente. Use o mesmo furo nos dois.',
      'Regule o assento até as pegadas ficarem na altura dos ombros.',
      'Sente-se de frente para o encosto, ao contrário do voador para o peito.',
      'Escolha uma placa leve e empurre o pino até o fim.',
    ],
    passos: [
      'Encoste o peito no encosto e firme os pés no chão.',
      'Segure as pegadas com os braços à frente e os cotovelos um pouco dobrados.',
      'Abaixe os ombros e abra os braços para os lados, em arco.',
      'Pare quando as mãos chegarem à linha dos ombros e segure 1 segundo.',
      'Volte em 2 a 3 segundos, sem deixar as placas baterem.',
    ],
    respiracao: 'Solte o ar enquanto abre os braços. Inspire na volta.',
    erros: [
      {
        erro: 'Tirar o peito do encosto para dar impulso.',
        correcao: 'Mantenha o peito apoiado. Se ele sair, tire peso.',
      },
      {
        erro: 'Dobrar os cotovelos e virar uma remada.',
        correcao: 'Mantenha a mesma dobra leve e leve as mãos para os lados.',
      },
      {
        erro: 'Encolher os ombros ao abrir.',
        correcao: 'Abaixe os ombros antes de começar. Confira também se o assento não está baixo demais.',
      },
    ],
    dica: 'Peito no encosto, braços abrindo como asas.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'crucifixo-inverso-apoiado': {
    id: 'crucifixo-inverso-apoiado',
    nome: 'Crucifixo inverso com o peito apoiado',
    nomeCurto: 'Crucifixo inverso apoiado',
    outrosNomes: ['Crucifixo inverso no banco inclinado', 'Crucifixo invertido apoiado'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['banco-ajustavel', 'halteres'],
    musculos: {
      primarios: ['deltoide-posterior'],
      secundarios: ['trapezio-medio', 'trapezio-inferior'],
    },
    ajuste: [
      'Deixe o encosto entre 30 e 45 graus e empurre com a mão, para ver se ele travou.',
      'Use halteres leves e deixe um de cada lado do banco, no chão.',
      'Deite-se de bruços, com o peito no encosto e o queixo acima da borda de cima.',
      'Estique as pernas para trás e firme as pontas dos pés no chão.',
    ],
    passos: [
      'Pegue os halteres e deixe os braços pendurados embaixo dos ombros, com as palmas viradas uma para a outra.',
      'Dobre um pouco os cotovelos. Essa dobra não muda durante a série.',
      'Abra os braços para os lados até a altura dos ombros.',
      'Segure 1 segundo, sentindo a parte de trás dos ombros.',
      'Desça em 2 a 3 segundos, sem balançar.',
    ],
    respiracao: 'Solte o ar enquanto abre os braços. Inspire enquanto eles descem.',
    erros: [
      {
        erro: 'Tirar o peito do banco na subida.',
        correcao: 'Mantenha o peito apoiado. Se ele sair, use halteres mais leves.',
      },
      {
        erro: 'Levar os halteres para trás, na direção do quadril.',
        correcao: 'Abra os braços na linha dos ombros.',
      },
      {
        erro: 'Dobrar os cotovelos e virar uma remada.',
        correcao: 'Mantenha a mesma dobra leve e leve as mãos para os lados.',
      },
    ],
    dica: 'Peito no banco, mãos para longe.',
    comoAnotarCarga: cargaHalter(4),
  },

  'face-pull': {
    id: 'face-pull',
    nome: 'Face pull na polia com corda',
    nomeCurto: 'Face pull',
    outrosNomes: ['Puxada para o rosto', 'Puxada na face com corda', 'Facepull'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(60),
    equipamentos: ['polia-ajustavel', 'corda'],
    musculos: {
      primarios: ['deltoide-posterior', 'trapezio-medio'],
      secundarios: ['trapezio-inferior', 'biceps'],
    },
    ajuste: [
      'Suba a polia até um pouco acima da cabeça e confira se o pino encaixou no furo.',
      'Prenda o anel da corda no gancho do cabo e confira se ele fechou.',
      'Escolha uma placa leve. Se o cabo puxa você para a frente, está pesado.',
      'Fique de frente para a coluna e dê dois passos para trás, até o cabo ficar esticado com os braços à frente.',
    ],
    passos: [
      'Segure as pontas da corda com as palmas viradas uma para a outra e os polegares para o seu lado.',
      'Deixe um pé à frente, o tronco reto e o abdômen travado.',
      'Puxe a corda na direção do rosto, abrindo os cotovelos para os lados.',
      'No fim, afaste as mãos até o lado das orelhas. Os cotovelos ficam na altura dos ombros.',
      'Junte as escápulas, os ossos atrás dos ombros, e segure 1 segundo.',
      'Volte em 2 a 3 segundos até esticar os braços.',
    ],
    respiracao: 'Solte o ar enquanto puxa. Inspire na volta.',
    erros: [
      {
        erro: 'Puxar para o peito, com os cotovelos baixos.',
        correcao: 'Leve a corda até o rosto, com os cotovelos na altura dos ombros.',
      },
      {
        erro: 'Jogar o corpo para trás para puxar.',
        correcao: 'Deixe o tronco parado. Se não der, tire peso.',
      },
      {
        erro: 'Levar a cabeça até a corda.',
        correcao: 'Deixe a cabeça parada e traga a corda até o rosto.',
      },
    ],
    dica: 'Corda no rosto, cotovelos altos.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  /* ---------------- trapézio ---------------- */

  'encolhimento-smith': {
    id: 'encolhimento-smith',
    nome: 'Encolhimento no Smith',
    nomeCurto: 'Encolhimento Smith',
    outrosNomes: ['Encolhimento na barra guiada', 'Encolhimento de ombros no Smith'],
    tipoCarga: 'barra',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(90),
    equipamentos: ['smith', 'anilhas'],
    musculos: {
      primarios: ['trapezio-superior'],
      secundarios: ['trapezio-medio', 'antebraco'],
    },
    ajuste: [
      'Deixe a barra na altura do meio das coxas.',
      'Ponha as travas de segurança logo abaixo dessa altura.',
      'Coloque o mesmo peso dos dois lados e feche com presilhas.',
    ],
    passos: [
      'Fique perto da barra, com os pés na largura do quadril.',
      'Segure com as palmas viradas para você e as mãos na largura dos ombros.',
      'Fique reto, com os braços esticados e o abdômen travado. Gire a barra para soltar os ganchos.',
      'Suba os ombros em linha reta, na direção das orelhas, e segure 1 segundo.',
      'Desça em 2 a 3 segundos até os ombros ficarem bem baixos.',
      'No fim, gire a barra para travar e confira os dois ganchos antes de soltar.',
    ],
    respiracao: 'Solte o ar enquanto sobe os ombros. Inspire enquanto eles descem.',
    erros: [
      {
        erro: 'Girar os ombros em círculo.',
        correcao: 'Suba e desça em linha reta. O giro não aumenta o trabalho e incomoda a articulação.',
      },
      {
        erro: 'Dobrar os cotovelos para subir a barra.',
        correcao: 'Deixe os braços esticados, como cordas. Só os ombros sobem.',
      },
      {
        erro: 'Levar a cabeça para a frente.',
        correcao: 'Olhe para a frente e mantenha o pescoço reto.',
      },
    ],
    dica: 'Ombros até as orelhas, pausa no alto.',
    comoAnotarCarga: CARGA_SMITH,
  },

  'encolhimento-halteres': {
    id: 'encolhimento-halteres',
    nome: 'Encolhimento com halteres',
    nomeCurto: 'Encolhimento halteres',
    outrosNomes: ['Encolhimento de ombros com halteres', 'Trapézio com halteres'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['halteres'],
    musculos: {
      primarios: ['trapezio-superior'],
      secundarios: ['trapezio-medio', 'antebraco'],
    },
    ajuste: [
      'Pegue dois halteres com o mesmo número, que você consiga segurar até o fim da série.',
      'Tire do suporte com as costas retas. Se estiverem no chão, dobre os joelhos para pegar.',
      'Se as mãos cansarem antes do trapézio, fitas de punho ajudam a segurar.',
    ],
    passos: [
      'Fique em pé, com os pés na largura do quadril e um halter ao lado de cada coxa.',
      'Vire as palmas para o corpo, estique os braços e trave o abdômen.',
      'Suba os ombros em linha reta, na direção das orelhas, o mais alto que conseguir.',
      'Segure 1 segundo no alto.',
      'Desça em 2 a 3 segundos até os ombros ficarem bem baixos.',
    ],
    respiracao: 'Solte o ar enquanto sobe os ombros. Inspire enquanto eles descem.',
    erros: [
      {
        erro: 'Girar os ombros em círculo.',
        correcao: 'Suba e desça em linha reta. O giro não aumenta o trabalho e incomoda a articulação.',
      },
      {
        erro: 'Dar impulso com os joelhos.',
        correcao: 'Deixe as pernas paradas. Se não subir, use halteres mais leves.',
      },
      {
        erro: 'Usar peso demais e mal subir os ombros.',
        correcao: 'Tire peso até conseguir segurar 1 segundo no alto.',
      },
    ],
    dica: 'Suba reto, segure, desça devagar.',
    comoAnotarCarga: cargaHalter(20),
  },

  'encolhimento-polia': {
    id: 'encolhimento-polia',
    nome: 'Encolhimento na polia baixa',
    nomeCurto: 'Encolhimento polia',
    outrosNomes: ['Encolhimento no cabo', 'Encolhimento de ombros na polia'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['trapezio-superior'],
      secundarios: ['trapezio-medio', 'antebraco'],
    },
    ajuste: [
      'Desça a polia até o ponto mais baixo.',
      'Prenda no cabo a barra curta da polia e confira se o gancho fechou.',
      'Escolha a placa e empurre o pino até o fim.',
      'Fique de frente para a coluna, bem perto, para o cabo subir quase na vertical.',
    ],
    passos: [
      'Dobre os joelhos, segure a barra com as palmas viradas para você e levante-se com as costas retas.',
      'Deixe os braços esticados, com a barra na frente das coxas, e trave o abdômen.',
      'Suba os ombros em linha reta, na direção das orelhas.',
      'Segure 1 segundo no alto.',
      'Desça em 2 a 3 segundos até os ombros ficarem bem baixos.',
      'No fim, dobre os joelhos para devolver a barra.',
    ],
    respiracao: 'Solte o ar enquanto sobe os ombros. Inspire enquanto eles descem.',
    erros: [
      {
        erro: 'Dobrar os cotovelos e puxar a barra.',
        correcao: 'Deixe os braços esticados, como cordas. Só os ombros sobem.',
      },
      {
        erro: 'Ficar longe da polia, puxado para a frente.',
        correcao: 'Chegue mais perto, até o cabo ficar quase na vertical.',
      },
      {
        erro: 'Girar os ombros em círculo.',
        correcao: 'Suba e desça em linha reta. O giro não aumenta o trabalho e incomoda a articulação.',
      },
    ],
    dica: 'Perto da polia, ombros retos para cima.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  /* ---------------- bíceps e tríceps ---------------- */

  'rosca-scott-maquina': {
    id: 'rosca-scott-maquina',
    nome: 'Rosca Scott na máquina',
    nomeCurto: 'Rosca Scott',
    outrosNomes: ['Máquina de bíceps', 'Bíceps na máquina', 'Biceps curl'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['rosca-scott-maquina'],
    musculos: {
      primarios: ['biceps'],
      secundarios: ['braquial', 'antebraco'],
    },
    ajuste: [
      'Regule o assento até as axilas encostarem na borda de cima da almofada, sem encolher os ombros.',
      'Apoie toda a parte de trás dos braços, com os cotovelos na linha do eixo em que a máquina gira.',
      'Escolha a placa e empurre o pino até o fim.',
    ],
    passos: [
      'Sente-se com o peito na almofada e os pés inteiros no chão.',
      'Segure as pegadas com as palmas viradas para cima e os punhos retos.',
      'Dobre os cotovelos até as mãos chegarem perto dos ombros.',
      'Aperte o bíceps por 1 segundo.',
      'Desça em 3 segundos até quase esticar os braços, sem deixar as placas baterem.',
    ],
    respiracao: 'Solte o ar enquanto sobe. Inspire enquanto desce.',
    erros: [
      {
        erro: 'Tirar os braços da almofada na subida.',
        correcao: 'Mantenha a parte de trás dos braços apoiada. Se ela sair, tire peso.',
      },
      {
        erro: 'Descer rápido e esticar o cotovelo com tranco.',
        correcao: 'Desça em 3 segundos e pare pouco antes de esticar tudo.',
      },
      {
        erro: 'Dobrar os punhos para puxar.',
        correcao: 'Deixe a mão na mesma linha do antebraço.',
      },
    ],
    dica: 'Braços colados na almofada, descida lenta.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'rosca-halteres': {
    id: 'rosca-halteres',
    nome: 'Rosca alternada em pé com halteres',
    nomeCurto: 'Rosca alternada',
    outrosNomes: ['Rosca com halteres', 'Bíceps alternado', 'Rosca alternada com giro'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: true,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['halteres'],
    musculos: {
      primarios: ['biceps'],
      secundarios: ['braquial', 'antebraco'],
    },
    ajuste: [
      'Pegue dois halteres com o mesmo número.',
      'Fique em pé, com os pés na largura do quadril e os joelhos soltos.',
      'Se houver espelho, fique de lado para ele e confira se o tronco não balança.',
    ],
    passos: [
      'Deixe os braços esticados ao lado do corpo, com as palmas viradas para as coxas.',
      'Trave o abdômen e encoste os cotovelos ao lado das costelas.',
      'Suba um halter e gire a palma para cima enquanto o cotovelo dobra.',
      'Pare quando o halter chegar perto do ombro e aperte o bíceps por um instante.',
      'Desça em 2 a 3 segundos até esticar o braço.',
      'Repita com o outro braço e siga alternando.',
    ],
    respiracao: 'Solte o ar enquanto o halter sobe. Inspire enquanto ele desce.',
    erros: [
      {
        erro: 'Balançar o tronco para subir o peso.',
        correcao: 'Trave o abdômen e aperte os glúteos. Se o corpo ainda balançar, use halteres mais leves.',
      },
      {
        erro: 'Levar o cotovelo para a frente.',
        correcao: 'Deixe o cotovelo ao lado das costelas até o fim. Só o antebraço sobe.',
      },
      {
        erro: 'Parar antes de esticar o braço.',
        correcao: 'Desça até o braço ficar reto em toda repetição, sem soltar o peso.',
      },
    ],
    dica: 'Cotovelo parado, palma para cima no alto.',
    comoAnotarCarga: `${cargaHalter(10)} As repetições são de cada braço.`,
  },

  'rosca-polia': {
    id: 'rosca-polia',
    nome: 'Rosca direta na polia baixa',
    nomeCurto: 'Rosca na polia',
    outrosNomes: ['Rosca no cabo', 'Bíceps na polia', 'Rosca direta no crossover'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['biceps'],
      secundarios: ['braquial', 'antebraco'],
    },
    ajuste: [
      'Desça a polia até o ponto mais baixo.',
      'Prenda no cabo a barra curta da polia e confira se o gancho fechou.',
      'Escolha a placa e empurre o pino até o fim.',
      'Fique de frente para a coluna, a um passo curto de distância.',
    ],
    passos: [
      'Dobre os joelhos, segure a barra com as palmas viradas para cima e fique em pé.',
      'Deixe as mãos na largura dos ombros e os cotovelos ao lado do corpo.',
      'Dobre os cotovelos e suba a barra até a altura do peito. Só os antebraços se movem.',
      'Aperte o bíceps por 1 segundo.',
      'Desça em 2 a 3 segundos até esticar os braços, sem deixar o cabo afrouxar.',
    ],
    respiracao: 'Solte o ar enquanto a barra sobe. Inspire enquanto ela desce.',
    erros: [
      {
        erro: 'Jogar o tronco para trás para subir a barra.',
        correcao: 'Trave o abdômen e aperte os glúteos. Se o corpo ainda balançar, tire peso.',
      },
      {
        erro: 'Levar os cotovelos para a frente.',
        correcao: 'Deixe os cotovelos ao lado das costelas até o fim.',
      },
      {
        erro: 'Deixar as placas encostarem embaixo.',
        correcao: 'Fique um pouco mais longe da coluna, para o peso continuar suspenso.',
      },
    ],
    dica: 'Cotovelos colados, cabo sempre esticado.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'rosca-martelo-corda': {
    id: 'rosca-martelo-corda',
    nome: 'Rosca martelo na polia com corda',
    nomeCurto: 'Rosca martelo na corda',
    outrosNomes: ['Rosca com corda', 'Martelo na polia', 'Rosca neutra no cabo'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['polia-ajustavel', 'corda'],
    musculos: {
      primarios: ['braquial', 'biceps'],
      secundarios: ['antebraco'],
    },
    ajuste: [
      'Desça a polia até o ponto mais baixo e confira se o pino encaixou no furo.',
      'Prenda o anel da corda no gancho do cabo e confira se ele fechou.',
      'Escolha a placa e empurre o pino até o fim.',
      'Fique de frente para a coluna, a um passo curto de distância.',
    ],
    passos: [
      'Dobre os joelhos, segure uma ponta da corda em cada mão e fique em pé.',
      'Vire as palmas uma para a outra e deixe os cotovelos ao lado do corpo.',
      'Dobre os cotovelos e suba a corda até a altura do peito, sem girar os punhos.',
      'Segure 1 segundo no alto.',
      'Desça em 2 a 3 segundos até esticar os braços, sem deixar o cabo afrouxar.',
      'No fim da série, dobre os joelhos para devolver a corda.',
    ],
    respiracao: 'Solte o ar enquanto a corda sobe. Inspire enquanto ela desce.',
    erros: [
      {
        erro: 'Girar as palmas para cima durante a subida.',
        correcao: 'Mantenha uma palma virada para a outra, com os polegares para cima.',
      },
      {
        erro: 'Jogar o tronco para trás para subir a corda.',
        correcao: 'Trave o abdômen e aperte os glúteos. Se o corpo ainda balançar, tire peso.',
      },
      {
        erro: 'Levar os cotovelos para a frente.',
        correcao: 'Deixe os cotovelos ao lado das costelas até o fim.',
      },
    ],
    dica: 'Polegares para cima, cotovelos colados.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'triceps-maquina': {
    id: 'triceps-maquina',
    nome: 'Mergulho sentado na máquina',
    nomeCurto: 'Tríceps máquina',
    outrosNomes: ['Tríceps mergulho na máquina', 'Paralela na máquina', 'Máquina de tríceps'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(90),
    equipamentos: ['triceps-maquina'],
    musculos: {
      primarios: ['triceps'],
      secundarios: ['peitoral', 'deltoide-anterior'],
    },
    ajuste: [
      'Regule o assento até começar com os cotovelos a uns 90 graus e os ombros baixos.',
      'Se as pegadas mudam de largura, use a mais fechada.',
      'Se houver cinto ou rolo para as coxas, prenda. O peso empurra o corpo para cima.',
      'Escolha a placa e empurre o pino até o fim.',
    ],
    passos: [
      'Sente-se com as costas no encosto e segure as pegadas com os punhos retos.',
      'Abaixe os ombros e aponte os cotovelos para trás.',
      'Empurre para baixo até esticar os braços, sem tranco.',
      'Aperte o tríceps por 1 segundo.',
      'Volte em 2 a 3 segundos até os cotovelos chegarem a uns 90 graus, sem deixar as placas baterem.',
    ],
    respiracao: 'Solte o ar enquanto empurra para baixo. Inspire na volta.',
    erros: [
      {
        erro: 'Deixar os ombros subirem na volta.',
        correcao: 'Mantenha os ombros longe das orelhas e pare com os cotovelos a uns 90 graus.',
      },
      {
        erro: 'Abrir os cotovelos para os lados.',
        correcao: 'Aponte os cotovelos para trás, perto do corpo.',
      },
      {
        erro: 'Inclinar o tronco e empurrar com o peso do corpo.',
        correcao: 'Mantenha as costas no encosto. Se não der, tire peso.',
      },
    ],
    dica: 'Ombros baixos, cotovelos para trás.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'triceps-frances-halter': {
    id: 'triceps-frances-halter',
    nome: 'Tríceps francês sentado com halter',
    nomeCurto: 'Tríceps francês',
    outrosNomes: ['Extensão de tríceps acima da cabeça', 'Francês com as duas mãos'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['banco-ajustavel', 'halteres'],
    musculos: {
      primarios: ['triceps'],
      secundarios: ['antebraco', 'abdomen'],
    },
    ajuste: [
      'Deixe o encosto quase em pé, entre 75 e 85 graus, e empurre com a mão, para ver se ele travou.',
      'Sente-se e veja se a cabeça passa do encosto. O halter precisa descer sem bater nele.',
      'Confira se as pontas do halter estão firmes. Ele fica em cima da sua cabeça.',
    ],
    passos: [
      'Sente-se com as costas no encosto e o halter em pé sobre uma coxa.',
      'Leve o halter ao ombro e depois para cima da cabeça, sempre com as duas mãos.',
      'Deixe as palmas por baixo da ponta de cima, os braços esticados e o abdômen travado.',
      'Dobre os cotovelos e desça o halter atrás da cabeça em 2 a 3 segundos, até sentir o tríceps esticar.',
      'Estique os braços até o halter voltar para cima da cabeça.',
      'No fim, leve o halter ao ombro e depois à coxa, com as duas mãos.',
    ],
    respiracao: 'Inspire enquanto o halter desce. Solte o ar enquanto estica os braços.',
    erros: [
      {
        erro: 'Abrir demais os cotovelos.',
        correcao: 'Aponte os cotovelos para a frente. Uma abertura pequena é normal.',
      },
      {
        erro: 'Arquear a lombar.',
        correcao: 'Trave o abdômen e mantenha as costas no encosto.',
      },
      {
        erro: 'Balançar os braços para a frente e para trás.',
        correcao: 'Deixe a parte de cima dos braços parada, ao lado da cabeça. Só os antebraços se movem.',
      },
    ],
    dica: 'Cotovelos para a frente, só o antebraço se move.',
    comoAnotarCarga: CARGA_UM_HALTER,
  },

  'triceps-barra-polia': {
    id: 'triceps-barra-polia',
    nome: 'Tríceps na polia com barra',
    nomeCurto: 'Tríceps na barra',
    outrosNomes: ['Tríceps pulley', 'Tríceps na polia alta', 'Extensão de cotovelos com barra'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['triceps'],
      secundarios: ['antebraco', 'abdomen'],
    },
    ajuste: [
      'Suba a polia até o ponto mais alto da coluna e confira se o pino encaixou no furo.',
      'Prenda no cabo a barra curta da polia e confira se o gancho fechou.',
      'Escolha a placa e empurre o pino até o fim. Comece leve.',
      'Fique de frente para a coluna, a um passo de distância.',
    ],
    passos: [
      'Segure a barra com as palmas viradas para baixo e as mãos um pouco mais fechadas que os ombros.',
      'Deixe os joelhos soltos e o tronco um pouco inclinado para a frente.',
      'Encoste os cotovelos ao lado do corpo. A barra começa na altura do peito.',
      'Empurre para baixo até esticar os braços.',
      'Aperte o tríceps por 1 segundo.',
      'Volte em 2 a 3 segundos até a barra chegar à altura do peito, com os cotovelos parados.',
    ],
    respiracao: 'Solte o ar enquanto empurra para baixo. Inspire enquanto a barra sobe.',
    erros: [
      {
        erro: 'Deixar os cotovelos abrirem ou irem para a frente.',
        correcao: 'Prenda os cotovelos ao lado das costelas. Só os antebraços se movem.',
      },
      {
        erro: 'Jogar o peso do corpo em cima da barra.',
        correcao: 'Mantenha o tronco parado. Se a barra só desce com a ajuda do corpo, tire peso.',
      },
      {
        erro: 'Dobrar os punhos.',
        correcao: 'Deixe a mão na mesma linha do antebraço.',
      },
    ],
    dica: 'Cotovelos presos, barra até as coxas.',
    comoAnotarCarga: CARGA_PLACAS,
  },
} satisfies { [K in ExercicioAlternativoId]?: Exercicio & { id: K } };
