import { describe, expect, it } from 'vitest'
import { seeded } from '../../utils/random'
import {
  LEVELS,
  SCORE_CONFIG,
  bestLength,
  createGame,
  finishShowing,
  generateSequence,
  lengthForLevel,
  maxLength,
  nextRound,
  restartRound,
  starsFor,
  tap,
  target,
  type SeqState,
} from './engine'

/** Repete corretamente a sequência do nível atual. */
function playLevel(s: SeqState): SeqState {
  let g = finishShowing(s)
  for (const p of target(g)) g = tap(g, p)
  return g
}

/** Erra de propósito na primeira posição. */
function missFirst(s: SeqState): SeqState {
  const g = finishShowing(s)
  const wrong = (target(g)[0] + 1) % g.config.pads
  return tap(g, wrong)
}

describe('geração da sequência', () => {
  it('é reproduzível com a mesma semente e tem tamanho consistente', () => {
    expect(generateSequence(8, 4, seeded(3))).toEqual(generateSequence(8, 4, seeded(3)))
    for (const id of Object.keys(LEVELS)) {
      const g = createGame(id, seeded(1))
      expect(g.sequence).toHaveLength(maxLength(g.config))
      expect(g.sequence.every((n) => n >= 0 && n < g.config.pads)).toBe(true)
    }
  })

  it('nunca repete o mesmo botão três vezes seguidas', () => {
    for (let seed = 0; seed < 50; seed++) {
      const seq = generateSequence(30, 2, seeded(seed))
      for (let i = 2; i < seq.length; i++) expect(seq[i] === seq[i - 1] && seq[i] === seq[i - 2]).toBe(false)
    }
  })

  it('começa com 3 elementos e cresce até 6–8', () => {
    expect(lengthForLevel(LEVELS.easy, 0)).toBe(3)
    expect(maxLength(LEVELS.easy)).toBe(6)
    expect(maxLength(LEVELS.medium)).toBe(7)
    expect(maxLength(LEVELS.hard)).toBe(8)
    const g = createGame('easy', seeded(9))
    expect(target(g)).toEqual(g.sequence.slice(0, 3))
  })

  it('dificuldade desconhecida cai no fácil', () => {
    expect(createGame('default').config.id).toBe('easy')
  })
})

describe('jogada', () => {
  it('não aceita toques durante a demonstração', () => {
    const g = createGame('easy', seeded(2))
    expect(g.phase).toBe('showing')
    expect(tap(g, target(g)[0])).toBe(g)
  })

  it('ignora botões inválidos', () => {
    const g = finishShowing(createGame('easy', seeded(2)))
    expect(tap(g, 9)).toBe(g)
    expect(tap(g, -1)).toBe(g)
  })

  it('acerto avança para o próximo nível com sequência maior', () => {
    let g = playLevel(createGame('easy', seeded(4)))
    expect(g.phase).toBe('success')
    expect(g.levelsCleared).toBe(1)
    expect(g.score).toBe(3 * SCORE_CONFIG.pointsPerItem + SCORE_CONFIG.perfectBonus)
    g = nextRound(g)
    expect(g.phase).toBe('showing')
    expect(g.level).toBe(1)
    expect(g.input).toEqual([])
    expect(target(g)).toHaveLength(4)
  })

  it('erro é detectado na posição correta e custa uma tentativa', () => {
    let g = finishShowing(createGame('easy', seeded(5)))
    const t = target(g)
    g = tap(g, t[0])
    g = tap(g, (t[1] + 1) % g.config.pads)
    expect(g.phase).toBe('error')
    expect(g.errorAt).toBe(1)
    expect(g.livesLeft).toBe(LEVELS.easy.attempts - 1)
    expect(tap(g, t[1])).toBe(g) // bloqueado durante o feedback
    g = nextRound(g)
    expect(g.phase).toBe('showing')
    expect(g.level).toBe(0) // repete o mesmo nível
    expect(target(g)).toEqual(t) // com a mesma sequência
  })

  it('nível concluído depois de erro não ganha bônus de perfeito', () => {
    let g = nextRound(missFirst(createGame('easy', seeded(6))))
    g = playLevel(g)
    expect(g.score).toBe(3 * SCORE_CONFIG.pointsPerItem)
    expect(g.perfectLevels).toBe(0)
  })

  it('reiniciar limpa só a rodada atual, sem perder tentativa nem pontos', () => {
    let g = nextRound(playLevel(createGame('easy', seeded(7))))
    g = finishShowing(g)
    g = tap(g, target(g)[0])
    const r = restartRound(g)
    expect(r.input).toEqual([])
    expect(r.phase).toBe('showing')
    expect(r.level).toBe(1)
    expect(r.livesLeft).toBe(g.livesLeft)
    expect(r.score).toBe(g.score)
  })

  it('não dá para reiniciar um nível já concluído (evita contar duas vezes)', () => {
    const g = playLevel(createGame('easy', seeded(7)))
    expect(g.phase).toBe('success')
    expect(restartRound(g)).toBe(g)
  })
})

describe('fim de jogo, pontuação e estrelas', () => {
  it('acabar as tentativas encerra a partida', () => {
    let g = createGame('hard', seeded(8))
    g = nextRound(missFirst(g))
    g = missFirst(g)
    expect(g.phase).toBe('over')
    expect(g.livesLeft).toBe(0)
    expect(nextRound(g)).toBe(g)
    expect(restartRound(g)).toBe(g)
    expect(starsFor(g)).toBe(0)
    expect(bestLength(g)).toBe(0)
  })

  it('completar todos os níveis sem erro: 3 estrelas e bônus', () => {
    let g = createGame('easy', seeded(10))
    for (let i = 0; i < LEVELS.easy.levels; i++) {
      g = playLevel(g)
      if (g.phase === 'success') g = nextRound(g)
    }
    expect(g.phase).toBe('won')
    expect(starsFor(g)).toBe(3)
    expect(bestLength(g)).toBe(6)
    const base = (3 + 4 + 5 + 6) * SCORE_CONFIG.pointsPerItem + 4 * SCORE_CONFIG.perfectBonus
    expect(g.score).toBe(base + SCORE_CONFIG.flawlessBonus)
  })

  it('progresso intermediário vale 2 estrelas; um nível vale 1', () => {
    let g = createGame('easy', seeded(11))
    g = nextRound(playLevel(g))
    expect(starsFor(g)).toBe(1)
    g = playLevel(g)
    expect(starsFor(g)).toBe(2)
    expect(bestLength(g)).toBe(4)
  })

  it('vencer com vários erros vale 2 estrelas', () => {
    let g = createGame('easy', seeded(12))
    g = nextRound(missFirst(g))
    g = nextRound(missFirst(g))
    for (let i = 0; i < LEVELS.easy.levels; i++) {
      g = playLevel(g)
      if (g.phase === 'success') g = nextRound(g)
    }
    expect(g.phase).toBe('won')
    expect(g.mistakes).toBe(2)
    expect(starsFor(g)).toBe(2)
  })
})
