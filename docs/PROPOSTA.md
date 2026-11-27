# K-POP UNIVERSE — THE SEVEN LOST NOTES
## Proposta inicial (Primeira Tarefa) — para aprovação

> ⚠️ **Atualização de 27/11 (decisão da dona do projeto):** o jogo usa a **temática e os nomes de personagens do filme**. Esta tabela substitui os nomes abaixo:
>
> | Na proposta | Agora | Grupo |
> |---|---|---|
> | Lyra | **Rumi** | PRISMA: idols **caçadoras de demônios** que cantam para manter o **Véu de Luz** |
> | Taya | **Zoey** | PRISMA |
> | Selene | **Mira** | PRISMA |
> | Íris | **Íris** | PRISMA |
> | Orion | **Jinu** | **ECLIPSE**: boy band de **demônios** (antes SOLARIS) |
> | Blaze | **Abby** | ECLIPSE |
> | Kael | **Mystery** | ECLIPSE |
> | Rio | **Baby** | ECLIPSE |
> | Echo | **Romance** | ECLIPSE |
> | Maestro Silêncio | **Rei das Sombras** | vilão que comanda a ECLIPSE |
>
> **Continua original:** aparência, figurinos, poderes, logo, músicas e os nomes dos grupos. Não usar Huntrix, Saja Boys, Honmoon, Gwi-Ma, arte, logo nem letras do filme. O site mostra o aviso "jogo feito por fã, sem fins lucrativos".
> Fonte de verdade dos dados: `src/data/characters.ts`.

> Status original: aguardando aprovação. Nenhuma arte definitiva foi gerada ainda.
> Prévia navegável do conceito (logo, tela inicial, elenco em esboço vetorial): `npm run dev` na pasta do projeto.

---

## 0. Decisões e limites que precisam estar claros

1. **Forma de acesso:** site-jogo online em URL HTTPS pública (Vercel). Abre direto no navegador pelo QR Code. Sem instalação, sem PWA instalável, sem login e sem pedidos de permissão. Um Service Worker só entra se for para cache e desempenho, sem nenhum aviso de instalação.
2. **Arte 3D cinematográfica:** eu (Claude) **não gero imagens raster**. Escrevo código, SVG e animações. O fluxo proposto é:
   - Para cada asset, eu escrevo um **prompt de geração** preciso, baseado na ficha do personagem. Você gera a imagem no ChatGPT ou em outra ferramenta de imagem e salva o arquivo com o nome padronizado em `public/assets/...`.
   - O jogo usa um **manifesto de assets com fallback**: enquanto o PNG/WebP definitivo não existe, aparece um placeholder vetorial coerente (o esboço que já está na prévia). Quando o arquivo chega, ele substitui o placeholder sem mudar código.
3. **Idol Creator:** imagens 3D geradas por IA não se encaixam como peças intercambiáveis (cabelo, roupa e acessório gerados separadamente nunca alinham). Proposta: o criador usa **ilustração vetorial em camadas, estilo 2.5D** (gradientes, brilho, sombras suaves), na mesma paleta e com os mesmos símbolos. O card final recebe moldura e fundo "premium" gerados. É a única forma de o criador funcionar de verdade no celular.
4. **Originalidade:** nenhum nome, silhueta ou figurino de *KPop Demon Hunters* (Huntrix, Saja Boys, Rumi, Jinu etc.). Evitei de propósito: líder com trança roxa, trio de garotas, boy band de demônios de terno preto com chapéu. Aqui **os dois grupos são heróis aliados**, e o vilão é outra coisa (ver §4).
5. **Ambiente local:** a máquina tem Node 18 e não tem pnpm. Para usar pnpm e a versão atual do Vite, recomendo instalar **Node 22 LTS** (a Vercel também usa Node 20+). Detalhes em §8.

---

## 1. Conceito dos dois grupos

