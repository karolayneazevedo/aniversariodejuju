# K-POP UNIVERSE — The Seven Lost Notes

Site-jogo infantil (6–10 anos) com sete minijogos de K-pop e fantasia. Ele abre direto no navegador do celular pelo QR Code: não precisa instalar, fazer cadastro ou dar permissões. Presente de aniversário para a Juju 🎂 (06/12).

> Jogo feito por fã, sem fins lucrativos. Não é um produto oficial.

## Requisitos

- **Node 22 LTS** (veja `.nvmrc`). Neste computador ele está em `~/.local/lib/node22` e já foi adicionado ao `PATH` no `~/.bashrc`.
- **pnpm 9** (`npm install -g pnpm@9` ou `corepack enable`).

## Comandos

```bash
pnpm install      # instala as dependências
pnpm dev          # abre em http://localhost:5173
pnpm test         # testes automatizados (Vitest)
pnpm lint         # ESLint
pnpm build        # checa os tipos e gera o build de produção em dist/
pnpm preview      # serve o build localmente
```

Para testar no celular na mesma rede Wi-Fi, rode `pnpm dev --host` e abra o endereço "Network" que aparecer.

## Publicação (Vercel)

1. Suba o repositório para o GitHub.
2. Na Vercel, clique em **Add New → Project**, escolha o repositório e use o preset **Vite**. O build é `pnpm build` e a pasta de saída é `dist`.
3. O `vercel.json` já redireciona todas as rotas para o `index.html`, então links como `/jogos/memoria` funcionam se a página for recarregada.
4. Teste a URL pública no celular e **só então** gere o QR Code.

## Publicação (GitHub Pages)

O workflow `.github/workflows/pages.yml` testa, gera o build e publica a cada push na branch `master`.
Uma vez só: no repositório, **Settings → Pages → Source: GitHub Actions**. O site fica em
`https://<usuario>.github.io/<repo>/` (o build usa `BASE_PATH=/<repo>/` e copia o `index.html` para `404.html`).

## Mural da Festa e Ranking (Supabase)

Os recados, as fotos dos convidados e o ranking ficam num projeto gratuito do Supabase.
Sem configurar, os dois funcionam em **modo demonstração** (só no aparelho; senha do mural: `kpop`).

1. Crie o projeto em https://supabase.com (pode entrar com o GitHub).
2. **SQL Editor → New query**: cole `docs/supabase.sql`, troque `TROQUE-A-SENHA` pela senha da festa e clique em **Run**.
3. **Project Settings → API**: copie a *Project URL* e a chave **anon public** para `src/systems/supabase.ts`.
   Nunca use a chave `service_role` no site.
4. Faça commit e push: o GitHub Pages publica sozinho.

## Estrutura

```text
src/
  app/            rotas (React Router)
  pages/          Início, Mapa, Personagens, Conquistas, Certificados, 404, página de jogo
  components/     GameShell (moldura comum dos 7 jogos), TopBar, Modal, StarRating, SoundToggle
  games/<jogo>/   engine.ts (regras puras e testadas) + <Jogo>Game.tsx (interface) + testes
  systems/
    persistence/  localStorage versionado, com migração e recuperação de dados corrompidos
    progression/  pontuação → notas, medalhas e recordes (store Zustand)
    achievements/ as 8 conquistas especiais
    audio/        efeitos sintetizados com Web Audio (começa sem som)
  art/            ilustrações vetoriais (placeholders até a arte final chegar)
  data/           personagens, jogos, notas
docs/             proposta, decisões e prompts de arte
KPOP_UNIVERSE_documentos/  especificações por jogo (geradas no ChatGPT)
```

### Contrato dos jogos

Cada jogo exporta um componente que recebe `{ difficulty, onFinish }` (`GameProps`) e chama `onFinish(GameResult)` **uma única vez**, quando a partida termina. O `GameShell` cuida do resto:

- tela de instruções e de dificuldade;
- tela de resultado, com estrelas, pontos e estatísticas;
- salvar o progresso;
- conceder a nota, a medalha e as conquistas;
- os botões "Jogar de novo" e "Mapa".

Regras de recompensa (`systems/progression/progression.ts`):

- Concluir uma partida dá a **nota mágica** do jogo.
- A medalha vem com **2★ ou mais**. Na Memória, a medalha vem já na primeira conclusão.
- Nada é duplicado, e a melhor pontuação nunca é perdida.

### Progresso salvo

O progresso fica no `localStorage` do navegador, na chave `kpop-universe:save`, com o campo `version`. Nenhum dado pessoal é guardado. Se o navegador apagar os dados ou a criança trocar de aparelho, o progresso recomeça. Em **Conquistas** existe o botão "Recomeçar progresso".

## Arte

Os personagens, as cartas e os símbolos são SVG feitos em código. Eles servem de **placeholder** até as artes finais serem geradas, a partir dos prompts em `docs/` e `KPOP_UNIVERSE_documentos/03_prompts_imagens/`, e salvas em `public/assets/...`.
