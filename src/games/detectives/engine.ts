import type { Stars } from '../../types'
import { shuffle, type Rng } from '../../utils/random'
import type { Level, Riddle } from './riddles'

/** Limites ajustáveis (regra 06_DETETIVES_MUSICAIS.md). */
export const DETECTIVE_CONFIG = {
  /** pontos de um caso resolvido só com a 1ª pista */
  basePoints: 100,
  /** cada pista extra tira um pouco do bônus */
  cluePenalty: 20,
  /** cada palpite errado tira mais um pouco */
  wrongPenalty: 10,
  /** acertar sempre vale pelo menos isto (nunca zera) */
  minPoints: 30,
  /** palpites por caso: errar o 1º revela outra pista e deixa tentar de novo */
  maxAttempts: 2,
  /** quantos ids recentes guardar para evitar repetição entre partidas */
  recentMemory: 24,
}

export type ModeId = 'facil' | 'medio' | 'dificil'

export interface Mode { id: ModeId; label: string; hint: string; plan: Partial<Record<Level, number>> }

/** Rodadas: fácil curta; médio/difícil com 8 casos em ordem crescente. */
export const MODES: Mode[] = [
  { id: 'facil', label: 'Fácil', hint: '6 casos', plan: { 1: 6 } },
  { id: 'medio', label: 'Médio', hint: '8 casos', plan: { 1: 3, 2: 5 } },
  { id: 'dificil', label: 'Difícil', hint: '8 casos', plan: { 2: 3, 3: 5 } },
]

export const modeById = (id: string) => MODES.find((m) => m.id === id) ?? MODES[0]

/**
 * Sorteia os casos da rodada: nunca repete um caso na mesma rodada e prefere
 * casos que não estão em `recent`. Resultado em ordem crescente de dificuldade.
 */
export function pickRound(bank: readonly Riddle[], plan: Mode['plan'], recent: readonly string[] = [], rng: Rng = Math.random): Riddle[] {
  const recentSet = new Set(recent)
  const out: Riddle[] = []
  for (const lv of [1, 2, 3] as Level[]) {
    const n = plan[lv] ?? 0
    if (!n) continue
    const pool = shuffle(bank.filter((r) => r.level === lv), rng)
    const fresh = pool.filter((r) => !recentSet.has(r.id))
    const old = pool.filter((r) => recentSet.has(r.id))
    // os recentes mais antigos voltam primeiro
    old.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id))
    out.push(...[...fresh, ...old].slice(0, n))
  }
  return out
}

/** Junta os ids novos no topo da lista de recentes (sem duplicar, tamanho limitado). */
export function updateRecent(recent: readonly string[], played: readonly string[], max = DETECTIVE_CONFIG.recentMemory): string[] {
  const set = new Set(played)
  return [...recent.filter((id) => !set.has(id)), ...played].slice(-max)
}

export type CaseStatus = 'playing' | 'solved' | 'failed'

export interface CaseState {
  riddle: Riddle
  /** alternativas embaralhadas */
  options: string[]
  /** quantas pistas estão visíveis (começa em 1) */
  shown: number
  wrong: string[]
  status: CaseStatus
}

export function startCase(riddle: Riddle, rng: Rng = Math.random): CaseState {
  return { riddle, options: shuffle(riddle.options, rng), shown: 1, wrong: [], status: 'playing' }
}

export const canReveal = (c: CaseState) => c.status === 'playing' && c.shown < c.riddle.clues.length

/** Libera a próxima pista (em ordem). Retorna o MESMO objeto se não houver mais pistas. */
export function revealClue(c: CaseState): CaseState {
  return canReveal(c) ? { ...c, shown: c.shown + 1 } : c
}

/**
 * Responde. Errar risca a alternativa e libera a próxima pista; no 2º erro o caso
 * termina e a explicação aparece. Retorna o MESMO objeto se a jogada não for válida.
 */
export function answer(c: CaseState, optionId: string): CaseState {
  if (c.status !== 'playing' || !c.options.includes(optionId) || c.wrong.includes(optionId)) return c
  if (optionId === c.riddle.answer) return { ...c, status: 'solved' }
  const wrong = [...c.wrong, optionId]
  if (wrong.length >= DETECTIVE_CONFIG.maxAttempts) return { ...c, wrong, status: 'failed' }
  return { ...c, wrong, shown: Math.min(c.shown + 1, c.riddle.clues.length) }
}

/** Pontos de um caso: menos pistas e menos erros = mais pontos; acertar nunca zera. */
export function pointsFor(shown: number, wrongs: number): number {
  const c = DETECTIVE_CONFIG
  return Math.max(c.minPoints, c.basePoints - c.cluePenalty * (shown - 1) - c.wrongPenalty * wrongs)
}

export const casePoints = (c: CaseState) => (c.status === 'solved' ? pointsFor(c.shown, c.wrong.length) : 0)

export interface CaseResult { id: string; solved: boolean; clues: number; wrongs: number; points: number }

export const toResult = (c: CaseState): CaseResult =>
  ({ id: c.riddle.id, solved: c.status === 'solved', clues: c.shown, wrongs: c.wrong.length, points: casePoints(c) })

/**
 * Estrelas pelo número de casos resolvidos e pistas usadas.
 * Terminar a rodada sempre garante 1 estrela.
 */
export function starsFor(results: readonly CaseResult[]): Stars {
  const n = results.length
  if (!n) return 0
  const solved = results.filter((r) => r.solved).length
  const ratio = results.reduce((s, r) => s + r.points, 0) / (n * DETECTIVE_CONFIG.basePoints)
  if (solved === n && ratio >= 0.7) return 3
  if (solved >= Math.ceil(n / 2) && ratio >= 0.4) return 2
  return 1
}

export const totalScore = (results: readonly CaseResult[]) => results.reduce((s, r) => s + r.points, 0)
