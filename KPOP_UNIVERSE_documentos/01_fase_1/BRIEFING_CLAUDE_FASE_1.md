# Briefing de implementação — Fase 1
## K-POP UNIVERSE: base TypeScript + estrutura dos 7 jogos + Memória completa

Você é responsável por implementar a Fase 1 do K-POP UNIVERSE. O resultado deve ser código executável e testado, não apenas uma proposta ou protótipo visual.

### 1. Antes de codificar
- Leia `docs/PROPOSTA.md` integralmente.
- Leia este pacote de especificações.
- Preserve os nomes e decisões aprovados para PRISMA, SOLARIS, Maestro Silêncio, criaturas, notas mágicas e direção de arte.
- Se encontrar conflito entre este briefing e `docs/PROPOSTA.md`, sinalize antes de alterar o universo visual. Não invente personagens ou renomeie os existentes.

### 2. Objetivo da Fase 1
Entregar:
1. Projeto React + TypeScript + Vite, com estrutura organizada e comandos pnpm.
2. Rotas para Home/Mapa, cada um dos sete jogos, Conquistas/coleção e Certificados (as telas ainda não implementadas podem ter páginas-base funcionais, não links quebrados).
3. Persistência local do progresso.
4. Componentes, tipos e contratos comuns para os sete jogos.
5. Um jogo completo e jogável: **Memória Mágica**.
6. Testes automatizados das regras críticas e verificação manual em viewport móvel.
7. Build de produção sem erros e instruções para executar e publicar.

### 3. Stack e compatibilidade
- React + TypeScript + Vite.
- pnpm como gerenciador de pacotes.
- Use uma versão LTS atual do Node compatível com a versão escolhida do Vite; registre a versão recomendada em `.nvmrc` e no README. Não presuma que Node 18 seja compatível.
- React Router (ou roteamento equivalente simples e consistente).
- CSS Modules, Tailwind ou CSS organizado por componentes: escolha uma abordagem e mantenha consistência.
- Vitest + Testing Library para testes, se compatíveis com a stack.
- ESLint e TypeScript strict.
- Não adicionar backend nesta fase.

### 4. Requisitos do produto
- Idioma: português brasileiro.
- Público: crianças de 6 a 10 anos.
- Mobile-first, responsivo a partir de 320 px.
- Acesso por URL HTTPS via QR Code, direto no navegador.
- Não exigir login, cadastro, instalação ou permissão de câmera/microfone.
- Sem anúncios, compras, rastreamento ou coleta de dados pessoais.
- Apelido artístico opcional, armazenado apenas no dispositivo, se necessário para certificado.
- Respeitar `prefers-reduced-motion`, contraste, foco visível e alvos de toque grandes.
- Todos os sete jogos devem aparecer disponíveis desde o início; não bloquear jogos por progressão.
- Nunca exibir botões sem ação. Se uma área ainda não estiver pronta, mostrar estado “Em breve” sem simular funcionalidade.

### 5. Rotas mínimas
- `/` — Home / K-pop City / mapa de portais.
- `/jogos/quiz` — Academia K-pop.
- `/jogos/sequencias` — Desafio das Estrelas.
- `/jogos/arena` — Arena Mágica.
- `/jogos/memoria` — Memória Mágica (jogo completo nesta fase).
- `/jogos/danca` — Dance Challenge.
- `/jogos/detetives` — Detetives Musicais.
- `/jogos/idol-creator` — Idol Creator.
- `/conquistas` — notas, medalhas, estrelas e colecionáveis.
- `/certificados` — galeria/estado dos certificados.
- Página 404 com retorno à Home.

### 6. Estrutura de pastas sugerida
Adapte se houver razão técnica, mas preserve separação entre domínio, jogos, componentes e páginas.

```text
src/
  app/
    App.tsx
    router.tsx
    providers/
  components/
    AppShell/
    GameCard/
    GameHeader/
    ProgressBar/
    StarRating/
    Modal/
    Button/
  features/
    progress/
      progress.types.ts
      progress.storage.ts
      progress.service.ts
    achievements/
    games/
      shared/
      quiz/
      sequences/
      battle/
      memory/
      dance/
      detectives/
      idol-creator/
  pages/
  styles/
  data/
  tests/
public/
  assets/
    characters/
    backgrounds/
    ui/
    cards/
```

### 7. Contrato comum dos jogos
Defina tipos compartilhados, sem acoplar a lógica de cada jogo à interface.

Modelo sugerido (pode ajustar, mas documente):

