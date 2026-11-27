# K-POP UNIVERSE — pacote de documentos de produção

Este pacote separa a especificação técnica da Fase 1, as regras de cada jogo e os prompts de geração das primeiras artes.

## Como usar
1. Mantenha `docs/PROPOSTA.md` do projeto como referência principal para nomes, cores, personagens e decisões visuais aprovadas.
2. Envie `01_fase_1/BRIEFING_CLAUDE_FASE_1.md` ao Claude para implementar a base TypeScript e o jogo Memória.
3. Os sete arquivos de `02_regras_dos_jogos/` são as especificações funcionais individuais dos jogos. Envie cada um ao Claude quando for desenvolver aquele jogo.
4. Os arquivos de `03_prompts_imagens/` são prompts independentes para geração de imagens. Gere cada arte separadamente e salve com o nome de arquivo sugerido no prompt.
5. Não misture imagens de personagens diferentes em uma única geração. Isso facilita recorte, transparência e consistência dos assets.

## Convenção de arquivos
- `public/assets/characters/`: personagens em PNG/WebP com transparência quando solicitado.
- `public/assets/backgrounds/`: cenários sem personagens e sem interface.
- `public/assets/ui/`: logo, ícones e elementos gráficos.
- `public/assets/cards/`: cartas e ilustrações de memória.

## Importante
- O jogo é um site responsivo acessado por QR Code, não um aplicativo para instalar.
- Não gerar personagens, logotipos ou elementos protegidos de franquias existentes. A referência é apenas a energia de fantasia urbana, música pop e aventura; o universo K-POP UNIVERSE deve ser original.
- Toda arte deve ser legível em telas pequenas. Evitar textos embutidos nas imagens, exceto quando um prompt pedir explicitamente um lettering de logo.
- Os prompts devem ser adaptados às fichas e imagens aprovadas em `docs/PROPOSTA.md`, sem inventar alterações de identidade visual.
