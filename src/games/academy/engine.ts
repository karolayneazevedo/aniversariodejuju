import type { GameResult, Stars } from '../../types'
import { shuffle, type Rng } from '../../utils/random'
import type { Question, QuizDifficulty } from './questions'

/** Limites ajustáveis (regra 01_ACADEMIA_KPOP_QUIZ.md). */
export const ACADEMY_CONFIG = {
  roundSize: 10,
  hintsPerRound: 2,
  /** alternativas erradas removidas por dica */
  hintEliminates: 1,
  pointsPerCorrect: 100,
  /** bônus por sequência: 10 no 1º acerto, +10 a cada acerto seguido, até 50 */
  streakStep: 10,
  maxStreakBonus: 50,
  /** dica reduz o bônus da pergunta pela metade (nunca zera os 100 pontos) */
  hintBonusFactor: 0.5,
  threeStarRatio: 0.9,
  twoStarRatio: 0.6,
  /** quantos ids recentes lembrar por dificuldade para não repetir entre partidas */
  recentMemory: 30,
}

export const RECENT_KEY = 'kpop-universe:academy-recent'

export const DIFFICULTY_LABEL: Record<QuizDifficulty, string> = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' }

export const asDifficulty = (d: string): QuizDifficulty => (d === 'medium' || d === 'hard' ? d : 'easy')

// ───────── Sorteio ─────────

/**
 * Sorteia `count` perguntas sem repetir dentro da rodada, priorizando as que NÃO
 * saíram recentemente. Se faltar pergunta inédita, completa com as recentes mais antigas.
 * `recent` vem em ordem cronológica (mais antiga primeiro).
 */
export function pickRound(pool: readonly Question[], recent: readonly string[], count: number, rng: Rng = Math.random): Question[] {
  const recentSet = new Set(recent)
  const fresh = shuffle(pool.filter((x) => !recentSet.has(x.id)), rng)
  const chosen = fresh.slice(0, count)
  if (chosen.length < count) {
    const byId = new Map(pool.map((x) => [x.id, x]))
    for (const id of recent) {
      if (chosen.length >= count) break
      const item = byId.get(id)
      if (item && !chosen.includes(item)) chosen.push(item)
    }
  }
  return shuffle(chosen, rng)
}

/** Embaralha as alternativas de cada pergunta (a correta muda de posição a cada partida). */
export const shuffleOptions = (x: Question, rng: Rng = Math.random): Question => ({ ...x, options: shuffle(x.options, rng) })

/** Junta os ids da rodada ao histórico, sem duplicar, guardando só os `limit` mais recentes. */
export function mergeRecent(recent: readonly string[], played: readonly string[], limit = ACADEMY_CONFIG.recentMemory): string[] {
  const playedSet = new Set(played)
  return [...recent.filter((id) => !playedSet.has(id)), ...played].slice(-limit)
}

type RecentStore = Partial<Record<QuizDifficulty, string[]>>
type KV = Pick<Storage, 'getItem' | 'setItem'>

const defaultStorage = (): KV | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function readStore(storage: KV | null): RecentStore {
  try {
    const raw = storage?.getItem(RECENT_KEY)
    const data = raw ? (JSON.parse(raw) as unknown) : null
    return data && typeof data === 'object' ? (data as RecentStore) : {}
  } catch {
    return {}
  }
}

export function loadRecent(difficulty: QuizDifficulty, storage: KV | null = defaultStorage()): string[] {
  const list = readStore(storage)[difficulty]
  return Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string') : []
}

export function saveRecent(difficulty: QuizDifficulty, played: readonly string[], storage: KV | null = defaultStorage()) {
  try {
    const store = readStore(storage)
    store[difficulty] = mergeRecent(loadRecent(difficulty, storage), played)
    storage?.setItem(RECENT_KEY, JSON.stringify(store))
  } catch {
    // sem armazenamento (aba anônima etc.): o jogo continua normalmente
  }
}

// ───────── Partida ─────────

export interface AnswerRecord { questionId: string; chosen: string; correct: boolean; usedHint: boolean; points: number }

export interface QuizState {
  questions: Question[]
  index: number
  /** alternativa escolhida na pergunta atual (null = ainda não respondeu) */
  selected: string | null
  /** alternativas removidas pela dica na pergunta atual */
  eliminated: string[]
  hintsLeft: number
  streak: number
  bestStreak: number
  score: number
  answers: AnswerRecord[]
}

export function createQuiz(questions: readonly Question[], rng: Rng = Math.random): QuizState {
  return {
    questions: questions.map((x) => shuffleOptions(x, rng)),
    index: 0,
    selected: null,
    eliminated: [],
    hintsLeft: ACADEMY_CONFIG.hintsPerRound,
    streak: 0,
    bestStreak: 0,
    score: 0,
    answers: [],
  }
}

export const currentQuestion = (s: QuizState): Question | undefined => s.questions[s.index]
export const isAnswered = (s: QuizState) => s.selected !== null
export const isLastQuestion = (s: QuizState) => s.index >= s.questions.length - 1
export const isFinished = (s: QuizState) => s.questions.length > 0 && s.answers.length === s.questions.length && isAnswered(s)
export const correctCount = (s: QuizState) => s.answers.filter((a) => a.correct).length
export const hintsUsed = (s: QuizState) => s.answers.filter((a) => a.usedHint).length + (!isAnswered(s) && s.eliminated.length ? 1 : 0)

