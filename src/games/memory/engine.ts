import type { Stars } from '../../types'
import { shuffle, type Rng } from '../../utils/random'

/** Limites ajustáveis (regra 04_MEMORIA_MAGICA.md). */
export const MEMORY_CONFIG = {
  basePoints: { 6: 600, 8: 900, 12: 1400, 15: 1800 } as Record<number, number>,
  pointsPerPair: 100,
  missPenalty: 20,
  threeStarRatio: 1.5,
  twoStarRatio: 2.2,
  efficiencyBonus: 200,
  /** segundos por par para ganhar o bônus de tempo (generoso: tempo nunca é o único critério) */
  timeBonusSecondsPerPair: 8,
  timeBonus: 100,
}

export interface MemoryCard { id: number; pairId: string; matched: boolean }
export interface MemoryState { cards: MemoryCard[]; open: number[]; attempts: number; misses: number; matches: number; pairs: number }

/** `preferred`: pares que entram primeiro (ex.: os que já têm arte final); o resto completa por sorteio. */
export function createGame(pairs: number, pairIds: readonly string[], rng: Rng = Math.random, preferred: readonly string[] = []): MemoryState {
  if (pairIds.length < pairs) throw new Error(`faltam pares: ${pairIds.length} < ${pairs}`)
  const first = shuffle(pairIds.filter((id) => preferred.includes(id)), rng)
  const rest = shuffle(pairIds.filter((id) => !preferred.includes(id)), rng)
  const chosen = [...first, ...rest].slice(0, pairs)
  const cards = shuffle([...chosen, ...chosen], rng).map((pairId, id) => ({ id, pairId, matched: false }))
  return { cards, open: [], attempts: 0, misses: 0, matches: 0, pairs }
}

/** true enquanto duas cartas diferentes estão abertas esperando para virar de volta. */
export const isResolving = (s: MemoryState) => s.open.length === 2

/** Vira a carta `index`. Retorna o MESMO objeto se a jogada não for permitida. */
export function flip(state: MemoryState, index: number): MemoryState {
  const card = state.cards[index]
  if (!card || card.matched || isResolving(state) || state.open.includes(index)) return state
  const open = [...state.open, index]
  if (open.length < 2) return { ...state, open }
  const [a, b] = open
  const attempts = state.attempts + 1
  if (state.cards[a].pairId === state.cards[b].pairId) {
    const cards = state.cards.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))
    return { ...state, cards, open: [], attempts, matches: state.matches + 1 }
  }
  return { ...state, open, attempts, misses: state.misses + 1 }
}

/** Vira de volta um par errado (a interface chama após ~850 ms). */
export const hideOpen = (state: MemoryState): MemoryState => (isResolving(state) ? { ...state, open: [] } : state)

export const isComplete = (s: MemoryState) => s.matches === s.pairs

export function starsFor(pairs: number, attempts: number): Stars {
  if (attempts <= pairs * MEMORY_CONFIG.threeStarRatio) return 3
  if (attempts <= pairs * MEMORY_CONFIG.twoStarRatio) return 2
  return 1 // concluir sempre garante ao menos 1 estrela
}

export function scoreFor(pairs: number, attempts: number, misses: number, seconds: number): number {
  const c = MEMORY_CONFIG
  let score = (c.basePoints[pairs] ?? pairs * 100) + pairs * c.pointsPerPair - misses * c.missPenalty
  if (attempts <= pairs * c.threeStarRatio) score += c.efficiencyBonus
  if (seconds <= pairs * c.timeBonusSecondsPerPair) score += c.timeBonus
  return Math.max(0, score)
}
