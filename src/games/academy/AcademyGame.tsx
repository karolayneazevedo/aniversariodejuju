import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../../types'
import CharacterArt from '../../art/CharacterArt'
import MagicSymbol from '../../art/Symbol'
import { characterById } from '../../data/characters'
import { play } from '../../systems/audio/audio'
import { CATEGORY_LABELS, questionsFor, type QuizImage } from './questions'
import {
  ACADEMY_CONFIG, answer, applyHint, asDifficulty, buildResult, canUseHint, createQuiz, currentQuestion,
  isAnswered, isLastQuestion, loadRecent, next, once, pickRound, saveRecent,
} from './engine'
import './academy.css'

const LETTERS = ['A', 'B', 'C', 'D']
const HOST = characterById('rumi')!
const CHEERS = ['Isso aí!', 'Arrasou!', 'Brilhou!', 'Perfeito!', 'Mandou bem!']

function Illustration({ image }: { image: QuizImage }) {
  if (image.kind === 'symbol') return <MagicSymbol id={image.id} size={110} />
  const ch = characterById(image.id)
  // sem nome no rótulo: a pergunta pode ser justamente "quem é?"
  return ch ? <CharacterArt character={ch} crop="bust" size={120} title="Personagem da pergunta" /> : null
}

export default function AcademyGame({ difficulty, onFinish }: GameProps) {
  const level = asDifficulty(difficulty)
  const [state, setState] = useState(() =>
    createQuiz(pickRound(questionsFor(level), loadRecent(level), ACADEMY_CONFIG.roundSize)),
  )
  const [lastPoints, setLastPoints] = useState(0)
  const nextRef = useRef<HTMLButtonElement>(null)
  const promptRef = useRef<HTMLHeadingElement>(null)
  // trava de conclusão: sobrevive a re-renderizações, mas chama sempre o onFinish atual
  const [finishOnce] = useState(() => once((fn: () => void) => fn()))

  // guarda as perguntas sorteadas assim que a rodada começa (idempotente)
  const ids = useMemo(() => state.questions.map((x) => x.id), [state.questions])
  useEffect(() => saveRecent(level, ids), [level, ids])

  const answered = isAnswered(state)
  useEffect(() => {
    if (answered) nextRef.current?.focus()
  }, [answered])
  // nova pergunta: leva o foco do teclado/leitor de tela para o enunciado
  useEffect(() => {
    if (state.index > 0) promptRef.current?.focus()
  }, [state.index])

  const x = currentQuestion(state)
  if (!x) return null

  const total = state.questions.length
  const cat = CATEGORY_LABELS[x.category]
  const correctText = x.options.find((o) => o.id === x.correctOptionId)?.text ?? ''
  const gotIt = answered && state.selected === x.correctOptionId
  const hintActive = state.eliminated.length > 0
  const progress = ((state.index + (answered ? 1 : 0)) / total) * 100

  const choose = (optionId: string) => {
    const s = answer(state, optionId)
    if (s === state) return
    const correct = optionId === x.correctOptionId
    play(correct ? 'match' : 'miss')
    setLastPoints(s.score - state.score)
    setState(s)
  }

  const hint = () => {
    const s = applyHint(state)
    if (s === state) return
    play('flip')
    setState(s)
  }

  const advance = () => {
    play('tap')
    if (isLastQuestion(state)) finishOnce(() => onFinish(buildResult(state, level)))
    else setState(next(state))
  }

  return (
    <div className="acad">
      <div className="acad-top">
        <div className="acad-progress" role="progressbar" aria-label="Progresso da rodada" aria-valuemin={0} aria-valuemax={total} aria-valuenow={state.index + 1} aria-valuetext={`Pergunta ${state.index + 1} de ${total}`}>
          <div className="acad-progress__bar" style={{ width: `${progress}%` }} />
        </div>
        <div className="hud acad-hud" role="status">
          <span>📖 {state.index + 1}/{total}</span>
          <span title="Pontos">⭐ {state.score}</span>
          {state.streak >= 2 && <span title="Acertos seguidos">🔥 {state.streak}</span>}
        </div>
      </div>

      <div className="panel acad-card" key={x.id}>
        <span className="acad-cat">{cat.icon} {cat.label}</span>
        {x.image && <div className="acad-img"><Illustration image={x.image} /></div>}
        <h2 className="acad-prompt" ref={promptRef} tabIndex={-1}>{x.prompt}</h2>

        <div className="acad-options" role="group" aria-label="Alternativas">
          {x.options.map((o, i) => {
            const out = state.eliminated.includes(o.id)
            const isRight = answered && o.id === x.correctOptionId
            const isWrong = answered && o.id === state.selected && !isRight
            const cls = ['acad-opt', out && 'acad-opt--out', isRight && 'acad-opt--right', isWrong && 'acad-opt--wrong', answered && !isRight && !isWrong && 'acad-opt--dim']
              .filter(Boolean)
              .join(' ')
            const mark = isRight ? '✓' : isWrong ? '✗' : out ? '–' : LETTERS[i]
            const extra = isRight ? ' (resposta certa)' : isWrong ? ' (sua resposta)' : out ? ' (eliminada pela dica)' : ''
            return (
              <button
                key={o.id}
                className={cls}
                onClick={() => choose(o.id)}
                disabled={answered || out}
                aria-label={`${LETTERS[i]}: ${o.text}${extra}`}
              >
                <span className="acad-opt__mark" aria-hidden="true">{mark}</span>
                <span className="acad-opt__text">{o.text}</span>
              </button>
            )
          })}
        </div>

        {!answered && (
          <div className="acad-hintrow">
            <button className="btn btn--small acad-hintbtn" onClick={hint} disabled={!canUseHint(state)}>
              💡 Dica <span className="acad-hintcount" aria-label={`${state.hintsLeft} restantes`}>{state.hintsLeft}</span>
            </button>
            {hintActive && <p className="acad-hinttext" role="status">{x.hint ? `Pista: ${x.hint}` : 'Duas alternativas erradas sumiram!'}</p>}
            {!hintActive && state.hintsLeft === 0 && <p className="acad-hinttext acad-hinttext--muted">Você já usou suas dicas.</p>}
          </div>
        )}

        {answered && (
          <div className={`acad-feedback ${gotIt ? 'acad-feedback--ok' : 'acad-feedback--try'}`} role="status" aria-live="polite">
            <CharacterArt character={HOST} crop="bust" size={64} aura={false} title={HOST.name} />
            <div className="acad-feedback__body">
              <p className="acad-feedback__title">
                {gotIt ? `✓ ${CHEERS[state.index % CHEERS.length]} +${lastPoints}` : '✗ Quase! Tudo bem errar.'}
              </p>
              {!gotIt && <p className="acad-feedback__answer">Resposta certa: <strong>{correctText}</strong></p>}
              <p className="acad-feedback__why">{x.explanation}</p>
            </div>
          </div>
        )}

        {answered && (
          <button ref={nextRef} className="btn btn--play acad-next" onClick={advance}>
            {isLastQuestion(state) ? '🏁 Ver resultado' : 'Próxima ➜'}
          </button>
        )}
      </div>
    </div>
  )
}
