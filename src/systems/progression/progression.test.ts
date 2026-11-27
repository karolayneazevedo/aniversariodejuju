import { describe, expect, it } from 'vitest'
import { emptySave } from '../persistence/storage'
import { applyResult, markPlayed } from './progression'
import { GAME_IDS } from '../../data/games'

describe('progressão', () => {
  it('terminar com 1 estrela já dá a nota, mas não a medalha (padrão 2★)', () => {
    const { save, rewards } = applyResult(emptySave(), 'academy', { score: 100, stars: 1, completed: true })
    expect(rewards.newNote).toBe('sabedoria')
    expect(rewards.newMedal).toBe(false)
    expect(save.notes).toEqual(['sabedoria'])
    expect(rewards.newAchievements).toContain('primeira-missao')
  })

  it('memória dá medalha já na primeira conclusão, sem duplicar', () => {
    const a = applyResult(emptySave(), 'memory', { score: 300, stars: 1, completed: true })
    expect(a.rewards.newMedal).toBe(true)
    const b = applyResult(a.save, 'memory', { score: 400, stars: 3, completed: true })
    expect(b.rewards.newMedal).toBe(false)
    expect(b.rewards.newNote).toBeNull()
    expect(b.save.games.memory?.bestStars).toBe(3)
    expect(b.save.games.memory?.completed).toBe(2)
    expect(b.save.medals).toEqual(['memory'])
    expect(b.save.notes).toEqual(['concentracao'])
  })

  it('pontuação menor não apaga a melhor', () => {
    const a = applyResult(emptySave(), 'memory', { score: 900, stars: 3, completed: true })
    const b = applyResult(a.save, 'memory', { score: 200, stars: 1, completed: true })
    expect(b.save.games.memory?.bestScore).toBe(900)
    expect(b.save.games.memory?.bestStars).toBe(3)
  })

  it('recorde de menos movimentos', () => {
    const rec = (v: number) => ({ score: 1, stars: 1 as const, completed: true, records: [{ key: '6', value: v, lowerIsBetter: true, label: 'tentativas' }] })
    const a = applyResult(emptySave(), 'memory', rec(20))
    expect(a.save.games.memory?.records['6']).toBe(20)
    const b = applyResult(a.save, 'memory', rec(15))
    expect(b.rewards.newRecords).toEqual(['6'])
    const c = applyResult(b.save, 'memory', rec(18))
    expect(c.rewards.newRecords).toEqual([])
    expect(c.save.games.memory?.records['6']).toBe(15)
  })

  it('partida não concluída não dá nota', () => {
    const { rewards } = applyResult(emptySave(), 'magic-arena', { score: 50, stars: 0, completed: false })
    expect(rewards.newNote).toBeNull()
  })

  it('explorador e universo completo', () => {
    let save = emptySave()
    for (const id of GAME_IDS) {
      save = markPlayed(save, id)
      save = applyResult(save, id, { score: 10, stars: 3, completed: true }).save
    }
    expect(save.notes).toHaveLength(7)
    expect(save.achievements).toEqual(expect.arrayContaining(['explorador', 'universo-completo', 'colecionador', 'lenda-kpop']))
  })
})
