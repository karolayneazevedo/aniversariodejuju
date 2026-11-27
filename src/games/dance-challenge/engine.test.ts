import { describe, expect, it } from 'vitest'
import { seeded } from '../../utils/random'
import {
  DANCE_CONFIG, MODES, MODE_LIST, MOVE_IDS, SLOW_FACTOR, advance, comboBonus, createGame, currentSequence,
  expectedMove, generateSequences, resultFor, showStepMs, starsFor, startInput, tap, timeout, windowMs,
  type DanceState, type ModeId, type MoveId,
} from './engine'

const wrongFor = (m: MoveId): MoveId => MOVE_IDS.find((x) => x !== m)!

/** Dança a rodada atual inteira corretamente, com `elapsed` ms em cada passo. */
function danceRound(s: DanceState, elapsed = 0): DanceState {
  let g = startInput(s)
  while (g.phase === 'input') g = tap(g, expectedMove(g)!, elapsed)
  return g
}

function perfectGame(mode: ModeId, seed = 1): DanceState {
  let g = createGame(mode, seeded(seed))
  while (g.phase !== 'over') g = advance(danceRound(g))
  return g
}

describe('sequências', () => {
  it('Aprender: os 8 comandos, um por rodada, sem repetir', () => {
    const seqs = generateSequences('aprender', seeded(3))
    expect(seqs).toHaveLength(8)
    expect(seqs.every((s) => s.length === 1)).toBe(true)
    expect(new Set(seqs.flat()).size).toBe(8)
  })

  it.each(['treinar', 'desafio', 'superstar'] as ModeId[])('%s: tamanhos do modo, progressão suave e sem passo repetido seguido', (mode) => {
    for (let seed = 1; seed <= 20; seed++) {
      const seqs = generateSequences(mode, seeded(seed))
      expect(seqs.map((s) => s.length)).toEqual(MODES[mode].lengths)
      seqs.forEach((seq, i) => {
        seq.forEach((m, j) => {
          expect(MOVE_IDS).toContain(m)
          if (j > 0) expect(m).not.toBe(seq[j - 1])
        })
        if (i > 0) {
          const diff = seq.length - seqs[i - 1].length
          expect(diff === 0 || diff === 1).toBe(true)
          // quando cresce, mantém o começo da rodada anterior
          if (diff === 1) expect(seq.slice(0, -1)).toEqual(seqs[i - 1])
        }
      })
    }
  })

  it('é determinística com a mesma semente', () => {
    expect(generateSequences('superstar', seeded(9))).toEqual(generateSequences('superstar', seeded(9)))
  })

  it('modos ficam mais longos do mais fácil ao mais difícil', () => {
    const maxLen = MODE_LIST.map((m) => Math.max(...m.lengths))
    expect(maxLen).toEqual([...maxLen].sort((a, b) => a - b))
    expect(MODES.superstar.lengths.length).toBeGreaterThanOrEqual(MODES.desafio.lengths.length)
  })
})

describe('tempo', () => {
  it('a velocidade aumenta aos poucos e respeita o mínimo', () => {
    for (const m of MODE_LIST) {
      let prev = Infinity
      m.lengths.forEach((_, r) => {
        const ms = showStepMs(m.id, r)
        expect(ms).toBeLessThanOrEqual(prev)
        if (r > 0) expect(prev - ms).toBeLessThanOrEqual(50) // sem saltos bruscos
        expect(ms).toBeGreaterThanOrEqual(m.show.min)
        prev = ms
      })
    }
  })

  it('janela só nos modos com tempo, generosa para crianças, e maior no modo lento', () => {
    expect(windowMs('aprender', 0)).toBeNull()
    expect(windowMs('treinar', 3)).toBeNull()
    for (const m of ['desafio', 'superstar'] as ModeId[]) {
      MODES[m].lengths.forEach((_, r) => expect(windowMs(m, r)!).toBeGreaterThanOrEqual(2000))
      expect(windowMs(m, 0, true)).toBe(Math.round(windowMs(m, 0)! * SLOW_FACTOR))
    }
    expect(showStepMs('desafio', 0, true)).toBe(Math.round(showStepMs('desafio', 0) * SLOW_FACTOR))
  })
})

