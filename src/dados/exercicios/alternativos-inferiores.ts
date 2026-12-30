import type { ExercicioAlternativoId } from '../../dominio/ids.ts';
import type { Exercicio } from '../../dominio/tipos.ts';

/** Exercício pesado: 2 a 3 minutos. */
const descansoPesado = (padrao: number) => ({ min: 120, max: 180, padrao });
/** Exercício isolado: 60 a 90 segundos. */
const descansoIsolado = (padrao: number) => ({ min: 60, max: 90, padrao });

/* Ajustes que se repetem */
const PINO = 'Escolha a placa e empurre o pino até o fim.';
const PLACA_LEVE = 'Escolha uma placa leve e empurre o pino até o fim.';
const ANILHAS_IGUAIS = 'Coloque o mesmo peso dos dois lados e feche com presilhas.';
const POLIA_EMBAIXO = 'Desça a polia até o ponto mais baixo da coluna e confira se o pino encaixou no furo.';
const PRENDER_PUXADOR = 'Prenda um puxador de mão no gancho do cabo e confira se ele fechou.';
const PRENDER_CORDA = 'Prenda o anel da corda no gancho do cabo e confira se ele fechou.';
const EIXO_NO_JOELHO = 'Regule o encosto até os joelhos ficarem na linha do eixo, o ponto em que o braço da máquina gira.';

/* Que número anotar */
const CARGA_PLACAS = 'O número da placa onde está o pino. Use sempre o mesmo aparelho, porque cada um pesa diferente.';
const CARGA_CARRINHO = 'Some as anilhas dos dois lados. Não conte o peso do carrinho.';
const CARGA_SMITH =
  'Peso total: a barra do Smith mais as anilhas dos dois lados. Se a barra não tiver etiqueta de peso, conte sempre o mesmo valor da barra comum.';
const cargaHalter = (kg: number) => `O peso de um halter só. Com dois de ${kg} kg, anote ${kg}.`;

