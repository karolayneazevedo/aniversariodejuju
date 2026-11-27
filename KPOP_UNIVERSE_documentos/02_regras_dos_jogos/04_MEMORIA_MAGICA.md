# Jogo 4 — Memória Mágica

## Objetivo
Encontrar todos os pares de cartas mágicas no menor número de tentativas possível, desenvolvendo concentração e memória visual.

## Configurações
- Fácil: 6 pares (12 cartas).
- Médio: 8 pares (16 cartas).
- Difícil: 12 pares (24 cartas).
- Desafio: 15 pares (30 cartas).
- O jogador pode escolher qualquer modo desde o início.

## Fluxo da partida
1. Tela inicial com explicação breve e escolha de dificuldade.
2. Preparar pares de cartas com identificadores únicos.
3. Embaralhar todas as cartas usando algoritmo Fisher–Yates.
4. Todas as cartas começam viradas para baixo.
5. Ao tocar em uma carta, revelar sua face.
6. Permitir no máximo duas cartas abertas simultaneamente.
7. Se forem iguais, marcar como par encontrado e mantê-las abertas.
8. Se forem diferentes, aguardar intervalo curto (aprox. 700–1000 ms) e virá-las novamente.
9. Durante a resolução de um par, bloquear novos cliques.
10. Concluir quando todos os pares forem encontrados.

## Regras de interação
- Não permitir selecionar a mesma carta duas vezes na mesma jogada.
- Não permitir mais de duas cartas abertas.
- Cartas encontradas não podem ser selecionadas novamente.
- Bloquear input durante a animação de comparação.
- Se a página perder foco, a partida deve continuar sem quebrar o estado; o cronômetro pode pausar conforme decisão documentada.
- Reiniciar deve criar novo embaralhamento e zerar tentativas/tempo da partida atual.
- Trocar dificuldade deve pedir confirmação se houver partida em andamento.

## Pontuação proposta
Pontuação inicial por modo:
- Fácil: 600 pontos.
- Médio: 900 pontos.
- Difícil: 1400 pontos.
- Desafio: 1800 pontos.

Penalidades:
- Cada tentativa sem par: -20 pontos.
- Cada par encontrado: +100 pontos.
- Bônus por concluir com poucas tentativas e/ou em tempo razoável.
- Pontuação mínima: 0.
- O tempo não deve ser o único critério; crianças mais lentas devem conseguir estrelas.

## Estrelas
Calcular eficiência comparando tentativas com o número ideal de pares:
- 3 estrelas: até 1,5 × quantidade de pares em tentativas.
- 2 estrelas: até 2,2 × quantidade de pares.
- 1 estrela: concluiu a partida acima desse limite.
Os limites devem ser ajustáveis em configuração e validados em testes. Nunca retirar recompensa por completar.

## Recompensa
- Nota da Concentração.
- Medalha Concentração na primeira conclusão.
- Registrar melhor pontuação, melhor número de tentativas, menor tempo e número de partidas.
- Conceder recompensa uma única vez, sem duplicar medalhas.

## Dados das cartas
Cada carta deve ter:
- `id` único por carta (incluindo cópias).
- `pairId` compartilhado pelas duas cartas do par.
- `assetKey` ou caminho do asset.
- `label` acessível em português.
- `category` opcional.

Não usar emojis como arte final. Até os assets chegarem, usar placeholders vetoriais coerentes com a identidade visual.

## Interface
- Grade adaptável a 320 px e telas maiores.
- Cartas com proporções consistentes, espaço para toque e animação curta.
- Contadores de pares, tentativas, tempo e pontuação.
- Botões: Pausar, Reiniciar, Voltar.
- Modal de resultado com estrelas, pontuação, estatísticas e Jogar novamente.
- A animação deve respeitar `prefers-reduced-motion`.

## Testes
- Cada par tem exatamente duas cartas.
- Fisher–Yates produz permutação válida.
- Duas cartas iguais formam par; diferentes retornam a face oculta.
- Não permitir terceiro clique enquanto duas cartas estão em comparação.
- Cartas encontradas permanecem visíveis.
- Vitória dispara uma única vez.
- Reinício reseta a rodada, mas preserva recordes.
- Layout sem overflow em 320 px.
