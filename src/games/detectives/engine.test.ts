import { describe, expect, it } from 'vitest'
import { CHARACTERS, GROUPS, characterById } from '../../data/characters'
import { seeded } from '../../utils/random'
import { ANSWERS, RIDDLES, type Riddle } from './riddles'
import {
  DETECTIVE_CONFIG, MODES, answer, canReveal, casePoints, pickRound, pointsFor, revealClue, startCase, starsFor, toResult, updateRecent,
  type CaseResult,
} from './engine'

const FORBIDDEN = /huntrix|saja|honmoon|gwi-?ma|maestro sil/i

describe('Banco de casos', () => {
  it('tem pelo menos 60 casos, com ids únicos', () => {
    expect(RIDDLES.length).toBeGreaterThanOrEqual(60)
    expect(new Set(RIDDLES.map((r) => r.id)).size).toBe(RIDDLES.length)
  })

  it('cada nível tem casos suficientes para as rodadas', () => {
    for (const m of MODES) {
      for (const [lv, n] of Object.entries(m.plan)) {
        expect(RIDDLES.filter((r) => r.level === Number(lv)).length).toBeGreaterThanOrEqual((n ?? 0) * 3)
      }
    }
  })

  it.each(RIDDLES.map((r) => [r.id, r] as const))('%s: válido', (_, r: Riddle) => {
    expect(r.clues.length).toBeGreaterThanOrEqual(3)
    expect(r.clues.every((c) => c.trim().length > 0 && c.length <= 70)).toBe(true)
    expect(r.options.length).toBeGreaterThanOrEqual(3)
    expect(r.options.length).toBeLessThanOrEqual(4)
    expect(new Set(r.options).size).toBe(r.options.length)
    expect(r.options).toContain(r.answer)
    for (const o of r.options) expect(ANSWERS[o], `alternativa ${o}`).toBeDefined()
    expect(r.why.length).toBeGreaterThan(0)
    expect(FORBIDDEN.test([...r.clues, r.why].join(' '))).toBe(false)
  })

  it('a resposta nunca aparece escrita antes da última pista', () => {
    for (const r of RIDDLES) {
      const name = ANSWERS[r.answer].label.toLowerCase()
      r.clues.slice(0, -1).forEach((c) => expect(c.toLowerCase().includes(name), `${r.id}: "${c}"`).toBe(false))
    }
  })

  describe('consistência com characters.ts', () => {
    const charCases = RIDDLES.filter((r) => ANSWERS[r.answer].kind === 'character')

    it('todo personagem-resposta existe e cada um tem casos', () => {
      for (const r of charCases) expect(characterById(r.answer)).toBeDefined()
      for (const c of CHARACTERS) expect(charCases.some((r) => r.answer === c.id), c.id).toBe(true)
    })

    it('pistas citam só o poder do próprio personagem', () => {
      for (const r of charCases) {
        const text = r.clues.join(' ')
        for (const c of CHARACTERS) {
          if (text.includes(c.power)) expect(c.id, `${r.id} cita ${c.power}`).toBe(r.answer)
        }
      }
    })

    it('o grupo citado nas pistas é o grupo do personagem', () => {
      for (const r of charCases) {
        const ch = characterById(r.answer)!
        const text = r.clues.join(' ')
        for (const g of Object.values(GROUPS)) {
          if (text.includes(g.name) && !/não/i.test(text)) expect(ch.group, `${r.id} cita ${g.name}`).toBe(g.id)
        }
      }
    })

    it('acessórios citados batem com a ficha visual', () => {
      const acc: Record<string, string> = { coroa: 'crown', laço: 'bow', fones: 'headphones', visor: 'visor', brinco: 'earring', estrela: 'star' }
      for (const r of charCases) {
        const ch = characterById(r.answer)!
        for (const clue of r.clues) {
          if (/não/i.test(clue)) continue
          for (const [word, id] of Object.entries(acc)) {
            if (clue.toLowerCase().includes(`uso um ${word}`) || clue.toLowerCase().includes(`uso uma ${word}`) || clue.toLowerCase().includes(`uso ${word}`) || clue.toLowerCase().includes(`enfeite de ${word}`)) {
              expect(ch.look.accessory, `${r.id}: ${clue}`).toBe(id)
            }
          }
        }
      }
    })
  })
})

