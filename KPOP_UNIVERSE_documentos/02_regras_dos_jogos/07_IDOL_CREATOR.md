# Jogo 7 — Idol Creator: Crie seu próprio Idol

## Objetivo
Permitir que a criança crie um avatar idol original e personalize visual, acessórios, poderes e identidade artística, conquistando a Nota da Criatividade.

## Abordagem técnica
Editor vetorial em camadas. Não tentar encaixar imagens raster independentes que tenham poses, escalas ou proporções incompatíveis.
- Camadas: base/corpo, rosto, cabelo, roupa, calçado, acessórios, microfone, efeitos e fundo.
- SVGs com viewBox comum e âncoras consistentes.
- Combinações devem ser testadas para não gerar sobreposição quebrada.
- Separar dados de opções visuais do componente editor.

## Personalização
- Apelido artístico opcional e local.
- Seleção de estilo, cabelo, roupa, calçado, acessórios, microfone e efeito.
- Escolha de grupo/equipe e poder simbólico.
- Fundos e molduras desbloqueáveis por conquistas, sem bloquear a criação inicial básica.
- Não solicitar nome real, idade, escola, foto ou qualquer dado pessoal.

## Resultado
- Prévia em tempo real.
- Gerar card PNG para salvar no dispositivo.
- Compartilhar apenas por ação explícita do usuário, sem upload automático.
- Permitir editar novamente.

## Recompensa
- Nota da Criatividade e medalha Criatividade.
- Conquista Criador de Estrelas ao salvar o primeiro card.
- Registrar criações localmente, com limite de armazenamento razoável.

## Interface e acessibilidade
- Layout em duas áreas em telas largas e empilhado em celular.
- Controles por categoria, com botões grandes.
- Alternativas de alto contraste.
- Navegação por teclado e foco visível.

## Critérios de aceite
- Camadas alinham corretamente em todas as combinações suportadas.
- Exportação PNG mantém transparência/fundo escolhido.
- Não exige login, câmera ou upload.
- Apelido pode ser deixado em branco e apagado.
