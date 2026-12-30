# Projeto Thor

App de treino e alimentação com os exercícios em 3D. Funciona sem internet, não tem login e guarda tudo no aparelho.

## Abrir no PC

Dê dois cliques em `Abrir Projeto Thor.cmd`. Ele monta o app na primeira vez e abre `http://localhost:4173` no navegador. Precisa do Node.js 22 ou mais novo.

Para instalar no PC, use o ícone de instalar na barra de endereço do Chrome ou do Edge.

## Instalar no celular pelo link

1. No Chrome do Redmi, abra https://xzsuyk.github.io/projeto-thor/ e espere uns dez segundos, para ele guardar o app inteiro (11 MB).
2. No menu de três pontos, toque em Adicionar à tela inicial e em Instalar.
3. Abra pelo ícone. Daí em diante funciona sem internet.

O link é público, mas cada aparelho tem os próprios dados: treinos, pesagens e fotos nunca saem do celular.

## Instalar no celular pelo cabo USB

Só é preciso se você não quiser usar o link. Os dados do link e do cabo ficam separados.

O Android só instala o app a partir de um endereço seguro. `localhost` conta como seguro, e o cabo faz o celular enxergar o `localhost` do PC. Depois de instalado, o app não precisa mais do PC nem de internet.

1. No Redmi, abra Configurações, Sobre o telefone, e toque sete vezes na versão do sistema (Versão do OS ou Versão da MIUI). Isso libera as opções do desenvolvedor.
2. Abra Configurações, Configurações adicionais, Opções do desenvolvedor, e ligue a Depuração USB.
3. Ligue o cabo no PC e aceite a pergunta que aparece no celular.
4. No PC, abra `Abrir Projeto Thor.cmd`.
5. No Chrome do PC, abra `chrome://inspect/#devices`, clique em Port forwarding, preencha a porta `4173` e o endereço `localhost:4173`, marque Enable port forwarding e confirme.
6. No Chrome do Redmi, abra `http://localhost:4173` e espere uns dez segundos, para ele guardar o app inteiro (11 MB).
7. No menu de três pontos do Chrome do Redmi, toque em Adicionar à tela inicial e em Instalar.
8. Tire o cabo e abra o app pelo ícone.

Terminou? Desligue a Depuração USB.

## Atualizar

Depois de mudar o código, rode `npm run publicar`. Na próxima vez que o app abrir com internet, ele avisa que há versão nova. Se você instalou pelo cabo, rode `npm run build`, abra o app no PC e repita os passos 3 a 6 do cabo. Os dados continuam no celular.

## Backup

Em Ajustes, Fazer backup gera um arquivo com treinos, pesagens, comida e ajustes. As fotos de progresso só entram se você marcar. Limpar os dados do Chrome ou desinstalar o app apaga tudo, então guarde o arquivo fora do celular.

## Comandos

| Comando | Para que serve |
|---|---|
| `npm run dev` | Servidor de desenvolvimento em `http://localhost:5173` |
| `npm run build` | Confere os tipos e monta o app em `dist` |
| `npm run preview` | Abre o app montado em `http://localhost:4173` |
| `npm run publicar` | Monta o app e atualiza o link |
| `npm run teste` | Testes da lógica e do banco |
| `node scripts/qa/conferir.ts todos` | Confere mãos, pés e colisões das 79 animações |
| `node scripts/qa/offline.ts` | Corta a internet e abre as telas do app montado (com o `preview` ligado) |
| `node scripts/capas.ts` | Refaz as imagens das animações em `public/capas` |
| `node scripts/icones.ts` | Refaz os ícones |

## Licenças

As fotos, o corpo do atleta e a tabela de alimentos estão creditados na tela Créditos do app, com autor e licença de cada foto. O detalhe das fotos está em `docs/FOTOS.md`.