describe('Pistas e respostas', () => {
  const riddle = RIDDLES[0]

  it('começa com 1 pista e libera em ordem até o fim', () => {
    let c = startCase(riddle, seeded(1))
    expect(c.shown).toBe(1)
    expect([...c.options].sort()).toEqual([...riddle.options].sort())
    while (canReveal(c)) c = revealClue(c)
    expect(c.shown).toBe(riddle.clues.length)
    expect(revealClue(c)).toBe(c)
  })

  it('acerto de primeira vale o máximo', () => {
    const c = answer(startCase(riddle), riddle.answer)
    expect(c.status).toBe('solved')
    expect(casePoints(c)).toBe(DETECTIVE_CONFIG.basePoints)
    expect(answer(c, riddle.answer)).toBe(c) // uma resposta por caso
  })

  it('erro risca a alternativa, revela pista e deixa tentar de novo', () => {
    const wrong = riddle.options.find((o) => o !== riddle.answer)!
    let c = answer(startCase(riddle), wrong)
    expect(c.status).toBe('playing')
    expect(c.wrong).toEqual([wrong])
    expect(c.shown).toBe(2)
    expect(answer(c, wrong)).toBe(c) // não conta a mesma alternativa duas vezes
    c = answer(c, riddle.answer)
    expect(c.status).toBe('solved')
    expect(casePoints(c)).toBe(pointsFor(2, 1))
  })

  it('dois erros encerram o caso sem pontos', () => {
    const [w1, w2] = riddle.options.filter((o) => o !== riddle.answer)
    const c = answer(answer(startCase(riddle), w1), w2)
    expect(c.status).toBe('failed')
    expect(casePoints(c)).toBe(0)
    expect(revealClue(c)).toBe(c)
  })

  it('ignora alternativa que não existe', () => {
    const c = startCase(riddle)
    expect(answer(c, 'xyz')).toBe(c)
  })
})

describe('Pontuação', () => {
  it('menos pistas = mais pontos, mas nunca zera', () => {
    expect(pointsFor(1, 0)).toBeGreaterThan(pointsFor(2, 0))
    expect(pointsFor(2, 0)).toBeGreaterThan(pointsFor(3, 0))
    expect(pointsFor(3, 0)).toBeGreaterThan(pointsFor(3, 1))
    expect(pointsFor(10, 5)).toBe(DETECTIVE_CONFIG.minPoints)
  })
})

describe('Estrelas', () => {
  const res = (solved: boolean, clues: number, wrongs = 0): CaseResult =>
    ({ id: 'x', solved, clues, wrongs, points: solved ? pointsFor(clues, wrongs) : 0 })

  it('tudo de primeira = 3 estrelas', () => {
    expect(starsFor(Array(8).fill(res(true, 1)))).toBe(3)
  })
  it('resolver tudo com muitas pistas = 2 estrelas', () => {
    expect(starsFor(Array(8).fill(res(true, 4)))).toBe(2)
  })
  it('terminar a rodada sempre dá pelo menos 1 estrela', () => {
    expect(starsFor(Array(6).fill(res(false, 3, 2)))).toBe(1)
  })
  it('toResult resume o caso', () => {
    const r = RIDDLES[1]
    expect(toResult(answer(startCase(r), r.answer))).toMatchObject({ id: r.id, solved: true, clues: 1, wrongs: 0, points: 100 })
  })
})

describe('Sorteio', () => {
  it.each(MODES.map((m) => [m.id, m] as const))('%s: sem repetir e em ordem crescente', (_, m) => {
    const round = pickRound(RIDDLES, m.plan, [], seeded(5))
    const total = Object.values(m.plan).reduce((s, n) => s + (n ?? 0), 0)
    expect(round).toHaveLength(total)
    expect(new Set(round.map((r) => r.id)).size).toBe(total)
    for (let i = 1; i < round.length; i++) expect(round[i].level).toBeGreaterThanOrEqual(round[i - 1].level)
  })

  it('evita casos recentes', () => {
    const first = pickRound(RIDDLES, MODES[1].plan, [], seeded(9))
    const recent = updateRecent([], first.map((r) => r.id))
    const second = pickRound(RIDDLES, MODES[1].plan, recent, seeded(10))
    expect(second.some((r) => recent.includes(r.id))).toBe(false)
  })

  it('se faltar caso novo, reutiliza os recentes mais antigos', () => {
    const bank = RIDDLES.filter((r) => r.level === 1).slice(0, 4)
    const recent = bank.map((r) => r.id)
    const round = pickRound(bank, { 1: 3 }, recent, seeded(1))
    expect(round.map((r) => r.id)).toEqual(recent.slice(0, 3))
  })

  it('updateRecent não duplica e respeita o limite', () => {
    expect(updateRecent(['a', 'b', 'c'], ['b', 'd'], 3)).toEqual(['c', 'b', 'd'])
  })
})
