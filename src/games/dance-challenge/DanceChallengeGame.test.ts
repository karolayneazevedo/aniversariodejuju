// @vitest-environment jsdom
import { createElement } from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DanceChallengeGame from './DanceChallengeGame'
import { MOVES } from './engine'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

beforeEach(() => vi.useFakeTimers())
afterEach(() => { cleanup(); vi.useRealTimers() })

function pass(ms: number) {
  for (let t = 0; t < ms; t += 100) act(() => { vi.advanceTimersByTime(100) })
}
/** Avança o relógio até a vez da criança (no máximo `max` ms). */
function untilTurn(max = 15_000) {
  for (let t = 0; t < max && !screen.queryByText(/Sua vez/); t += 100) act(() => { vi.advanceTimersByTime(100) })
}

/** Lê o passo "agora" na faixa e toca o botão correspondente. */
function tapCurrent() {
  const strip = screen.getByRole('list', { name: 'Sequência de passos' })
  const now = within(strip).getAllByRole('listitem').find((li) => li.getAttribute('aria-label')?.includes('(agora)'))
  const label = now!.getAttribute('aria-label')!.replace(/^\d+: /, '').replace(' (agora)', '')
  fireEvent.click(screen.getByRole('button', { name: label }))
}

describe('DanceChallengeGame', () => {
  it('Treinar: bloqueia toques na demonstração e chama onFinish uma vez', () => {
    const onFinish = vi.fn()
    render(createElement(DanceChallengeGame, { difficulty: 'default', onFinish }))
    fireEvent.click(screen.getByRole('radio', { name: /Treinar/ }))
    fireEvent.click(screen.getByRole('button', { name: /Começar/ }))

    for (let round = 0; round < 6; round++) {
      // durante a demonstração os botões ficam bloqueados
      expect(screen.getByRole('button', { name: MOVES[0].label }).getAttribute('aria-disabled')).toBe('true')
      fireEvent.click(screen.getByRole('button', { name: MOVES[0].label }))
      untilTurn() // demonstração inteira
      expect(screen.getByText(/Sua vez/)).toBeTruthy()
      let guard = 0
      while (screen.queryByRole('button', { name: MOVES[0].label })?.getAttribute('aria-disabled') === 'false' && guard++ < 20) tapCurrent()
      expect(screen.getByText(/Rodada completa/)).toBeTruthy()
      pass(1100)
    }
    pass(2000)
    expect(onFinish).toHaveBeenCalledTimes(1)
    const r = onFinish.mock.calls[0][0]
    expect(r.completed).toBe(true)
    expect(r.stars).toBe(2)
    expect(r.score).toBeGreaterThan(0)
  })

  it('Desafio: sem tocar, o tempo acaba e tira vida; pausar congela', () => {
    const onFinish = vi.fn()
    render(createElement(DanceChallengeGame, { difficulty: 'default', onFinish }))
    fireEvent.click(screen.getByRole('radio', { name: /Desafio/ }))
    fireEvent.click(screen.getByRole('button', { name: /Começar/ }))
    untilTurn()
    expect(screen.getByText(/Sua vez/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Pausar/ }))
    pass(20_000)
    expect(screen.getByLabelText('Vidas: 3 de 3')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Continuar/ }))
    pass(5000)
    expect(screen.getByText(/Atrasou/)).toBeTruthy()
    expect(screen.getByLabelText('Vidas: 2 de 3')).toBeTruthy()
    cleanup() // desmontar com timers pendentes não pode chamar onFinish
    pass(60_000)
    expect(onFinish).not.toHaveBeenCalled()
  })
})
