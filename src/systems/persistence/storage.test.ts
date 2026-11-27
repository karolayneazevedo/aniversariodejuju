import { describe, expect, it } from 'vitest'
import { BACKUP_KEY, STORAGE_KEY, emptySave, loadSave, writeSave, type KeyValueStore } from './storage'

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v },
    removeItem: (k) => { delete data[k] },
  }
}

describe('persistência', () => {
  it('save novo tem os sete jogos inicializados e som desligado', () => {
    const s = emptySave()
    expect(Object.keys(s.games)).toHaveLength(7)
    expect(s.games.memory).toEqual({ played: 0, completed: 0, bestScore: 0, bestStars: 0, records: {} })
    expect(s.settings.sound).toBe(false)
  })

  it('save antigo (v0, sem versão) é migrado e completado', () => {
    const store = memoryStore({ [STORAGE_KEY]: JSON.stringify({ notes: ['memoria', 'memoria'], games: { memory: { played: 2, bestScore: 'x' } } }) })
    const s = loadSave(store)
    expect(s.version).toBe(1)
    expect(s.notes).toEqual(['memoria'])
    expect(s.games.memory?.played).toBe(2)
    expect(s.games.memory?.bestScore).toBe(0)
    expect(Object.keys(s.games)).toHaveLength(7)
  })

  it('começa vazio quando não há save', () => {
    expect(loadSave(memoryStore())).toEqual(emptySave())
  })

  it('grava e lê de volta', () => {
    const store = memoryStore()
    const save = { ...emptySave(), notes: ['memoria' as const], seenStory: true, settings: { sound: true } }
    expect(writeSave(save, store)).toBe(true)
    expect(loadSave(store)).toEqual(save)
  })

  it('JSON corrompido vira backup e o jogo recomeça', () => {
    const store = memoryStore({ [STORAGE_KEY]: '{isso não é json' })
    expect(loadSave(store)).toEqual(emptySave())
    expect(store.data[BACKUP_KEY]).toBe('{isso não é json')
    expect(store.data[STORAGE_KEY]).toBeUndefined()
  })

  it('campos inválidos são descartados sem perder o resto', () => {
    const store = memoryStore({ [STORAGE_KEY]: JSON.stringify({ version: 1, notes: 'x', medals: ['memory'], settings: { sound: false } }) })
    const save = loadSave(store)
    expect(save.notes).toEqual([])
    expect(save.medals).toEqual(['memory'])
    expect(save.settings.sound).toBe(false)
  })

  it('save de versão futura não é usado', () => {
    const store = memoryStore({ [STORAGE_KEY]: JSON.stringify({ version: 99 }) })
    expect(loadSave(store)).toEqual(emptySave())
  })

  it('armazenamento que lança erro não quebra', () => {
    const broken: KeyValueStore = { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') }, removeItem: () => {} }
    expect(loadSave(broken)).toEqual(emptySave())
    expect(writeSave(emptySave(), broken)).toBe(false)
  })
})
