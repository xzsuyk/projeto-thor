/* empty css                */import{Lt as e,i as t,p as n,v as r,y as i}from"./index-CMNOpqtZ.js";import{i as a,n as o,r as s,t as c}from"./fotos-CxT4t4l9.js";import{t as l}from"./exercicios-sdunpfDu.js";var u=`Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo) Archivo-Italic[wdth,wght].ttf: Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
`,d=i(),f=Object.entries(c).flatMap(([e,t])=>t.map(t=>({foto:t,de:a[e].nome}))),p=Object.entries(o).flatMap(([e,t])=>t.map(t=>({foto:t,de:l[e].nomeCurto}))),m=[...f,...p],h=new Set(m.map(e=>e.foto.autor)).size,g=e.filter(e=>e.fonte.startsWith(`TACO`)).length,_=({href:e,children:t})=>d.jsx(`a`,{href:e,target:`_blank`,rel:`noreferrer`,children:t}),v=({nome:e,children:t})=>d.jsxs(`details`,{children:[d.jsxs(`summary`,{children:[e,d.jsx(r,{nome:`descer`,tamanho:16})]}),t]}),y=({titulo:e,itens:t})=>d.jsx(n,{titulo:e,children:d.jsx(`ul`,{className:`lista`,children:t.map(({foto:e,de:t})=>d.jsxs(`li`,{className:`creditos-foto`,children:[d.jsx(`img`,{src:`./${e.arquivo}`,alt:e.legenda,width:96,height:96,loading:`lazy`,decoding:`async`}),d.jsxs(`div`,{children:[d.jsx(`p`,{className:`forte`,children:t}),d.jsxs(`p`,{className:`apoio`,children:[`Foto de `,e.autor]}),d.jsxs(`div`,{className:`creditos-links`,children:[e.licencaUrl?d.jsx(_,{href:e.licencaUrl,children:e.licenca}):d.jsx(`span`,{className:`linha apoio`,children:e.licenca}),d.jsx(_,{href:e.origem,children:`Ver a original`})]})]})]},e.arquivo))})});function b(){return d.jsxs(`main`,{className:`tela creditos`,children:[d.jsx(t,{titulo:`Créditos e fontes`,padrao:`ajustes`}),d.jsx(`p`,{className:`creditos-aviso`,children:`Este app não substitui médico, nutricionista nem professor de educação física.`}),d.jsx(`p`,{className:`apoio`,children:`Sentiu dor, tontura ou falta de ar? Pare e procure ajuda. Tem doença, lesão ou toma remédio? Converse com um profissional antes de seguir o treino ou a dieta.`}),d.jsxs(n,{titulo:`Corpo em 3D`,children:[d.jsx(`p`,{className:`apoio`,children:`O atleta parte do pacote Human Base Meshes, do Blender Studio, em domínio público. A partir dele, o app refez músculos, roupa, tênis, cabelo e mãos. Os aparelhos em 3D foram desenhados para o app.`}),d.jsxs(`div`,{className:`creditos-links`,children:[d.jsx(_,{href:`https://creativecommons.org/publicdomain/zero/1.0/`,children:`CC0 1.0`}),d.jsx(_,{href:`https://www.blender.org/download/demo-files/`,children:`Ver o original`})]})]}),d.jsxs(n,{titulo:`Valores dos alimentos`,children:[d.jsxs(`p`,{className:`apoio`,children:[g,` dos `,e.length,` alimentos usam a Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição, UNICAMP, 2011. Os outros `,e.length-g,` usam o FoodData Central, do Departamento de Agricultura dos Estados Unidos. As medidas caseiras vêm da tabela do IBGE (POF 2008-2009), do ovo grande do FoodData Central e das porções de rótulo da Anvisa.`]}),d.jsx(v,{nome:`Ver a fonte de cada alimento`,children:d.jsx(`ul`,{className:`lista`,children:e.map(e=>d.jsxs(`li`,{className:`creditos-fonte`,children:[d.jsx(`span`,{children:e.nome}),d.jsx(`span`,{children:e.fonte.replace(`nº `,`nº\xA0`)})]},e.id))})}),d.jsx(`div`,{className:`creditos-links`,children:d.jsx(_,{href:`https://fdc.nal.usda.gov/`,children:`Abrir o FoodData Central`})})]}),d.jsxs(n,{titulo:`Níveis de força`,children:[d.jsx(`p`,{className:`apoio`,children:`Os níveis comparam você com quem registra cargas no site Strength Level, consultado em 23/12/2026, na tabela de um homem de 70 kg e ajustados ao seu peso. São uma referência, não uma avaliação. Os nomes dos níveis são do app.`}),d.jsx(`div`,{className:`creditos-links`,children:d.jsx(_,{href:`https://strengthlevel.com/strength-standards`,children:`Abrir as tabelas`})})]}),d.jsxs(n,{titulo:`Letra`,children:[d.jsx(`p`,{className:`apoio`,children:`Archivo, de The Archivo Project Authors, sob a SIL Open Font License 1.1.`}),d.jsx(v,{nome:`Ler a licença`,children:d.jsx(`p`,{className:`miudo creditos-licenca`,lang:`en`,children:u.trim()})}),d.jsx(`div`,{className:`creditos-links`,children:d.jsx(_,{href:`https://github.com/Omnibus-Type/Archivo`,children:`Projeto da letra`})})]}),d.jsxs(n,{titulo:`Código`,children:[d.jsx(`p`,{className:`apoio`,children:`O app usa bibliotecas de código aberto, como React, Three.js e Dexie.`}),d.jsx(`div`,{className:`creditos-links`,children:d.jsx(_,{href:`./licencas.txt`,children:`Ler as licenças`})})]}),d.jsxs(n,{titulo:`Fotos`,children:[d.jsxs(`p`,{className:`numero creditos-total`,children:[m.length,d.jsxs(`small`,{children:[`fotos de `,h,` autores`]})]}),d.jsxs(`p`,{className:`apoio`,children:[s,` Elas mostram exemplos de aparelhos e de execução, não a sua academia.`]})]}),d.jsx(y,{titulo:`Aparelhos`,itens:f}),d.jsx(y,{titulo:`Exercícios`,itens:p})]})}export{b as default};