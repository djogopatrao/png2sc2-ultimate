# Arte estática para MSX1 em SCREEN 2

**Guia de produção para desenvolvedores de jogos e agentes de IA · Versão 1.0 · Português do Brasil**

Use este guia para adaptar uma ilustração, logotipo, selo ou tela de título ao MSX1. O resultado é uma composição de 256×192 pixels que o VDP pode exibir com fundo e sprites estáticos. O [apêndice](#utilitario) contém um utilitário completo para montar, inspecionar e testar os arquivos.

**Regra central** — desenhe o fundo na grade de 8×1, use sprites onde uma cor adicional melhora a leitura e valide o resultado a partir dos bytes que o jogo vai carregar. Guarde as camadas separadas. Um PNG da composição final pode conter três ou mais cores em 8 pixels e, sozinho, não informa o que pertence aos sprites.

## 1. Instrução reutilizável para um agente

Copie o bloco a seguir e forneça a imagem original, este guia e, se houver, as restrições do motor do jogo.

> Adapte a imagem anexada ao MSX1 em SCREEN 2 com 16 KiB de VRAM. Antes de desenhar, identifique os elementos essenciais, transcreva os textos e defina as prioridades de leitura. Preserve a composição, a identidade e a grafia. Redesenhe em 256×192 com cores sólidas, contornos limpos e retícula seletiva. Mantenha o texto sem antialiasing. Separe fundo e sprites. Valide cada bloco alinhado de 8×1 do fundo. Use sprites monocromáticos de 16×16 sem ampliação para corrigir conflitos relevantes, respeitando as reservas do jogo, 32 entradas e quatro por linha. Não use alternância de quadros. Gere a imagem nativa, a ampliação por vizinho mais próximo, as camadas editáveis, o SC2 completo, o carregador BASIC e o DSK. Confira a composição reconstruída da VRAM contra a arte aprovada. Relate simplificações, quantidade de sprites, pico por linha, resultado das verificações e ambiente em que testou. Se você só validou os dados, deixe isso explícito.

## 2. Perfil técnico e decisões de produção

| Parâmetro | Valor adotado |
|---|---|
| Máquina | MSX1, VDP compatível com TMS9918A, 16 KiB de VRAM |
| Modo | SCREEN 2, também chamado Graphics II |
| Coordenadas | Origem no alto à esquerda. X de 0 a 255, Y de 0 a 191 |
| Fundo | 32×24 células de 8×8. Cada uma das oito linhas da célula tem seu próprio par de cores |
| Unidade de validação | 32 grupos de 8×1 por linha × 192 linhas = 6.144 grupos |
| Sprites neste guia | 16×16, tamanho normal, uma cor visível por entrada, máscara de 1 bit |
| Limites do VDP | Até 32 entradas na tabela e até quatro por linha de varredura |
| Saída de referência | Tela estática, sem multiplexação, com SC2 de VRAM completa |

**Antes de integrar ao jogo**, confirme se o motor reserva entradas para jogador, HUD, cursor ou outros objetos. Pergunte também se a tela substitui toda a VRAM e se o tamanho global dos sprites é 16×16. Para uma tela independente, use o perfil acima. Se houver sprites simultâneos do jogo, conte-os também em cada linha.

O utilitário adota regras adicionais para facilitar a revisão. Ele usa preto explícito, mantém todos os sprites inteiros dentro da tela, desativa Early Clock, rejeita máscaras vazias e não permite que dois pixels opacos de sprites coincidam. São opções deste fluxo. O VDP também admite recorte e sobreposição por prioridade.

### Paleta de referência

Use os índices como dados da arte. Os valores RGB servem à prévia no computador e seguem a [paleta de Paul Wratt](https://paulwratt.github.io/programmers-palettes/HW-MSX/HW-MSX-palettes.html). A aparência muda com a saída de vídeo e a configuração do emulador.

| Hex | Decimal | Cor | RGB | Hex | Decimal | Cor | RGB |
|---|---:|---|---|---|---:|---|---|
| 0 | 0 | Transparente | — | 8 | 8 | Vermelho médio | `#DB6559` |
| 1 | 1 | Preto | `#010101` | 9 | 9 | Vermelho claro | `#FF897D` |
| 2 | 2 | Verde médio | `#3EB849` | A | 10 | Amarelo escuro | `#CCC35E` |
| 3 | 3 | Verde claro | `#74D07D` | B | 11 | Amarelo claro | `#DED087` |
| 4 | 4 | Azul escuro | `#5955E0` | C | 12 | Verde escuro | `#3AA241` |
| 5 | 5 | Azul claro | `#8076F1` | D | 13 | Magenta | `#B766B5` |
| 6 | 6 | Vermelho escuro | `#B95E51` | E | 14 | Cinza | `#CCCCCC` |
| 7 | 7 | Ciano | `#65DBEF` | F | 15 | Branco | `#FFFFFF` |

No fundo, a cor 0 deixa aparecer a cor de fundo global do VDP. Em sprites, 0 é transparente. Reserve 1 para preto. O RGB quase preto distingue os índices na prévia. O MSX1 não recebe uma paleta RGB programável no arquivo.

## 3. Da referência à arte em pixels

### 3.1 Inventário e composição

1. Guarde a referência sem alterações. Registre tamanho, proporções, texto literal, cores de identidade e elementos que podem ser simplificados. Uma imagem já em 256×192 ainda pode conter compressão, antialiasing e cores impossíveis.
2. Separe a arte em máscaras ou camadas de trabalho. Uma divisão útil é cenário, objetos intermediários, personagem, detalhes do rosto e das mãos, logotipo e rodapé. Para um selo, separe coroa externa, aros, inscrições, folhas, estrela, disco e legenda.
3. Classifique as áreas por importância. Em uma abertura, preserve primeiro a leitura do título, a expressão e a silhueta. Em um selo, dê prioridade às inscrições, à simetria e ao símbolo central. Remova um detalhe secundário se, reduzido, ele parecer um objeto solto.
4. Encaixe a referência preservando a proporção. Complete margens ou recomponha as camadas quando necessário. Faça a edição final em coordenadas inteiras. Use uma grade vertical a cada oito pixels e uma guia horizontal a cada linha durante o diagnóstico.
5. Salve uma composição-alvo indexada, antes de resolver os conflitos. Ela permite localizar perdas. Quando uma simplificação for deliberada, registre a decisão e atualize a referência aprovada para o teste final.

### 3.2 Desenho, contraste e retículas

- Comece por massas de cor e silhuetas. Escolha uma cor principal por material. Para uma camiseta verde, use o mesmo verde nos dois lados de uma mão. Remova reflexos fotográficos que fragmentem a superfície.
- Para estimar uma cor a partir da referência, amostre o interior da região, evitando a borda comprimida. Se usar distância de cor, compare em espaço perceptual e revise manualmente o contraste entre regiões vizinhas.
- Desenhe contornos de um pixel onde for suficiente. Preserve as aberturas dos olhos, a direção da pupila, a curva do sorriso, o espaço entre dedos e a separação entre objetos. Corrija saliências e cortes de oito pixels antes de adicionar textura.
- Para 50% de retícula, alterne duas cores quando `(x+y)%2 == 0`. Para 25%, use a segunda cor apenas quando `x%2 == 0 && y%2 == 0`. Mantenha a fase consistente. Restrinja a retícula a áreas largas, como céu ou metal. Se o contorno já consome uma das cores do bloco, ele pode servir como tom escuro.
- Confira a arte em 1× e 4×. Em 1×, leia a mensagem e reconheça a figura. Em 4×, procure falhas de um pixel. Use apenas vizinho mais próximo na ampliação de inspeção.

### 3.3 Letras, logotipos e selos

Transcreva a mensagem antes de desenhá-la. Preserve acentos, pontuação, aspas, ano e créditos. Se uma palavra estiver ilegível na fonte e alterar o sentido, sinalize a dúvida. Desenhe o texto em uma única cor sobre fundo contrastante. Não suavize as bordas.

- **Rodapé** — use glifos de 5×7 como ponto de partida. Reserve pelo menos uma coluna livre entre letras, amplie o intervalo entre palavras e centralize pela largura real. Faça caracteres específicos para acentos e sinais.
- **Título inclinado** — separe preenchimento, contorno e sombra. Dê prioridade ao espaço interno de A, B, O, P e R. Uma sombra curta precisa continuar fora das cavidades. Se duas letras se fundirem, aumente a separação ou reduza o traço.
- **Aro de um selo** — desenhe a inscrição em traços simples. Um glifo minúsculo rotacionado como fotografia perde partes das hastes. Gire os extremos dos traços, arredonde e rasterize linhas inteiras entre eles.

Para texto circular, use centro `(cx,cy)`, raio da linha média `r` e avanços em pixels. Se a largura total do texto for `L`, comece em `p = -L/2`. Para uma letra de avanço `a`, calcule `t = (p+a/2)/r` em radianos e avance `p += a`. Um espaço avança sem desenhar. Use `s = -1` no arco superior e `s = +1` no inferior. Para um ponto local `(u,v)` relativo ao centro da letra, com v positivo para baixo, aplique

```text
x = round(cx + (r + s*v)*sin(t) + u*cos(t))
y = round(cy + s*r*cos(t) + v*cos(t) - s*u*sin(t))
```

Isso mantém a leitura da esquerda para a direita nos dois arcos. Para um glifo 5×7, subtraia 2 da coluna e 3 da linha antes da transformação. Teste deslocamentos de até um pixel e pequenas variações de ângulo. Penalize primeiro o contato entre letras e a invasão dos aros, depois a irregularidade do alinhamento. Se o texto continuar apertado, aumente o raio ou redesenhe as letras estreitas. Um sprite pode recuperar uma cor perdida, mas não cria posições intermediárias entre pixels.

## 4. Resolver os conflitos de 8×1

Cada faixa começa em `x0 = x & ~7`. Os primeiros grupos são 0–7, 8–15 e 16–23. Uma janela de 4 a 11 atravessa duas unidades independentes. A linha imediatamente abaixo pode escolher outro par.

```text
para y de 0 a 191:
    para x0 de 0 a 248, passo 8:
        cores = conjunto(fundo[y][x0 : x0+8])
        se tamanho(cores) > 2:
            registrar x0, y, cores, camada e pixels prioritários
```

Para cada conflito, tente as opções seguintes e compare o resultado com os mesmos critérios de leitura.

1. Desloque o objeto ou uma borda. Experimente as oito fases horizontais, por exemplo de −3 a +4 pixels. Mova junto as máscaras ligadas ao objeto. Evite deformar texto e anatomia para economizar uma cor.
2. Reduza a quantidade de tons, use uma cor compartilhada ou simplifique uma textura. Teste mover um contorno em um pixel, encurtar uma sombra ou ajustar um intervalo.
3. Escolha as duas cores do fundo e guarde os pixels restantes numa máscara de correção. Dê peso maior a letras, olhos, dedos e contornos. O par mais frequente pode apagar um detalhe decisivo.
4. Agrupe os resíduos por cor e proximidade. Se a máscara exigir sprites demais, volte à composição. Nunca deixe um quantizador decidir sozinho o que desaparece.

**Exemplo realista** — um trecho de inscrição branca passa junto a um aro amarelo sobre preto. O grupo começa em x = 80, y = 40.

| Camada | Oito pixels, da esquerda para a direita |
|---|---|
| Composição desejada | `11FF11BB` |
| Fundo codificável | `111111BB` |
| Máscara branca, primeiras oito posições | `..##....` |
| Composição obtida | `11FF11BB` |

O fundo usa padrão `0x03` e byte de cor `0xB1`. O sprite branco cobre x = 82 e 83. Se a origem for (80,40), a primeira linha da metade esquerda da máscara vale `0x30`. A composição exibe três cores e o fundo continua válido. Não reaplique a regra de duas cores ao PNG composto.

## 5. Planejar sprites como correções locais

Um sprite 16×16 contém uma máscara de 256 bits e uma cor visível. Cada bit ligado desenha essa cor. Cada bit desligado deixa aparecer o que já estava por baixo. Sprites podem começar em qualquer X inteiro.

1. Faça uma lista de pixels em que a composição-alvo difere do fundo. Agrupe por índice de cor. Para cada grupo, procure retângulos de 16×16 que cubram o maior número de pixels prioritários.
2. Para cobrir pixels com extremos `xmin..xmax`, a origem X deve estar entre `xmax-15` e `xmin`. Intersecte com `0..240`. Aplique o mesmo cálculo em Y com `0..176`. Intervalo vazio exige outra máscara ou alteração do desenho.
3. Mantenha um vetor de 192 contadores, incluindo as reservas do jogo. Uma entrada em Y ocupa **todas as linhas de Y a Y+15**, inclusive linhas vazias da máscara. Aceite a entrada apenas se os 16 contadores estiverem abaixo de quatro antes da inserção.
4. Desloque a janela de 16×16 e compense os bits locais para manter os desenhos na mesma posição. Por exemplo, se o quinto sprite surgir em y = 155 e a correção só usar 156–163, teste começar em 156. Confira também as novas linhas inferiores.
5. Junte correções da mesma cor quando couberem na mesma janela. Se precisar de duas cores extras no mesmo ponto da tela, reserve entradas separadas. Revise as linhas saturadas antes de usar sprites com finalidade decorativa.
6. Se o orçamento acabar, priorize leitura, silhueta e expressão. Simplifique enfeites. Padrões reutilizados economizam VRAM, mas duas instâncias ainda contam como duas entradas.

Em uma linha com cinco sprites, as primeiras quatro entradas elegíveis têm prioridade. O quinto pode desaparecer só naquele trecho. O limite independe de os sprites estarem em lados opostos da tela. Em sobreposição de pixels opacos vence a entrada de menor índice. O utilitário evita essa ambiguidade rejeitando a sobreposição.

### Exemplos de decisões de arte

| Tela | Problema | Solução aplicada |
|---|---|---|
| MUAMBA V3 | Buracos pretos entre o polegar e a camisa | Redesenhar o contorno e usar uma máscara verde para completar o tecido. Retirar um fragmento de cenário que parecia parte da roupa. |
| WINNERS V3 | Letras brancas e aro dourado no mesmo bloco | Ampliar o selo, ajustar as letras laterais à grade e recuperar traços brancos com 11 sprites. A tela completa usa 31 e chega a quatro por linha. |

## 6. Codificação da VRAM

Este é o mapa padrão de SCREEN 2 usado pelo MSX BASIC. Os endereços são hexadecimais e os limites são inclusivos. Se o motor alterar os registradores de base das tabelas, adapte os endereços e a rotina de leitura.

| Faixa | Bytes | Uso |
|---|---:|---|
| 0000–17FF | 6.144 | Padrões do fundo |
| 1800–1AFF | 768 | Nomes ou posições dos padrões |
| 1B00–1B7F | 128 | Atributos de 32 sprites, SAT |
| 1B80–1FFF | 1.152 | Área não usada por este perfil no MSX1 |
| 2000–37FF | 6.144 | Cores dos padrões do fundo |
| 3800–3FFF | 2.048 | Padrões dos sprites |

### Fundo

Divida a tela em três bancos de 64 linhas. Na tabela de nomes grave a sequência 0 a 255 três vezes. Assim, cada uma das 768 células tem uma forma independente no respectivo banco. Para uma posição (x,y), use divisão inteira e as operações abaixo.

~~~text
nome = VRAM[0x1800 + (y >> 3)*32 + (x >> 3)]
off  = (y >> 6)*2048 + nome*8 + (y & 7)
bits = VRAM[off]
par  = VRAM[0x2000 + off]
cor  = (bits & (0x80 >> (x & 7))) ? (par >> 4) : (par & 15)
~~~

O bit 7 é o pixel da esquerda. Quando um bit vale 1, use os quatro bits superiores do byte de cor. Quando vale 0, use os quatro inferiores. O teste de referência é `bits=0x81`, `par=0xD1` → `D111111D`.

Com os nomes sequenciais acima, a escrita pode usar `off = (y >> 3)*256 + (x & ~7) + (y & 7)`. Para um grupo sólido, o utilitário grava padrão zero e repete a cor nos dois nibbles. Ao ler uma tela externa, consulte a tabela de nomes real.

### Sprites

A entrada n começa em `0x1B00 + 4*n`. Para um padrão lógico 16×16 de índice q, escreva os bytes na ordem abaixo.

| Posição | Valor | Observação |
|---|---|---|
| +0 | `(y-1) & 255` | O topo visível y = 0 usa 255. O valor 208 encerra a lista. |
| +1 | `x` | Neste perfil, X vai de 0 a 240. |
| +2 | `4*q` | O VDP numera padrões de 8×8. Um de 16×16 usa quatro consecutivos. |
| +3 | `cor & 15` | Uma cor de 1 a 15. Bit 7 de Early Clock desligado. |

Se houver menos de 32 entradas, grave `0xD0` no Y da primeira livre. Com 32, não grave um terminador fora da SAT. O índice lógico q vai de 0 a 63. O utilitário usa q = n.

Cada padrão ocupa 32 bytes a partir de `0x3800 + 32*q`. Grave primeiro as 16 linhas da metade esquerda e depois as 16 da direita. A ordem dos quadrantes é superior esquerdo, inferior esquerdo, superior direito e inferior direito. Para o pixel local (i,j) ligado, aplique

~~~text
endereço = 0x3800 + 32*q + (i >> 3)*16 + j
VRAM[endereço] |= 0x80 >> (i & 7)
~~~

### Arquivo SC2 e integração com o jogo

Use o cabeçalho de sete bytes `FE 00 00 FF 3F 00 00` seguido de 16.384 bytes de VRAM. O total é **16.391 bytes**. Depois do identificador FE, os três valores de 16 bits em ordem little-endian são início 0000, fim inclusivo 3FFF e execução 0000.

A extensão SC2 também é usada para arquivos mais curtos. Um arquivo que termina em 37FF não inclui as formas dos sprites. Para uma rotina de cópia direta em C ou Assembly, separe o cabeçalho antes de transferir a carga útil. Em BASIC, mantenha o cabeçalho.

**A carga completa sobrescreve toda a VRAM**, inclusive a SAT e a área que o motor pode usar para dados temporários. Se precisar preservar recursos, exporte faixas separadas e combine a SAT com a do jogo. Desative a atualização automática de sprites do motor durante a exibição ou atualize também a cópia da SAT que ele mantém em RAM. Configure o modo antes da carga e restaure os recursos necessários ao sair.

## 7. Fluxo executável

O utilitário no apêndice usa somente módulos internos do Node.js 24. Ele recebe arte indexada já separada, valida as restrições e gera o pacote de teste. A escolha de cores e o desenho das máscaras são decisões artísticas das etapas 3 a 5.

Salve o bloco JavaScript como `sc2.cjs`. Em Linux, também é possível extraí-lo do próprio Markdown com o comando abaixo.

~~~sh
awk '/^~~~javascript$/{p=1;next} p && /^~~~$/{exit} p' Guia-MSX1-SCREEN2.md > sc2.cjs
~~~

### Começar com uma imagem nova

Crie uma pasta de entrada com dois arquivos UTF-8.

- `fundo.txt` contém 192 linhas de 256 caracteres. Cada dígito hexadecimal de 1 a F é o índice de cor de um pixel do fundo. Não insira separadores, espaços, cabeçalhos ou linhas vazias.
- `sprites.json` contém uma lista em ordem de prioridade. Cada objeto tem x, y e c em decimal e uma máscara de 16 strings de 16 caracteres. Use `#` para um pixel opaco e `.` para transparente. Para uma tela sem sprites, grave `[]`.

Se o editor produzir um PNG indexado, confira a correspondência entre cada entrada da paleta e o índice do MSX. Muitos editores renumeram as entradas ao salvar. Gere o texto percorrendo a matriz de índices remapeados, em ordem de linha. Não use o PNG composto como se fosse o fundo.

**Teste mínimo reproduzível** — o comando abaixo cria o exemplo do aro da seção 4 em uma pasta nova. O restante da tela fica preto.

~~~sh
node <<'JS'
const fs=require('node:fs')
fs.mkdirSync('exemplo')
const rows=Array(192).fill('1'.repeat(256))
rows[40]='1'.repeat(80)+'111111BB'+'1'.repeat(168)
const mask=Array(16).fill('.'.repeat(16))
mask[0]='..##............'
fs.writeFileSync('exemplo/fundo.txt',rows.join('\n')+'\n')
fs.writeFileSync('exemplo/sprites.json',JSON.stringify([{x:80,y:40,c:15,mask}]))
JS
node sc2.cjs build exemplo saida
~~~

Para montar sua própria arte, substitua `exemplo` pela pasta de entrada. Escolha uma pasta de saída que ainda não exista a cada revisão.

### Revisar uma tela existente

~~~sh
node sc2.cjs split WINNERS3.SC2 camadas
node sc2.cjs build camadas revisao
~~~

O primeiro comando extrai as camadas. Edite-as antes do segundo se quiser uma nova versão. O modo `split` lê apenas o perfil completo definido aqui. Como o SC2 não registra o modo dos sprites, confirme que a tela foi criada com 16×16 sem ampliação. A reconstrução pode reorganizar padrões compartilhados e zerar bytes não usados. Guarde o original, especialmente se o jogo guardar dados na área livre.

### Arquivos gerados

| Arquivo | Conteúdo |
|---|---|
| `fundo.txt`, `sprites.json` | Camadas editáveis |
| `fundo.png` | Fundo sem sprites para localizar perdas |
| `TELA.png` | Composição decodificada em 256×192 |
| `linhas.csv` | Y, quantidade e índices dos sprites de cada linha |
| `TELA.SC2` | VRAM completa com cabeçalho, no modo build |
| `AUTOEXEC.BAS` | Carregador para Disk BASIC, no modo build |
| `TELA.DSK` | Imagem FAT12 de 720 KiB com o BASIC e o SC2, no modo build |

Para gerar a ampliação com ImageMagick 7, use `magick saida/TELA.png -scale 400% saida/TELA-4x.png`. Na versão 6, substitua `magick` por `convert`.

## 8. Verificação e entrega

### Testes automáticos

- [ ] Validar os 6.144 blocos do fundo. Informar X inicial, Y e índices de cor dos conflitos.
- [ ] Conferir máscaras, coordenadas, cores, ordem, terminador e teto de 32 entradas.
- [ ] Confirmar pico de até quatro sprites e conferir as linhas saturadas em `linhas.csv`.
- [ ] Decodificar padrões, nomes, cores, atributos e máscaras dos bytes finais. Comparar os 49.152 índices com a composição planejada. O modo build compara a composição das camadas de entrada com a decodificada.
- [ ] Comparar separadamente com o alvo artístico aprovado. A igualdade entre codificador e decodificador não detecta uma palavra transcrita incorretamente ou um dedo perdido antes da codificação.
- [ ] Conferir o conteúdo do disco. Se renomear o SC2, atualizar o nome 8.3 na raiz do disco e na instrução BLOAD.

### Teste no WebMSX, openMSX ou hardware

Escolha um MSX1 com 16 KiB de VRAM, interface de disco e Disk BASIC. Monte `TELA.DSK` no drive A e reinicie. Se for necessário iniciar manualmente, use `RUN "AUTOEXEC.BAS"`. O programa gerado equivale a

~~~basic
10 COLOR 15,1,1
20 SCREEN 2,2
30 BLOAD "TELA.SC2",S
40 IF STRIG(0)=0 THEN 40
50 SCREEN 0:END
~~~

O segundo 2 em `SCREEN 2,2` seleciona sprites 16×16 sem ampliação. O carregador aguarda a barra de espaço para sair. Observe a tela no tamanho de jogo, com o limite real de sprites por linha habilitado. Confira os olhos, letras, áreas de contato, bordas e cortes. Registre o emulador ou máquina usado e o resultado.

| Sintoma | Primeiro diagnóstico |
|---|---|
| Terceira cor detectada só no PNG final | Validar o fundo isolado e conferir a máscara de correção |
| Desaparece uma faixa de um sprite | Consultar a quinta entrada naquela linha e a ordem da SAT |
| Desenho correto um pixel abaixo | Conferir a gravação de Y menos um |
| Metades ou quadrantes trocados | Conferir ordem dos 32 bytes e multiplicação do padrão por quatro |
| Sprites ausentes | Conferir SCREEN, fim em 3FFF, cor zero, D0 prematuro e cópia da SAT pelo motor |
| Cores invertidas | Testar padrão 81 e cor D1. Conferir nibbles e ordem dos bits |
| Imagem repetida a cada 64 linhas | Conferir três bancos, tabela de nomes e configuração do VDP |
| Disco abre e a imagem não aparece | Conferir Disk BASIC, nomes no diretório e BLOAD com a opção S |

### Pacote recomendado

Entregue o PNG nativo, a prévia ampliada, o SC2, o DSK e um ZIP com BASIC, camadas, relatório e código de geração. Dê versões distintas às revisões. Registre textos conferidos, simplificações, total de sprites, pico, reservas do jogo, diferenças de pixels e testes efetivamente executados.

## 9. Referências técnicas

- [MSX Wiki — SCREEN 2](https://www.msx.org/wiki/SCREEN_2) — mapa de VRAM, bancos e organização dos padrões.
- [MSX Wiki — SCREEN](https://www.msx.org/wiki/SCREEN) e [SPRITE$](https://www.msx.org/wiki/SPRITE%24%28%29) — seleção do modo e padrões de sprites em BASIC.
- [Notas técnicas sobre o TMS9918A, seção 4](https://github.com/cbmeeks/TMS9918/blob/master/tms9918a.txt) — coordenadas, limites, atributos e padrões.
- [MSX Wiki — formatos de arquivo do MSX BASIC](https://www.msx.org/wiki/MSX-BASIC_file_formats) e [BLOAD](https://www.msx.org/wiki/BLOAD) — cabeçalho binário e carga em VRAM.
- [Paul Wratt — MSX color palettes](https://paulwratt.github.io/programmers-palettes/HW-MSX/HW-MSX-palettes.html) — valores RGB de referência.

<a id="utilitario"></a>

## Apêndice — montador e verificador de SCREEN 2

Arquivo `sc2.cjs`. O programa para no primeiro erro. Corrija a origem indicada e execute novamente. A rotina de disco é específica para os dois arquivos produzidos por este exemplo.

~~~javascript
const fs = require('node:fs')
const path = require('node:path')
const z = require('node:zlib')
const [op, src, dest] = process.argv.slice(2)
function check(ok, msg) { if (!ok) throw Error(msg) }
const head = Buffer.from('fe0000ff3f0000','hex')
const pal = Buffer.from('0000000101013eb84974d07d5955e08076f1b95e5165dbef'+
  'db6559ff897dccc35eded0873aa241b766b5ccccccffffff','hex')
function png(p) {
  function u(n) { const a=Buffer.alloc(4); a.writeUInt32BE(n); return a }
  function chunk(t,b) {
    const data=Buffer.concat([Buffer.from(t),b])
    return Buffer.concat([u(b.length),data,u(z.crc32(data))])
  }
  const rows=Buffer.alloc(257*192)
  for(let y=0;y<192;y++) p.copy(rows,257*y+1,256*y,256*y+256)
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([u(256),u(192),Buffer.from([8,3,0,0,0])])),
    chunk('PLTE',pal),chunk('IDAT',z.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))])
}
function render(bg,ss) {
  check(Array.isArray(ss) && ss.length<=32,'Lista inválida ou mais de 32 sprites')
  const img=Buffer.from(bg), used=new Map(), lines=Array.from({length:192},()=>[])
  ss.forEach(({x,y,c,mask},n)=>{
    check([x,y,c].every(Number.isInteger) && x>=0 && x<=240 && y>=0 && y<=176 &&
      c>=1 && c<=15,'Posição ou cor inválida no sprite '+n)
    check(Array.isArray(mask) && mask.length===16 &&
      mask.every(r=>typeof r==='string' && /^[.#]{16}$/.test(r)) &&
      mask.some(r=>r.includes('#')),'Máscara inválida ou vazia no sprite '+n)
    mask.forEach((r,j)=>{
      const ids=lines[y+j]
      ids.push(n)
      check(ids.length<=4,'Quinto sprite em y='+(y+j)+' — índices '+ids)
      for(let i=0;i<16;i++) if(r[i]==='#') {
        const k=(y+j)*256+x+i
        check(!used.has(k),'Sobreposição em '+(x+i)+','+(y+j)+' — '+used.get(k)+' e '+n)
        img[k]=c; used.set(k,n)
      }
    })
  })
  return {img,lines}
}
function encode(bg,ss) {
  const v=Buffer.alloc(16384)
  for(let i=0;i<768;i++) v[0x1800+i]=i&255
  for(let y=0;y<192;y++) for(let x=0;x<256;x+=8) {
    const k=256*y+x, a=bg.subarray(k,k+8)
    const cs=[...new Set(a)].sort((a,b)=>a-b)
    check(cs.length<=2 && cs[0]>=1 && cs.at(-1)<=15,
      'Bloco inválido x='+x+'..'+(x+7)+' y='+y+' cores '+cs)
    const off=(y>>3)*256+x+(y&7)
    let bits=0
    for(const c of a) bits=(bits<<1)|Number(c!==cs[0])
    v[off]=bits
    v[0x2000+off]=(cs.at(-1)<<4)|cs[0]
  }
  ss.forEach(({x,y,c,mask},n)=>{
    v.set([(y-1)&255,x,4*n,c],0x1b00+4*n)
    mask.forEach((r,j)=>{
      for(let i=0;i<16;i++) if(r[i]==='#')
        v[0x3800+n*32+(i>>3)*16+j]|=128>>(i&7)
    })
  })
  if(ss.length<32) v[0x1b00+ss.length*4]=208
  return Buffer.concat([head,v])
}
function decode(file) {
  check(file.length===16391 && file.subarray(0,7).equals(head),'Esperado SC2 completo de 16 KiB + 7')
  const v=file.subarray(7), bg=Buffer.alloc(49152), ss=[]
  for(let k=0;k<bg.length;k++) {
    const x=k&255, y=k>>8
    const tile=v[0x1800+(y>>3)*32+(x>>3)]
    const off=(y>>6)*2048+tile*8+(y&7)
    bg[k]=(v[0x2000+off]>>((v[off]&(128>>(x&7)))?4:0))&15
    check(bg[k]!==0,'Cor 0 no fundo em '+x+','+y)
  }
  for(let n=0;n<32;n++) {
    const a=0x1b00+n*4, sy=v[a]
    if(sy===208) break
    const x=v[a+1], y=(sy+1)&255, t=v[a+2], c=v[a+3]
    check(!(t&3) && !(c&240),'Atributos fora do perfil no sprite '+n)
    const mask=[]
    for(let j=0;j<16;j++) {
      let row=''
      for(let i=0;i<16;i++) {
        const bits=v[0x3800+8*t+16*(i>>3)+j]
        row+=(bits&(128>>(i&7)))?'#':'.'
      }
      mask.push(row)
    }
    ss.push({x,y,c,mask})
  }
  return {bg,ss}
}
function read(dir,name) { return fs.readFileSync(path.join(dir,name),'utf8') }
function main() {
  check(src && dest && ['build','split'].includes(op),'Uso: node sc2.cjs build|split origem pasta-nova')
  check(!fs.existsSync(dest),'Escolha uma pasta de saída nova')
  let file, expected
  if(op==='build') {
    const rows=read(src,'fundo.txt').trimEnd().split(/\r?\n/)
    check(rows.length===192 && rows.every(r=>/^[1-9A-Fa-f]{256}$/.test(r)),
      'fundo.txt requer 192 linhas de 256 dígitos entre 1 e F')
    const bg=Buffer.from([...rows.join('')].map(h=>parseInt(h,16)))
    const ss=JSON.parse(read(src,'sprites.json'))
    expected=render(bg,ss).img
    file=encode(bg,ss)
  } else file=fs.readFileSync(src)
  const {bg,ss}=decode(file), {img,lines}=render(bg,ss)
  if(expected) check(expected.equals(img),'A composição mudou na codificação')
  fs.mkdirSync(dest,{recursive:true})
  function save(name,data) { fs.writeFileSync(path.join(dest,name),data) }
  const hex=[...bg].map(n=>n.toString(16)).join('').toUpperCase()
  save('fundo.txt',hex.match(/.{256}/g).join('\n')+'\n')
  save('sprites.json',JSON.stringify(ss,null,2)+'\n')
  save('fundo.png',png(bg)); save('TELA.png',png(img))
  save('linhas.csv','y,quantidade,indices\n'+lines.map((l,y)=>[y,l.length,l.join(' ')].join(',')).join('\n')+'\n')
  if(op==='build') {
    save('TELA.SC2',file)
    save('AUTOEXEC.BAS','10 COLOR 15,1,1\r\n20 SCREEN 2,2\r\n30 BLOAD "TELA.SC2",S\r\n40 IF STRIG(0)=0 THEN 40\r\n50 SCREEN 0:END\r\n\x1a')
    save("TELA.DSK",disk720(fs.readFileSync(path.join(dest,"AUTOEXEC.BAS")),file))
  }
  console.log({blocos:6144,sprites:ss.length,pico:Math.max(...lines.map(l=>l.length)),pixels:img.length})
}
function disk720(bas,sc2) {
  const disk=Buffer.alloc(720*1024),fat=disk.subarray(512,2048)
  disk.write('MSX1ART ',3)
  disk.set(Buffer.from('0002020100027000a005f90300090002000000','hex'),11)
  disk[30]=201; disk[510]=85; disk[511]=170
  fat.set([249,255,255])
  let k=2
  function add(n,name,buf) {
    const off=3584+32*n
    disk.write(name,off); disk[off+11]=32
    disk.writeUInt16LE(0x2821,off+24)
    disk.writeUInt16LE(k,off+26)
    disk.writeUInt32LE(buf.length,off+28)
    buf.copy(disk,7168+(k-2)*1024)
    for(let j=0;j<buf.length;j+=1024,k++) {
      const next=j+1024>=buf.length?4095:k+1, f=(3*k)>>1
      if(k&1) { fat[f]|=next<<4; fat[f+1]=next>>4 }
      else { fat[f]=next; fat[f+1]=next>>8 }
    }
  }
  add(0,'AUTOEXECBAS',bas); add(1,'TELA    SC2',sc2)
  fat.copy(disk,2048)
  return disk
}
main()
~~~
