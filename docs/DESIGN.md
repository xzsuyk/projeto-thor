# Interface do Projeto Thor

App de treino e comida para uso com uma mão, na academia, suado, com pressa e às vezes sem internet. Celular de referência: Redmi Note 13 (393 × 873 px, tela OLED, 120 Hz). Tem de parecer um app nativo muito bem feito, não um site.

## Direção visual

Noite de tempestade: fundo quase preto azulado, placas de aço, um único acento azul-gelo que lembra raio. Vermelho e laranja existem só para músculo. Verde, amarelo e coral só para estado (bom, atenção, ruim). O herói das telas é o atleta 3D; o resto é calmo e legível.

- Letra: Archivo variável, uma família só. Título grande e número usam a versão estreita (classes `titulao`, `titulo`, `subtitulo`, `numero`). Número é o elemento gráfico do app: grande, estreito, branco.
- Unidade vai dentro do número, menor: `<p className="numero">62<small>g</small></p>`.
- Botão principal (`raio`) tem os cantos cortados. No máximo um por tela visível. O resto é `placa` ou `fantasma`.
- Cantos: 18 px em cartão, 12 a 14 px em controle. Espaço entre seções 30 px, dentro do cartão 16 px.
- Movimento: só para explicar mudança (guia da aba, folha que sobe, medidor que enche). 140 a 300 ms com `var(--mola)`. Nada pisca, nada entra em cascata.

Não use: emoji, texto em degradê, vidro fosco, brilho neon em volta de caixa, texto pequeno em maiúsculas acima do título, faixa colorida na lateral do cartão, cartão dentro de cartão, grade de cartões iguais com ícone, título e frase, ponto do meio separando pedaços de frase, travessão. Não repita com texto o que o número já mostra.

## Texto

Português do Brasil, "você", frase curta, verbo de ação no botão ("Registrar peso", "Trocar exercício"). O botão e o aviso depois dele usam a mesma palavra. Erro diz o que houve e o que fazer. Estado vazio diz o que vai aparecer ali e oferece a ação. Nada de termo técnico, nada de elogio vazio. Só a primeira letra em maiúscula.

## Peças prontas

Use sempre estas. Se faltar uma variação, componha com as classes de `src/estilos/base.css`. Nenhuma tela escreve cor direto: use as variáveis de `src/estilos/tokens.css`.

`src/ui/componentes.tsx`: `Link` (interno, `para="exercicio/supino-reto"`), `Botao` (`variante` raio | placa | fantasma | perigo, `tamanho`, `icone`, `largo`), `BotaoIcone`, `Cabecalho` (barra com voltar, para telas internas), `Secao` (título + ação + conteúdo), `Abas`, `Medidor` (fração de 0 a 1), `Segmentos` (séries feitas), `Marcavel` (linha com marca de feito), `Interruptor`, `Passo` (número grande com − e +, segurar repete, tocar abre o teclado), `Folha` (painel que sobe de baixo; use no lugar de janela), `Confirmar` (antes de apagar), `Vazio`, `Esqueleto`, `avisar(texto, { acao })`, `avisarErro`.
`src/ui/Icone.tsx`: ícones desenhados para o app. Precisa de outro? Acrescente ao mapa `DESENHOS` com o mesmo traço.
`src/ui/pecas.tsx`: `MiniExercicio`, `MiniEquipamento`, `LinhaExercicio`, `TemNaUnidade`, `ChipsMusculos`, `Fotos` (com crédito obrigatório), `Passos`, `Topicos`.
`src/ui/Cena.tsx`: visor 3D. `<Cena id="supino-reto" altura={420} capa={capaDe(id)} controles primarios secundarios />`. `id={null}` mostra o atleta parado com músculos acesos; `forca` (0 a 1 por músculo) faz mapa de calor. `soEquipamento` começa sem o atleta. No máximo um visor por tela.
`src/ui/FolhaPeso.tsx`, `src/ui/SugestaoCaloria.tsx`.
Classes úteis: `tela`, `sangra` (encosta nas bordas), `pilha`, `linha`, `entre`, `cresce`, `cartao` (e `cartao raio` para o que pede ação), `lista` + `item`, `chip`, `rolo` (rolagem de lado), `placar`, `campo`, `apoio`, `miudo`, `forte`, `corta`.

`src/nucleo/plano.ts`: trocas, semana, músculos do treino, `descreverSeries`, `disponivel`, `capaDe`. `src/nucleo/rotas.ts`: `ir`, `voltar`, `useRota`. `src/nucleo/aparelho.ts`: `vibrar`, som. `src/nucleo/descanso.ts`: cronômetro. Dados e contas: `docs/CONTRATOS.md`.

## Rotas

`hoje`, `treino`, `treino/<treinoId>`, `biblioteca`, `exercicio/<id>`, `sessao`, `resumo/<sessaoId>`, `maquinas`, `maquina/<id>`, `comida`, `comida/<data>`, `compras`, `progresso`, `progresso/<aba>`, `ajustes`, `creditos`. A tela recebe `{ rota }`; `rota.partes[0]` é o pedaço depois do nome e `rota.busca` são os parâmetros. Cada tela é `export default function`, começa com `<main className="tela">` e mostra `Esqueleto` enquanto os ganchos devolvem `undefined`. Exemplo pronto: `src/telas/Hoje.tsx`.

## Regras de uso no celular

- Alvo de toque de 44 px ou mais, com 8 px entre alvos. Ação principal ao alcance do polegar.
- Nada depende de passar o mouse. Nada passa da largura de 360 px. Campo de texto com letra de 16 px ou mais.
- Tudo funciona sem internet. Toda gravação passa pelas funções de `src/banco/consultas.ts`, com `.catch(avisarErro)`.
- Apagar pede confirmação ou oferece desfazer.
- Contraste mínimo 4,5 para texto. Estado nunca só por cor: junte ícone ou palavra. `aria-label` em botão só com ícone.
- Estilo próprio da tela vai em `src/estilos/<tela>.css`, importado pela tela, com classes que comecem pelo nome dela.

## Conferência

```
node scripts/qa/tela.ts --dados "comida=>comida" "comida :: document.querySelector('.item').click()=>comida-toque"
```

Abre no tamanho do Redmi com oito semanas de dados de teste e salva `.tmp/telas/<nome>.png` (sem `--dados`, abre como na primeira vez; `--inteira` pega a página toda; `--larg=360` testa celular menor). Depois de ` :: ` vai o JavaScript que roda antes da foto. Mostra erro do console e o que passa da largura. Abra a imagem com Read e julgue como designer: hierarquia, alinhamento, respiro, corte de texto, estado vazio. O servidor já está ligado: não abra outro.
