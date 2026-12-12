# png2sc2 ultimate

Guia e utilitário para criar telas estáticas de **MSX1 em SCREEN 2**, com fundo de 256×192 e sprites de 16×16.

O [guia de conversão](Guia-MSX1-SCREEN2.md) explica como adaptar a imagem, redesenhar textos e distribuir sprites. O [script](sc2.cjs) trabalha com as camadas já preparadas. A conversão artística de um PNG ou WebP ainda exige intervenção do desenvolvedor ou agente de IA.

## Uso

Use Node.js 24. O script utiliza apenas módulos nativos.

Para extrair as camadas de um SC2 com 16 KiB de VRAM e cabeçalho de 7 bytes, execute

~~~sh
node sc2.cjs split TELA.SC2 camadas
~~~

Edite `fundo.txt` e `sprites.json` na pasta de camadas. Para validar e gerar uma nova versão, execute

~~~sh
node sc2.cjs build camadas saida
~~~

Escolha uma pasta de destino nova a cada execução. O comando gera o SC2, imagens PNG, o relatório de sprites por linha e um disquete DSK com carregador BASIC. Para começar do zero, veja o exemplo mínimo na seção 7 do guia.
