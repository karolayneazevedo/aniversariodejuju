import type { Stars } from '../../types'
import type { Rng } from '../../utils/random'

/**
 * Desafio das Estrelas — lógica pura (sem React).
 * Regra: 02_DESAFIO_DAS_ESTRELAS_SEQUENCIAS.md.
 * A sequência completa é gerada no início (reproduzível com um Rng semeado);
 * cada nível mostra um prefixo dela, começando com 3 elementos e crescendo 1 por nível.
 */

export type LevelId = 'easy' | 'medium' | 'hard'
export type ModeId = 'lights' | 'symbols' | 'notes' | 'mystery'

export interface LevelConfig {
  id: LevelId
  label: string
  /** quantos botões (cristais) aparecem */
  pads: number
  /** tentativas (vidas) para a partida inteira */
  attempts: number
  /** tamanho da sequência no primeiro nível */
  startLength: number
  /** quantidade de níveis; o último tem startLength + levels - 1 elementos */
  levels: number
  /** tempo que cada elemento fica aceso na demonstração (ms) */
  showMs: number
  /** intervalo apagado entre elementos (ms) */
  gapMs: number
}

export const LEVELS: Record<LevelId, LevelConfig> = {
  easy: { id: 'easy', label: 'Fácil', pads: 4, attempts: 3, startLength: 3, levels: 4, showMs: 1000, gapMs: 400 },
  medium: { id: 'medium', label: 'Médio', pads: 4, attempts: 3, startLength: 3, levels: 5, showMs: 780, gapMs: 320 },
  hard: { id: 'hard', label: 'Difícil', pads: 6, attempts: 2, startLength: 3, levels: 6, showMs: 600, gapMs: 260 },
}

/** "Mais devagar": multiplica os tempos da demonstração. */
export const SLOW_FACTOR = 1.5

export const SCORE_CONFIG = {
  /** pontos por elemento de cada nível concluído */
  pointsPerItem: 100,
  /** bônus por acertar o nível de primeira */
  perfectBonus: 50,
  /** bônus por terminar todos os níveis sem nenhum erro */
  flawlessBonus: 300,
}

export type Phase = 'showing' | 'input' | 'success' | 'error' | 'won' | 'over'

export interface SeqState {
  config: LevelConfig
  /** sequência completa (índices dos botões) com o tamanho do último nível */
  sequence: number[]
  /** nível atual, 0-based */
  level: number
  input: number[]
  phase: Phase
  livesLeft: number
  mistakes: number
  /** erros cometidos no nível atual */
  levelMistakes: number
  levelsCleared: number
  perfectLevels: number
  score: number
  /** posição (0-based) do erro mais recente, ou null */
  errorAt: number | null
}

export const maxLength = (c: LevelConfig) => c.startLength + c.levels - 1
export const lengthForLevel = (c: LevelConfig, level: number) => c.startLength + level

export const levelConfig = (id: string): LevelConfig => LEVELS[id as LevelId] ?? LEVELS.easy

/**
 * Gera uma sequência de `length` índices em [0, pads). Evita o mesmo botão
 * três vezes seguidas (fica confuso para crianças pequenas).
 */
export function generateSequence(length: number, pads: number, rng: Rng = Math.random): number[] {
  if (pads < 2) throw new Error('precisa de pelo menos 2 botões')
  const seq: number[] = []
  while (seq.length < length) {
    const n = Math.floor(rng() * pads)
    const k = seq.length
    if (k >= 2 && seq[k - 1] === n && seq[k - 2] === n) continue
    seq.push(n)
  }
  return seq
}

export function createGame(levelId: string, rng: Rng = Math.random): SeqState {
  const config = levelConfig(levelId)
  return {
    config,
    sequence: generateSequence(maxLength(config), config.pads, rng),
    level: 0,
    input: [],
    phase: 'showing',
    livesLeft: config.attempts,
    mistakes: 0,
    levelMistakes: 0,
    levelsCleared: 0,
    perfectLevels: 0,
    score: 0,
    errorAt: null,
  }
}

/** Sequência que a criança precisa repetir no nível atual. */
export const target = (s: SeqState) => s.sequence.slice(0, lengthForLevel(s.config, s.level))

export const isOver = (s: SeqState) => s.phase === 'won' || s.phase === 'over'

/** A interface chama ao terminar de mostrar a sequência. */
export const finishShowing = (s: SeqState): SeqState => (s.phase === 'showing' ? { ...s, phase: 'input' } : s)

/** Toque no botão `pad`. Retorna o MESMO objeto se o toque não for aceito (ex.: durante a demonstração). */
export function tap(s: SeqState, pad: number): SeqState {
  if (s.phase !== 'input' || !Number.isInteger(pad) || pad < 0 || pad >= s.config.pads) return s
  const goal = target(s)
  const pos = s.input.length
  if (goal[pos] !== pad) {
    const livesLeft = s.livesLeft - 1
    return {
      ...s,
      input: [...s.input, pad],
      phase: livesLeft <= 0 ? 'over' : 'error',
      livesLeft,
      mistakes: s.mistakes + 1,
      levelMistakes: s.levelMistakes + 1,
      errorAt: pos,
    }
  }
  const input = [...s.input, pad]
  if (input.length < goal.length) return { ...s, input }

  // nível concluído
  const perfect = s.levelMistakes === 0
  const levelsCleared = s.levelsCleared + 1
  const last = levelsCleared >= s.config.levels
  let score = s.score + goal.length * SCORE_CONFIG.pointsPerItem + (perfect ? SCORE_CONFIG.perfectBonus : 0)
  if (last && s.mistakes === 0) score += SCORE_CONFIG.flawlessBonus
  return {
    ...s,
    input,
    phase: last ? 'won' : 'success',
    levelsCleared,
    perfectLevels: s.perfectLevels + (perfect ? 1 : 0),
    score,
    errorAt: null,
  }
}

/** Depois do feedback: acerto → próximo nível; erro → repete o mesmo nível (mesma sequência). */
export function nextRound(s: SeqState): SeqState {
  if (s.phase === 'success') return { ...s, level: s.level + 1, input: [], levelMistakes: 0, phase: 'showing', errorAt: null }
  if (s.phase === 'error') return { ...s, input: [], phase: 'showing', errorAt: null }
  return s
}

/** "Reiniciar": limpa apenas a rodada atual (entrada) e mostra a sequência de novo, sem perder tentativa. */
export const canRestartRound = (s: SeqState) => s.phase === 'input' || s.phase === 'error' || s.phase === 'showing'

export function restartRound(s: SeqState): SeqState {
  if (!canRestartRound(s)) return s
  return { ...s, input: [], phase: 'showing', errorAt: null }
}

/** Maior sequência que a criança conseguiu repetir. */
export const bestLength = (s: SeqState) => (s.levelsCleared > 0 ? lengthForLevel(s.config, s.levelsCleared - 1) : 0)

export function starsFor(s: SeqState): Stars {
  const { levels } = s.config
  if (s.levelsCleared >= levels && s.mistakes <= 1) return 3 // desempenho global
  if (s.levelsCleared >= Math.ceil(levels / 2)) return 2 // progresso intermediário
  if (s.levelsCleared >= 1) return 1 // participação
  return 0
}