/** Alternativas de coxas, glúteos, panturrilhas e abdômen. */
export const ALTERNATIVOS_INFERIORES = {
  /* ---------------- agachamentos, afundos e quadríceps ---------------- */

  'agachamento-smith': {
    id: 'agachamento-smith',
    nome: 'Agachamento no Smith',
    nomeCurto: 'Agachamento Smith',
    outrosNomes: ['Agachamento na barra guiada', 'Agachamento guiado'],
    tipoCarga: 'barra',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(150),
    equipamentos: ['smith', 'anilhas'],
    musculos: {
      primarios: ['quadriceps', 'gluteo'],
      secundarios: ['adutores', 'lombar'],
    },
    ajuste: [
      'Deixe a barra na linha das axilas ou um pouco acima. Você tira dos ganchos esticando um pouco os joelhos.',
      'Deixe as travas de segurança um pouco abaixo do ponto mais baixo da barra. Se você falhar, ela para ali.',
      'Com a barra vazia, ache o lugar dos pés. Eles ficam um pouco à frente da barra, cerca de meio pé.',
      ANILHAS_IGUAIS,
    ],
    passos: [
      'Entre embaixo da barra e apoie no alto das costas, sobre o músculo entre o pescoço e os ombros. Nunca no osso do pescoço.',
      'Segure a barra um pouco além dos ombros. Deixe os pés na largura dos ombros, com as pontas um pouco para fora.',
      'Firme o abdômen, estique as pernas e gire a barra para soltar os ganchos.',
      'Desça em 2 a 3 segundos, dobrando o quadril e os joelhos juntos, até as coxas ficarem paralelas ao chão.',
      'Suba empurrando o chão com o pé inteiro, com os joelhos na direção das pontas dos pés.',
      'No fim da série, gire a barra para travar e confira os dois ganchos antes de sair.',
    ],
    respiracao: 'Inspire e firme o abdômen antes de descer. Solte o ar enquanto sobe.',
    erros: [
      {
        erro: 'Levantar os calcanhares.',
        correcao: 'Trave a barra e avance um pouco os pés, até descer com o pé inteiro no chão.',
      },
      {
        erro: 'Deixar os joelhos caírem para dentro.',
        correcao: 'Empurre os joelhos para fora, na direção dos dedos dos pés. Se não conseguir, tire peso.',
      },
      {
        erro: 'Curvar a lombar no fundo.',
        correcao: 'Firme o abdômen e desça só até onde as costas continuam retas.',
      },
    ],
    dica: 'Pé inteiro no chão, joelhos para fora.',
    comoAnotarCarga: CARGA_SMITH,
  },

  hack: {
    id: 'hack',
    nome: 'Agachamento no hack',
    nomeCurto: 'Hack',
    outrosNomes: ['Hack machine', 'Agachamento hack', 'Hack squat'],
    tipoCarga: 'maquina',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(150),
    equipamentos: ['hack', 'anilhas'],
    musculos: {
      primarios: ['quadriceps'],
      secundarios: ['gluteo', 'adutores'],
    },
    ajuste: [
      'Com a trava fechada, coloque o mesmo peso dos dois lados. O carrinho, a parte que desliza, já pesa vazio. Comece leve.',
      'Encaixe os ombros embaixo das almofadas e encoste as costas e o quadril inteiros.',
      'Deixe os pés no meio da plataforma, na largura dos ombros, com as pontas um pouco para fora.',
      'Se houver limitador de segurança, deixe um pouco abaixo do ponto mais fundo da sua descida.',
    ],
    passos: [
      'Firme o abdômen, estique as pernas para erguer o peso e abra a trava.',
      'Desça em 2 a 3 segundos, com os joelhos na direção das pontas dos pés.',
      'Vá até as coxas ficarem paralelas à plataforma, sem tirar a lombar do encosto.',
      'Suba empurrando a plataforma com o pé inteiro.',
      'Pare no alto com uma dobra leve nos joelhos e repita.',
      'No fim da série, suba até o alto e feche a trava antes de sair.',
    ],
    respiracao: 'Inspire enquanto desce. Solte o ar enquanto sobe.',
    erros: [
      {
        erro: 'Deixar o quadril descolar do encosto no fundo.',
        correcao: 'Desça menos ou ponha os pés um pouco mais acima na plataforma.',
      },
      {
        erro: 'Levantar os calcanhares.',
        correcao: 'Suba um pouco os pés na plataforma, até descer com o pé inteiro apoiado.',
      },
      {
        erro: 'Esticar os joelhos com tranco no alto.',
        correcao: 'Pare com uma dobra leve. Assim o peso fica no músculo, não na articulação.',
      },
    ],
    dica: 'Costas no encosto, pé inteiro na plataforma.',
    comoAnotarCarga: CARGA_CARRINHO,
  },

  'agachamento-goblet': {
    id: 'agachamento-goblet',
    nome: 'Agachamento goblet com halter',
    nomeCurto: 'Agachamento goblet',
    outrosNomes: ['Agachamento com halter no peito', 'Agachamento taça', 'Goblet squat'],
    tipoCarga: 'halter',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['halteres'],
    musculos: {
      primarios: ['quadriceps', 'gluteo'],
      secundarios: ['adutores', 'abdomen', 'lombar'],
    },
    ajuste: [
      'Escolha um halter que você consiga segurar no peito até o fim da série.',
      'Confira se as pontas do halter estão firmes. Você vai segurar por uma delas.',
      'Se o halter estiver no chão, dobre os joelhos para pegar, com as costas retas.',
    ],
    passos: [
      'Segure o halter em pé, encostado no peito, com as duas palmas por baixo da ponta de cima.',
      'Deixe os pés na largura dos ombros, com as pontas um pouco para fora.',
      'Aponte os cotovelos para baixo, estufe o peito e firme o abdômen.',
      'Desça em 2 a 3 segundos, com o tronco o mais reto possível.',
      'Pare quando as coxas ficarem paralelas ao chão, com os cotovelos por dentro dos joelhos.',
      'Suba empurrando o chão com o pé inteiro, com o halter sempre no peito.',
    ],
    respiracao: 'Inspire e firme o abdômen antes de descer. Solte o ar enquanto sobe.',
    erros: [
      {
        erro: 'Afastar o halter do peito.',
        correcao: 'Mantenha o halter encostado e os cotovelos apontados para baixo.',
      },
      {
        erro: 'Curvar as costas para a frente.',
        correcao: 'Estufe o peito, olhe para a frente e desça só até onde as costas ficam retas.',
      },
      {
        erro: 'Deixar os joelhos caírem para dentro.',
        correcao: 'Empurre os joelhos para fora, na direção dos dedos dos pés.',
      },
    ],
    dica: 'Halter no peito, cotovelos por dentro dos joelhos.',
    comoAnotarCarga: 'O peso do halter. É um só para as duas mãos.',
  },

  'agachamento-polia': {
    id: 'agachamento-polia',
    nome: 'Agachamento na polia baixa',
    nomeCurto: 'Agachamento polia',
    outrosNomes: ['Agachamento no cabo', 'Agachamento no crossover'],
    tipoCarga: 'polia',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['polia-ajustavel', 'corda'],
    musculos: {
      primarios: ['quadriceps', 'gluteo'],
      secundarios: ['adutores', 'abdomen', 'lombar', 'trapezio-medio'],
    },
    ajuste: [
      POLIA_EMBAIXO,
      `${PRENDER_CORDA} Um puxador de mão também serve.`,
      'Comece com uma placa leve. O cabo puxa você para a frente, e segurar o tronco já dá trabalho.',
      'Fique de frente para a coluna e dê dois passos para trás, até o cabo ficar esticado.',
    ],
    passos: [
      'Dobre os joelhos, segure a corda com as duas mãos e fique em pé, com as costas retas.',
      'Deixe os braços esticados à frente e os pés na largura dos ombros, com as pontas um pouco para fora.',
      'Puxe os ombros para trás, estufe o peito e firme o abdômen.',
      'Desça em 2 a 3 segundos, com o quadril para trás e para baixo, até as coxas ficarem paralelas ao chão.',
      'Suba empurrando o chão com o pé inteiro até ficar reto.',
      'No fim da série, dobre os joelhos para devolver a corda.',
    ],
    respiracao: 'Inspire e firme o abdômen antes de descer. Solte o ar enquanto sobe.',
    erros: [
      {
        erro: 'Deixar o cabo arredondar as costas.',
        correcao: 'Mantenha o peito estufado e os ombros para trás. Se não der, tire peso.',
      },
      {
        erro: 'Puxar a corda com os braços para subir.',
        correcao: 'Deixe os braços esticados. Eles só seguram, quem empurra são as pernas.',
      },
      {
        erro: 'Ficar perto demais, com as placas encostando embaixo.',
        correcao: 'Dê mais um passo para trás, para o peso continuar suspenso até o fundo.',
      },
    ],
    dica: 'Peito estufado, braços só seguram, pernas empurram.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'cadeira-extensora': {
    id: 'cadeira-extensora',
    nome: 'Extensão de joelhos na cadeira extensora',
    nomeCurto: 'Cadeira extensora',
    outrosNomes: ['Extensora', 'Mesa extensora', 'Leg extension'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(90),
    equipamentos: ['cadeira-extensora'],
    musculos: {
      primarios: ['quadriceps'],
      secundarios: [],
    },
    ajuste: [
      EIXO_NO_JOELHO,
      'Deixe o rolo na frente dos tornozelos, logo acima dos pés.',
      'Se houver regulagem do ponto de partida, comece com os joelhos a uns 90 graus.',
      PINO,
    ],
    passos: [
      'Sente-se com as costas e o quadril no encosto e segure as alças.',
      'Puxe as pontas dos pés para cima.',
      'Estique os joelhos até as pernas ficarem retas, sem tranco.',
      'Aperte as coxas por um segundo.',
      'Desça em 2 a 3 segundos até o ponto de partida, sem deixar as placas baterem.',
    ],
    respiracao: 'Solte o ar enquanto estica as pernas. Inspire enquanto desce.',
    erros: [
      {
        erro: 'Levantar o quadril do assento.',
        correcao: 'Segure as alças e mantenha as costas no encosto. Se ele ainda subir, tire peso.',
      },
      {
        erro: 'Chutar o peso para cima.',
        correcao: 'Suba com controle e segure um segundo no alto.',
      },
      {
        erro: 'Deixar os joelhos fora da linha do eixo.',
        correcao: 'Mude o encosto até os joelhos ficarem na linha do eixo. Fora dela, eles são forçados.',
      },
    ],
    dica: 'Quadril no assento, pausa no alto.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'afundo-halteres': {
    id: 'afundo-halteres',
    nome: 'Afundo parado com halteres',
    nomeCurto: 'Afundo com halteres',
    outrosNomes: ['Passada parada', 'Avanço no lugar', 'Agachamento dividido'],
    tipoCarga: 'halter',
    pesado: true,
    unilateral: true,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['halteres'],
    musculos: {
      primarios: ['quadriceps', 'gluteo'],
      secundarios: ['gluteo-medio', 'adutores', 'posterior-coxa'],
    },
    ajuste: [
      'Pegue dois halteres com o mesmo número e fique em um lugar com espaço à frente e atrás.',
      'Ache a distância dos pés sem peso. Com o joelho de trás perto do chão, os dois ficam a uns 90 graus.',
      'Deixe os pés na largura do quadril, como em dois trilhos, para ter equilíbrio.',
    ],
    passos: [
      'Dê um passo longo para a frente, com os halteres ao lado do corpo e os braços soltos.',
      'Deixe o pé da frente inteiro no chão e o calcanhar de trás levantado.',
      'Firme o abdômen e desça reto, em 2 a 3 segundos, até o joelho de trás quase tocar o chão.',
      'Suba empurrando o chão com o pé da frente inteiro.',
      'Repita sem tirar os pés do lugar.',
      'Faça todas as repetições e troque de perna. Comece sempre pela mais fraca.',
    ],
    respiracao: 'Inspire enquanto desce. Solte o ar enquanto sobe.',
    erros: [
      {
        erro: 'Dar um passo curto e levantar o calcanhar da frente.',
        correcao: 'Afaste mais os pés, até o calcanhar da frente ficar no chão.',
      },
      {
        erro: 'Deixar o joelho da frente cair para dentro.',
        correcao: 'Leve o joelho na direção dos dedos do pé. Se ele escapar, use menos peso.',
      },
      {
        erro: 'Empurrar com a perna de trás.',
        correcao: 'Deixe quase todo o peso na perna da frente. A de trás só ajuda no equilíbrio.',
      },
    ],
    dica: 'Desça reto, como um elevador.',
    comoAnotarCarga: `${cargaHalter(10)} As repetições são de cada perna.`,
  },

  'bulgaro-smith': {
    id: 'bulgaro-smith',
    nome: 'Agachamento búlgaro no Smith',
    nomeCurto: 'Búlgaro Smith',
    outrosNomes: ['Búlgaro na barra guiada', 'Afundo no Smith com pé no banco'],
    tipoCarga: 'barra',
    pesado: true,
    unilateral: true,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['smith', 'banco-ajustavel', 'anilhas'],
    musculos: {
      primarios: ['quadriceps', 'gluteo'],
      secundarios: ['gluteo-medio', 'adutores', 'posterior-coxa'],
    },
    ajuste: [
      'Deixe o banco na posição plana, atrás de você, a um passo longo da barra.',
      'Deixe a barra na linha das axilas e as travas de segurança um pouco abaixo do ponto mais baixo da descida.',
      'Teste a distância com a barra vazia. Embaixo, a canela da frente fica quase na vertical.',
      `${ANILHAS_IGUAIS} Comece leve.`,
    ],
    passos: [
      'Entre embaixo da barra e apoie no alto das costas, nunca no osso do pescoço.',
      'Deixe um pé inteiro no chão, um pouco à frente da barra, e apoie o peito do outro pé no banco.',
      'Firme o abdômen, estique a perna da frente e gire a barra para soltar os ganchos.',
      'Desça reto, em 2 a 3 segundos, até a coxa da frente ficar paralela ao chão.',
      'Suba empurrando o chão com o pé da frente inteiro.',
      'Faça todas as repetições, trave a barra nos dois ganchos e troque de perna.',
    ],
    respiracao: 'Inspire enquanto desce. Solte o ar enquanto sobe.',
    erros: [
      {
        erro: 'Deixar o pé da frente perto demais do banco.',
        correcao: 'Se o calcanhar levantar, leve o pé um pouco mais para a frente.',
      },
      {
        erro: 'Empurrar com a perna de trás.',
        correcao: 'Deixe quase todo o peso na perna da frente. A de trás só ajuda no equilíbrio.',
      },
      {
        erro: 'Deixar o joelho da frente cair para dentro.',
        correcao: 'Leve o joelho na direção dos dedos do pé. Se ele escapar, use menos peso.',
      },
    ],
    dica: 'Desça reto, peso na perna da frente.',
    comoAnotarCarga: `${CARGA_SMITH} As repetições são de cada perna.`,
  },

  'afundo-polia': {
    id: 'afundo-polia',
    nome: 'Afundo parado na polia baixa',
    nomeCurto: 'Afundo polia',
    outrosNomes: ['Afundo no cabo', 'Afundo no crossover', 'Agachamento dividido na polia'],
    tipoCarga: 'polia',
    pesado: true,
    unilateral: true,
    medida: 'reps',
    descanso: descansoPesado(120),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['quadriceps', 'gluteo'],
      secundarios: ['gluteo-medio', 'adutores', 'posterior-coxa'],
    },
    ajuste: [
      POLIA_EMBAIXO,
      PRENDER_PUXADOR,
      `${PLACA_LEVE} Aumente aos poucos.`,
      'Fique de frente para a coluna, com o pé da frente a uns dois passos dela e o cabo esticado.',
    ],
    passos: [
      'Segure o puxador com o braço esticado e dê um passo longo para trás com a perna do mesmo lado.',
      'Deixe o pé da frente inteiro no chão e o calcanhar de trás levantado.',
      'Estufe o peito, firme o abdômen e deixe o quadril virado para a coluna.',
      'Desça reto, em 2 a 3 segundos, até o joelho de trás quase tocar o chão.',
      'Suba empurrando o chão com o pé da frente inteiro.',
      'Faça todas as repetições. Depois troque a perna e a mão.',
    ],
    respiracao: 'Inspire enquanto desce. Solte o ar enquanto sobe.',
    erros: [
      {
        erro: 'Deixar o cabo puxar o tronco para a frente.',
        correcao: 'Estufe o peito e deixe o ombro para trás. Se não der, tire peso.',
      },
      {
        erro: 'Puxar o cabo com o braço.',
        correcao: 'Deixe o braço esticado. Ele só segura, quem empurra é a perna da frente.',
      },
      {
        erro: 'Dar um passo curto e levantar o calcanhar da frente.',
        correcao: 'Afaste mais os pés. Embaixo, os dois joelhos ficam a uns 90 graus.',
      },
    ],
    dica: 'Peito estufado, desça reto.',
    comoAnotarCarga: `${CARGA_PLACAS} As repetições são de cada perna.`,
  },

  /* ---------------- posteriores, glúteos e lombar ---------------- */

  'stiff-halteres': {
    id: 'stiff-halteres',
    nome: 'Stiff com halteres',
    nomeCurto: 'Stiff halteres',
    outrosNomes: ['Terra romeno com halteres', 'Levantamento romeno com halteres'],
    tipoCarga: 'halter',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(150),
    equipamentos: ['halteres'],
    musculos: {
      primarios: ['posterior-coxa', 'gluteo'],
      secundarios: ['lombar', 'adutores', 'antebraco'],
    },
    ajuste: [
      'Pegue dois halteres com o mesmo número. Comece leve, até dominar o movimento do quadril.',
      'Tire do suporte com as costas retas. Se estiverem no chão, dobre os joelhos para pegar.',
      'Se as mãos cansarem antes das coxas, fitas de punho (straps) ajudam a segurar os halteres.',
    ],
    passos: [
      'Fique em pé, com os pés na largura do quadril e os halteres na frente das coxas, com as palmas viradas para elas.',
      'Dobre um pouco os joelhos. Esse ângulo não muda até o fim.',
      'Estufe o peito, firme o abdômen e deixe a lombar neutra, na curva natural dela.',
      'Leve o quadril para trás e desça os halteres rente às pernas, em 2 a 3 segundos.',
      'Pare quando sentir a parte de trás da coxa alongar. Em geral é logo abaixo dos joelhos.',
      'Volte levando o quadril para a frente e apertando os glúteos, até ficar em pé.',
    ],
    respiracao: 'Inspire e firme o abdômen antes de descer. Solte o ar no fim da subida.',
    erros: [
      {
        erro: 'Arredondar as costas para descer mais.',
        correcao: 'Pare onde a coxa já alongou e a lombar continua neutra. Com as semanas você desce mais.',
      },
      {
        erro: 'Dobrar os joelhos como em um agachamento.',
        correcao: 'Mantenha a mesma dobra leve e mova só o quadril, para trás e para a frente.',
      },
      {
        erro: 'Deixar os halteres longe das pernas.',
        correcao: 'Passe os halteres rente às coxas e às canelas. Longe do corpo, eles forçam a lombar.',
      },
    ],
    dica: 'Quadril para trás, halteres rente às pernas.',
    comoAnotarCarga: cargaHalter(16),
  },

  'terra-halteres': {
    id: 'terra-halteres',
    nome: 'Levantamento terra com halteres',
    nomeCurto: 'Terra com halteres',
    outrosNomes: ['Terra com halter', 'Terra convencional com halteres'],
    tipoCarga: 'halter',
    pesado: true,
    unilateral: false,
    medida: 'reps',
    descanso: descansoPesado(180),
    equipamentos: ['halteres'],
    musculos: {
      primarios: ['gluteo', 'posterior-coxa', 'lombar'],
      secundarios: ['quadriceps', 'adutores', 'trapezio-superior', 'antebraco'],
    },
    ajuste: [
      'Pegue dois halteres com o mesmo número e deixe um de cada lado dos pés, na linha do meio deles.',
      'O cabo do halter fica mais baixo que a barra. Se você não alcançar com as costas retas, apoie cada halter em cima de anilhas.',
      'Use tênis de sola reta e firme. Sola alta e macia tira a estabilidade.',
    ],
    passos: [
      'Fique em pé entre os halteres, com os pés na largura do quadril.',
      'Leve o quadril para trás, dobre os joelhos e segure os halteres, com os braços retos e as palmas viradas para as pernas.',
      'Estufe o peito, firme o abdômen e deixe a lombar neutra, na curva natural dela.',
      'Empurre o chão com os pés. Quadril e ombros sobem juntos, com os halteres perto das pernas.',
      'Termine em pé, com os glúteos apertados. Não jogue o tronco para trás.',
      'Desça levando o quadril para trás e depois dobrando os joelhos. Encoste os halteres no chão e arrume a postura antes de repetir.',
    ],
    respiracao:
      'Encha a barriga de ar com os halteres no chão e solte no fim da subida. Se você tem pressão alta, não prenda o ar.',
    erros: [
      {
        erro: 'Arredondar a lombar para alcançar os halteres.',
        correcao: 'Dobre mais os joelhos ou apoie os halteres em anilhas. Se a coluna ainda arredondar, encerre a série.',
      },
      {
        erro: 'Subir o quadril antes dos ombros.',
        correcao: 'Empurre o chão com as pernas. Quadril e ombros sobem no mesmo ritmo.',
      },
      {
        erro: 'Deixar os halteres irem para a frente dos pés.',
        correcao: 'Suba e desça com eles perto das pernas. Longe do corpo, eles forçam a lombar.',
      },
    ],
    dica: 'Lombar neutra, empurre o chão.',
    comoAnotarCarga: cargaHalter(24),
  },

  'banco-romano': {
    id: 'banco-romano',
    nome: 'Extensão de tronco no banco romano',
    nomeCurto: 'Banco romano',
    outrosNomes: ['Hiperextensão', 'Extensão lombar', 'Extensão no banco de 45 graus'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(90),
    equipamentos: ['banco-romano', 'anilhas'],
    musculos: {
      primarios: ['gluteo', 'posterior-coxa', 'lombar'],
      secundarios: ['adutores'],
    },
    ajuste: [
      'Deixe a borda de cima da almofada logo abaixo da dobra do quadril. O tronco precisa dobrar livre.',
      'Encoste a parte de trás dos tornozelos no apoio e deixe os pés inteiros na plataforma.',
      'Comece sem peso. Quando ficar fácil, segure uma anilha junto do peito.',
    ],
    passos: [
      'Suba segurando nas alças, encaixe os pés e cruze os braços no peito.',
      'Deixe o corpo em linha reta, da cabeça aos calcanhares, e firme o abdômen.',
      'Desça o tronco em 2 a 3 segundos, dobrando só no quadril, com as costas retas.',
      'Pare quando sentir a parte de trás da coxa alongar.',
      'Suba apertando os glúteos até o corpo voltar à linha reta. Segure um segundo.',
      'No fim da série, segure nas alças antes de soltar os pés.',
    ],
    respiracao: 'Inspire enquanto desce. Solte o ar enquanto sobe.',
    erros: [
      {
        erro: 'Subir demais e jogar o tronco para trás.',
        correcao: 'Pare quando o tronco ficar na mesma linha das pernas.',
      },
      {
        erro: 'Deixar a almofada alta, em cima da dobra do quadril.',
        correcao: 'Baixe a almofada até o quadril dobrar livre. Com o quadril preso, quem dobra é a lombar.',
      },
      {
        erro: 'Subir com impulso.',
        correcao: 'Pare um instante embaixo e suba com controle.',
      },
    ],
    dica: 'A dobra é no quadril, não nas costas.',
    comoAnotarCarga: 'Só o peso da anilha que você segura no peito. Sem anilha, anote 0.',
  },

  'pull-through': {
    id: 'pull-through',
    nome: 'Extensão de quadril na polia com corda',
    nomeCurto: 'Extensão de quadril',
    outrosNomes: ['Pull-through', 'Puxada entre as pernas', 'Extensão de quadril no cabo'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(90),
    equipamentos: ['polia-ajustavel', 'corda'],
    musculos: {
      primarios: ['gluteo', 'posterior-coxa'],
      secundarios: ['adutores', 'lombar'],
    },
    ajuste: [
      POLIA_EMBAIXO,
      PRENDER_CORDA,
      `${PLACA_LEVE} Se o cabo desequilibra você, está pesado.`,
      'Fique de costas para a coluna, com os pés um pouco mais abertos que o quadril. O cabo passa entre as pernas.',
    ],
    passos: [
      'Pegue as pontas da corda por entre as pernas e ande dois ou três passos para a frente, até o cabo ficar esticado.',
      'Fique em pé, com as mãos na frente do quadril, os braços esticados e os joelhos um pouco dobrados.',
      'Firme o abdômen e leve o quadril para trás. As mãos passam entre as coxas e as costas ficam retas.',
      'Pare quando sentir a parte de trás da coxa alongar.',
      'Leve o quadril para a frente até ficar em pé e aperte os glúteos por um segundo.',
      'No fim da série, volte de costas até as placas encostarem e só então solte a corda.',
    ],
    respiracao: 'Inspire enquanto leva o quadril para trás. Solte o ar enquanto fica em pé.',
    erros: [
      {
        erro: 'Puxar a corda com os braços.',
        correcao: 'Deixe os braços esticados. Eles só seguram, quem move o peso é o quadril.',
      },
      {
        erro: 'Dobrar os joelhos como em um agachamento.',
        correcao: 'Mantenha a mesma dobra leve e mova só o quadril, para trás e para a frente.',
      },
      {
        erro: 'Jogar o tronco para trás no fim da subida.',
        correcao: 'Termine reto, com os glúteos apertados e o abdômen firme.',
      },
    ],
    dica: 'O quadril vai e volta, os braços só seguram.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'cadeira-flexora': {
    id: 'cadeira-flexora',
    nome: 'Flexão de joelhos na cadeira flexora',
    nomeCurto: 'Cadeira flexora',
    outrosNomes: ['Flexora sentada', 'Leg curl sentado', 'Seated leg curl'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(90),
    equipamentos: ['cadeira-flexora'],
    musculos: {
      primarios: ['posterior-coxa'],
      secundarios: ['panturrilha'],
    },
    ajuste: [
      EIXO_NO_JOELHO,
      'Deixe o rolo atrás dos tornozelos, logo acima dos calcanhares.',
      'Baixe a almofada até ela firmar as coxas, logo acima dos joelhos, sem apertar o osso.',
      `${PINO} Comece leve.`,
    ],
    passos: [
      'Sente-se com as costas e o quadril no encosto e segure as alças.',
      'Comece com as pernas quase esticadas.',
      'Dobre os joelhos e leve os calcanhares para baixo do assento.',
      'Segure um segundo, apertando a parte de trás das coxas.',
      'Volte em 2 a 3 segundos até quase esticar as pernas, sem deixar as placas baterem.',
      'No fim da série, espere as placas apoiarem e só então levante a almofada das coxas.',
    ],
    respiracao: 'Solte o ar enquanto dobra os joelhos. Inspire na volta.',
    erros: [
      {
        erro: 'Deixar as coxas subirem do assento.',
        correcao: 'Baixe mais a almofada. Se elas ainda subirem, tire peso.',
      },
      {
        erro: 'Soltar o peso na volta.',
        correcao: 'Conte 2 a 3 segundos até quase esticar as pernas.',
      },
      {
        erro: 'Deixar os joelhos fora da linha do eixo.',
        correcao: 'Mude o encosto até os joelhos ficarem na linha do eixo. Fora dela, eles são forçados.',
      },
    ],
    dica: 'Calcanhares para baixo do assento, volta lenta.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'flexao-pernas-halter': {
    id: 'flexao-pernas-halter',
    nome: 'Flexão de pernas deitado com halter',
    nomeCurto: 'Flexora com halter',
    outrosNomes: ['Flexão de joelhos com halter', 'Flexora no banco com halter'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(90),
    equipamentos: ['banco-ajustavel', 'halteres'],
    musculos: {
      primarios: ['posterior-coxa'],
      secundarios: ['panturrilha'],
    },
    ajuste: [
      'Deixe o encosto na posição plana e empurre com a mão, para ver se ele travou.',
      'Escolha um halter leve, de pontas largas e firmes, que não escorregue dos pés. Use tênis.',
      'Se puder, peça a alguém para encaixar o halter entre os seus pés.',
      'Sozinho, deite-se com o quadril na ponta do banco, prenda com os pés o halter em pé no chão e deslize para a frente.',
    ],
    passos: [
      'Deite-se de bruços, com os joelhos logo para fora do banco, e segure o banco com as mãos.',
      'Prenda o cabo do halter entre os pés, com a ponta de cima apoiada nas solas.',
      'Pressione o quadril contra o banco e firme o abdômen.',
      'Dobre os joelhos e pare um pouco antes de as canelas ficarem na vertical.',
      'Desça em 3 segundos até quase esticar as pernas.',
      'No fim da série, deslize para trás até o halter tocar o chão e só então abra os pés.',
    ],
    respiracao: 'Solte o ar enquanto dobra os joelhos. Inspire na descida.',
    erros: [
      {
        erro: 'Levantar o quadril do banco.',
        correcao: 'Aperte os glúteos e pressione o quadril contra o banco. Se ele subir, tire peso.',
      },
      {
        erro: 'Afrouxar os pés e deixar o halter escorregar.',
        correcao: 'Aperte um pé contra o outro até o fim da série. Se o halter escorregar, pare.',
      },
      {
        erro: 'Descer rápido.',
        correcao: 'Conte 3 segundos em cada descida. Ela também fortalece o músculo.',
      },
    ],
    dica: 'Pés apertados, quadril no banco, descida lenta.',
    comoAnotarCarga: 'O peso do halter. É um só para os dois pés.',
  },

  'flexao-perna-polia': {
    id: 'flexao-perna-polia',
    nome: 'Flexão de perna em pé na polia',
    nomeCurto: 'Flexora na polia',
    outrosNomes: ['Flexora em pé no cabo', 'Flexão de joelho com tornozeleira'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: true,
    medida: 'reps',
    descanso: descansoIsolado(60),
    equipamentos: ['polia-ajustavel', 'tornozeleira'],
    musculos: {
      primarios: ['posterior-coxa'],
      secundarios: ['panturrilha'],
    },
    ajuste: [
      POLIA_EMBAIXO,
      'Enrole a tornozeleira logo acima do osso do tornozelo, com a argola virada para a polia, e prenda o gancho nela.',
      PLACA_LEVE,
      'Fique de frente para a coluna e dê um passo para trás, até o cabo ficar esticado.',
    ],
    passos: [
      'Segure na coluna do aparelho e fique em pé na outra perna, com o joelho um pouco dobrado.',
      'Firme o abdômen e deixe os dois joelhos lado a lado.',
      'Dobre o joelho e leve o calcanhar na direção do glúteo.',
      'Segure um segundo, com a coxa parada.',
      'Desça em 2 a 3 segundos até quase esticar a perna.',
      'Faça todas as repetições e passe a tornozeleira para a outra perna.',
    ],
    respiracao: 'Solte o ar enquanto dobra o joelho. Inspire enquanto a perna desce.',
    erros: [
      {
        erro: 'Levar a coxa para a frente ou para trás.',
        correcao: 'Mantenha os joelhos lado a lado. Só a canela se move.',
      },
      {
        erro: 'Arquear a lombar para subir mais.',
        correcao: 'Firme o abdômen e aperte os glúteos. Se ainda arquear, tire peso.',
      },
      {
        erro: 'Balançar a perna para dar impulso.',
        correcao: 'Suba com controle e segure um segundo no alto.',
      },
    ],
    dica: 'Joelhos lado a lado, calcanhar para o glúteo.',
    comoAnotarCarga: `${CARGA_PLACAS} As repetições são de cada perna.`,
  },

  /* ---------------- panturrilhas ---------------- */

  'panturrilha-maquina-em-pe': {
    id: 'panturrilha-maquina-em-pe',
    nome: 'Panturrilha em pé na máquina',
    nomeCurto: 'Panturrilha máquina',
    outrosNomes: ['Gêmeos na máquina', 'Máquina de panturrilha em pé'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['panturrilha-em-pe'],
    musculos: {
      primarios: ['panturrilha'],
      secundarios: ['soleo'],
    },
    ajuste: [
      'Deixe as almofadas um pouco abaixo dos ombros. Você entra com os joelhos dobrados e ergue o peso ao esticar as pernas.',
      'Coloque o pino na placa escolhida. Se a máquina usa anilhas, deixe os dois lados iguais.',
      'Apoie só a parte da frente dos pés no degrau, na largura do quadril. Os calcanhares ficam para fora.',
    ],
    passos: [
      'Encaixe os ombros embaixo das almofadas e estique as pernas, com as costas retas.',
      'Firme o abdômen e deixe os joelhos esticados, sem forçar para trás.',
      'Desça os calcanhares em 2 a 3 segundos até sentir a panturrilha alongar. Pare um segundo embaixo.',
      'Suba o mais alto que conseguir, com a força na base do dedão.',
      'Segure um segundo no alto e repita.',
      'No fim da série, dobre os joelhos para devolver o peso antes de sair do degrau.',
    ],
    respiracao: 'Solte o ar enquanto sobe. Inspire enquanto desce.',
    erros: [
      {
        erro: 'Quicar embaixo e subir no embalo.',
        correcao: 'Pare um segundo com o calcanhar baixo antes de cada subida.',
      },
      {
        erro: 'Dobrar os joelhos para ajudar.',
        correcao: 'Mantenha as pernas esticadas. Só o tornozelo se move.',
      },
      {
        erro: 'Virar os pés e subir em cima do dedinho.',
        correcao: 'Deixe a força na base do dedão e do segundo dedo.',
      },
    ],
    dica: 'Desça tudo, pare, suba tudo.',
    comoAnotarCarga: 'O número da placa onde está o pino. Se a máquina usa anilhas, some todas. Use sempre o mesmo aparelho.',
  },

  'panturrilha-sentado': {
    id: 'panturrilha-sentado',
    nome: 'Panturrilha sentado na máquina',
    nomeCurto: 'Panturrilha sentado',
    outrosNomes: ['Banco solear', 'Gêmeos sentado', 'Máquina de panturrilha sentado'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['panturrilha-sentado', 'anilhas'],
    musculos: {
      primarios: ['soleo'],
      secundarios: ['panturrilha'],
    },
    ajuste: [
      'Apoie só a parte da frente dos pés, com os joelhos a uns 90 graus e os calcanhares para fora.',
      'Regule a almofada até ela firmar as coxas, logo acima dos joelhos.',
      'Coloque as anilhas com a trava fechada. Se a máquina usa placas, empurre o pino até o fim.',
    ],
    passos: [
      'Sente-se com o tronco reto e as mãos apoiadas na almofada das coxas.',
      'Suba os calcanhares para erguer o peso e abra a trava.',
      'Desça os calcanhares em 2 a 3 segundos até sentir alongar perto do tornozelo.',
      'Pare um segundo embaixo.',
      'Suba o mais alto que conseguir e segure um segundo.',
      'No fim da série, suba os calcanhares e feche a trava antes de tirar os pés.',
    ],
    respiracao: 'Solte o ar enquanto sobe. Inspire enquanto desce.',
    erros: [
      {
        erro: 'Quicar embaixo e subir no embalo.',
        correcao: 'Pare um segundo com o calcanhar baixo antes de cada subida.',
      },
      {
        erro: 'Puxar a almofada com as mãos.',
        correcao: 'Deixe as mãos só apoiadas. A força vem do tornozelo.',
      },
      {
        erro: 'Subir só até a metade.',
        correcao: 'Tire peso até conseguir ficar na ponta dos pés.',
      },
    ],
    dica: 'Pausa embaixo, pausa no alto.',
    comoAnotarCarga: 'Some as anilhas. Se a máquina usa placas, anote o número da placa onde está o pino.',
  },

  'panturrilha-leg-press': {
    id: 'panturrilha-leg-press',
    nome: 'Panturrilha no leg press',
    nomeCurto: 'Panturrilha leg press',
    outrosNomes: ['Gêmeos no leg press', 'Panturrilha no leg 45'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['leg-press', 'anilhas'],
    musculos: {
      primarios: ['panturrilha'],
      secundarios: ['soleo'],
    },
    ajuste: [
      'Com as travas fechadas, coloque o mesmo peso dos dois lados. Use bem menos do que no leg press.',
      'Regule o encosto para as costas e o quadril ficarem apoiados com as pernas quase esticadas.',
      'Se o aparelho permitir, faça a série com as travas fechadas. Elas seguram o carrinho, a parte que desliza, se o pé escorregar.',
    ],
    passos: [
      'Apoie os pés inteiros na plataforma, na largura do quadril, e empurre até quase esticar os joelhos.',
      'Desça um pé de cada vez até só a parte da frente ficar na borda de baixo, com os calcanhares para fora.',
      'Deixe as pontas dos pés virem na sua direção em 2 a 3 segundos, até sentir a panturrilha alongar.',
      'Empurre a plataforma com a parte da frente dos pés, o mais longe que conseguir.',
      'Segure um segundo e repita, sem dobrar os joelhos.',
      'No fim da série, apoie os pés inteiros de novo, confira se as travas estão fechadas e desça o carrinho até elas.',
    ],
    respiracao: 'Solte o ar enquanto empurra. Inspire na volta.',
    erros: [
      {
        erro: 'Esticar os joelhos até travar.',
        correcao: 'Deixe uma dobra bem pequena e parada. O peso fica no músculo, não na articulação.',
      },
      {
        erro: 'Dobrar os joelhos e empurrar com as coxas.',
        correcao: 'Só o tornozelo se move. Se não conseguir, tire peso.',
      },
      {
        erro: 'Apoiar só os dedos na borda.',
        correcao: 'Apoie até a parte mais larga do pé, para ele não escorregar.',
      },
    ],
    dica: 'Joelhos parados, só o tornozelo se move.',
    comoAnotarCarga: CARGA_CARRINHO,
  },

  'panturrilha-unilateral': {
    id: 'panturrilha-unilateral',
    nome: 'Panturrilha unilateral no degrau com halter',
    nomeCurto: 'Panturrilha unilateral',
    outrosNomes: ['Panturrilha com uma perna', 'Gêmeos unilateral'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: true,
    medida: 'reps',
    descanso: descansoIsolado(60),
    equipamentos: ['degrau', 'halteres'],
    musculos: {
      primarios: ['panturrilha'],
      secundarios: ['soleo'],
    },
    ajuste: [
      'Use um degrau firme, de 10 a 15 cm de altura. O calcanhar precisa descer sem tocar no chão.',
      'Coloque o degrau perto de uma parede ou coluna, para apoiar a mão livre.',
      'Segure o halter do mesmo lado da perna que trabalha. Faça a primeira série sem ele, para achar o equilíbrio.',
    ],
    passos: [
      'Apoie a parte da frente de um pé no degrau, com o calcanhar para fora, e tire o outro pé do chão.',
      'Deixe o corpo reto e o joelho esticado, sem forçar para trás.',
      'Desça o calcanhar em 2 a 3 segundos até sentir a panturrilha alongar. Pare um segundo embaixo.',
      'Suba o mais alto que conseguir, com a força na base do dedão.',
      'Segure um segundo no alto e repita.',
      'Faça todas as repetições. Depois troque a perna e a mão do halter.',
    ],
    respiracao: 'Solte o ar enquanto sobe. Inspire enquanto desce.',
    erros: [
      {
        erro: 'Puxar o corpo com a mão de apoio.',
        correcao: 'Encoste só a ponta dos dedos. A mão serve para o equilíbrio.',
      },
      {
        erro: 'Dobrar o joelho para ajudar.',
        correcao: 'Mantenha a perna esticada. Só o tornozelo se move.',
      },
      {
        erro: 'Virar o pé e subir em cima do dedinho.',
        correcao: 'Deixe a força na base do dedão e do segundo dedo.',
      },
    ],
    dica: 'Desça até alongar, suba até o alto, sem pressa.',
    comoAnotarCarga: 'O peso do halter. Sem halter, anote 0. As repetições são de cada perna.',
  },

  'panturrilha-polia': {
    id: 'panturrilha-polia',
    nome: 'Panturrilha em pé na polia baixa',
    nomeCurto: 'Panturrilha polia',
    outrosNomes: ['Panturrilha no cabo', 'Gêmeos na polia'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['polia-ajustavel', 'barra-curta', 'degrau'],
    musculos: {
      primarios: ['panturrilha'],
      secundarios: ['soleo', 'antebraco'],
    },
    ajuste: [
      POLIA_EMBAIXO,
      'Prenda no cabo a barra curta, a que tem uma argola no meio, e confira se o gancho fechou.',
      'Coloque um degrau firme, de 10 a 15 cm de altura, bem perto da coluna. O cabo deve subir quase na vertical.',
      PINO,
    ],
    passos: [
      'Dobre os joelhos, segure a barra com as palmas viradas para você e levante-se com as costas retas.',
      'Suba no degrau e apoie só a parte da frente dos pés. Os calcanhares ficam para fora.',
      'Deixe os joelhos e os braços esticados, com a barra na frente das coxas.',
      'Desça os calcanhares em 2 a 3 segundos até sentir a panturrilha alongar. Pare um segundo embaixo.',
      'Suba o mais alto que conseguir e segure um segundo.',
      'No fim da série, desça do degrau e dobre os joelhos para devolver a barra.',
    ],
    respiracao: 'Solte o ar enquanto sobe. Inspire enquanto desce.',
    erros: [
      {
        erro: 'Puxar a barra com os braços ou os ombros.',
        correcao: 'Deixe os braços esticados. A barra sobe junto com o corpo.',
      },
      {
        erro: 'Deixar o cabo puxar o tronco para a frente.',
        correcao: 'Coloque o degrau mais perto da coluna e estufe o peito.',
      },
      {
        erro: 'Subir e descer pouco.',
        correcao: 'Desça até alongar e suba até a ponta dos pés. Se não alcançar, tire peso.',
      },
    ],
    dica: 'Braços parados, o corpo inteiro sobe.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  /* ---------------- abdômen ---------------- */

  'abdominal-maquina': {
    id: 'abdominal-maquina',
    nome: 'Abdominal sentado na máquina',
    nomeCurto: 'Abdominal máquina',
    outrosNomes: ['Cadeira abdominal', 'Máquina de abdômen', 'Abdominal crunch'],
    tipoCarga: 'maquina',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['abdominal-maquina'],
    musculos: {
      primarios: ['abdomen'],
      secundarios: ['obliquos'],
    },
    ajuste: [
      'Regule o assento até o eixo, o ponto em que a máquina gira, ficar na altura das últimas costelas.',
      'Encoste as costas e prenda os pés no apoio, sem fazer força com eles.',
      'Deixe as pegadas ao lado da cabeça ou a almofada no alto do peito, conforme o modelo.',
      PLACA_LEVE,
    ],
    passos: [
      'Sente-se com o quadril no fundo do assento e as costas no encosto.',
      'Firme o abdômen antes de mexer o tronco.',
      'Enrole a coluna para a frente, aproximando as costelas do quadril.',
      'Solte todo o ar e aperte o abdômen por um segundo.',
      'Volte em 2 a 3 segundos, sem arquear a lombar nem deixar as placas baterem.',
    ],
    respiracao: 'Solte todo o ar enquanto enrola o tronco. Inspire na volta.',
    erros: [
      {
        erro: 'Puxar com os braços.',
        correcao: 'Deixe as mãos só encostadas e comece o movimento pelo abdômen.',
      },
      {
        erro: 'Dobrar no quadril em vez de enrolar a coluna.',
        correcao: 'Deixe o quadril parado e pense em levar as costelas até ele.',
      },
      {
        erro: 'Usar peso demais e dar trancos.',
        correcao: 'Tire peso até conseguir segurar um segundo no fim.',
      },
    ],
    dica: 'Costelas na direção do quadril, soltando o ar.',
    comoAnotarCarga: CARGA_PLACAS,
  },

  'abdominal-halter': {
    id: 'abdominal-halter',
    nome: 'Abdominal curto com halter no peito',
    nomeCurto: 'Abdominal com halter',
    outrosNomes: ['Abdominal supra com peso', 'Abdominal no chão com carga'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: false,
    medida: 'reps',
    descanso: descansoIsolado(75),
    equipamentos: ['colchonete', 'halteres'],
    musculos: {
      primarios: ['abdomen'],
      secundarios: ['obliquos'],
    },
    ajuste: [
      'Abra o colchonete em um piso plano, longe de onde as pessoas passam com pesos.',
      'Escolha um halter leve. Ele fica apoiado no alto do peito, nunca no pescoço.',
      'Deixe os joelhos dobrados e os pés inteiros no chão, na largura do quadril.',
    ],
    passos: [
      'Deite-se de costas, apoie o halter no alto do peito e segure com as duas mãos.',
      'Firme o abdômen e encoste a lombar no colchonete.',
      'Suba a cabeça e os ombros, enrolando a coluna, até as escápulas saírem do chão.',
      'Segure um segundo, com a lombar ainda encostada.',
      'Desça em 2 a 3 segundos, sem largar a cabeça no chão.',
    ],
    respiracao: 'Solte todo o ar enquanto sobe. Inspire enquanto desce.',
    erros: [
      {
        erro: 'Forçar o queixo contra o peito.',
        correcao: 'Deixe o espaço de um punho entre o queixo e o halter.',
      },
      {
        erro: 'Subir o tronco inteiro até sentar.',
        correcao: 'Pare quando as escápulas saírem do chão. Dali para cima, quem trabalha é o quadril.',
      },
      {
        erro: 'Dar impulso com os braços ou com o halter.',
        correcao: 'Mantenha o halter parado no peito e suba com controle.',
      },
    ],
    dica: 'Costelas na direção do quadril, lombar no chão.',
    comoAnotarCarga: 'O peso do halter. Sem halter, anote 0.',
  },

  'dead-bug-halter': {
    id: 'dead-bug-halter',
    nome: 'Inseto morto com halter',
    nomeCurto: 'Inseto morto',
    outrosNomes: ['Dead bug', 'Dead bug com halter'],
    tipoCarga: 'halter',
    pesado: false,
    unilateral: true,
    medida: 'reps',
    descanso: descansoIsolado(60),
    equipamentos: ['colchonete', 'halteres'],
    musculos: {
      primarios: ['abdomen'],
      secundarios: ['obliquos'],
    },
    ajuste: [
      'Abra o colchonete em um piso plano, com espaço para esticar as pernas.',
      'Escolha um halter leve. O difícil é mover as pernas sem mexer as costas.',
      'Confira se as pontas do halter estão firmes. Ele fica em cima do seu peito.',
    ],
    passos: [
      'Deite-se de costas e segure o halter em cima do peito, com as duas mãos e os braços esticados.',
      'Levante as pernas, com o quadril e os joelhos a uns 90 graus.',
      'Firme o abdômen e encoste a lombar no colchonete.',
      'Estique uma perna em 2 a 3 segundos, até o calcanhar ficar perto do chão, sem encostar.',
      'Volte devagar e estique a outra perna, com o halter sempre parado.',
    ],
    respiracao: 'Solte o ar enquanto estica a perna. Inspire enquanto ela volta.',
    erros: [
      {
        erro: 'Deixar a lombar sair do chão quando a perna desce.',
        correcao: 'Estique a perna mais para o alto, até onde a lombar continua encostada.',
      },
      {
        erro: 'Mover as pernas rápido.',
        correcao: 'Conte 2 a 3 segundos para esticar cada perna.',
      },
      {
        erro: 'Prender a respiração.',
        correcao: 'Solte o ar toda vez que esticar uma perna.',
      },
    ],
    dica: 'Lombar no chão, halter parado, uma perna de cada vez.',
    comoAnotarCarga: 'O peso do halter. É um só para as duas mãos. As repetições são de cada perna.',
  },

  pallof: {
    id: 'pallof',
    nome: 'Pallof em pé na polia',
    nomeCurto: 'Pallof',
    outrosNomes: ['Pallof press', 'Antirrotação na polia'],
    tipoCarga: 'polia',
    pesado: false,
    unilateral: true,
    medida: 'reps',
    descanso: descansoIsolado(60),
    equipamentos: ['polia-ajustavel'],
    musculos: {
      primarios: ['obliquos', 'abdomen'],
      secundarios: ['gluteo-medio'],
    },
    ajuste: [
      'Regule a polia na altura do peito e confira se o pino encaixou no furo.',
      PRENDER_PUXADOR,
      'Comece com uma placa leve. O trabalho é não deixar o corpo girar.',
      'Fique de lado para a coluna, a um ou dois passos de distância, até o cabo ficar esticado.',
    ],
    passos: [
      'Segure o puxador com as duas mãos, encostado no meio do peito.',
      'Deixe os pés na largura dos ombros e os joelhos um pouco dobrados. Firme o abdômen e aperte os glúteos.',
      'Estique os braços à frente em 2 segundos, sem deixar o tronco virar para a coluna.',
      'Segure 2 segundos com os braços esticados.',
      'Traga as mãos de volta ao peito em 2 segundos.',
      'Faça todas as repetições, vire-se e repita do outro lado.',
    ],
    respiracao: 'Solte o ar enquanto estica os braços. Inspire enquanto as mãos voltam.',
    erros: [
      {
        erro: 'Deixar o tronco girar para o lado da polia.',
        correcao: 'Mantenha o quadril e os ombros virados para a frente. Se não der, tire peso.',
      },
      {
        erro: 'Empurrar as mãos para o lado.',
        correcao: 'Leve as mãos em linha reta, na frente do meio do peito.',
      },
      {
        erro: 'Encolher os ombros e prender a respiração.',
        correcao: 'Abaixe os ombros e solte o ar enquanto estica os braços.',
      },
    ],
    dica: 'O cabo puxa para o lado e você não deixa.',
    comoAnotarCarga: `${CARGA_PLACAS} As repetições são de cada lado.`,
  },
} satisfies { [K in ExercicioAlternativoId]?: Exercicio & { id: K } };