| | **PRISMA** (grupo feminino, 4) | **SOLARIS** (grupo masculino, 5) |
|---|---|---|
| Tema | Cristais e luz refratada | Astros, constelações e órbitas |
| Papel na história | Guardiãs dos portais: protegem e abrem caminho | Caçadores de criaturas: rastreiam e purificam |
| Emblema | Diamante prismático com feixe de 4 cores | Sol com anel orbital e 5 pontos |
| Linguagem de figurino | Branco perolado com metal **rosé-dourado**, tule e vinil **holográfico**, cristais embutidos em ombreiras, cintos e botas. Assimetria (uma manga, uma ombreira) | Azul-noturno com **bordado de constelações dourado**, gola alta, arreios de couro, detalhes em LED, luvas sem dedos. Cortes longos e retos |
| Coordenação | Cada uma tem 1 cristal da cor pessoal no peito; todas usam a mesma ombreira-prisma | Todos têm o anel orbital em algum lugar (broche, brinco, cinto) e a constelação pessoal bordada nas costas |
| Formato de silhueta | Curvas e camadas (saias, capas curtas, laços) | Linhas verticais e ombros marcados (casacos longos, jaquetas cropped) |
| Cor do grupo | Rosa neon `#F45BB5` + branco perolado `#FFF8FF` | Azul elétrico `#4A7DFF` + dourado `#FFD66B` |

Cada personagem tem **dois figurinos**: *Palco* (show) e *Missão* (versão de combate mágico com proteções e o item de poder ativado).

---

## 2. PRISMA — as quatro guerreiras idols

### 2.1 LYRA — Líder
- **Personalidade:** confiante, estratégica e protetora. Fala pouco e decide rápido. Leva o grupo nas costas, mas tem medo de errar.
- **Rosto:** formato oval, sobrancelhas retas e definidas, olhos grandes **âmbar-dourado** com íris em estrela, pinta discreta sob o olho esquerdo. Sorriso de canto.
- **Cabelo:** **platinado perolado** em rabo de cavalo altíssimo, longo, com **pontas em gradiente rosé-dourado**. Duas mechas soltas emoldurando o rosto. Presilha-cristal em forma de estrela de 8 pontas.
- **Figurino de palco:** jaqueta cropped branca com ombreira dourada só no ombro direito, corset de vinil holográfico, saia plissada em camadas (branco, rosé e tule iridescente), botas de cano alto brancas com salto de cristal.
- **Figurino de missão:** body branco com placas douradas no peito e nos antebraços, capa curta assimétrica que brilha por dentro, luvas longas douradas.
- **Cor principal:** dourado `#FFD66B` + branco perolado.
- **Símbolo:** estrela de 8 pontas.
- **Poder:** **Escudo Prismático**, que levanta paredes hexagonais de luz que refletem ataques.
- **Item:** **Cetro-Microfone de Cristal**. Microfone de show que se estende em um cetro com cristal na ponta.
- **Pose característica:** cetro erguido na diagonal, mão livre na cintura, peso numa perna só, olhar por cima do ombro.

### 2.2 TAYA — Energia
- **Personalidade:** alegre, impulsiva e barulhenta. Corre antes de pensar e contagia todo mundo.
- **Rosto:** redondo, sardas cor-de-rosa no nariz, olhos **rosa-magenta** enormes, sobrancelhas arqueadas. Boca aberta rindo, mostrando os dentes.
- **Cabelo:** **rosa neon** em corte bob repicado na altura do queixo, com **dois mini rabinhos espetados** no topo. Franja reta curta com uma mecha laranja.
- **Figurino de palco:** jaqueta *varsity* oversized rosa e branca com o número 04 e o emblema PRISMA, top esportivo holográfico, short com suspensórios soltos, meias listradas e tênis plataforma com LED.
- **Figurino de missão:** a mesma jaqueta com mangas cortadas, joelheiras de cristal rosa e **luvas-tambor** ativadas.
- **Cor principal:** rosa neon `#F45BB5`.
- **Símbolo:** coração com raio.
- **Poder:** **Rajada Rítmica**, ondas de choque em forma de coração disparadas no tempo da batida.
- **Item:** **Luvas-Tambor**, manoplas que viram tambores luminosos.
- **Pose característica:** no ar, pulando, uma perna dobrada, sinal de "V" ao lado do olho.

