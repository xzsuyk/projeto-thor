# Guia das animações 3D

Cada exercício é um objeto `Exercicio3D` (`src/tres/tipos3d.ts`). Leia antes de começar: `src/tres/tipos3d.ts`, `src/tres/exercicios/base.ts` (três exemplos prontos e aprovados: supino, agachamento, puxada), `src/tres/exercicios/comum.ts`, `src/tres/kit.ts`, `src/tres/equipamentos/livres.ts` e `polias.ts`. As interfaces de pose estão no começo de `src/tres/pose.ts`.

- `criar()` monta o equipamento uma vez e devolve `{ grupo, quadro(u) }`. `quadro` move o equipamento para o avanço `u` e devolve a `Pose` do atleta. A cinemática inversa resolve cotovelos, joelhos, ombros e punhos.
- `u` = 0 na posição inicial e 1 no fim do primeiro movimento. Braços ou pernas alternados usam `u` de 0 a 2.
- `fases` vêm de `descerSubir()` (começa em cima: supino, agachamento) ou `puxarVoltar()` (começa esticado: remada, rosca). Os textos aparecem na tela: imperativo, curto, até uns 28 caracteres. Solta o ar no esforço, inspira na volta.
- A animação tem de ser a mesma versão do exercício descrita no texto do app: `src/dados/exercicios/*.ts` (campos `passos`, `ajuste`, `respiracao`). Leia o texto do exercício antes de animar.

## Eixos e medidas

Metros e graus. Y para cima, chão em y = 0. O atleta olha para +Z e a esquerda dele é +X.

| Ponto (em pé, lado esquerdo) | x | y | z |
|---|---|---|---|
| pelve (`tronco.pos`) | 0 | 0,979 | −0,004 |
| ombro | 0,188 | 1,467 | −0,004 |
| cotovelo | 0,315 | 1,195 | −0,002 |
| punho | 0,403 | 0,974 | 0,068 |
| articulação da coxa | 0,092 | 0,954 | −0,002 |
| joelho | 0,148 | 0,516 | −0,012 |
| tornozelo | 0,186 | 0,106 | −0,045 |

Braço 0,30. Antebraço 0,248. Do punho ao centro da barra na mão: 0,087. Coxa 0,447. Canela 0,413. Pé do tornozelo: calcanhar −0,082, bola do pé 0,136, ponta 0,222. Em pé com o joelho destravado, a pelve fica em y ≈ 0,968.

Superfície do corpo em pé: costas em z ≈ −0,095 (y 1,12), −0,118 (y 1,37), −0,09 (y 1,52); glúteos z ≈ −0,135 (y 0,95); peito z ≈ +0,12 (y 1,30).

### Tronco

`pos` é o centro da pelve. `inclina` gira o corpo todo para a frente: 45 = remada curvada, 90 = de bruços com a cabeça para +Z, −90 = de costas com a cabeça para −Z. `coluna.flex` positivo arredonda, negativo arqueia. Costas neutras: `flex` entre −6 e 4. `noTronco(tronco, 'peito', ponto)` leva um ponto da pose em pé para onde o tronco está agora (serve para barra nas costas, mão na coxa, corda ao lado da cabeça).

Alturas de contato já medidas: sentado, pelve 0,136 acima do assento; deitado de costas no banco, pelve 0,123 acima da almofada com `inclina: -87.5, coluna: { flex: -5 }`; encosto com `a` graus: `tronco.pos = banco.noEncosto(0.11, 0.123)` e `inclina = a - 90`.

### Mãos (valores do lado esquerdo)

`ponto` = centro da barra dentro da mão. `eixo` = direção do cabo, **do dedo mínimo para o polegar**. `cotovelo` = para onde o cotovelo aponta, visto da linha ombro–mão. `punho` = graus para trás (10 a 20 ao empurrar, 0 ao puxar).

| Pegada | `eixo` |
|---|---|
| pronada, barra à frente das coxas, supino, puxada, desenvolvimento | `[-1, 0, 0]` |
| supinada (rosca direta) | `[1, 0, 0]` |
| neutra com o braço para baixo (halter ao lado do corpo) | `[0, 0, 1]` |
| neutra com o antebraço para a frente (martelo no meio, remada com triângulo) | `[0, 1, 0]` |
| neutra com o antebraço para cima | `[0, 0, -1]` |
| neutra deitado de costas, braços para cima (crucifixo) | `[0, 0, -1]` |

Mão aberta apoiada: informe `dedos` (direção dos dedos); `ponto` vira o centro da palma na superfície e `eixo` é para onde o polegar aponta. Palma = para o lado de fora dela; confira na foto.

`simetrica({ tronco, cabeca, mao, pe, escapula })` espelha o lado direito. Lados diferentes: preencha `maoE`, `maoD`, `peE`, `peD`; `espelharMao` e `espelharPe` ajudam.

Limites do punho: 48 graus com a mão fechada, 82 com a mão aberta apoiada.

### Pés

Tornozelo: até 58 graus com o pé esticado e até 42 com a ponta para cima.