describe('jogadas', () => {
  it('ignora toques durante a demonstração', () => {
    const g = createGame('treinar', seeded(1))
    expect(g.phase).toBe('show')
    expect(tap(g, expectedMove(g)!)).toBe(g)
    expect(timeout(g)).toBe(g)
  })

  it('acerto avança o passo, soma pontos e combo', () => {
    let g = startInput(createGame('treinar', seeded(2)))
    g = tap(g, expectedMove(g)!)
    expect(g.step).toBe(1)
    expect(g.combo).toBe(1)
    expect(g.score).toBe(DANCE_CONFIG.goodPoints)
    expect(g.last?.judgement).toBe('good')
    g = tap(g, expectedMove(g)!)
    expect(g.phase).toBe('roundClear')
    expect(g.combo).toBe(2)
    expect(g.score).toBe(DANCE_CONFIG.goodPoints * 2 + comboBonus(2) + DANCE_CONFIG.roundBonusPerMove * 2)
  })

  it('Treinar: erro zera o combo e repete a rodada, sem perder', () => {
    let g = startInput(createGame('treinar', seeded(4)))
    g = tap(g, expectedMove(g)!)
    g = tap(g, wrongFor(expectedMove(g)!))
    expect(g.phase).toBe('retry')
    expect(g.combo).toBe(0)
    expect(g.misses).toBe(1)
    expect(g.lives).toBeNull()
    g = advance(g)
    expect(g.phase).toBe('show')
    expect(g.round).toBe(0)
    expect(g.step).toBe(0)
  })

  it('Aprender: erro deixa tentar de novo na hora e acerto depois vale menos', () => {
    let g = startInput(createGame('aprender', seeded(5)))
    const right = expectedMove(g)!
    g = tap(g, wrongFor(right))
    expect(g.phase).toBe('input')
    expect(g.last).toMatchObject({ judgement: 'miss', expected: right })
    g = tap(g, right)
    expect(g.phase).toBe('roundClear')
    expect(g.score).toBe(DANCE_CONFIG.retryPoints + DANCE_CONFIG.roundBonusPerMove)
  })

  it('Desafio: toque rápido = Perfeito, devagar = Bom, depois da janela = atraso', () => {
    const w = windowMs('desafio', 0)!
    let g = startInput(createGame('desafio', seeded(6)))
    g = tap(g, expectedMove(g)!, 100)
    expect(g.last?.judgement).toBe('perfect')
    g = tap(g, expectedMove(g)!, w * 0.8)
    expect(g.last?.judgement).toBe('good')
    const before = g
    g = tap(g, expectedMove(g)!, w + 1)
    expect(g.last?.judgement).toBe('late')
    expect(g.lives).toBe(before.lives! - 1)
    expect(g.phase).toBe('retry')
  })

  it('timeout tira uma vida; sem vidas a partida acaba sem conclusão', () => {
    let g = createGame('desafio', seeded(7))
    for (let i = 0; i < 3; i++) {
      g = timeout(startInput(g))
      expect(g.lates).toBe(i + 1)
      if (i < 2) g = advance(g)
    }
    expect(g.lives).toBe(0)
    expect(g.phase).toBe('over')
    const r = resultFor(g)
    expect(r.completed).toBe(false)
    expect(r.stars).toBe(0)
  })

  it('timeout não existe sem tempo', () => {
    const g = startInput(createGame('treinar', seeded(1)))
    expect(timeout(g)).toBe(g)
  })

  it('bônus de combo cresce e tem limite', () => {
    expect(comboBonus(1)).toBe(0)
    expect(comboBonus(3)).toBe(DANCE_CONFIG.comboStep * 2)
    expect(comboBonus(100)).toBe(DANCE_CONFIG.comboStep * DANCE_CONFIG.comboCap)
  })

  it('Superstar multiplica os pontos', () => {
    let s = startInput(createGame('superstar', seeded(1)))
    s = tap(s, expectedMove(s)!, 0)
    expect(s.score).toBe(DANCE_CONFIG.perfectPoints * MODES.superstar.multiplier)
  })
})

describe('fim de partida e estrelas', () => {
  it.each(MODE_LIST.map((m) => m.id))('%s perfeito: conclui com o máximo de estrelas do modo', (mode) => {
    const g = perfectGame(mode)
    expect(g.phase).toBe('over')
    expect(g.roundsCleared).toBe(MODES[mode].lengths.length)
    expect(g.maxCombo).toBe(MODES[mode].lengths.reduce((a, b) => a + b, 0))
    const r = resultFor(g)
    expect(r.completed).toBe(true)
    expect(r.stars).toBe(MODES[mode].maxStars)
    expect(r.records?.map((x) => x.key)).toEqual([`pontos-${mode}`, `combo-${mode}`])
    expect(r.records?.[1].value).toBe(g.maxCombo)
  })

  it('Superstar perfeito dá 3 estrelas (Mestre do Ritmo)', () => {
    const r = resultFor(perfectGame('superstar', 11))
    expect(r.stars).toBe(3)
    expect(r.score).toBeGreaterThan(0)
  })

  it('vidas perdidas reduzem as estrelas, mas concluir garante pelo menos 1', () => {
    for (const lost of [1, 2]) {
      let g = createGame('superstar', seeded(12))
      for (let i = 0; i < lost; i++) g = advance(timeout(startInput(g)))
      while (g.phase !== 'over') g = advance(danceRound(g))
      expect(starsFor(g)).toBe(lost === 1 ? 2 : 1)
      expect(resultFor(g).completed).toBe(true)
    }
  })

  it('Treinar: muitos erros ainda conclui com 1 estrela', () => {
    let g = createGame('treinar', seeded(13))
    for (let i = 0; i < 4; i++) g = advance(tap(startInput(g), wrongFor(expectedMove(startInput(g))!)))
    while (g.phase !== 'over') g = advance(danceRound(g))
    expect(starsFor(g)).toBe(1)
    expect(resultFor(g).completed).toBe(true)
  })

  it('advance só age depois do feedback', () => {
    const g = startInput(createGame('treinar', seeded(1)))
    expect(advance(g)).toBe(g)
    expect(currentSequence(g)).toHaveLength(2)
  })
})