### 2.3 SELENE — Mistério
- **Personalidade:** elegante, observadora e inteligente. Fala baixo, percebe tudo e adora enigmas.
- **Rosto:** traços finos, queixo pontudo, olhos alongados **azul-gelo** com cílios marcados. Expressão serena, meio sorriso.
- **Cabelo:** **azul-meia-noite** muito longo e liso, **corte hime** (franja reta e mechas laterais na altura do queixo), com **fios prateados** que brilham como estrelas. Tiara fina de lua crescente.
- **Figurino de palco:** sobretudo longo assimétrico azul-noturno com gola alta e forro iridescente, macacão justo com recortes de cristal azul, meia-calça holográfica e botas de salto.
- **Figurino de missão:** sobretudo transformado em capa com cauda de cristais suspensos e manopla de cristal no braço esquerdo.
- **Cor principal:** azul elétrico `#4A7DFF` + ciano `#54DFF0`.
- **Símbolo:** lua crescente com cristal.
- **Poder:** **Visão de Cristal**, que controla cristais azuis e revela o que está escondido. É o exemplo do enigma do briefing.
- **Item:** **Leque de Lâminas de Cristal**, que se abre em leque e se separa em cristais flutuantes.
- **Pose característica:** leque aberto cobrindo metade do rosto, olhar de lado, cristais girando em volta.

### 2.4 ÍRIS — Criatividade
- **Personalidade:** expressiva, ousada e imprevisível. Inventa moda, desenha em tudo e nunca repete o visual.
- **Rosto:** em formato de coração, olhos **heterocromáticos** (um lilás, um verde-menta), adesivos brilhantes de estrela na bochecha, sorriso travesso.
- **Cabelo:** ondulado na altura dos ombros, **lavanda** com mechas em bloco **menta e rosa claro**, meio preso em coque bagunçado atravessado por **dois pincéis**.
- **Figurino de palco:** jaqueta *patchwork* com respingos de tinta neon, saia de tule sobre calça cargo, botas desencontradas (uma roxa, uma menta) e muitas pulseiras.
- **Figurino de missão:** jardineira com bolsos de tinta luminosa e capa de "tela de pintura" que muda de padrão.
- **Cor principal:** lavanda `#BDA7FF` com acentos multicoloridos.
- **Símbolo:** espiral de arco-íris.
- **Poder:** **Pincel Holográfico**. O que ela desenha no ar vira real por alguns segundos (pontes, escudos, borboletas).
- **Item:** **Pincel-Varinha** com cerdas de luz.
- **Pose característica:** girando, deixando um arco de tinta luminosa no ar com o pincel, língua de fora.

---

## 3. SOLARIS — os cinco idols mágicos

### 3.1 ORION — Líder
- **Personalidade:** calmo, responsável e gentil. É o "irmão mais velho" que nunca levanta a voz.
- **Rosto:** maxilar definido, olhos **dourados** tranquilos, sobrancelhas grossas, sorriso fechado e acolhedor.
- **Cabelo:** **azul-marinho** texturizado, penteado para trás no topo com laterais curtas, **uma mecha dourada** caindo na testa.
- **Figurino de palco:** casaco longo azul-noturno com **constelação de Órion bordada em dourado** nas costas, gola alta, arreio de couro no peito com broche do anel orbital, calça reta e botas militares.
- **Figurino de missão:** ombreiras de metal dourado e capa curta estrelada.
- **Cor principal:** azul noturno `#10182F` + dourado.
- **Símbolo:** três estrelas alinhadas (o cinturão).
- **Poder:** **Rede Estelar**, que liga estrelas em redes de luz que prendem criaturas sem machucar.
- **Item:** **Arco Estelar**, um arco de luz cujas flechas são notas musicais.
- **Pose característica:** mão no peito, a outra apontando para o céu, casaco ao vento.

