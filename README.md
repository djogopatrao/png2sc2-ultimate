# png2sc2 Ultimate

**[Abrir o editor no navegador](https://djogopatrao.github.io/png2sc2-ultimate/)** · [Guia de arte para MSX1](Guia-MSX1-SCREEN2.md) · [Utilitário Node.js](sc2.cjs)

Converta uma imagem para SCREEN 2, revise os detalhes com sprites e baixe o resultado para testar no MSX1. As imagens são processadas em JavaScript no próprio navegador. O editor usa as fontes do Google Fonts e a identidade visual do [Morden2](https://djogopatrao.github.io/morden2/).

## Editor

1. Abra ou arraste uma imagem, um SC2 de 16 KiB com cabeçalho ou o par de camadas fundo.txt e sprites.json. Você também pode colar imagens.
2. Escolha o enquadramento, a amostragem, o brilho, o contraste, a retícula e o limite de sprites. A prévia é recalculada automaticamente a partir do original. Clique em **?** ao lado de cada opção para ver a explicação. Para manter edições manuais, salve as camadas antes. O brilho usa uma curva de gama que preserva os extremos e a proporção entre os canais RGB. Comece com +15% para recuperar detalhes escuros. Em 0% a conversão permanece inalterada.
3. Compare Original, Fundo, Sprites e Resultado. O alvo usado no mapa de diferenças é a imagem quantizada antes da restrição de duas cores.
4. Edite o fundo com lápis e preenchimento. Para uma terceira cor, selecione Sprites, clique em + e marque a origem na tela. Edite os pixels na máscara de 16×16. O modo Análise exibe a ocupação por linha.
5. Exporte o SC2, PNG indexado, DSK ou ZIP. Para retomar um projeto, extraia o ZIP e abra os dois arquivos de camadas juntos. O original e o histórico de edições ficam em memória até fechar a página.

A conversão minimiza o erro de cor de cada grupo de 8×1 e busca janelas de sprite que recuperam detalhes. Esse processo é heurístico. Revise textos pequenos, rostos e silhuetas. O perfil de entrada SC2 é o do guia, com preto explícito, sprites inteiros de 16×16 sem ampliação, sem Early Clock ou sobreposição opaca. Guarde os originais, pois a exportação reorganiza a VRAM.

## Ajuste automático

O botão testa brilho, contraste e retícula, mantendo o enquadramento, a reamostragem e o limite de sprites. A busca avalia primeiro o fundo, refina o melhor candidato e compara até quatro finalistas com o ajuste atual, incluindo os sprites. Só substitui os parâmetros se a pontuação aumentar.

O índice combina 70% de similaridade estrutural (SSIM de luminância em blocos de 8 × 8) e 30% de fidelidade de cor (erro RGB sobre médias de 2 × 2), multiplicado por 100. A referência é o original redimensionado antes dos ajustes. Um valor de 100 indica semelhança máxima pela métrica. O índice não avalia legibilidade nem importância artística. Use Desfazer para comparar.

## Atalhos

| Tecla | Ação |
|---|---|
| H / P / F / I / S | Mover, lápis, balde, conta-gotas, sprites |
| G / B / D | Grade, limites de sprites, diferenças |
| 0 / + / − | Ajustar, ampliar, reduzir |
| Ctrl+Z / Ctrl+Shift+Z | Desfazer, refazer |

## Executar localmente

Sirva a pasta por HTTP para que o Web Worker possa carregar os scripts. Por exemplo, execute `python3 -m http.server 8000 --bind 127.0.0.1` e abra [localhost:8000](http://localhost:8000). O servidor só entrega arquivos estáticos.

## Terminal e testes

A CLI original continua independente. Com Node.js 24, sem instalar pacotes, use

~~~sh
node sc2.cjs split TELA.SC2 camadas
node sc2.cjs build camadas saida
node test.cjs
~~~

Os dois primeiros comandos exigem destinos novos. O último testa a conversão, a validação e a equivalência dos arquivos SC2 e DSK do editor com a CLI. O exemplo mínimo da seção 7 do guia mostra como preparar as camadas manualmente.
