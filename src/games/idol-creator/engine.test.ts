import { describe, expect, it } from 'vitest'
import {
  ACCENT_COLORS, BACKGROUNDS, CATEGORIES, DEFAULT_CHOICES, DEFAULT_FRAME, FIELD_OPTIONS, FRAMES, HAIR_COLORS, MAIN_COLORS,
  MAX_CREATIONS, NAME_MAX, SKINS, EYES, createCreation, customizedCategories, fileNameFor, finalizeName, isUnlocked,
  listCreations, parseCreation, randomChoices, sanitizeName, scoreFor, starsFor, toLook, validateChoices,
  type IdolChoices,
} from './engine'
import { seeded } from '../../utils/random'

const HEX = /^#[0-9a-fA-F]{6}$/

describe('catálogo', () => {
  it('cada lista tem opções com ids únicos e rótulos', () => {
    for (const [key, list] of Object.entries(FIELD_OPTIONS)) {
      expect(list.length, key).toBeGreaterThanOrEqual(2)
      expect(new Set(list.map((o) => o.id)).size, key).toBe(list.length)
      for (const o of list) expect(o.label.length, `${key}.${o.id}`).toBeGreaterThan(0)
    }
  })

  it('padrões existem no catálogo e a primeira opção nunca é bloqueada', () => {
    for (const [key, list] of Object.entries(FIELD_OPTIONS)) {
      expect(list.some((o) => o.id === DEFAULT_CHOICES[key as keyof IdolChoices]), key).toBe(true)
      expect(list[0].unlock, key).toBeUndefined()
    }
    expect(FRAMES.some((f) => f.id === DEFAULT_FRAME)).toBe(true)
  })

  it('tem pelo menos 4 molduras livres e cores hexadecimais válidas', () => {
    expect(FRAMES.filter((f) => !f.unlock).length).toBeGreaterThanOrEqual(4)
    for (const list of [SKINS, EYES, HAIR_COLORS, MAIN_COLORS, ACCENT_COLORS]) {
      for (const c of list) expect(c.color).toMatch(HEX)
    }
  })

  it('desbloqueios dependem do progresso, sem travar a criação básica', () => {
    const galaxia = BACKGROUNDS.find((b) => b.id === 'galaxia')!
    expect(isUnlocked(galaxia, { notes: 0, medals: 0 })).toBe(false)
    expect(isUnlocked(galaxia, { notes: 3, medals: 0 })).toBe(true)
    expect(BACKGROUNDS.filter((b) => isUnlocked(b, { notes: 0, medals: 0 })).length).toBeGreaterThanOrEqual(4)
  })

  it('toLook gera uma ficha válida para o Character', () => {
    const look = toLook({ ...DEFAULT_CHOICES, outfit: 'jaqueta-faixa' })
    expect(look.outfit).toBe('jacket')
    expect(toLook(DEFAULT_CHOICES).outfit).toBe('dress')
    for (const k of ['skin', 'hair', 'hairShade', 'eyes', 'main', 'accent', 'aura'] as const) expect(look[k]).toMatch(HEX)
  })

  it('aleatório respeita bloqueios e mantém o nome', () => {
    for (let s = 1; s < 40; s++) {
      const c = randomChoices({ notes: 0, medals: 0 }, seeded(s), 'Luz')
      expect(c.background).not.toBe('galaxia')
      expect(c.name).toBe('Luz')
      expect(validateChoices(c)).toEqual(c)
    }
  })
})

