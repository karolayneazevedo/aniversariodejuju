# Jogo 3 — Arena Mágica: Batalha dos Demônios

## Objetivo
Escolher um integrante de PRISMA ou SOLARIS e purificar criaturas mágicas usando estratégia, para conquistar a Nota da Coragem.

## Tom e segurança
- Fantasia de aventura, sem violência gráfica.
- Criaturas não são mortas: são purificadas, transformadas em partículas de luz e viram notinhas mágicas.
- Não usar sustos repentinos, imagens grotescas ou linguagem ameaçadora.

## Mecânica por turnos
A criança escolhe uma ação por turno:
- Ataque mágico.
- Defesa/escudo.
- Recuperação.
- Poder especial (com recarga ou energia limitada).

A criatura responde com uma ação previsível indicada por pistas visuais/textuais. A criança aprende padrões e explora fraquezas.

## Personagens
- Seleção de personagem com atributos simples: energia, defesa e poder especial.
- Usar apenas personagens e poderes definidos em `docs/PROPOSTA.md`.
- Não criar vantagens injustas que tornem um personagem obrigatório.

## Inimigos
- Implementar pelo menos cinco criaturas iniciais, idealmente seis conforme a proposta.
- Cada uma deve ter padrão de ação, fraqueza, resistência e dificuldade.
- Dados em configuração, separados da lógica de combate.

## Regras
- Turnos alternados e estado explícito da batalha.
- Exibir energia/vida como “energia mágica” ou “força do escudo”, evitando visual de ferimento.
- Dar dicas após erros repetidos.
- Vitória quando a barra de energia sombria chegar a zero; derrota quando a energia do jogador chegar ao limite mínimo.
- Após derrota, oferecer nova tentativa sem punição permanente.
- Não usar aleatoriedade que torne uma batalha impossível.

## Pontuação e recompensa
- Pontos por estratégia, uso de defesa e conclusão.
- Estrelas por desempenho, não apenas velocidade.
- Recompensa: Nota da Coragem e medalha Coragem.
- Registrar melhor resultado por criatura e total de purificações.

## Critérios de aceite
- Não há estado impossível ou turno infinito.
- Poder especial respeita recarga.
- Ações inválidas ficam desabilitadas.
- Recomeçar não apaga recordes.
