# ShotFlow

Transforma um roteiro em shotlist de B-roll e assets, leva a lista pro set e devolve tudo pro Premiere como marcadores.

## Rodar

```
npm install
npm run dev
```

Abre em http://localhost:5173. Para gerar a versão estática: `npm run build` (sai em `dist/`).

## Online / instalar no celular

Publicado em **https://lvzaction.github.io/shotflow/** (GitHub Pages, repositório público).

- **Android (Chrome):** abra o link › menu ⋮ › **Instalar app** (ou “Adicionar à tela inicial”).
- **iPhone/iPad (Safari):** abra o link › Compartilhar › **Adicionar à Tela de Início**.
- Depois de aberto uma vez, funciona sem internet no set.

Publicar uma versão nova: `npm run deploy` (faz o build e envia `dist/` para o branch `gh-pages`).

Os roteiros de cliente (`exemplos/`) **não vão para o repositório**. Para levá-los ao aparelho, envie
`exemplos/todos-os-projetos.shotflow.json` (Drive, WhatsApp…) e no app use **⋯ › Importar backup** —
um arquivo com vários projetos importa todos de uma vez (também dá para escolher vários `.json` juntos).

## Fluxo

1. **Roteiro** — cole o texto, escolha dividir por parágrafo (linha em branco) ou por frase, e clique em **Gerar shotlist**.
   Antes, ajuste o **frame rate**, o **TC inicial** da sequência e as **palavras por minuto** do locutor.
2. **Edição** — preencha B-roll, tipo de asset, termos de busca (com links prontos para Pexels, Storyblocks e YouTube), notas e status.
   Dá para subir/descer, inserir, dividir, juntar e excluir cenas. In/Out são editáveis (aceita `HH:MM:SS:FF`).
3. **Ajustar pela locução (.srt)** — depois de gravar a locução, importe a legenda/transcrição (SRT ou VTT).
   O ShotFlow encontra o início de cada cena na fala real e corrige os timecodes. Cenas que ele não acha são estimadas — confira as que ficaram fora.
   **Plano**: escolha o enquadramento (GPG, PG, PA, PM, PP, PPP, PD, Zenital, POV). Se a indicação do roteiro já disser o plano — “(PD no frasco)”, “(plano médio…)”, “(vista de cima…)” — ele vem preenchido.
   Veja todos os desenhos em http://localhost:5173/galeria.html.
   **Cena sem fala** (ASMR, B-roll no ritmo da música): escreva só a indicação, com a duração no fim — “(PD das mãos aplicando o creme, 4s)”. Sem duração, fica 3s.
   O tipo de asset também é lido da indicação: “motion”/“texto na tela” → Motion/Texto, “banco de imagens” → Banco de Imagens.
4. **Set** — cards grandes com o desenho do plano (no formato do projeto, vertical ou horizontal), para celular/tablet, com botões Pendente / Gravado / Na Timeline e nota rápida do take.
5. **Cliente** — mesma visão, só leitura, com o andamento da captação.
6. **Exportar XML Premiere** — baixa um `.xml` (FCP 7 XML) com uma sequência vazia e um marcador por cena
   (nome = B-roll, comentário = B-roll, tipo, busca, nota do set, status e fala). Cenas “Descartado” ficam de fora.
   No Premiere: **Arquivo › Importar** e escolha o arquivo.

## Dados

- Tudo fica salvo automaticamente no navegador (localStorage), **só naquele aparelho e naquele navegador**.
- Para levar um projeto ao celular/tablet ou guardar uma cópia: menu **⋯ › Baixar backup (.json)** e, no outro aparelho, **⋯ › Importar backup**.
- Limpar os dados do navegador apaga os projetos — faça backup.

## Estrutura

```
src/
  App.jsx                 barra superior, projetos, exportação, troca de visão
  components/
    ScriptPanel.jsx       roteiro + configurações (fps, TC inicial, ritmo, formato, SRT)
    EditTable.jsx         Modo Edição (tabela)
    SetView.jsx           Modo Set e Modo Cliente (cards)
    ui.jsx                botões, campo de timecode, links de banco de imagens
  lib/
    script.js             divisão do roteiro, estimativa de tempo, operações de cena
    timecode.js           conversões de timecode / frames
    srt.js                leitura de SRT/VTT e alinhamento com as cenas
    premiereXml.js        geração do XML de marcadores
    storage.js            localStorage e backup
```

## Próximos passos possíveis

- Sincronizar entre aparelhos (link ou QR code) em vez de backup manual.
- Funcionar offline no set (PWA).
- Imprimir/exportar PDF da shotlist.
