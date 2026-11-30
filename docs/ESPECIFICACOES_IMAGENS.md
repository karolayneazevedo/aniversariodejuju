# Especificações das imagens: K-POP UNIVERSE

**Regras para todas as imagens**
- PNG.
- **Sem texto, sem logotipo, sem moldura e sem interface.**
- Uma coisa por imagem.
- Pode gerar maior que o tamanho pedido: o comando `pnpm art` reduz e otimiza. **Não gere menor.**
- Os prompts não citam nomes de personagens nem filmes.

Na coluna **Fundo**: **transparente** = PNG com alpha, sem cenário, só a figura. **Cheio** = imagem inteira, de ponta a ponta.

## 1. Cartas da Memória: 20 imagens
| O quê | Tamanho mínimo | Proporção | Fundo | Pasta / nome |
|---|---|---|---|---|
| 9 retratos (peito para cima) + 10 símbolos + 1 verso | **1024 × 1365** | 3:4 vertical | cheio, degradê roxo escuro → violeta com brilhos | `imagensgpt_jogo1/cartas/01.png` … `20.png` |

Prompts: `docs/prompts/PEDIDO_PARA_GPT_CARTAS.md`. No jogo, cada carta vira 600 × 800.

**Chibis de corpo inteiro (fundo branco ou xadrez):** `pnpm art imagensgpt_jogo1/cartas/<id>-chibi.jpeg chibi` tira o fundo e monta a carta sobre o degradê roxo. Use `--buracos` só se sobrar branco preso entre braço e corpo, e nunca em personagem com roupa branca. Use `--adesivo` em desenhos de traço escuro, que somem no roxo: ele põe uma borda branca em volta. Use `--escuro` quando o fundo for escuro com brilho em degradê (PNG já transparente dispensa opção). Cartas de dupla ou grupo precisam de um nome na lista `SPECIAL` de `src/games/memory/MemoryGame.tsx`.

## 2. Personagens: 9 personagens × 3 imagens
| O quê | Tamanho mínimo | Proporção | Fundo | Nome |
|---|---|---|---|---|
| Ficha de referência (frente, lado, costas e 3 rostos) | **1920 × 1080** | 16:9 horizontal | cinza-claro liso | `<id>-ficha.png` (só referência, não entra no jogo) |
| Palco: corpo inteiro, figurino de show | **1024 × 1536** | 2:3 vertical | **transparente** | `<id>-palco.png` |
| Missão: corpo inteiro com item mágico | **1024 × 1536** | 2:3 vertical | **transparente** | `<id>-missao.png` |

- **Ids:** rumi, zoey, mira, iris, jinu, abby, mystery, baby, romance.
- **Pasta:** `imagensgpt_personagens/`.
- **Prompts:** `docs/prompts/PROMPTS_PERSONAGENS_DETALHADOS.md`.
- **Cuidados:** cabeça e pés inteiros na imagem, com margem em volta, e um personagem só por imagem.

## 3. Criaturas da Arena: 7 imagens
| Tamanho mínimo | Proporção | Fundo | Pasta / nome |
|---|---|---|---|
| **1024 × 1024** | 1:1 | **transparente** | `imagensgpt_criaturas/criatura-<nome>.png` |

Sombrinha, Estático, Desafinado, Ecoador, Golem, Rei das Sombras e a purificada. Prompts na seção 3 de `PROMPTS_PERSONAGENS_E_ELEMENTOS.md`.

## 4. Elementos mágicos: 18 imagens
| Tamanho mínimo | Proporção | Fundo | Pasta / nome |
|---|---|---|---|
| **1024 × 1024** | 1:1 | **transparente** | `imagensgpt_elementos/<nome>.png` |

Itens de poder, cristais, Véu de Luz, portal, as 7 notas e o talismã. Prompts na seção 2 de `PROMPTS_PERSONAGENS_E_ELEMENTOS.md`.

## 5. Cenários: 9 ambientes × 2 formatos
| Formato | Tamanho mínimo | Proporção | Uso |
|---|---|---|---|
| Celular (principal) | **1080 × 1920** | 9:16 vertical | celular em pé |
| Computador | **1920 × 1080** | 16:9 horizontal | tablet e computador |