`ponto` = sola logo abaixo do tornozelo. `frente` = para onde aponta a ponta. `cima` = normal da sola (plataforma inclinada). `joelho` = para onde o joelho aponta. Pés parados ficam com valores constantes. Panturrilha: `pePelaBola(bola, graus)` de `comum.ts` gira o pé em volta da bola do pé (positivo = calcanhar para cima) e mantém os dedos apoiados.

## Equipamentos prontos

`livres.ts`: `barraReta(pai, [20,10])` (centro com `.por(ponto)`, mãos em x até 0,60, anilhas a partir de x = 0,673, raio da de 20 kg 0,225), `barraCurta`, `halter(pai, kg)` com `.por(ponto da mão, eixo do cabo)` e `medidasHalter(kg)`, `bancoSupino`, `bancoAjustavel(pai, { encosto, assento, pos, vira })` com `noEncosto(s, d)`, `suporteAgachamento`, `degrau(pai, altura)`, `colchonete`, `barraFixa(pai, altura)`, `carregar` e `anilha` para montar máquinas de anilha.
`polias.ts`: `polia(pai, { pos, vira, altura })` devolve `saida` e `puxar(ponta)`, que estica o cabo e sobe as placas; `puxadorAlto`, `remadaBaixa`; acessórios `barraLarga`, `barraPolia(pai, comprimento)`, `triangulo`, `estribo`, `Corda` (`passar(argola, maoE, maoD, sobraE?, sobraD?)`), `tornozeleira`. Nos acessórios, `.por(ponto, eixo, cima)`: `cima` é a direção do cabo, e a argola fica na distância indicada pela constante `ARGOLA_…`.

Se precisar de um equipamento novo ou de um ajuste em um que não é seu, crie uma função no seu arquivo de equipamentos. Não edite `kit.ts`, `pose.ts`, `livres.ts`, `polias.ts` nem arquivos de outro lote; se achar um erro neles, descreva no relatório.

### Como montar uma máquina

- Olhe a foto de referência em `public/fotos/equipamentos/<id>-1.webp` (converta para PNG em `.tmp/` com `sharp` e abra com Read) e leia `comoReconhecer` e `comoAjustar` em `src/dados/equipamentos.ts`. A pessoa usa o 3D para achar a máquina na academia: ela precisa ser reconhecível.
- `Montagem(nome)` = estrutura parada. `Montagem(nome, false, ['ferro'])` = peça que o atleta move. `Montagem(nome, false, [], true)` = peça parada que segura o corpo e nunca pode ficar translúcida (rolos, almofadas na frente da perna). Encadeie `caixa`, `almofada`, `perfil` (coluna retangular entre dois pontos), `tubo`, `curva`, `torno`, `polia`, `manopla`, e termine com `fechar()`. Adicione ao `pai`.
- Braço que gira: desenhe em volta da origem, ponha a `Montagem` no eixo com `position.set(...)` e gire com `rotation.x` ou `rotation.z`. Calcule a posição da pegada com a mesma conta e use nas mãos.
- Tinta `detalhe` (azul-gelo) só no que a pessoa regula: pinos, alavancas de altura. Almofadas em `estofado`. Pilha de placas: `new Pilha({ base, usadas })` com `subir(metros)`, e `Cabo` com `passar(pontos)`.
- Nada solto no ar: toda peça toca em outra ou no chão. Colunas de 5 a 8 cm. Pés no chão. Medidas reais.
- Marque com `{ pega: true }` o que a mão segura e com `{ fantasma: true }` detalhes que não contam na colisão.

## Conferência

```
node scripts/qa/conferir.ts <id> <id>          # rápido, sem navegador
node scripts/qa/fotografar.ts <id> <id>        # conferência + folha de fotos em .tmp/ex/<id>.png
node scripts/qa/fotografar.ts <id> --extra="vistas=90,180&us=0,0.5,1&altura=1.2&alvo=0,1.2,0" --nome=-perto
```

A folha tem frente em cima e lado embaixo, com colunas em u = 0, 0,5 e 1; a última coluna é a câmera do app no início e no fim. Abra a imagem com Read e olhe de verdade. O servidor já está ligado na porta 5173: não abra outro nem abra navegador por conta própria. Fotografe até 6 exercícios por comando. Se uma folha sair vazia, o servidor recarregou no meio: repita.

Um exercício está pronto quando:

1. `conferir` não mostra nenhuma linha `!!`. Almofada que segura o corpo: menor distância da parte certa entre −2,2 e +0,5 cm. Não mexa nos limites da conferência. Se sobrar um falso alarme, explique no relatório.
2. Na foto, a postura é a do texto do app: coluna neutra, punhos retos, ombros no lugar, cotovelos e joelhos destravados, cabeça alinhada, amplitude completa.
3. Mãos fechadas no cabo certo e pés apoiados o tempo todo. Nada atravessa nada, nem corpo com corpo (halter na coxa, braço no tronco, queixo na barra).
4. O equipamento é reconhecível e está inteiro.
5. A câmera do app mostra o músculo principal e o movimento, com o corpo inteiro e o essencial do equipamento dentro do quadro (tela em pé, proporção 4:5). Prefira três quartos: 35 a 60 graus de frente ou 120 a 145 de costas.
