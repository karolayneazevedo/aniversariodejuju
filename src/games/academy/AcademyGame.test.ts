// @vitest-environment jsdom
import { createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import AcademyGame from './AcademyGame'
import { RECENT_KEY } from './engine'

afterEach(cleanup)

describe('AcademyGame (interface)', () => {
  it('joga 10 perguntas, usa dica e chama onFinish uma única vez', () => {
    localStorage.clear()
    const onFinish = vi.fn()
    render(createElement(AcademyGame, { difficulty: 'hard', onFinish }))

    fireEvent.click(screen.getByRole('button', { name: /Dica/ }))
    expect(screen.getAllByRole('button', { name: /eliminada pela dica/ })).toHaveLength(1)

    for (let i = 0; i < 10; i++) {
      const options = screen.getAllByRole('button', { name: /^[ABCD]:/ }).filter((b) => !(b as HTMLButtonElement).disabled)
      fireEvent.click(options[0])
      expect(document.querySelector('.acad-feedback__title')?.textContent).toMatch(/Isso aí|Arrasou|Brilhou|Perfeito|Mandou bem|Quase/)
      const nextBtn = screen.getByRole('button', { name: i === 9 ? /Ver resultado/ : /Próxima/ })
      if (i === 9) {
        fireEvent.click(nextBtn)
        fireEvent.click(nextBtn)
      } else fireEvent.click(nextBtn)
    }

    expect(onFinish).toHaveBeenCalledTimes(1)
    const result = onFinish.mock.calls[0][0]
    expect(result.completed).toBe(true)
    expect(result.stars).toBeGreaterThanOrEqual(1)
    expect(JSON.parse(localStorage.getItem(RECENT_KEY)!).hard).toHaveLength(10)
  })
})