### 3.2 BLAZE — Energia / Rapper
- **Personalidade:** engraçado, competitivo e exagerado. Desafia todo mundo para tudo.
- **Rosto:** sorriso enorme com caninos à mostra, olhos **laranja-fogo**, curativo de estrela no nariz.
- **Cabelo:** **vermelho-coral espetado** com pontas amarelas como chamas, faixa esportiva preta na testa.
- **Figurino de palco:** moletom sem mangas com capuz, correntes douradas, calça larga com faixas refletivas e tênis cano alto gigante.
- **Figurino de missão:** braçadeiras de metal que soltam faíscas e a caixa de som nas costas.
- **Cor principal:** coral/laranja `#FF8A5C` (acento extra da paleta).
- **Símbolo:** sol em chamas.
- **Poder:** **Batida Solar**, ondas sonoras de luz quente.
- **Item:** **Boombox-Escudo**, uma caixa de som que vira escudo.
- **Pose característica:** agachado, apontando para a câmera, boné virado para trás.

### 3.3 KAEL — Mistério / Dançarino principal
- **Personalidade:** reservado e focado. Expressa tudo dançando e é secretamente muito engraçado.
- **Rosto:** traços afiados, olhos **ciano** com reflexo prateado, piercing de anel orbital na orelha.
- **Cabelo:** **branco-prateado** em *wolf cut* com franja longa **cobrindo um olho**.
- **Figurino de palco:** jaqueta cropped de uma manga só, regata de malha, luvas sem dedos, calça larga com correntes e fivelas.
- **Figurino de missão:** faixas de vento luminosas nos braços e máscara meia-face de cristal.
- **Cor principal:** ciano `#54DFF0`.
- **Símbolo:** espiral de vento.
- **Poder:** **Passo do Vento**, um teleporte curto deixando um rastro de luz.
- **Item:** **Chakram de Luz**, um disco anelar que volta à mão.
- **Pose característica:** no meio de um giro, um braço estendido, cabelo e rastro de vento em movimento.

### 3.4 RIO — Caçula / Cuidador
- **Personalidade:** doce, otimista e curioso. Faz amizade até com as criaturas.
- **Rosto:** bochechas cheias, olhos **verde-menta** brilhantes e redondos, covinhas.
- **Cabelo:** **verde-menta** em cachos fofos e volumosos, com duas presilhas de estrela.
- **Figurino de palco:** cardigan pastel oversized sobre camiseta com estampa luminosa, bermuda, meias altas e tênis plataforma.
- **Figurino de missão:** colete com bolsos de cristais de cura e fones de ouvido com orelhinhas.
- **Cor principal:** verde-menta `#5FF5C8` (acento extra).
- **Símbolo:** nota musical com folha.
- **Poder:** **Melodia Curadora**, que recupera energia dos aliados.
- **Item:** **Keytar Luminoso**.
- **Pose característica:** coração com as mãos, piscando, inclinado para a frente.

### 3.5 ECHO — Criatividade / Tecnologia
- **Personalidade:** inventor, cheio de ideias e distraído. Fala rápido e constrói gadgets.
- **Rosto:** olhos **violeta** atrás de um **visor holográfico** transparente, sorriso torto.
- **Cabelo:** **violeta** em *two-block*, com o topo desfiado e **headset** de microfone sempre na cabeça.
- **Figurino de palco:** colete *techwear* com painéis de LED que mostram ondas sonoras, camisa preta com gola alta, luvas táteis e calça com bolsos.
- **Figurino de missão:** **drone-microfone** flutuando ao lado e mochila de antenas.
- **Cor principal:** violeta `#7138C8`.
- **Símbolo:** onda sonora em círculo.
- **Poder:** **Eco Holográfico**, que cria cópias de luz de si mesmo para confundir criaturas.
- **Item:** **Drone-Microfone "Bip"**, com olhinhos de LED e personalidade própria (mascote).
- **Pose característica:** mão no headset, a outra estendida com holograma de onda sonora, Bip ao lado.

