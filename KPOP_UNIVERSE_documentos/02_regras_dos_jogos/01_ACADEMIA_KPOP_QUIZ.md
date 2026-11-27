# Jogo 1 — Academia K-pop: Quiz das Guerreiras

## Objetivo
Responder perguntas sobre o universo K-POP UNIVERSE, música, observação e raciocínio para conquistar a Nota da Sabedoria.

## Fluxo
1. Tela de entrada com personagem anfitrião e botão “Começar”.
2. Escolha de dificuldade: Fácil, Médio ou Difícil.
3. Rodada com 10 perguntas, uma por vez.
4. Quatro alternativas por pergunta; apenas uma correta.
5. Feedback imediato, explicação curta e amigável.
6. Resultado com pontuação, estrelas, acertos e recompensa.
7. Opção de jogar novamente ou voltar ao mapa.

## Conteúdo
- Banco inicial mínimo: 80 perguntas originais.
- Categorias: universo e personagens; música e ritmo; lógica e observação; superdesafio.
- Não usar perguntas sobre artistas reais que exijam conhecimento externo ou atualizações. O foco é conteúdo original do universo e habilidades infantis.
- Perguntas devem ser adequadas a 6–10 anos, sem pegadinhas ambíguas.
- Cada pergunta deve ter `id`, `category`, `difficulty`, `prompt`, quatro `options`, `correctOptionId`, `explanation` e, opcionalmente, `hint`.

## Dicas
- Duas dicas por partida.
- A dica elimina uma alternativa incorreta ou oferece uma pista textual.
- Não revelar diretamente a resposta.
- Contabilizar dicas usadas para pontuação bônus, sem punir excessivamente.

## Pontuação e estrelas
- Acerto: 100 pontos.
- Bônus por sequência de acertos: até 50 pontos por pergunta.
- Dica: reduz o bônus da pergunta, nunca zera pontos.
- 3 estrelas: 9–10 acertos.
- 2 estrelas: 6–8 acertos.
- 1 estrela: 1–5 acertos; permitir recompensa de participação mesmo com poucos acertos.
- Ajustar thresholds após teste com crianças; nunca exigir perfeição.

## Recompensa
- Nota da Sabedoria.
- Medalha Sabedoria ao concluir a primeira rodada.
- Registrar melhor pontuação, melhor quantidade de estrelas e número de partidas.

## Requisitos de interface
- Uma pergunta por tela, alternativas grandes e fáceis de tocar.
- Feedback visual e textual; não depender apenas de cor ou som.
- Barra de progresso 1/10.
- Botão de dica com contador.
- Evitar cronômetro obrigatório.
- Permitir leitura confortável em telas pequenas.

## Critérios de aceite
- Não repetir pergunta dentro da mesma rodada.
- Resposta só pode ser selecionada uma vez.
- Dica não pode eliminar a resposta correta.
- Resultado e progresso devem persistir.
- Reiniciar rodada não apaga recordes.