describe('nome artístico', () => {
  it('vazio é permitido', () => {
    expect(sanitizeName('')).toBe('')
    expect(finalizeName('   ')).toEqual({ name: '', blocked: false })
  })

  it('limita o tamanho', () => {
    expect(Array.from(sanitizeName('a'.repeat(40))).length).toBe(NAME_MAX)
    expect(Array.from(sanitizeName('Ééééééééééééééééééééé')).length).toBe(NAME_MAX)
  })

  it('remove caracteres estranhos e espaços extras', () => {
    expect(sanitizeName('<b>Luna</b>')).toBe('bLunab')
    expect(sanitizeName('Star😀@#$%  Girl')).toBe('Star Girl')
    expect(sanitizeName('  Jó ★ Pop')).toBe('Jó ★ Pop')
    expect(finalizeName(' Estrela  ').name).toBe('Estrela')
  })

  it('corta sequências longas de números', () => {
    expect(sanitizeName('Mia 99887766')).toBe('Mia 99')
    expect(sanitizeName('Top 10')).toBe('Top 10')
  })

  it('filtro simples bloqueia palavrões, com ou sem acento/maiúsculas', () => {
    expect(finalizeName('Idiota').blocked).toBe(true)
    expect(finalizeName('PORRA pop').blocked).toBe(true)
    expect(finalizeName('Ótário').blocked).toBe(true)
    expect(finalizeName('Cupcake').blocked).toBe(false)
    expect(finalizeName('Lua Rosa').blocked).toBe(false)
  })
})

describe('criatividade', () => {
  it('padrão conta zero e ganha 1 estrela', () => {
    expect(customizedCategories(DEFAULT_CHOICES)).toEqual([])
    expect(starsFor(0)).toBe(1)
  })

  it('conta uma vez por categoria', () => {
    const c: IdolChoices = { ...DEFAULT_CHOICES, hairStyle: 'buns', hairColor: 'rosa', bangs: 'none', mic: 'pedestal', name: 'Nova' }
    expect(customizedCategories(c)).toEqual(['cabelo', 'microfone', 'nome'])
    expect(customizedCategories({ ...DEFAULT_CHOICES, name: '   ' })).toEqual([])
  })

  it('estrelas: ≥6 → 3, ≥3 → 2, senão 1', () => {
    expect([0, 2, 3, 5, 6, 11].map(starsFor)).toEqual([1, 1, 2, 2, 3, 3])
  })

  it('pontos crescem com a criatividade e ficam entre 200 e 1000', () => {
    expect(scoreFor(0)).toBe(200)
    expect(scoreFor(CATEGORIES.length)).toBe(1000)
    expect(scoreFor(6)).toBeGreaterThan(scoreFor(3))
  })
})

describe('criações salvas', () => {
  const choices: IdolChoices = { ...DEFAULT_CHOICES, group: 'eclipse', kind: 'demonio', power: 'raios', name: 'Trovão' }

  it('ida e volta por JSON preserva tudo', () => {
    const c = createCreation(choices, 'dourada', new Date('2026-11-27T12:00:00Z'), 'x1')
    const back = parseCreation(JSON.parse(JSON.stringify(c)))
    expect(back).toEqual(c)
    expect(c.createdAt).toBe('2026-11-27T12:00:00.000Z')
  })

  it('dados inválidos não quebram: campos voltam ao padrão', () => {
    const c = parseCreation({ kind: 'idol-creator', id: 'a', createdAt: '2026-01-01T00:00:00Z', frame: '???', choices: { group: 'hacker', mic: 'estrela', name: 123 } })
    expect(c?.frame).toBe(DEFAULT_FRAME)
    expect(c?.choices.group).toBe('prisma')
    expect(c?.choices.mic).toBe('estrela')
    expect(c?.choices.name).toBe('')
    expect(parseCreation(null)).toBeNull()
    expect(parseCreation({ kind: 'outro-jogo', id: 'a', createdAt: '2026-01-01' })).toBeNull()
    expect(parseCreation({ kind: 'idol-creator', id: 'a', createdAt: 'ontem' })).toBeNull()
  })

  it('lista só as criações deste jogo, da mais nova para a mais antiga', () => {
    const a = createCreation(choices, 'neon', new Date('2026-01-01'), 'a')
    const b = createCreation(choices, 'neon', new Date('2026-02-01'), 'b')
    expect(listCreations([a, { foo: 1 }, b, 'lixo']).map((c) => c.id)).toEqual(['b', 'a'])
    expect(MAX_CREATIONS).toBeGreaterThan(0)
  })

  it('nome de arquivo seguro', () => {
    expect(fileNameFor({ ...DEFAULT_CHOICES, name: 'Lúa ★ Pop' })).toBe('card-lua-pop.png')
    expect(fileNameFor(DEFAULT_CHOICES)).toBe('card-idol-estrela.png')
  })
})