---

## 4. Criaturas e antagonista

O vilão **não é mau por natureza**. O **Maestro Silêncio** é um ser feito de estática que sente dor com o barulho e roubou as sete notas para "desligar" a música. No final, a criança devolve as notas e ele aprende a gostar de música baixinha (final de reconciliação). As criaturas não são "destruídas": quando vencidas, **se purificam** e viram uma notinha fofa que sai voando. Sem violência gráfica.

| Criatura | Aparência / cor | Personalidade | Poder | Fraqueza | Dificuldade |
|---|---|---|---|---|---|
| **Sombrinhas** | Bolinha de fumaça roxa com um olho grande, roxo `#3B2470` | Medrosas e risonhas | Roubam sons pequenos | Luz | ★ |
| **Estáticos** | Cubos de chuvisco de TV cinza-azulado com olhos pixelados | Ranzinzas | Embaralham o ritmo | Batida forte e constante | ★★ |
| **Desafinados** | Duendinhos verde-limão com chifres de diapasão tortos | Bagunceiros | Fazem tudo soar errado | Harmonia (cura) | ★★ |
| **Ecoadores** | Morceguinhos com asas de alto-falante, magenta escuro | Imitadores | Copiam o último movimento | Ser surpreendidos (variar ações) | ★★★ |
| **Golem de Cristal Rachado** | Guardião de cristal lilás com rachaduras escuras | Sonolento e teimoso | Defesa altíssima | Melodia (quebra a defesa) | ★★★ |
| **Maestro Silêncio** | Figura alta de manto de estática, batuta de gelo, rosto de máscara vazia | Triste e solitário | Silencia poderes por 1 turno | As sete notas juntas | Chefe ★★★★ |

---

## 5. Logo

- **Palavra principal "K★POP":** tipografia arredondada e pesada (**Fredoka Bold**), letras com gradiente branco perolado → rosa neon → violeta, contorno roxo-profundo e bisel brilhante. O hífen vira uma **estrela-cristal de 7 pontas** dourada (as sete notas).
- **"UNIVERSE":** caixa alta espaçada, ciano com brilho neon, embaixo.
- **Faixa "THE SEVEN LOST NOTES":** fita curva em azul-noturno com borda dourada.
- **Órbita:** um anel elíptico atravessa o logo com **7 notinhas coloridas**. Cada nota tem a cor da sua missão; as notas aparecem apagadas e "acendem" conforme a criança conquista. O logo vira **indicador de progresso**.
- **Ícone (favicon):** só a estrela-cristal de 7 pontas dentro do anel orbital.
- **Cores das notas:** Sabedoria **dourado**, Memória **ciano**, Coragem **rosa neon**, Concentração **lavanda**, Energia **coral**, Inteligência **azul elétrico**, Criatividade **arco-íris**.

---

## 6. Tela inicial (K-POP CITY)

Celular em pé (1080×1920 como referência), de trás para a frente:

