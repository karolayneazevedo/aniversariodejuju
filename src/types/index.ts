export type GameId =
  | 'academy'
  | 'star-sequences'
  | 'magic-arena'
  | 'memory'
  | 'dance-challenge'
  | 'detectives'
  | 'idol-creator'

export type NoteId = 'sabedoria' | 'memoria' | 'coragem' | 'concentracao' | 'energia' | 'inteligencia' | 'criatividade'

export type Stars = 0 | 1 | 2 | 3

export interface Difficulty {
  id: string
  label: string
  hint?: string
}

export interface GameMeta {
  id: GameId
  /** trecho da URL: /jogos/<slug> */
  slug: string
  /** estrelas mínimas para ganhar a medalha (padrão 2) */
  medalMinStars?: Stars
  order: number
  name: string
  subtitle: string
  description: string
  instructions: string[]
  icon: string
  color: string
  scene: string
  note: NoteId
  medal: string
  difficulties?: Difficulty[]
}

export interface RecordEntry { key: string; value: number; lowerIsBetter?: boolean; label: string; display?: string }

/** O que um jogo devolve ao GameShell quando a partida termina. */
export interface GameResult {
  score: number
  stars: Stars
  /** true quando a criança terminou a partida (vitória ou fim de rodada). */
  completed: boolean
  /** Mensagem curta personalizada para a tela de resultado. */
  message?: string
  /** Recordes opcionais (ex.: menos tentativas e menor tempo por dificuldade). */
  records?: RecordEntry[]
  /** Estatísticas exibidas na tela de resultado. */
  stats?: { label: string; value: string | number }[]
}

export interface GameProps {
  difficulty: string
  onFinish: (result: GameResult) => void
}

export interface GameProgress {
  played: number
  completed: number
  bestScore: number
  bestStars: Stars
  records: Record<string, number>
}

export interface SaveData {
  version: number
  games: Partial<Record<GameId, GameProgress>>
  notes: NoteId[]
  medals: GameId[]
  achievements: string[]
  collectibles: string[]
  creations: unknown[]
  settings: { sound: boolean }
  seenStory: boolean
}