/** Pontos de uma resposta. `streak` inclui o acerto atual (1 = primeiro acerto seguido). */
export function pointsFor(correct: boolean, streak: number, usedHint: boolean): number {
  if (!correct) return 0
  const c = ACADEMY_CONFIG
  const bonus = Math.min(c.maxStreakBonus, c.streakStep * Math.max(1, streak))
  return c.pointsPerCorrect + Math.floor(usedHint ? bonus * c.hintBonusFactor : bonus)
}

/** Responde a pergunta atual. Retorna o MESMO objeto se a jogada não for permitida. */
export function answer(s: QuizState, optionId: string): QuizState {
  const x = currentQuestion(s)
  if (!x || isAnswered(s) || s.eliminated.includes(optionId) || !x.options.some((o) => o.id === optionId)) return s
  const correct = optionId === x.correctOptionId
  const usedHint = s.eliminated.length > 0
  const streak = correct ? s.streak + 1 : 0
  const points = pointsFor(correct, streak, usedHint)
  return {
    ...s,
    selected: optionId,
    streak,
    bestStreak: Math.max(s.bestStreak, streak),
    score: s.score + points,
    answers: [...s.answers, { questionId: x.id, chosen: optionId, correct, usedHint, points }],
  }
}

export const canUseHint = (s: QuizState) => s.hintsLeft > 0 && !isAnswered(s) && s.eliminated.length === 0 && !!currentQuestion(s)

/** Usa uma dica: remove alternativas erradas (nunca a correta). Retorna o MESMO objeto se não puder. */
export function applyHint(s: QuizState, rng: Rng = Math.random): QuizState {
  const x = currentQuestion(s)
  if (!x || !canUseHint(s)) return s
  const wrong = x.options.filter((o) => o.id !== x.correctOptionId).map((o) => o.id)
  const eliminated = shuffle(wrong, rng).slice(0, Math.min(ACADEMY_CONFIG.hintEliminates, wrong.length - 1))
  return { ...s, eliminated, hintsLeft: s.hintsLeft - 1 }
}

/** Vai para a próxima pergunta (só depois de responder a atual e se houver próxima). */
export function next(s: QuizState): QuizState {
  if (!isAnswered(s) || isLastQuestion(s)) return s
  return { ...s, index: s.index + 1, selected: null, eliminated: [] }
}

// ───────── Resultado ─────────

/** Concluir a rodada sempre garante ao menos 1 estrela. */
export function starsFor(correct: number, total: number): Stars {
  if (total <= 0) return 1
  const ratio = correct / total
  if (ratio >= ACADEMY_CONFIG.threeStarRatio) return 3
  if (ratio >= ACADEMY_CONFIG.twoStarRatio) return 2
  return 1
}

const MESSAGES: Record<Stars, string> = {
  0: 'Vamos treinar mais um pouco?',
  1: 'Boa! Cada pergunta te deixa mais sábia. Vamos de novo?',
  2: 'Muito bem! Você está virando uma guerreira da sabedoria!',
  3: 'Uau! Você é uma verdadeira mestra da Academia K-pop!',
}

export function buildResult(s: QuizState, difficulty: QuizDifficulty): GameResult {
  const total = s.questions.length
  const correct = correctCount(s)
  const stars = starsFor(correct, total)
  const label = DIFFICULTY_LABEL[difficulty]
  return {
    score: s.score,
    stars,
    completed: true,
    message: `${MESSAGES[stars]} Você acertou ${correct} de ${total}.`,
    stats: [
      { label: 'Acertos', value: `${correct}/${total}` },
      { label: 'Maior sequência', value: s.bestStreak },
      { label: 'Dicas usadas', value: hintsUsed(s) },
    ],
    records: [
      { key: `pontos-${difficulty}`, value: s.score, label: `Maior pontuação (${label})` },
      { key: `acertos-${difficulty}`, value: correct, label: `Mais acertos (${label})`, display: `${correct}/${total}` },
    ],
  }
}

/** Envolve um callback para que ele só rode UMA vez (fim de partida). */
export function once<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => boolean {
  let called = false
  return (...args: A) => {
    if (called) return false
    called = true
    fn(...args)
    return true
  }
}

// ───────── Validação do banco ─────────

export function validateBank(bank: readonly Question[]): string[] {
  const errors: string[] = []
  const seen = new Set<string>()
  for (const x of bank) {
    if (seen.has(x.id)) errors.push(`${x.id}: id duplicado`)
    seen.add(x.id)
    if (x.options.length !== 4) errors.push(`${x.id}: precisa de 4 alternativas`)
    if (new Set(x.options.map((o) => o.id)).size !== x.options.length) errors.push(`${x.id}: ids de alternativa repetidos`)
    if (new Set(x.options.map((o) => o.text.trim().toLowerCase())).size !== x.options.length) errors.push(`${x.id}: textos de alternativa repetidos`)
    if (!x.options.some((o) => o.id === x.correctOptionId)) errors.push(`${x.id}: resposta correta inválida`)
    if (!x.prompt.trim()) errors.push(`${x.id}: sem enunciado`)
    if (!x.explanation.trim()) errors.push(`${x.id}: sem explicação`)
  }
  return errors
}