1. **Fundo:** céu noturno violeta → azul-noturno com aurora rosa/ciano se movendo devagar.
2. **Cidade:** skyline futurista com telões e letreiros neon (com placas como "PRISMA ♥" e "SOLARIS LIVE"). Parallax leve ao inclinar ou rolar.
3. **Palco:** plataforma de cristal no terço inferior com holofotes cruzados.
4. **Personagens:** Lyra e Orion no centro (maiores), Taya e Blaze nas laterais. Os outros cinco aparecem em silhueta nos telões. A cada visita, uma dupla diferente aparece em destaque.
5. **Logo** no terço superior com as 7 notas orbitando (apagadas e acesas conforme o progresso).
6. **Botões:** **JOGAR** (grande, dourado e pulsando), **CONQUISTAS** e **CERTIFICADOS** (secundários, em vidro), **🔊/🔇** no canto superior direito.
7. **Animação de entrada (~2 s, pode pular com um toque):** tela escura → nota mágica cai e explode em luz → cidade acende → personagens entram com brilho → logo surge com bounce.
8. **Primeira visita:** um card curto conta a história em 3 telas ilustradas ("As notas foram roubadas! Ajude a PRISMA e o SOLARIS!").

**Mapa do universo:** cidade vista de cima com 7 portais, cada um com o ambiente do jogo, o nome, a nota a conquistar (apagada ou acesa) e de 0 a 3 estrelas. No centro fica o **Salão das Conquistas**.

---

## 7. Inventário de imagens a gerar

Formato: personagens e criaturas em **PNG com fundo transparente**, convertidos para **WebP** no build. Fundos em WebP/AVIF em duas proporções. Prioridade **P1** = necessária para o jogo funcionar com arte definitiva; **P2** = enriquece.

### A. Identidade (P1) — 8 arquivos
| Arquivo | Qtde |
|---|---|
| `logo/logo-full.png` (com faixa) e `logo/logo-compact.png` | 2 |
| `logo/icon-star.png` (estrela 7 pontas + anel) | 1 |
| `logo/emblem-prisma.png`, `logo/emblem-solaris.png` | 2 |
| `logo/og-image.png` (prévia ao compartilhar o link, 1200×630) | 1 |
| favicons 32/180/512 (derivados do ícone) | 2 |

### B. Personagens — 9 personagens
| Por personagem | Qtde | Prioridade |
|---|---|---|
| Ficha de referência (turnaround frente/lado/costas + expressões, numa folha) | 1 | P1 (é a referência para todas as outras imagens) |
| Corpo inteiro, figurino de palco, pose característica | 1 | P1 |
| Corpo inteiro, figurino de missão (arena) | 1 | P1 |
| Busto: neutro, feliz, batalha | 3 | P1 (quiz, detetives, falas) |
| Avatar quadrado (cartas da memória e mapa) | 1 | P1 |
| Poses de dança (só 2 dançarinos: Taya e Kael) × 8 comandos | 8 | P1 (Dance Challenge) |
| Ilustração "derrota gentil" / "vitória" | 2 | P2 |

**Total:** 9 × 7 = **63** + 16 de dança + 18 P2 = **~97 imagens**.

### C. Criaturas — 6
Cada uma: corpo inteiro normal + estado "purificado" (notinha) + avatar = **18 imagens** (P1). Chefe: + 1 ilustração de reconciliação (P2).

### D. Cenários — 9 ambientes + mapa
Cada ambiente em **retrato 1080×1920** e **paisagem 1920×1080**, sem personagens: K-POP City, Academia Idol, Palco das Estrelas, Arena Mágica, Sala da Memória, Palco Superstar, Agência de Detetives, Camarim Idol, Salão das Conquistas = **18**. Mapa: fundo de cidade vista de cima + 7 ilustrações de portal = **8**. **Total: 26 (P1).**

### E. Interface e recompensas
| Item | Qtde | Prioridade |
|---|---|---|
| 7 notas mágicas (acesa e apagada) | 14 | P1 |
| 7 medalhas temáticas | 7 | P1 |
| 8 selos de conquista especial | 8 | P1 |
| Verso das cartas da memória | 1 | P1 |
| Molduras de card (Idol Creator / colecionáveis) | 6 | P1 |
| Fundos de card do Idol Creator | 6 | P1 |
| Fundos dos 5 certificados (A4 paisagem, 3508×2480) | 5 | P1 |
| Adesivos colecionáveis | 12 | P2 |
| Avatares colecionáveis (rostos estilizados) | reaproveita os avatares | — |

