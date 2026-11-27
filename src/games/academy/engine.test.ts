import { describe, expect, it, vi } from 'vitest'
import { seeded } from '../../utils/random'
import { CHARACTERS } from '../../data/characters'
import { SYMBOLS } from '../../art/Symbol'
import { QUESTIONS, questionsFor, type Question } from './questions'
import {
  ACADEMY_CONFIG, RECENT_KEY, answer, applyHint, buildResult, canUseHint, createQuiz, currentQuestion, isFinished,
  loadRecent, mergeRecent, next, once, pickRound, pointsFor, saveRecent, starsFor, validateBank,
} from './engine'

const wrongOf = (x: Question) => x.options.find((o) => o.id !== x.correctOptionId)!.id

/** Joga uma rodada inteira: `pattern[i]` diz se acerta a pergunta i. */
function playRound(pattern: boolean[], hintOn: number[] = []) {
  let s = createQuiz(questionsFor('easy').slice(0, pattern.length), seeded(1))
  pattern.forEach((ok, i) => {
    if (hintOn.includes(i)) s = applyHint(s, seeded(i))
    const x = currentQuestion(s)!
    s = answer(s, ok ? x.correctOptionId : s.questions[i].options.find((o) => o.id !== x.correctOptionId && !s.eliminated.includes(o.id))!.id)
    s = next(s)
  })
  return s
}

class MemStorage {
  data = new Map<string, string>()
  getItem(k: string) { return this.data.get(k) ?? null }
  setItem(k: string, v: string) { this.data.set(k, v) }
}

describe('Banco de perguntas', () => {
  it('é válido: 4 alternativas, resposta correta existente, ids únicos', () => {
    expect(validateBank(QUESTIONS)).toEqual([])
  })

  it('tem pelo menos 120 perguntas e 40 por dificuldade', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(120)
    for (const d of ['easy', 'medium', 'hard'] as const) expect(questionsFor(d).length).toBeGreaterThanOrEqual(40)
  })

  it('cobre todas as categorias e tem perguntas ilustradas válidas', () => {
    const cats = new Set(QUESTIONS.map((x) => x.category))
    expect([...cats].sort()).toEqual(['curiosidades', 'filme', 'gerais', 'logica', 'musica', 'observacao', 'personagens', 'poderes'])
    const images = QUESTIONS.filter((x) => x.image)
    expect(images.length).toBeGreaterThanOrEqual(10)
    for (const x of images) {
      if (x.image!.kind === 'character') expect(CHARACTERS.some((c) => c.id === x.image!.id)).toBe(true)
      else expect(SYMBOLS[x.image!.id]).toBeDefined()
    }
  })

  it('perguntas de poder usam os dados reais dos personagens', () => {
    for (const c of CHARACTERS) {
      const x = QUESTIONS.find((y) => y.id === `gen-poder-${c.id}`)!
      expect(x.options.find((o) => o.id === x.correctOptionId)!.text).toBe(c.power)
    }
  })

  it('validateBank detecta erros', () => {
    const bad: Question = { ...QUESTIONS[0], options: QUESTIONS[0].options.slice(0, 3), correctOptionId: 'z' }
    const errs = validateBank([bad, bad])
    expect(errs.some((e) => e.includes('duplicado'))).toBe(true)
    expect(errs.some((e) => e.includes('4 alternativas'))).toBe(true)
    expect(errs.some((e) => e.includes('correta'))).toBe(true)
  })
})

describe('Sorteio', () => {
  const pool = questionsFor('medium')

  it('não repete perguntas dentro da rodada', () => {
    const round = pickRound(pool, [], 10, seeded(3))
    expect(round).toHaveLength(10)
    expect(new Set(round.map((x) => x.id)).size).toBe(10)
  })

  it('duas partidas seguidas não repetem perguntas', () => {
    const first = pickRound(pool, [], 10, seeded(4)).map((x) => x.id)
    const second = pickRound(pool, mergeRecent([], first), 10, seeded(5)).map((x) => x.id)
    expect(second.filter((id) => first.includes(id))).toEqual([])
  })

  it('quando faltam inéditas, completa com as recentes mais antigas', () => {
    const small = pool.slice(0, 12)
    const recent = small.slice(0, 8).map((x) => x.id) // 4 inéditas
    const round = pickRound(small, recent, 10, seeded(6)).map((x) => x.id)
    expect(round).toHaveLength(10)
    expect(new Set(round).size).toBe(10)
    for (const x of small.slice(8)) expect(round).toContain(x.id)
    for (const id of recent.slice(0, 6)) expect(round).toContain(id) // as 6 mais antigas
  })

  it('mergeRecent não duplica e respeita o limite', () => {
    expect(mergeRecent(['a', 'b', 'c'], ['b', 'd'], 3)).toEqual(['c', 'b', 'd'])
  })

  it('salva e lê ids recentes por dificuldade, com chave própria', () => {
    const st = new MemStorage()
    saveRecent('easy', ['e01', 'e02'], st)
    saveRecent('hard', ['h01'], st)
    saveRecent('easy', ['e03'], st)
    expect(loadRecent('easy', st)).toEqual(['e01', 'e02', 'e03'])
    expect(loadRecent('hard', st)).toEqual(['h01'])
    expect([...st.data.keys()]).toEqual([RECENT_KEY])
  })

  it('tolera armazenamento corrompido ou ausente', () => {
    const st = new MemStorage()
    st.setItem(RECENT_KEY, '{oops')
    expect(loadRecent('easy', st)).toEqual([])
    expect(loadRecent('easy', null)).toEqual([])
    expect(() => saveRecent('easy', ['e01'], null)).not.toThrow()
  })

  it('embaralha alternativas sem perder a correta', () => {
    const s = createQuiz(pool.slice(0, 10), seeded(9))
    s.questions.forEach((x, i) => {
      expect(x.options.map((o) => o.text).sort()).toEqual(pool[i].options.map((o) => o.text).sort())
      expect(x.options.find((o) => o.id === x.correctOptionId)!.text).toBe(pool[i].options.find((o) => o.id === pool[i].correctOptionId)!.text)
    })
  })
})