```ts
type GameId =
  | "quiz"
  | "sequences"
  | "battle"
  | "memory"
  | "dance"
  | "detectives"
  | "idol-creator";

type GameResult = {
  gameId: GameId;
  score: number;
  stars: 1 | 2 | 3;
  completedAt: string;
  durationSeconds?: number;
  metadata?: Record<string, string | number | boolean>;
};

type GameProgress = {
  bestScore: number;
  bestStars: 1 | 2 | 3;
  plays: number;
  completed: boolean;
  lastPlayedAt?: string;
};

type PlayerProgress = {
  schemaVersion: number;
  games: Record<GameId, GameProgress>;
  notes: string[];
  medals: string[];
  achievements: string[];
  collectibles: string[];
  certificates: string[];
  updatedAt: string;
};
```

Regras:
- Inicializar corretamente os sete jogos mesmo sem partidas.
- Validar dados lidos do armazenamento; não confiar cegamente em JSON do LocalStorage.
- Implementar migração por `schemaVersion`.
- Se o armazenamento estiver indisponível/corrompido, recuperar com estado inicial e não travar a aplicação.
- Centralizar leitura/escrita em um serviço.
- Salvar resultado ao concluir uma partida; não salvar a cada renderização.
- Não perder melhor pontuação ao registrar uma pontuação inferior.
- Atualizar medalhas/notas/conquistas de modo idempotente (não duplicar).
- Oferecer botão “Apagar meu progresso” com confirmação clara e ação real.
- Exibir aviso discreto de que o progresso fica salvo neste navegador/dispositivo.

### 8. Componentes e experiência compartilhada
Criar componentes reutilizáveis:
- Cabeçalho do jogo com botão voltar, nome e progresso.
- Painel de pontuação.
- Indicador de estrelas (1 a 3).
- Feedback correto/incorreto com texto amigável.
- Modal de pausa/saída e modal de resultado.
- Botão grande com estados hover/focus/pressed/disabled.
- Estado de carregamento e estado vazio.
- Navegação acessível por teclado.
- Som não obrigatório; se houver áudio no futuro, começar silenciado e permitir controle explícito.

### 9. Primeiro jogo completo — Memória Mágica
Implemente conforme `02_regras_dos_jogos/04_MEMORIA_MAGICA.md`.
- O jogo deve estar completo, jogável do início ao fim e responsivo.
- Deve permitir escolher quantidade de pares: 6, 8, 12 ou 15.
- Deve ter embaralhamento real, virar cartas, detectar pares, impedir cliques durante animação/resolução e terminar corretamente.
- Deve mostrar tentativas, pares encontrados, tempo e pontuação.
- Deve permitir jogar novamente e escolher outra dificuldade.
- Deve persistir recorde e recompensa quando aplicável.
- Não usar emojis como arte final das cartas. Enquanto as imagens não estiverem prontas, usar placeholders vetoriais consistentes, com indicação clara de substituição posterior.

### 10. Conteúdo e arte
- Carregar imagens por caminhos centralizados em um arquivo de configuração/manifesto.
- Criar fallback visual se asset não existir.
- Não embutir textos em imagens de cenário.
- Não gerar uma imagem contendo a tela inteira do jogo. Cenário, personagens, cartas e UI devem ser camadas independentes.
- Os prompts estão em `03_prompts_imagens/`.

### 11. Testes obrigatórios
- Inicialização do progresso com os sete jogos.
- Leitura de armazenamento vazio, inválido e versão antiga.
- Atualização de recorde e prevenção de duplicatas.
- Cálculo de estrelas/pontuação da Memória.
- Embaralhamento: cartas em pares, sem pares idênticos na mesma posição de forma determinística.
- Virada de duas cartas, acerto, erro, bloqueio de interação e conclusão.
- Reiniciar partida limpa estado temporário sem apagar recordes.
- Testar viewport 320 px e 390 px; sem rolagem horizontal.
- Testar navegação e retorno à Home.

### 12. Critérios de aceite
A Fase 1 só estará concluída quando:
- `pnpm install` e `pnpm dev` funcionarem.
- `pnpm build` terminar sem erros.
- `pnpm test` passar.
- As rotas existirem e não houver links quebrados.
- O progresso persistir após recarregar a página.
- O jogo Memória puder ser concluído em celular.
- Não houver botões falsos, erros no console ou overflow horizontal.
- README explicar Node/pnpm, execução local, testes, build e publicação na Vercel.
- Entregar resumo dos arquivos criados, decisões técnicas, comandos executados e pendências reais.

### 13. Forma de trabalho
Implemente em etapas pequenas. Primeiro apresente um plano curto e confirme a leitura de `docs/PROPOSTA.md`; depois implemente. Não pare em wireframes. Não comece a construir os outros seis jogos ainda: deixe a arquitetura pronta e as rotas-base, usando este primeiro jogo para validar o padrão.