**Feito em código, sem gerar imagens:** botões, painéis, barras de vida e energia, partículas, brilhos, efeitos de ataque e portal, estrelas de pontuação, setas de dança, o Idol Creator inteiro (camadas SVG) e os ícones de UI.

**Resumo:** ~**180 imagens** no total, **~140 P1**. Produção sugerida em lotes: Identidade → 9 fichas → (aprovação) → corpos e bustos → criaturas → cenários → UI.

Para cada lote eu entrego um arquivo `docs/prompts/<lote>.md` com o **prompt pronto** de cada imagem, o nome do arquivo de destino e o tamanho.

---

## 8. Arquitetura técnica revisada

**Stack:** React 18 + **TypeScript** (strict) + **Vite** + **pnpm**, deploy na **Vercel** como site estático (SPA). Sem backend.

| Área | Escolha | Por quê |
|---|---|---|
| Rotas | `react-router` (v6) com URLs limpas e `vercel.json` com rewrite para `index.html` | Cada jogo tem a própria URL (`/jogo/memoria`), e o botão "voltar" do celular funciona |
| Estado global | **Zustand** + middleware de persistência próprio | Leve, simples e testável |
| Persistência | `localStorage` com **schema versionado** (`version`, migrações) + validação na leitura; se o dado estiver corrompido, faz backup e recomeça sem quebrar. Criações do Idol Creator em **IndexedDB** (`idb-keyval`) | Atende §12 do briefing e o aviso de que o navegador pode apagar dados |
| Lógica dos jogos | **Funções puras** em `games/<jogo>/engine.ts` (regras, pontuação, IA das criaturas), separadas da UI | Dá para testar cada regra sem navegador |
| Arte | `assets/manifest.ts` mapeia `id → arquivo`; o componente `<Art id="lyra.stage">` mostra o WebP ou o **placeholder SVG** | Arte definitiva entra só salvando o arquivo |
| Áudio | **Web Audio API** com efeitos e músicas curtas **sintetizados em código** (originais, sem licença). Mudo por padrão até o primeiro toque, com botão global | Funciona sem baixar áudio e respeita o "jogar sem som" |
| Exportar PNG | `html-to-image` (card do Idol Creator e certificados) + **Web Share API** quando existir; se não existir, baixa o arquivo | Funciona em Android e iPhone |
| Exportar PDF | `jsPDF` com a imagem do certificado em A4 paisagem | Opcional, só se ficar confiável no iOS |
| Performance | Code-splitting **por jogo** (`React.lazy`), imagens WebP/AVIF com `srcset`, pré-carregamento só do cenário do jogo escolhido, fontes com `display=swap` | A primeira tela deve carregar com menos de ~300 KB |
| Service Worker | **Opcional**, apenas cache de assets (Workbox *runtime caching*). **Sem manifest de instalação e sem convite para instalar** | Atende à correção de acesso |
| Testes | **Vitest** para engines, pontuação e persistência; **Playwright** em viewport de iPhone e Android, cobrindo os 10 passos de QA por jogo | Atende ao §15 |
| Acessibilidade | Foco visível, `prefers-reduced-motion`, contraste AA, alvos de toque ≥ 48 px, textos curtos com ícone | |

### Estrutura

