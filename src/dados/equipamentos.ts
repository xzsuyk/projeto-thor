import type { Equipamento, EquipamentoId } from '../dominio/tipos.ts';

const PINO = 'Coloque o pino na placa escolhida e empurre até o fim.';
const PINO_OU_ANILHAS = 'Coloque o pino na placa escolhida. Se a máquina usa anilhas, deixe os dois lados iguais.';
const CABO_GASTO = 'Se o cabo estiver desfiado, não use e avise um professor.';
const PLACAS_BATENDO = 'Volte devagar, sem deixar as placas baterem.';

/** Guia de cada equipamento, para quem ainda não conhece os nomes. O app não sabe quais existem na unidade. */
export const EQUIPAMENTOS: Record<EquipamentoId, Equipamento> = {
  /* ---------------- pesos livres, bancos e apoios ---------------- */

  'barra-reta': {
    id: 'barra-reta',
    nome: 'Barra reta longa',
    outrosNomes: ['Barra olímpica', 'Barra longa', 'Barra livre', 'Barra de supino'],
    categoria: 'peso-livre',
    paraQueServe:
      'Levantar peso com as duas mãos. É a barra do supino, do agachamento, do levantamento terra, do stiff, da remada curvada e do encolhimento.',
    comoReconhecer: [
      'Barra de ferro reta, a mais comprida do salão. Costuma ter de 1,80 a 2,20 m.',
      'As pontas recebem as anilhas. Na olímpica, elas são mais grossas que o meio e giram.',
      'A parte das mãos é áspera, com riscos cruzados, para não escorregar.',
      'Costuma ficar no banco de supino, no suporte de agachamento ou em pé, em um suporte de barras.',
    ],
    comoAjustar: [
      'Encoste as anilhas no batente, o anel grosso que separa a ponta do meio. A mais pesada entra primeiro.',
      'Coloque o mesmo peso dos dois lados.',
      'Feche cada ponta com uma presilha, a trava que segura as anilhas.',
      'Some o peso da barra vazia. A olímpica costuma ter 20 kg e outras são mais leves. Pergunte a um professor.',
    ],
    cuidados: [
      'Tire as anilhas um pouco de cada lado. Com um lado cheio e o outro vazio, a barra vira.',
      'Ao andar com a barra, olhe as duas pontas para não acertar ninguém.',
      'Ao devolver, só solte depois de sentir que ela encaixou nos dois ganchos.',
    ],
  },

  'barra-curta': {
    id: 'barra-curta',
    nome: 'Barra curta',
    outrosNomes: ['Barra de rosca', 'Barra de bíceps', 'Barra de peso fixo', 'Barra montada'],
    categoria: 'peso-livre',
    paraQueServe: 'Exercícios de braço, como a rosca direta. Presa à polia, também serve para tríceps, costas e trapézio.',
    comoReconhecer: [
      'Barra reta de cerca de 1,20 m, pouco mais da metade da barra longa.',
      'Um tipo tem os pesos presos nas pontas e fica em um suporte, em ordem de peso. O outro recebe anilhas.',
      'A barra W é da mesma família, mas ondulada. Serve para os mesmos exercícios e alivia os punhos.',
      'A da polia é menor e tem uma argola no meio, para prender no gancho do cabo.',
    ],
    comoAjustar: [
      'Na de peso fixo, basta escolher o número gravado.',
      'Na de montar, coloque o mesmo peso dos dois lados e feche com presilhas.',
      'Na de montar, some também o peso da barra vazia, que costuma ficar entre 5 e 10 kg. Pergunte a um professor.',
      'Na da polia, prenda a argola no gancho do cabo e confira se ele fechou.',
    ],
    cuidados: [
      'Tire do suporte com as duas mãos e o corpo perto dela.',
      'Confira se as presilhas estão firmes antes de cada série.',
      'Não use no supino nem no agachamento. Ela não alcança os dois ganchos do suporte.',
    ],
  },

  anilhas: {
    id: 'anilhas',
    nome: 'Anilhas',
    outrosNomes: ['Discos', 'Pesos da barra'],
    categoria: 'peso-livre',
    paraQueServe:
      'Dar peso à barra e a aparelhos como o leg press e o hack. Também servem de carga extra na prancha e na barra fixa.',
    comoReconhecer: [
      'Discos com um furo no meio, de ferro ou cobertos de borracha.',
      'O peso vem gravado em cada uma. Costuma ir de 1 a 25 kg.',
      'Em geral, quanto mais pesada, maior o disco. As grandes têm cerca de 45 cm de diâmetro.',
      'Ficam em suportes com pinos, perto das barras e do leg press.',
    ],
    comoAjustar: [
      'Veja se o furo serve na barra. Existe furo largo, de 5 cm, e furo estreito, de uns 3 cm.',
      'Coloque a mais pesada primeiro, encostada no batente, e as leves por fora.',
      'Deixe os dois lados iguais e feche com presilhas.',
      'Ache a menor anilha da academia. É ela que define a menor subida de carga na barra.',
    ],
    cuidados: [
      'Segure as grandes com as duas mãos e dobre os joelhos para pegar do chão.',
      'Cuidado com os dedos entre uma anilha e outra.',
      'Devolva cada uma ao suporte. Anilha no chão faz alguém tropeçar.',
    ],
  },

  halteres: {
    id: 'halteres',
    nome: 'Halteres',
    outrosNomes: ['Pesos de mão', 'Pesinhos', 'Halteres sextavados'],
    categoria: 'peso-livre',
    paraQueServe: 'Treinar cada braço com um peso separado. Servem para peito, costas, ombros, braços e pernas.',
    comoReconhecer: [
      'Peso curto, para uma mão só, com um cabo no meio e uma carga em cada ponta.',
      'As pontas são redondas ou sextavadas, de ferro ou de borracha, com o peso gravado.',
      'Ficam em pares, em um suporte comprido com fileiras, quase sempre perto do espelho.',
    ],
    comoAjustar: [
      'Pegue dois com o mesmo número.',
      'Segure pelo meio do cabo, com o polegar fechado.',
      'Veja de quanto em quanto o peso sobe. É comum ir de 1 em 1 kg nos leves e de 2 em 2 kg nos outros.',
      'Se forem de montar, confira o aperto das presilhas nas duas pontas.',
    ],
    cuidados: [
      'Pegue e devolva com os joelhos dobrados e as costas retas.',
      'Dê dois passos para trás antes de começar, para liberar o suporte.',
      'Não solte do alto. O halter pode quicar e acertar um pé.',
      'Devolva cada um ao lugar do mesmo número.',
    ],
  },

  'banco-supino': {
    id: 'banco-supino',
    nome: 'Banco de supino reto',
    outrosNomes: ['Supino reto', 'Supino livre', 'Banco olímpico'],
    categoria: 'banco',
    paraQueServe: 'Fazer supino com a barra longa. Trabalha o peito, a frente dos ombros e o tríceps.',
    comoReconhecer: [
      'Banco plano e estreito, preso a duas colunas de ferro.',
      'As colunas ficam na ponta onde vai a cabeça e têm ganchos que seguram a barra.',
      'Quase sempre já tem uma barra longa apoiada.',
      'O encosto não muda de posição. Se ele for inclinado, é o banco de supino inclinado.',
    ],
    comoAjustar: [
      'Escolha o gancho que deixa a barra na altura dos seus punhos, com os braços esticados para cima.',
      'Se houver travas de segurança, deixe as duas um pouco abaixo do peito estufado.',
      'Deite-se com os olhos embaixo da barra.',
    ],
    cuidados: [
      'Sem travas de segurança, só faça séries pesadas com alguém atrás da barra.',
      'Feche o polegar em volta da barra. Com ele solto, a barra pode rolar da mão.',
      'Confira se a barra encaixou nos dois ganchos antes de soltar.',
      'Tire as anilhas um pouco de cada lado, para a barra não virar.',
    ],
  },

  'banco-ajustavel': {
    id: 'banco-ajustavel',
    nome: 'Banco ajustável',
    outrosNomes: ['Banco regulável', 'Banco inclinado', 'Banco para halteres'],
    categoria: 'banco',
    paraQueServe: 'Fazer exercícios com halteres deitado, inclinado ou sentado. No búlgaro, serve de apoio para o pé de trás.',
    comoReconhecer: [
      'Banco solto, sem colunas nem ganchos para barra.',
      'O encosto é separado do assento e muda de posição.',
      'Atrás ou embaixo há uma escada de encaixes ou um pino que trava o encosto.',
      'Muitos têm rodinhas em uma das pontas. Costuma ficar perto dos halteres.',
    ],
    comoAjustar: [
      'Segure o encosto com uma mão, solte o pino ou o encaixe, mude a posição e trave de novo.',
      'Use plano para deitar, 30 graus para o supino inclinado e quase em pé para o desenvolvimento.',
      'Se o assento também inclina, levante um ponto quando o encosto estiver inclinado.',
    ],
    cuidados: [
      'Empurre o encosto com a mão antes de usar, para ver se travou.',
      'Nunca mude o encosto com alguém no banco.',
      'Tire os dedos do encaixe antes de baixar o encosto.',
    ],
  },

  'suporte-agachamento': {
    id: 'suporte-agachamento',
    nome: 'Suporte de agachamento',
    outrosNomes: ['Gaiola', 'Rack', 'Power rack', 'Cavalete de agachamento'],
    categoria: 'peso-livre',
    paraQueServe: 'Segurar a barra perto da altura dos ombros para você entrar embaixo, agachar e devolver com segurança.',
    comoReconhecer: [
      'Duas ou quatro colunas altas, com furos de cima a baixo.',
      'Dois ganchos seguram a barra na altura do peito.',
      'Nas laterais há duas barras horizontais mais baixas, as travas de segurança.',
      'A barra é solta. Se ela corre presa em trilhos, o aparelho é o Smith.',
    ],
    comoAjustar: [
      'Ponha os dois ganchos na mesma altura, com a barra na linha das axilas ou um pouco acima.',
      'Deixe as travas de segurança um pouco abaixo do ponto mais baixo da barra no agachamento.',
      'Teste as duas alturas com a barra vazia.',
      'Centralize a barra antes de colocar as anilhas.',
    ],
    cuidados: [
      'Não agache com peso sem as travas de segurança no lugar.',
      'Se não conseguir subir, desça até a barra apoiar nas travas e saia por baixo.',
      'Para devolver, ande para a frente até a barra tocar as colunas e só então dobre os joelhos.',
      'Tire as anilhas um pouco de cada lado, para a barra não virar.',
    ],
  },

  degrau: {
    id: 'degrau',
    nome: 'Degrau',
    outrosNomes: ['Step', 'Plataforma', 'Bloco de panturrilha'],
    categoria: 'acessorio',
    paraQueServe: 'Deixar o calcanhar descer mais que a ponta do pé no treino de panturrilha.',
    comoReconhecer: [
      'Plataforma baixa, de 10 a 20 cm de altura, de plástico, madeira ou ferro.',
      'O step de ginástica é comprido, tem o topo de borracha e pés de encaixar que mudam a altura.',
      'Costuma ficar perto dos colchonetes ou na sala de ginástica.',
    ],
    comoAjustar: [
      'Monte com 10 a 15 cm de altura.',
      'Use a mesma quantidade de pés de encaixe nos dois lados.',
      'Coloque em piso plano, de frente para uma parede ou coluna.',
    ],
    cuidados: [
      'Suba primeiro sem peso e confira se ele não balança nem escorrega.',
      'Não suba com a sola do tênis molhada.',
      'Desça um pé de cada vez quando estiver com halteres.',
    ],
  },

  colchonete: {
    id: 'colchonete',
    nome: 'Colchonete',
    outrosNomes: ['Tapete de ginástica', 'Tapete de ioga', 'Tatame'],
    categoria: 'acessorio',
    paraQueServe: 'Proteger cotovelos, joelhos e costas nos exercícios de chão, como a prancha.',
    comoReconhecer: [
      'Retângulo de espuma com capa lisa, de cerca de 1 m de comprimento e poucos centímetros de altura.',
      'Os de enrolar, finos e compridos, também servem.',
      'Fica empilhado ou pendurado na área de alongamento.',
    ],
    comoAjustar: [
      'Na prancha, apoie nele os antebraços e deixe as pontas dos pés no piso.',
      'No abdominal na polia, dobre ao meio e ajoelhe-se em cima.',
      'Abra em piso plano e seco.',
    ],
    cuidados: [
      'Limpe antes e depois de usar.',
      'Fique longe de onde as pessoas passam com pesos.',
      'Se ele escorregar no piso, troque por outro.',
    ],
  },

  'barra-fixa': {
    id: 'barra-fixa',
    nome: 'Barra fixa',
    outrosNomes: ['Barra alta', 'Barra de calistenia', 'Barra de puxada'],
    categoria: 'peso-livre',
    paraQueServe: 'Puxar o peso do próprio corpo para cima. Trabalha as costas e os braços.',
    comoReconhecer: [
      'Barra horizontal presa no alto, em geral a mais de 2 m do chão. Ela não se mexe.',
      'Pode estar na parede, no topo do suporte de agachamento ou em uma torre com barras paralelas.',
      'Não tem cabo, placas nem assento.',
    ],
    comoAjustar: [
      'Ela não tem regulagem. O que muda é a distância entre as mãos.',
      'Se ela for alta, suba em um banco firme para alcançar.',
      'Para facilitar, prenda um elástico de treino na barra e apoie o joelho nele.',
      'Para dificultar, use um cinto com corrente e uma anilha leve.',
    ],
    cuidados: [
      'Puxe a barra com força antes de se pendurar, para ver se está firme.',
      'Seque as mãos. O suor faz escorregar.',
      'Não se solte do alto. Desça até esticar os braços e apoie os pés.',
    ],
  },

  'banco-romano': {
    id: 'banco-romano',
    nome: 'Banco romano',
    outrosNomes: ['Banco de extensão lombar', 'Hiperextensão', 'Cadeira romana', 'Back extension'],
    categoria: 'banco',
    paraQueServe: 'Descer e subir o tronco com as pernas presas. Trabalha a parte de trás da coxa, os glúteos e a lombar.',
    comoReconhecer: [
      'Estrutura baixa e inclinada, com uma almofada para a frente das coxas.',
      'Perto do chão há uma plataforma para os pés e um apoio que prende os tornozelos.',
      'Quem usa fica de bruços, com o tronco livre no ar.',
      'Não tem placas nem cabos.',
    ],
    comoAjustar: [
      'Deixe a borda de cima da almofada logo abaixo da dobra do quadril. O tronco precisa dobrar livre.',
      'Encoste a parte de trás dos tornozelos no apoio e deixe os pés inteiros na plataforma.',
      'Comece sem peso. Quando ficar fácil, segure uma anilha junto do peito.',
    ],
    cuidados: [
      'Entre e saia segurando nas alças.',
      'Suba só até o corpo ficar reto. Não jogue o tronco para trás.',
      'Se você tem dor na lombar, converse com um profissional antes de usar.',
    ],
  },

  /* ---------------- polias ---------------- */

  'puxador-alto': {
    id: 'puxador-alto',
    nome: 'Puxador alto',
    outrosNomes: ['Pulley', 'Pulley frente', 'Puxada alta', 'Lat pulldown'],
    categoria: 'polia',
    paraQueServe: 'Puxar uma barra do alto até o peito. Trabalha as costas e o bíceps, com a carga que você escolher.',
    comoReconhecer: [
      'Torre alta, com uma barra larga pendurada em um cabo no topo.',
      'A barra costuma ter as pontas dobradas para baixo.',
      'Embaixo há um assento e um rolo acolchoado que prende as coxas.',
      'Tem uma pilha de placas de ferro com um pino para escolher a carga.',
    ],
    comoAjustar: [
      'Abaixe o rolo até encostar nas coxas, com os pés inteiros no chão.',
      'Se o assento tiver regulagem, deixe os joelhos a uns 90 graus.',
      'Prenda a barra no gancho do cabo e confira se ele fechou.',
      PINO,
    ],
    cuidados: [
      'Segure a barra antes de se sentar. Para sair, levante-se junto com ela.',
      'Não solte a barra com peso. Ela sobe com força e as placas caem.',
      'Mantenha as mãos longe das placas e do cabo em movimento.',
      CABO_GASTO,
    ],
  },

  'remada-baixa': {
    id: 'remada-baixa',
    nome: 'Remada baixa',
    outrosNomes: ['Remada sentada', 'Polia baixa', 'Pulley baixo', 'Low row'],
    categoria: 'polia',
    paraQueServe: 'Puxar o cabo até a barriga, sentado. Trabalha o meio das costas e o bíceps.',
    comoReconhecer: [
      'Banco comprido e baixo, virado para uma pilha de placas.',
      'O cabo sai de uma roldana baixa, à frente do banco.',
      'Na frente há apoios para os pés.',
      'Na ponta do cabo costuma ficar o triângulo, uma pegada dupla em forma de V.',
    ],
    comoAjustar: [
      'Prenda o triângulo no gancho do cabo e confira se ele fechou.',
      PINO,
      'Ajuste o assento ou a distância até os joelhos ficarem um pouco dobrados, com os pés apoiados.',
      'Com os braços esticados, as placas devem ficar suspensas. Se encostarem, sente-se mais para trás.',
    ],
    cuidados: [
      'Dobre os joelhos para pegar e devolver a pegada. Não busque com as costas curvas.',
      'Acompanhe a volta até as placas encostarem. Não solte o cabo com peso.',
      CABO_GASTO,
    ],
  },

  'polia-ajustavel': {
    id: 'polia-ajustavel',
    nome: 'Polia ajustável',
    outrosNomes: ['Crossover', 'Cross', 'Polia dupla', 'Estação de cabos'],
    categoria: 'polia',
    paraQueServe:
      'Puxar ou empurrar um cabo na altura que você quiser. Serve para tríceps, abdômen, ombros, peito, braços e pernas.',
    comoReconhecer: [
      'Uma ou duas colunas altas. Quando são duas, uma barra liga as duas por cima.',
      'Em cada coluna, uma peça com roldana sobe e desce por uma fileira de furos.',
      'O cabo termina em um gancho, onde se prende corda, barra, puxador de mão ou tornozeleira.',
      'Cada coluna tem a sua pilha de placas com pino.',
    ],
    comoAjustar: [
      'Segure a peça da roldana, puxe o pino, leve até a altura certa e solte até encaixar no furo.',
      'Use no alto para tríceps e abdominal. Use embaixo para rosca e elevação lateral.',
      'Prenda o acessório no gancho e confira se ele fechou.',
      PINO,
      'O mesmo número pode pesar diferente em outro aparelho, por causa das roldanas. Compare sempre no mesmo.',
    ],
    cuidados: [
      'Segure a peça da roldana antes de puxar o pino. Solta, ela pode cair.',
      'Não passe entre as colunas quando alguém estiver treinando.',
      PLACAS_BATENDO,
      CABO_GASTO,
    ],
  },

  corda: {
    id: 'corda',
    nome: 'Corda para polia',
    outrosNomes: ['Corda de tríceps', 'Puxador de corda'],
    categoria: 'acessorio',
    paraQueServe:
      'Segurar o cabo da polia com uma ponta em cada mão. É usada em exercícios de tríceps, abdômen, ombros e glúteos.',
    comoReconhecer: [
      'Corda grossa e curta, com menos de 1 m, dobrada ao meio.',
      'No meio há um anel de ferro, por onde ela prende no cabo.',
      'Cada ponta tem um nó ou uma bola de borracha, para a mão não escapar.',
      'Fica pendurada com as outras pegadas, perto das polias.',
    ],
    comoAjustar: [
      'Prenda o anel no gancho do cabo e confira se ele fechou.',
      'Deixe as duas pontas com o mesmo comprimento.',
      'Segure perto das pontas, com as palmas viradas uma para a outra.',
    ],
    cuidados: [
      'Não use se ela estiver desfiada ou com a borracha da ponta solta.',
      'Volte devagar, para a corda não bater no rosto.',
      'Devolva ao suporte depois de usar.',
    ],
  },

  tornozeleira: {
    id: 'tornozeleira',
    nome: 'Tornozeleira para polia',
    outrosNomes: ['Tornozeleira de puxador', 'Caneleira de polia', 'Fita de tornozelo'],
    categoria: 'acessorio',
    paraQueServe:
      'Prender o cabo da polia ao tornozelo. Serve para treinar a parte de trás da coxa e os glúteos, uma perna de cada vez.',
    comoReconhecer: [
      'Faixa larga e macia, com fecho de velcro.',
      'Tem uma ou duas argolas de ferro, onde entra o gancho do cabo.',
      'É leve. A caneleira de peso parece com ela, mas é pesada e costuma não ter argola.',
      'Fica com as cordas e as barras das polias. Às vezes é preciso pedir na recepção.',
    ],
    comoAjustar: [
      'Enrole logo acima do osso do tornozelo, por cima da meia.',
      'Vire a argola para o lado da polia.',
      'Aperte até ela não girar, sem prender a circulação.',
      'Deixe a polia no ponto mais baixo e prenda o gancho na argola.',
    ],
    cuidados: [
      'Comece leve e segure na coluna do aparelho para não perder o equilíbrio.',
      'Solte o gancho antes de andar.',
      'Confira se o velcro ainda segura bem. Se ele abre sem esforço, não use.',
    ],
  },

  /* ---------------- máquinas ---------------- */

  graviton: {
    id: 'graviton',
    nome: 'Graviton',
    outrosNomes: ['Barra fixa assistida', 'Barra com ajuda', 'Máquina de barra assistida'],
    categoria: 'maquina',
    paraQueServe: 'Fazer barra fixa com ajuda. A plataforma empurra você para cima e tira parte do seu peso.',
    comoReconhecer: [
      'Torre alta, com pegadas no topo e barras paralelas mais embaixo.',
      'No meio, uma plataforma ou almofada sobe e desce. Nela você apoia os joelhos ou os pés.',
      'Tem degraus para subir e uma pilha de placas com pino.',
    ],
    comoAjustar: [
      'Aqui a conta é ao contrário: quanto mais placas, mais ajuda e mais fácil fica.',
      'Comece com uma ajuda de cerca de metade do seu peso e diminua com as semanas.',
      'Para imitar a barra fixa do plano, segure um pouco além dos ombros, com as palmas para a frente.',
      'Suba pelos degraus, segure a barra e só então apoie um joelho de cada vez.',
    ],
    cuidados: [
      'A plataforma sobe com força quando fica vazia. Ponha um pé no degrau antes de tirar o outro joelho.',
      'Só tire as mãos da barra com os dois pés no degrau.',
      'Não mude o pino com alguém em cima.',
    ],
  },

  smith: {
    id: 'smith',
    nome: 'Smith',
    outrosNomes: ['Barra guiada', 'Máquina Smith', 'Smith machine'],
    categoria: 'maquina',
    paraQueServe:
      'Fazer agachamento, supino e outros exercícios com a barra presa em trilhos. Exige menos equilíbrio que a barra livre.',
    comoReconhecer: [
      'Armação alta, com uma barra presa em dois trilhos, um de cada lado.',
      'Nas colunas há uma fileira de ganchos ou pinos, de cima a baixo.',
      'A barra só sobe e desce. No suporte de agachamento, ela é solta.',
      'As anilhas entram nas pontas da barra, por fora dos trilhos.',
    ],
    comoAjustar: [
      'Deixe a barra na altura em que você vai começar. No agachamento, é a linha das axilas ou um pouco acima.',
      'Deixe as travas de segurança um pouco abaixo do ponto mais baixo do movimento.',
      'Gire a barra com os punhos para soltar dos ganchos. Gire de volta para travar.',
      'Acerte os pés e o banco com a barra vazia. Ela não muda de caminho, então quem se ajusta é você.',
    ],
    cuidados: [
      'Confira se os dois ganchos encaixaram antes de soltar a barra.',
      'Não treine pesado sem as travas de segurança.',
      'O peso da barra muda de um aparelho para outro. Procure a etiqueta ou pergunte a um professor.',
    ],
  },

  'leg-press': {
    id: 'leg-press',
    nome: 'Leg press 45 graus',
    outrosNomes: ['Leg 45', 'Leg press inclinado', 'Pressão de pernas'],
    categoria: 'maquina',
    paraQueServe: 'Empurrar peso com as pernas, com as costas apoiadas. Trabalha o quadríceps e os glúteos.',
    comoReconhecer: [
      'Assento baixo e reclinado, perto do chão, virado para uma plataforma grande no alto.',
      'A plataforma desliza em dois trilhos inclinados. Essa parte móvel se chama carrinho.',
      'Nas laterais há hastes para colocar anilhas.',
      'Existe também um modelo horizontal, com placas e pino. Ele treina os mesmos músculos.',
    ],
    comoAjustar: [
      'Regule o encosto para o quadril ficar apoiado com os joelhos dobrados. Se ele descolar, deite mais o encosto.',
      'Com as travas fechadas, coloque o mesmo peso dos dois lados.',
      'Se houver limitador de segurança, deixe um pouco abaixo do ponto mais fundo da descida.',
      'Para soltar, empurre a plataforma e abra as alavancas ao lado do assento. Para travar, empurre até o alto e feche as duas.',
    ],
    cuidados: [
      'Feche as travas antes de tirar os pés da plataforma.',
      'Não estique os joelhos até travar.',
      'Segure nas alças, nunca nos trilhos nem nos joelhos.',
      'Comece leve. O carrinho vazio já pesa.',
    ],
  },

  hack: {
    id: 'hack',
    nome: 'Hack',
    outrosNomes: ['Hack machine', 'Agachamento hack', 'Hack squat'],
    categoria: 'maquina',
    paraQueServe: 'Agachar com as costas apoiadas e o peso preso em trilhos. Trabalha principalmente o quadríceps.',
    comoReconhecer: [
      'Encosto comprido e inclinado, que desliza em trilhos. Essa parte móvel se chama carrinho.',
      'Duas almofadas grossas ficam em cima dos ombros.',
      'Embaixo há uma plataforma inclinada para os pés.',
      'Você fica quase em pé e o encosto se move junto. No leg press, você fica sentado e quem se move é a plataforma.',
    ],
    comoAjustar: [
      'Com a trava fechada, coloque o mesmo peso dos dois lados.',
      'Encaixe os ombros embaixo das almofadas e encoste as costas inteiras.',
      'Deixe os pés no meio da plataforma, na largura dos ombros.',
      'Estique as pernas para erguer o peso e abra a trava pelas alavancas perto das mãos.',
      'Se houver limitador de segurança, deixe um pouco abaixo do ponto mais fundo da descida.',
    ],
    cuidados: [
      'Feche a trava antes de sair.',
      'Desça só até onde a lombar continua encostada.',
      'Comece leve. O carrinho vazio já pesa.',
    ],
  },

  'mesa-flexora': {
    id: 'mesa-flexora',
    nome: 'Mesa flexora',
    outrosNomes: ['Flexora deitada', 'Cama flexora', 'Lying leg curl'],
    categoria: 'maquina',
    paraQueServe: 'Dobrar os joelhos contra o peso, deitado de bruços. Trabalha a parte de trás da coxa.',
    comoReconhecer: [
      'Banco comprido em que você se deita de barriga para baixo. Muitos têm uma dobra na altura do quadril.',
      'No lado dos pés há um rolo acolchoado, preso a um braço que gira.',
      'No lado da cabeça há duas alças para as mãos.',
      'A carga é uma pilha de placas com pino.',
    ],
    comoAjustar: [
      'Deite-se com os joelhos logo para fora do estofado, na linha do eixo em que o braço gira.',
      'Regule o rolo para encostar logo acima dos calcanhares.',
      'Se houver regulagem do ponto de partida, comece com as pernas quase esticadas.',
      PINO,
    ],
    cuidados: [
      'Mantenha o quadril no banco. Quando ele sobe, a lombar arqueia e faz força demais.',
      'Desça devagar, sem deixar as placas baterem.',
      'Se vier cãibra, pare, estique a perna com calma e volte com menos peso.',
    ],
  },

  'cadeira-flexora': {
    id: 'cadeira-flexora',
    nome: 'Cadeira flexora',
    outrosNomes: ['Flexora sentada', 'Leg curl sentado', 'Seated leg curl'],
    categoria: 'maquina',
    paraQueServe: 'Dobrar os joelhos contra o peso, sentado. Trabalha a parte de trás da coxa.',
    comoReconhecer: [
      'Cadeira com encosto e uma almofada que desce sobre as coxas.',
      'O rolo fica atrás dos tornozelos. Você começa com as pernas esticadas e puxa para baixo.',
      'Na cadeira extensora é o contrário: o rolo fica na frente das canelas.',
      'Ao lado há uma pilha de placas com pino.',
    ],
    comoAjustar: [
      'Regule o encosto até os joelhos ficarem na linha do eixo, o ponto em que o braço da máquina gira.',
      'Deixe o rolo logo acima dos calcanhares.',
      'Baixe a almofada até ela firmar as coxas, logo acima dos joelhos. Ela não pode apertar o osso do joelho.',
      'Regule o ponto de partida com as pernas quase esticadas.',
      PINO,
    ],
    cuidados: [
      'Só levante a almofada das coxas com as placas apoiadas.',
      'Na volta, não deixe o peso esticar os joelhos com tranco.',
      'Mantenha as costas no encosto.',
    ],
  },

  'cadeira-extensora': {
    id: 'cadeira-extensora',
    nome: 'Cadeira extensora',
    outrosNomes: ['Extensora', 'Mesa extensora', 'Leg extension'],
    categoria: 'maquina',
    paraQueServe: 'Esticar os joelhos contra o peso, sentado. Trabalha o quadríceps, na frente da coxa.',
    comoReconhecer: [
      'Cadeira com encosto e um rolo na frente das canelas.',
      'Você começa com os joelhos dobrados e levanta o rolo.',
      'Nas laterais do assento há alças para segurar.',
      'Ao lado há uma pilha de placas com pino.',
    ],
    comoAjustar: [
      'Sente-se com a dobra dos joelhos na borda do assento e traga o encosto até as costas. Os joelhos ficam na linha do eixo, o ponto em que o braço da máquina gira.',
      'Deixe o rolo na frente dos tornozelos, logo acima dos pés.',
      'Comece com os joelhos a uns 90 graus.',
      PINO,
    ],
    cuidados: [
      'Não chute o peso. Suba com controle e desça em 2 a 3 segundos.',
      'Mantenha o quadril no assento e segure nas alças.',
      'Se doer na frente do joelho, tire peso. Se continuar, pare e procure um profissional.',
    ],
  },

  'supino-maquina': {
    id: 'supino-maquina',
    nome: 'Máquina de supino',
    outrosNomes: ['Supino máquina', 'Supino sentado', 'Supino articulado', 'Chest press'],
    categoria: 'maquina',
    paraQueServe:
      'Empurrar para a frente, sentado. Trabalha o peito, a frente dos ombros e o tríceps, sem precisar equilibrar uma barra.',
    comoReconhecer: [
      'Cadeira com encosto e duas pegadas na altura do peito.',
      'Você empurra as pegadas para a frente, para longe do corpo.',
      'Muitas têm um pedal embaixo, que traz as pegadas até você.',
      'A carga é de placas com pino ou de anilhas nas laterais.',
    ],
    comoAjustar: [
      'Regule o assento até as pegadas ficarem na linha do meio do peito.',
      'Se houver regulagem do ponto de partida, comece com as mãos ao lado do peito, sem forçar os ombros.',
      'Se houver pedal, pise nele para alcançar as pegadas. Solte devagar depois de esticar os braços.',
      PINO_OU_ANILHAS,
    ],
    cuidados: [
      'Mantenha as costas e o quadril apoiados.',
      'Use o pedal também para devolver o peso no fim.',
      'Não estique os cotovelos com tranco.',
    ],
  },

  'remada-maquina': {
    id: 'remada-maquina',
    nome: 'Máquina de remada',
    outrosNomes: ['Remada máquina', 'Remada articulada', 'Remada com apoio no peito', 'Seated row'],
    categoria: 'maquina',
    paraQueServe: 'Puxar na direção do corpo, com o peito apoiado. Trabalha o meio das costas e poupa a lombar.',
    comoReconhecer: [
      'Assento virado para uma almofada vertical, onde o peito encosta.',
      'Duas pegadas ficam à frente e você puxa para trás.',
      'Parece a máquina de supino ao contrário: aqui o apoio fica no peito, não nas costas.',
      'A carga é de placas com pino ou de anilhas.',
    ],
    comoAjustar: [
      'Regule o assento até as pegadas ficarem na altura da parte de baixo do peito, com a almofada no meio dele.',
      'Regule a almofada do peito para você alcançar as pegadas com os braços esticados.',
      'Nesse ponto, o peso já deve estar suspenso. Se não estiver, afaste mais a almofada das pegadas.',
      PINO_OU_ANILHAS,
    ],
    cuidados: [
      'Não tire o peito da almofada para puxar.',
      'Deixe os ombros baixos, longe das orelhas.',
      'Volte devagar até esticar os braços.',
    ],
  },

  'desenvolvimento-maquina': {
    id: 'desenvolvimento-maquina',
    nome: 'Máquina de desenvolvimento',
    outrosNomes: ['Desenvolvimento máquina', 'Máquina de ombros', 'Shoulder press'],
    categoria: 'maquina',
    paraQueServe: 'Empurrar para cima, sentado. Trabalha os ombros e o tríceps.',
    comoReconhecer: [
      'Cadeira com encosto quase reto e uma pegada ao lado de cada ombro.',
      'Você empurra as pegadas para cima da cabeça.',
      'Muitas têm duas opções de pegada: palmas para a frente ou viradas uma para a outra.',
      'A carga é de placas com pino ou de anilhas nas laterais.',
    ],
    comoAjustar: [
      'Regule o assento até as pegadas ficarem na altura dos ombros ou um pouco acima.',
      'Apoie as costas no encosto e os pés no chão.',
      'Se o ombro incomodar, use a pegada com as palmas viradas uma para a outra.',
      PINO_OU_ANILHAS,
    ],
    cuidados: [
      'Não arqueie a lombar para empurrar.',
      'Se o ombro doer embaixo, baixe o assento um ponto. Assim a descida fica mais curta.',
      PLACAS_BATENDO,
    ],
  },

  'puxada-articulada': {
    id: 'puxada-articulada',
    nome: 'Puxada articulada',
    outrosNomes: ['Puxada máquina', 'Puxador articulado'],
    categoria: 'maquina',
    paraQueServe: 'Puxar duas alavancas do alto para baixo. Trabalha o grande dorsal, na lateral das costas, e o bíceps.',
    comoReconhecer: [
      'Assento com um rolo que prende as coxas, como no puxador alto.',
      'No lugar da barra e do cabo, duas alavancas de ferro descem do alto, uma para cada braço.',
      'Em muitos modelos, cada braço se move separado.',
      'Costuma ter hastes para anilhas nas laterais ou atrás.',
    ],
    comoAjustar: [
      'Regule o assento para alcançar as pegadas com os braços esticados.',
      'Baixe o rolo até ele firmar as coxas.',
      PINO_OU_ANILHAS,
    ],
    cuidados: [
      'Ao se levantar, cuidado com a cabeça. As alavancas ficam logo acima.',
      'Acompanhe a volta até o fim. Não solte as pegadas com peso.',
      'Não jogue o tronco para trás para puxar.',
    ],
  },

  'elevacao-lateral-maquina': {
    id: 'elevacao-lateral-maquina',
    nome: 'Máquina de elevação lateral',
    outrosNomes: ['Elevação lateral máquina', 'Máquina de ombro lateral', 'Lateral raise'],
    categoria: 'maquina',
    paraQueServe: 'Abrir os braços para os lados contra o peso. Trabalha a lateral dos ombros.',
    comoReconhecer: [
      'Assento pequeno entre duas alavancas acolchoadas, uma de cada lado do corpo.',
      'As almofadas encostam na parte de fora dos seus braços, perto dos cotovelos.',
      'O movimento lembra o de abrir as asas.',
      'Tem uma pilha de placas com pino.',
    ],
    comoAjustar: [
      'Regule o assento até os ombros ficarem na linha do eixo em que as alavancas giram.',
      'Encoste a parte de fora dos braços nas almofadas.',
      'Segure as pegadas de leve. Quem faz força são os braços contra as almofadas.',
      PINO,
    ],
    cuidados: [
      'Comece leve e pare com os braços na altura dos ombros.',
      'Não encolha os ombros para subir.',
      PLACAS_BATENDO,
    ],
  },

  'rosca-scott-maquina': {
    id: 'rosca-scott-maquina',
    nome: 'Máquina de rosca Scott',
    outrosNomes: ['Rosca Scott máquina', 'Scott', 'Máquina de bíceps', 'Biceps curl'],
    categoria: 'maquina',
    paraQueServe: 'Dobrar os cotovelos com os braços apoiados. Trabalha o bíceps sem deixar o corpo balançar.',
    comoReconhecer: [
      'Assento virado para uma almofada inclinada, onde os braços ficam apoiados.',
      'Uma barra ou duas pegadas sobem em arco na direção do rosto.',
      'Tem uma pilha de placas com pino.',
      'O banco Scott livre é parecido, mas usa barra ou halter solto e não tem placas.',
    ],
    comoAjustar: [
      'Regule o assento até as axilas encostarem na borda de cima da almofada, sem encolher os ombros.',
      'Apoie toda a parte de trás dos braços, com os cotovelos na linha do eixo, o ponto em que a máquina gira.',
      PINO,
    ],
    cuidados: [
      'Desça devagar e estique os braços sem tranco.',
      'Não se levante do assento para ajudar.',
      'Mantenha os punhos retos.',
    ],
  },

  voador: {
    id: 'voador',
    nome: 'Voador',
    outrosNomes: ['Peck deck', 'Crucifixo máquina', 'Voador peitoral e dorsal', 'Pec fly'],
    categoria: 'maquina',
    paraQueServe:
      'Com as costas no encosto, fechar os braços treina o peito. Sentado ao contrário, abrir os braços treina a parte de trás dos ombros.',
    comoReconhecer: [
      'Cadeira com dois braços longos que abrem e fecham como asas.',
      'Esses braços descem do alto e terminam em pegadas verticais ou em almofadas.',
      'No alto há furos com pinos, que mudam o ponto de partida de cada braço.',
      'Atrás há uma pilha de placas com pino.',
    ],
    comoAjustar: [
      'Para o peito, regule o assento até as pegadas ficarem na altura do meio do peito.',
      'Para o peito, comece com os braços abertos na linha do corpo, nunca atrás dela.',
      'Para o crucifixo inverso, sente-se de frente para o encosto, com as pegadas na altura dos ombros e quase juntas à sua frente.',
      'Use o mesmo furo nos dois braços da máquina.',
      'Coloque o pino da carga na placa escolhida e empurre até o fim.',
    ],
    cuidados: [
      'Só mude os pinos dos braços com as placas apoiadas.',
      'Não deixe o peso puxar seus braços para trás do corpo.',
      PLACAS_BATENDO,
    ],
  },

  'panturrilha-em-pe': {
    id: 'panturrilha-em-pe',
    nome: 'Máquina de panturrilha em pé',
    outrosNomes: ['Panturrilha máquina', 'Gêmeos em pé', 'Standing calf'],
    categoria: 'maquina',
    paraQueServe: 'Subir na ponta dos pés com o peso apoiado nos ombros. Trabalha a panturrilha.',
    comoReconhecer: [
      'Duas almofadas na altura dos ombros, ligadas a uma parte que sobe e desce.',
      'Um degrau perto do chão, para a parte da frente dos pés.',
      'Não tem assento. Você fica em pé embaixo das almofadas.',
      'A carga é de placas com pino ou de anilhas.',
    ],
    comoAjustar: [
      'Deixe as almofadas um pouco abaixo dos ombros. Você entra com os joelhos dobrados e ergue o peso ao esticar as pernas.',
      'Apoie só a parte da frente dos pés no degrau, com os calcanhares para fora.',
      PINO_OU_ANILHAS,
    ],
    cuidados: [
      'Entre e saia com as costas retas, usando a força das pernas.',
      'Dobre os joelhos para devolver o peso antes de sair do degrau.',
      'Desça devagar, sem quicar embaixo.',
    ],
  },

  'panturrilha-sentado': {
    id: 'panturrilha-sentado',
    nome: 'Máquina de panturrilha sentado',
    outrosNomes: ['Cadeira solear', 'Banco solear', 'Gêmeos sentado', 'Seated calf'],
    categoria: 'maquina',
    paraQueServe:
      'Subir os calcanhares com os joelhos dobrados. Trabalha mais o sóleo, o músculo que fica por baixo da panturrilha.',
    comoReconhecer: [
      'Assento baixo, com uma almofada que fica em cima das coxas.',
      'Perto do chão há um apoio estreito para a parte da frente dos pés.',
      'Costuma ter uma haste para anilhas à frente dos joelhos.',
      'Uma alavanca de trava fica ao alcance das mãos.',
    ],
    comoAjustar: [
      'Regule a almofada para ela firmar as coxas, logo acima dos joelhos, com os pés no apoio.',
      'Coloque as anilhas com a trava fechada.',
      'Suba os calcanhares para erguer o peso e só então abra a trava.',
    ],
    cuidados: [
      'Feche a trava antes de tirar os pés do apoio.',
      'A almofada vai na coxa, não no osso do joelho.',
      'Desça devagar, sem quicar embaixo.',
    ],
  },

  'abdominal-maquina': {
    id: 'abdominal-maquina',
    nome: 'Máquina de abdominal',
    outrosNomes: ['Abdominal máquina', 'Cadeira abdominal', 'Abdominal crunch'],
    categoria: 'maquina',
    paraQueServe: 'Enrolar o tronco para a frente contra o peso, sentado. Trabalha o abdômen com a carga que você escolher.',
    comoReconhecer: [
      'Cadeira com pegadas ao lado da cabeça ou uma almofada na frente do peito.',
      'Embaixo há um apoio que prende os pés ou as canelas.',
      'A parte de cima desce junto com o tronco.',
      'Tem uma pilha de placas com pino.',
    ],
    comoAjustar: [
      'Regule o assento até o eixo, o ponto em que a máquina gira, ficar na altura das últimas costelas.',
      'Encoste as costas e prenda os pés no apoio.',
      'Deixe as pegadas ao lado da cabeça ou a almofada no alto do peito.',
      PINO,
    ],
    cuidados: [
      'Comece leve. Quem puxa é o abdômen, não os braços.',
      'Volte devagar, sem arquear a lombar.',
      'Se você tem hérnia de disco ou dor na lombar, converse com um profissional antes de usar.',
    ],
  },

  'triceps-maquina': {
    id: 'triceps-maquina',
    nome: 'Máquina de tríceps',
    outrosNomes: ['Tríceps máquina', 'Mergulho na máquina', 'Paralela máquina', 'Seated dip'],
    categoria: 'maquina',
    paraQueServe: 'Esticar os cotovelos contra o peso, sentado. Trabalha o tríceps, na parte de trás do braço.',
    comoReconhecer: [
      'Um modelo tem duas pegadas ao lado do corpo, que você empurra para baixo.',
      'Outro tem uma almofada para apoiar os braços, e você empurra as pegadas para a frente.',
      'Esse segundo parece a máquina de rosca Scott. Lá, o movimento vai na direção do rosto.',
      'Tem uma pilha de placas com pino.',
    ],
    comoAjustar: [
      'No modelo de empurrar para baixo, regule o assento até os cotovelos ficarem a uns 90 graus no começo.',
      'No modelo com almofada, deixe os cotovelos na linha do eixo, o ponto em que a máquina gira.',
      'Se houver cinto, prenda, para o corpo não subir.',
      PINO,
    ],
    cuidados: [
      'Mantenha os ombros baixos, longe das orelhas.',
      'Não estique os cotovelos com tranco.',
      PLACAS_BATENDO,
    ],
  },
};
