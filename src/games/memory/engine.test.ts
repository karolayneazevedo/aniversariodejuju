import { describe, expect, it } from 'vitest'
import { MEMORY_CONFIG, createGame, flip, hideOpen, isComplete, isResolving, scoreFor, starsFor } from './engine'
import { seeded, shuffle } from '../../utils/random'

const IDS = 'abcdefghijklmnopq'.split('')

function solve(pairs: number, seed: number) {
  let g = createGame(pairs, IDS, seeded(seed))
  const done = new Set<number>()
  for (let i = 0; i < g.cards.length; i++) {
    if (done.has(i)) continue
    const j = g.cards.findIndex((c, k) => k !== i && c.pairId === g.cards[i].pairId)
    g = flip(flip(g, i), j)
    done.add(i).add(j)
  }
  return g
}

describe('Fisher–Yates', () => {
  it('produz uma permutação válida', () => {
    const src = Array.from({ length: 30 }, (_, i) => i)
    const out = shuffle(src, seeded(7))
    expect([...out].sort((a, b) => a - b)).toEqual(src)
    expect(out).not.toEqual(src)
  })
})

describe('Memória Mágica', () => {
  it.each([6, 8, 12, 15])('%i pares: cada par tem exatamente duas cartas e ids únicos', (pairs) => {
    const g = createGame(pairs, IDS, seeded(pairs))
    expect(g.cards).toHaveLength(pairs * 2)
    expect(new Set(g.cards.map((c) => c.id)).size).toBe(pairs * 2)
    const counts = new Map<string, number>()
    g.cards.forEach((c) => counts.set(c.pairId, (counts.get(c.pairId) ?? 0) + 1))
    expect([...counts.values()].every((n) => n === 2)).toBe(true)
    expect(g.cards.every((c) => !c.matched)).toBe(true)
  })

  it('cartas diferentes voltam; iguais ficam; bloqueia 3º clique e carta repetida', () => {
    let g = createGame(6, IDS, seeded(2))
    const mate = g.cards.findIndex((c, i) => i !== 0 && c.pairId === g.cards[0].pairId)
    const wrong = g.cards.findIndex((c, i) => i !== 0 && c.pairId !== g.cards[0].pairId)

    const one = flip(g, 0)
    expect(flip(one, 0)).toBe(one) // mesma carta duas vezes
    g = flip(one, wrong)
    expect(isResolving(g)).toBe(true)
    expect(g.misses).toBe(1)
    expect(flip(g, mate)).toBe(g) // 3ª carta bloqueada durante a comparação
    g = hideOpen(g)
    expect(g.open).toEqual([])

    g = flip(flip(g, 0), mate)
    expect(g.matches).toBe(1)
    expect(g.cards[0].matched && g.cards[mate].matched).toBe(true)
    expect(flip(g, 0)).toBe(g) // par encontrado não seleciona de novo
  })

  it('jogo perfeito: conclui, 3 estrelas e bônus', () => {
    const g = solve(8, 3)
    expect(isComplete(g)).toBe(true)
    expect(g.attempts).toBe(8)
    expect(starsFor(8, g.attempts)).toBe(3)
    expect(scoreFor(8, g.attempts, 0, 30)).toBe(900 + 800 + MEMORY_CONFIG.efficiencyBonus + MEMORY_CONFIG.timeBonus)
  })

  it('limites de estrelas 1,5× e 2,2×', () => {
    expect(starsFor(10, 15)).toBe(3)
    expect(starsFor(10, 16)).toBe(2)
    expect(starsFor(10, 22)).toBe(2)
    expect(starsFor(10, 23)).toBe(1)
    expect(starsFor(6, 200)).toBe(1) // nunca tira a recompensa por concluir
  })

  it('pontuação nunca fica negativa', () => {
    expect(scoreFor(6, 500, 494, 9999)).toBe(0)
  })

  it('reiniciar cria um novo embaralhamento zerado', () => {
    const a = solve(6, 4)
    const b = createGame(6, IDS, seeded(5))
    expect(b.attempts + b.matches + b.misses).toBe(0)
    expect(b.cards.map((c) => c.pairId)).not.toEqual(a.cards.map((c) => c.pairId))
  })
})

describe('pares preferidos', () => {
  it('sempre inclui os preferidos e completa com os outros', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = createGame(6, IDS, seeded(seed), [IDS[0], IDS[IDS.length - 1]])
      const ids = new Set(g.cards.map((c) => c.pairId))
      expect(ids.size).toBe(6)
      expect(ids.has(IDS[0])).toBe(true)
      expect(ids.has(IDS[IDS.length - 1])).toBe(true)
    }
  })
})