```text
aniversariodejuju/
├── public/assets/{logo,characters/{prisma,solaris,creatures},backgrounds,ui,rewards,certificates}/
├── src/
│   ├── app/            # App, rotas, providers, layout
│   ├── pages/          # Home, Historia, Mapa, Conquistas, Certificados, Ajustes
│   ├── games/
│   │   ├── academy/          # engine.ts, questions.ts, AcademyGame.tsx, engine.test.ts
│   │   ├── star-sequences/
│   │   ├── magic-arena/      # engine.ts (turnos/IA), creatures.ts, skills.ts
│   │   ├── memory/
│   │   ├── dance-challenge/
│   │   ├── detectives/       # riddles.ts
│   │   └── idol-creator/     # parts/ (camadas SVG), CardExport.tsx
│   ├── systems/
│   │   ├── progression/  scoring/  achievements/  rewards/
│   │   ├── certificates/ persistence/  audio/
│   ├── art/            # manifest.ts, <Art/>, placeholders SVG dos personagens
│   ├── components/     # Button, Panel, Card, StarRating, Modal, ResultScreen, GameShell
│   ├── data/           # characters.ts, creatures.ts, notes.ts, medals.ts
│   ├── hooks/  types/  utils/  styles/ (tokens.css)
├── docs/               # esta proposta, prompts de arte, checklist de QA
├── tests/e2e/
├── vercel.json  tsconfig.json  vite.config.ts  README.md
```

**`GameShell` comum aos 7 jogos:** instruções → jogar → resultado (pontos, estrelas, nota, medalha) → salvar → "jogar de novo / voltar ao mapa". Garante os passos 2, 6, 7, 8, 9 e 10 do QA de forma uniforme.

**Ambiente:** instalar Node 22 LTS e habilitar pnpm (`corepack enable`). A Vercel usa Node 20+.

---

## 9. Cronograma de implementação

Em **etapas de trabalho**. Cada uma termina com algo testável e uma lista de arquivos criados ou alterados. A arte roda em paralelo, porque os placeholders deixam o código avançar sem esperar as imagens.

| # | Etapa | Entregável | Depende de |
|---|---|---|---|
| 0 | **Aprovação desta proposta** | Ajustes nos nomes e visuais | Você |
| 1 | Fundação | Projeto TS + pnpm, rotas, design tokens, `GameShell`, persistência versionada com testes, deploy de teste na Vercel (URL provisória) | Node 22 |
| 2 | Identidade | Logo em SVG (vira o placeholder) + prompts do lote A e das 9 fichas | 0 |
| 3 | Estrutura | Home, história, mapa, salão de conquistas, áudio global | 1 |
| 4 | Jogo 4 — Memória | Completo com 4 dificuldades | 3 |
| 5 | Jogo 2 — Sequências | Completo, com recorde | 3 |
| 6 | Jogo 1 — Quiz | Banco de 120+ perguntas, sorteio sem repetição | 3 |
| 7 | Jogo 6 — Detetives | Banco de 60+ enigmas com pistas progressivas | 3 |
| 8 | Jogo 5 — Dance | 4 modos, 8 comandos | 3 |
| 9 | Jogo 3 — Arena | 9 personagens × habilidades, 6 criaturas com IA, chefe | 3 |
| 10 | Jogo 7 — Idol Creator | Camadas SVG, card PNG, molduras, compartilhar | 3 |
| 11 | Gamificação | Notas, medalhas, 8 conquistas, colecionáveis e animações | 4–10 |
| 12 | Certificados | 5 modelos, PNG (+ PDF se confiável) | 11 |
| 13 | Integração da arte | Substituir placeholders conforme os lotes chegam e otimizar | Arte |
| 14 | QA e finalização | Testes e2e, acessibilidade, performance mobile, teste real em Android e iPhone | tudo |
| 15 | Publicação | URL final, QR Code (só depois de confirmar a URL), teste do QR em celulares | 14 |

A ordem dos jogos vai do mais simples (memória) ao mais complexo (arena). Assim o `GameShell` e o sistema de recompensas ficam estáveis logo cedo.

---

## 10. O que preciso de você para seguir

1. **Aprovar ou ajustar** nomes, visuais, grupos (PRISMA / SOLARIS) e o vilão.
2. **Data do aniversário da Juju**, para eu priorizar o que precisa estar pronto até lá.
3. Confirmar o **fluxo de arte**: eu escrevo os prompts, você gera as imagens e salva na pasta.
4. Instalar **Node 22 LTS** na máquina, ou me autorizar a fazer isso.