- **Pasta:** `imagensgpt_cenarios/`.
- **Nomes:** `<cenario>-vertical.png` e `<cenario>-horizontal.png`.
- **Regras dos cenários:**
  - **Sem personagens e sem pessoas em primeiro plano.** Plateia só como silhueta distante.
  - **Sem texto em letreiros.** Os neons devem ser símbolos, como estrelas, corações e notas.
  - **O centro da imagem deve ser mais escuro e calmo**, porque os botões e as cartas ficam por cima. O detalhe fica nas bordas e no fundo.
  - **No formato vertical**, a parte de baixo (cerca de 1/3) deve ser chão ou palco liso, porque é onde os personagens "pisam".

| Cenário (nome do arquivo) | Onde aparece | Descrição para o prompt |
|---|---|---|
| `kpop-city` | Tela inicial e mapa | Cidade futurista inspirada em Seul à noite: torre de TV iluminada ao fundo, prédios com telões e letreiros neon de símbolos (estrelas, corações, notas), ponte com luzes refletindo no rio, aurora rosa e ciano no céu estrelado, cúpula translúcida de hexágonos de luz dourada (o Véu de Luz) cobrindo a cidade bem de leve. |
| `academia-idol` | Quiz | Sala de treino de idols: parede de espelhos, piso de madeira clara, barras de dança, painéis holográficos flutuando com notas musicais, quadro com estrelas, janelões com a cidade neon à noite. |
| `palco-estrelas` | Desafio das Estrelas | Palco escuro de show com grandes cristais luminosos dispostos em semicírculo no chão, feixes de luz coloridos, telões com padrões de estrelas, céu estrelado acima. |
| `arena-magica` | Arena Mágica | Arena mística ao ar livre à noite: plataforma circular de pedra com símbolos de luz, cristais flutuantes, portais de energia nas laterais, céu roxo com névoa sombria nas bordas, luz dourada protegendo o centro. |
| `sala-memoria` | Memória Mágica | Salão encantado: cartas de luz flutuando ao redor, estantes com cristais, símbolos mágicos brilhando no piso, lustre de cristal, tons de roxo e lavanda. |
| `palco-superstar` | Dance Challenge | Grande palco de show de K-pop: passarela iluminada, piso de LED colorido, canhões de luz, fumaça, plateia em silhueta distante com lightsticks coloridos, telões com padrões abstratos. |
| `agencia-detetives` | Detetives Musicais | Escritório de detetive mágico à noite: mesa com lupa, mapas, pistas presas por fios vermelhos num quadro, luminária, janela com a cidade neon e chuva leve, tons azul e violeta. |
| `camarim-idol` | Idol Creator | Camarim de estrela pop: espelho com moldura de lâmpadas, araras de roupas brilhantes, prateleiras de acessórios e sapatos, cadeira de maquiagem, luzinhas penduradas, tons rosa e lavanda. |
| `salao-conquistas` | Conquistas e certificados | Salão de troféus mágico: pedestais de cristal vazios em semicírculo (para as 7 notas e as medalhas), cortinas de veludo violeta, luz dourada vinda de cima, partículas brilhando. |

**Final do prompt de cenário** (cole no fim de cada um):
> Estilo de filme de animação 3D de cinema, iluminação de cinema, cores roxo profundo, violeta, rosa neon, ciano e dourado, profundidade e atmosfera. Sem personagens, sem pessoas em primeiro plano, sem texto e sem letreiros com palavras. Centro da imagem mais escuro e limpo para colocar botões por cima. Formato [vertical 9:16 | horizontal 16:9].

## Ordem sugerida (o que dá mais resultado no jogo primeiro)
1. `kpop-city` vertical e horizontal: a primeira coisa que a Juju vê.
2. Os 9 personagens **de palco**: aparecem no início, no mapa, nos personagens e na dança.
3. As 20 cartas da Memória.
4. Os cenários dos outros jogos.
5. Criaturas, missão e elementos.