describe('Pontuação', () => {
  it('acerto vale 100 + bônus de sequência até 50', () => {
    expect(pointsFor(true, 1, false)).toBe(110)
    expect(pointsFor(true, 3, false)).toBe(130)
    expect(pointsFor(true, 9, false)).toBe(150)
    expect(pointsFor(false, 0, false)).toBe(0)
  })

  it('dica reduz o bônus, mas nunca zera os pontos do acerto', () => {
    expect(pointsFor(true, 5, true)).toBe(125)
    expect(pointsFor(true, 1, true)).toBeGreaterThanOrEqual(ACADEMY_CONFIG.pointsPerCorrect)
  })

  it('erro zera a sequência, sem tirar pontos já ganhos', () => {
    const s = playRound([true, true, false, true])
    expect(s.answers.map((a) => a.points)).toEqual([110, 120, 0, 110])
    expect(s.score).toBe(340)
    expect(s.bestStreak).toBe(2)
  })

  it('rodada perfeita sem dicas', () => {
    const s = playRound(Array(10).fill(true))
    expect(s.score).toBe(1000 + 10 + 20 + 30 + 40 + 50 * 6)
    expect(isFinished(s)).toBe(true)
  })
})

describe('Respostas e dicas', () => {
  it('a resposta só pode ser escolhida uma vez', () => {
    const s0 = createQuiz(questionsFor('easy').slice(0, 3), seeded(2))
    const x = currentQuestion(s0)!
    const s1 = answer(s0, x.correctOptionId)
    expect(answer(s1, wrongOf(x))).toBe(s1)
    expect(answer(s0, 'inexistente')).toBe(s0)
  })

  it('não avança sem responder', () => {
    const s0 = createQuiz(questionsFor('easy').slice(0, 3), seeded(2))
    expect(next(s0)).toBe(s0)
  })

  it('dica nunca elimina a correta, remove 2 erradas e tem limite por partida', () => {
    for (let seed = 0; seed < 50; seed++) {
      const s = applyHint(createQuiz(questionsFor('hard').slice(0, 3), seeded(seed)), seeded(seed + 100))
      const x = currentQuestion(s)!
      expect(s.eliminated).toHaveLength(ACADEMY_CONFIG.hintEliminates)
      expect(s.eliminated).not.toContain(x.correctOptionId)
    }
    let s = createQuiz(questionsFor('easy').slice(0, 5), seeded(1))
    s = applyHint(s)
    expect(applyHint(s)).toBe(s) // uma dica por pergunta
    expect(answer(s, s.eliminated[0])).toBe(s) // alternativa eliminada não pode ser escolhida
    s = next(answer(s, currentQuestion(s)!.correctOptionId))
    s = next(answer(applyHint(s), currentQuestion(s)!.correctOptionId))
    expect(s.hintsLeft).toBe(0)
    expect(canUseHint(s)).toBe(false)
    expect(applyHint(s)).toBe(s)
  })

  it('dica depois de responder não é permitida', () => {
    const s0 = createQuiz(questionsFor('easy').slice(0, 2), seeded(1))
    const s1 = answer(s0, currentQuestion(s0)!.correctOptionId)
    expect(applyHint(s1)).toBe(s1)
  })
})

describe('Estrelas e resultado', () => {
  it('3★ com 9–10, 2★ com 6–8, 1★ com 0–5 (concluir sempre dá estrela)', () => {
    expect([10, 9].map((n) => starsFor(n, 10))).toEqual([3, 3])
    expect([8, 7, 6].map((n) => starsFor(n, 10))).toEqual([2, 2, 2])
    expect([5, 1, 0].map((n) => starsFor(n, 10))).toEqual([1, 1, 1])
  })

  it('resultado: concluído, estatísticas e recordes por dificuldade', () => {
    const s = playRound([true, false, true, true, true, true, true, false, true, true], [1, 4])
    const r = buildResult(s, 'medium')
    expect(r.completed).toBe(true)
    expect(r.stars).toBe(2)
    expect(r.score).toBe(s.score)
    expect(r.stats).toContainEqual({ label: 'Acertos', value: '8/10' })
    expect(r.stats).toContainEqual({ label: 'Dicas usadas', value: 2 })
    expect(r.records!.map((x) => x.key)).toEqual(['pontos-medium', 'acertos-medium'])
  })

  it('poucos acertos ainda dão 1 estrela de participação', () => {
    const r = buildResult(playRound(Array(10).fill(false)), 'easy')
    expect(r.completed).toBe(true)
    expect(r.stars).toBe(1)
    expect(r.score).toBe(0)
  })

  it('a conclusão dispara uma única vez', () => {
    const cb = vi.fn()
    const finish = once(cb)
    expect(finish(1)).toBe(true)
    expect(finish(2)).toBe(false)
    expect(cb).toHaveBeenCalledTimes(1)
    expect(cb).toHaveBeenCalledWith(1)
  })
})

describe('Perguntas do filme (quiz-filme.json)', () => {
  it('as 30 entram no banco, 10 por nível, com resposta correta válida', () => {
    const film = QUESTIONS.filter((x) => x.category === 'filme')
    expect(film).toHaveLength(30)
    for (const d of ['easy', 'medium', 'hard'] as const) expect(film.filter((x) => x.difficulty === d)).toHaveLength(10)
    for (const x of film) expect(x.options.some((o) => o.id === x.correctOptionId)).toBe(true)
  })
})
