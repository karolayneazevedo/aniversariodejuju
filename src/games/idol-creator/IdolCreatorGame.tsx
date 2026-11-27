import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { GameProps } from '../../types'
import { useProgress } from '../../systems/progression/store'
import { play } from '../../systems/audio/audio'
import Modal from '../../components/Modal'
import IdolStage from './IdolStage'
import IdolCard from './IdolCard'
import { canShareFiles, cardToPng, dataUrlToFile, downloadDataUrl, shareFile } from './exportCard'
import {
  ACCENT_COLORS, ACCESSORIES, BACKGROUNDS, BANGS, CATEGORIES, DEFAULT_CHOICES, DEFAULT_FRAME, EYES, FRAMES, GROUPS,
  HAIR_COLORS, HAIR_STYLES, KINDS, MAIN_COLORS, MAX_CREATIONS, MICS, NAME_MAX, OUTFITS, POSES, POWERS, SHOES, SKINS,
  createCreation, customizedCategories, displayName, fileNameFor, finalizeName, isUnlocked, listCreations, randomChoices,
  sanitizeName, scoreFor, starsFor,
  type ColorOption, type FrameId, type IdolChoices, type IdolCreation, type Option, type UnlockProgress,
} from './engine'
import './idol-creator.css'

type Phase = 'edit' | 'card'
type Status = { kind: 'ok' | 'warn'; text: string } | null

const HISTORY_MAX = 40

/* ───────────── Blocos de opções ───────────── */

function OptionGrid<T extends Option>({ title, options, value, onPick, progress }: {
  title: string
  options: readonly T[]
  value: string
  onPick: (id: T['id']) => void
  progress: UnlockProgress
}) {
  return (
    <fieldset className="idol-group">
      <legend className="idol-group__title">{title}</legend>
      <div className="idol-options" role="radiogroup" aria-label={title}>
        {options.map((o) => {
          const open = isUnlocked(o, progress)
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={value === o.id}
              aria-disabled={!open}
              className={`idol-opt ${value === o.id ? 'idol-opt--on' : ''} ${open ? '' : 'idol-opt--locked'}`}
              onClick={() => (open ? onPick(o.id) : play('miss'))}
              title={open ? o.label : o.unlock?.label}
            >
              {o.icon && <span className="idol-opt__icon" aria-hidden="true">{open ? o.icon : '🔒'}</span>}
              <span className="idol-opt__label">{o.label}</span>
              {o.hint && open && <small className="idol-opt__hint">{o.hint}</small>}
              {!open && <small className="idol-opt__hint">{o.unlock?.label}</small>}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function Swatches({ title, options, value, onPick }: { title: string; options: readonly ColorOption[]; value: string; onPick: (id: string) => void }) {
  return (
    <fieldset className="idol-group">
      <legend className="idol-group__title">{title}</legend>
      <div className="idol-swatches" role="radiogroup" aria-label={title}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            aria-label={o.label}
            title={o.label}
            className={`idol-swatch ${value === o.id ? 'idol-swatch--on' : ''}`}
            style={{ background: o.shade ? `linear-gradient(160deg, ${o.color} 45%, ${o.shade})` : o.color }}
            onClick={() => onPick(o.id)}
          >
            {value === o.id && <span aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/* ───────────── Jogo ───────────── */

export default function IdolCreatorGame({ onFinish }: GameProps) {
  const notes = useProgress((s) => s.save.notes.length)
  const medals = useProgress((s) => s.save.medals.length)
  const rawCreations = useProgress((s) => s.save.creations)
  const addCreation = useProgress((s) => s.addCreation)
  const progress = useMemo(() => ({ notes, medals }), [notes, medals])
  const creations = useMemo(() => listCreations(rawCreations), [rawCreations])
  const storageFull = creations.length >= MAX_CREATIONS

  const [choices, setChoices] = useState<IdolChoices>(DEFAULT_CHOICES)
  const [history, setHistory] = useState<IdolChoices[]>([])
  const [tab, setTab] = useState(CATEGORIES[0].id)
  const [phase, setPhase] = useState<Phase>('edit')
  const [frame, setFrame] = useState<FrameId>(DEFAULT_FRAME)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
  const [showGallery, setShowGallery] = useState(false)
  const [viewing, setViewing] = useState<IdolCreation | null>(null)
  const [hc, setHc] = useState(false)
  const [shareOk] = useState(canShareFiles)

  const cardRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const finished = useRef(false)

  const customized = customizedCategories(choices)

  /* edição */
  const apply = (next: IdolChoices) => {
    setHistory((h) => [...h.slice(-(HISTORY_MAX - 1)), choices])
    setChoices(next)
    setSavedId(null)
  }
  const set = <K extends keyof IdolChoices>(key: K) => (value: IdolChoices[K]) => {
    if (choices[key] === value) return
    play('tap')
    apply({ ...choices, [key]: value })
  }
  const undo = () => {
    if (!history.length) return
    play('tap')
    setChoices(history[history.length - 1])
    setHistory((h) => h.slice(0, -1))
    setSavedId(null)
  }
  const surprise = () => {
    play('success')
    apply(randomChoices(progress, Math.random, choices.name))
    setStatus({ kind: 'ok', text: 'Surpresa! Um visual novinho ✨' })
  }
  const restart = () => {
    play('tap')
    apply(DEFAULT_CHOICES)
    setFrame(DEFAULT_FRAME)
    setStatus({ kind: 'ok', text: 'Recomeçamos! Use “Desfazer” se quiser voltar.' })
  }

  const onName = (raw: string) => {
    setChoices((c) => ({ ...c, name: sanitizeName(raw) }))
    setSavedId(null)
  }
  const onNameBlur = () => {
    const { name, blocked } = finalizeName(choices.name)
    setChoices((c) => ({ ...c, name }))
    setStatus(blocked ? { kind: 'warn', text: 'Esse nome não pode. Que tal inventar outro bem fofo? 💖' } : null)
  }

  const onTabKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const n = (i + dir + CATEGORIES.length) % CATEGORIES.length
    setTab(CATEGORIES[n].id)
    tabRefs.current[n]?.focus()
  }

  const goCard = () => {
    play('success')
    const { name, blocked } = finalizeName(choices.name)
    if (name !== choices.name) setChoices((c) => ({ ...c, name }))
    setStatus(blocked ? { kind: 'warn', text: 'O nome foi apagado porque não pode ser usado. Você pode voltar e criar outro!' } : null)
    setPhase('card')
  }

  /* card: salvar / baixar / compartilhar */
  const save = () => {
    if (savedId || storageFull) return
    const creation = createCreation(choices, frame)
    addCreation(creation)
    setSavedId(creation.id)
    play('reward')
    setStatus({ kind: 'ok', text: 'Card salvo na sua galeria! 💾' })
  }

  const withPng = async (node: HTMLElement | null, c: IdolChoices, action: 'download' | 'share') => {
    if (!node || busy) return
    setBusy(true)
    setStatus({ kind: 'ok', text: 'Preparando a imagem… ✨' })
    try {
      const url = await cardToPng(node)
      if (action === 'download') {
        downloadDataUrl(url, fileNameFor(c))
        setStatus({ kind: 'ok', text: 'Imagem pronta! Veja nos seus downloads. 📥' })
      } else {
        const ok = await shareFile(await dataUrlToFile(url, fileNameFor(c)), `Meu idol: ${displayName(c)}`)
        setStatus(ok ? { kind: 'ok', text: 'Card compartilhado! 📤' } : null)
      }
    } catch {
      setStatus({ kind: 'warn', text: 'Ops! Não deu para criar a imagem agora. Tente de novo ou peça para um adulto tirar um print da tela.' })
    } finally {
      setBusy(false)
    }
  }

  const finish = () => {
    if (finished.current) return
    finished.current = true
    const n = customized.length
    onFinish({
      score: scoreFor(n),
      stars: starsFor(n),
      completed: true,
      message: `${displayName(choices)} brilhou no Camarim Idol!`,
      stats: [
        { label: 'Categorias personalizadas', value: `${n}/${CATEGORIES.length}` },
        { label: 'Cards na galeria', value: creations.length },
      ],
    })
  }

  const reopen = (c: IdolCreation) => {
    play('tap')
    apply(c.choices)
    setFrame(c.frame)
    setViewing(null)
    setShowGallery(false)
    setPhase('edit')
    setStatus({ kind: 'ok', text: 'Card aberto para editar de novo ✏️' })
  }

  /* abas */
  const panel = (() => {
    switch (tab) {
      case 'grupo':
        return <OptionGrid title="Escolha seu grupo" options={GROUPS} value={choices.group} onPick={set('group')} progress={progress} />
      case 'tipo':
        return (
          <>
            <OptionGrid title="Tipo de personagem" options={KINDS} value={choices.kind} onPick={set('kind')} progress={progress} />
            <Swatches title="Tom de pele" options={SKINS} value={choices.skin} onPick={set('skin')} />
            <Swatches title="Cor dos olhos" options={EYES} value={choices.eyes} onPick={set('eyes')} />
          </>
        )
      case 'cabelo':
        return (
          <>
            <OptionGrid title="Estilo do cabelo" options={HAIR_STYLES} value={choices.hairStyle} onPick={set('hairStyle')} progress={progress} />
            <OptionGrid title="Franja" options={BANGS} value={choices.bangs} onPick={set('bangs')} progress={progress} />
            <Swatches title="Cor do cabelo" options={HAIR_COLORS} value={choices.hairColor} onPick={set('hairColor')} />
          </>
        )
      case 'roupa':
        return (
          <>
            <OptionGrid title="Roupa" options={OUTFITS} value={choices.outfit} onPick={set('outfit')} progress={progress} />
            <Swatches title="Cor da roupa" options={MAIN_COLORS} value={choices.main} onPick={set('main')} />
            <Swatches title="Cor dos detalhes" options={ACCENT_COLORS} value={choices.accent} onPick={set('accent')} />
          </>
        )
      case 'calcados':
        return <OptionGrid title="Calçados (usam a cor dos detalhes)" options={SHOES} value={choices.shoes} onPick={set('shoes')} progress={progress} />
      case 'acessorios':
        return <OptionGrid title="Acessório" options={ACCESSORIES} value={choices.accessory} onPick={set('accessory')} progress={progress} />
      case 'microfone':
        return <OptionGrid title="Microfone" options={MICS} value={choices.mic} onPick={set('mic')} progress={progress} />
      case 'poder':
        return <OptionGrid title="Poder mágico" options={POWERS} value={choices.power} onPick={set('power')} progress={progress} />
      case 'fundo':
        return <OptionGrid title="Fundo" options={BACKGROUNDS} value={choices.background} onPick={set('background')} progress={progress} />
      case 'pose':
        return <OptionGrid title="Pose" options={POSES} value={choices.pose} onPick={set('pose')} progress={progress} />
      case 'nome':
        return (
          <div className="idol-group">
            <label className="idol-group__title" htmlFor="idol-name">Nome artístico (opcional)</label>
            <p className="idol-tip">Invente um nome de palco! 🌟 Não use seu nome de verdade.</p>
            <div className="idol-name">
              <input
                id="idol-name"
                className="idol-name__input"
                value={choices.name}
                maxLength={NAME_MAX * 2}
                placeholder="Ex.: Estrela Neon"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => onName(e.target.value)}
                onBlur={onNameBlur}
                aria-describedby="idol-name-count"
              />
              {choices.name && (
                <button type="button" className="btn btn--small" onClick={() => onName('')} aria-label="Apagar nome">✕ Apagar</button>
              )}
            </div>
            <small id="idol-name-count" className="idol-tip">{Array.from(choices.name).length}/{NAME_MAX} letras · pode deixar em branco</small>
          </div>
        )
      default:
        return null
    }
  })()

  const statusBox = status && (
    <p className={`idol-status idol-status--${status.kind}`} role="status" aria-live="polite">{status.text}</p>
  )

  /* ───────────── Tela do card ───────────── */
  if (phase === 'card') {
    return (
      <div className={`idol idol--card ${hc ? 'idol--hc' : ''}`}>
        <div className="idol-cardview">
          <IdolCard ref={cardRef} choices={choices} frame={frame} />
          <div className="idol-cardside">
            <OptionGrid
              title="Escolha a moldura"
              options={FRAMES}
              value={frame}
              onPick={(f) => { play('tap'); setFrame(f); setSavedId(null) }}
              progress={progress}
            />
            {statusBox}
            <div className="idol-actions">
              <button type="button" className="btn btn--play" onClick={save} disabled={!!savedId || storageFull}>
                {savedId ? '✓ Salvo!' : '💾 Salvar card'}
              </button>
              {storageFull && !savedId && (
                <p className="idol-tip">A galeria está cheia ({MAX_CREATIONS} cards). Você ainda pode baixar este card.</p>
              )}
              <button type="button" className="btn btn--ghost" onClick={() => withPng(cardRef.current, choices, 'download')} disabled={busy}>⬇️ Baixar PNG</button>
              {shareOk && (
                <button type="button" className="btn btn--ghost" onClick={() => withPng(cardRef.current, choices, 'share')} disabled={busy}>📤 Compartilhar</button>
              )}
              <button type="button" className="btn btn--ghost" onClick={() => { play('tap'); setStatus(null); setPhase('edit') }}>✏️ Editar de novo</button>
              <button type="button" className="btn btn--play idol-finish" onClick={finish} disabled={!savedId && !storageFull}>
                🏆 Concluir e ganhar recompensa
              </button>
              {!savedId && !storageFull && <p className="idol-tip">Salve o card para ganhar a recompensa.</p>}
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ───────────── Editor ───────────── */
  return (
    <div className={`idol ${hc ? 'idol--hc' : ''}`}>
      <div className="idol-preview">
        <IdolStage choices={choices} className="idol-preview__stage" title={`Prévia de ${displayName(choices)}`} />
        <div className="idol-preview__meta">
          <strong className="idol-preview__name">{displayName(choices)}</strong>
          <span className="idol-preview__count" title="Categorias personalizadas">🎨 {customized.length}/{CATEGORIES.length}</span>
        </div>
        <div className="idol-toolbar">
          <button type="button" className="btn btn--small" onClick={undo} disabled={!history.length}><span aria-hidden="true">↶</span>Desfazer</button>
          <button type="button" className="btn btn--small" onClick={surprise}><span aria-hidden="true">🎲</span>Aleatório</button>
          <button type="button" className="btn btn--small" onClick={restart}><span aria-hidden="true">↻</span>Recomeçar</button>
        </div>
      </div>

      <div className="idol-editor">
        <div className="idol-tabs" role="tablist" aria-label="Categorias">
          {CATEGORIES.map((cat, i) => (
            <button
              key={cat.id}
              ref={(el) => { tabRefs.current[i] = el }}
              type="button"
              role="tab"
              id={`idol-tab-${cat.id}`}
              aria-selected={tab === cat.id}
              aria-controls="idol-panel"
              tabIndex={tab === cat.id ? 0 : -1}
              className={`idol-tab ${tab === cat.id ? 'idol-tab--on' : ''} ${customized.includes(cat.id) ? 'idol-tab--done' : ''}`}
              onClick={() => { play('tap'); setTab(cat.id) }}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <span aria-hidden="true">{cat.icon}</span> {cat.label}
            </button>
          ))}
        </div>

        <div id="idol-panel" className="idol-panel" role="tabpanel" aria-labelledby={`idol-tab-${tab}`}>
          {panel}
        </div>

        {statusBox}

        <div className="idol-actions">
          <button type="button" className="btn btn--play" onClick={goCard}>✨ Criar meu card</button>
          <div className="idol-actions__row">
            <button type="button" className="btn btn--small" onClick={() => { play('tap'); setShowGallery((v) => !v) }} aria-expanded={showGallery}>
              🖼️ Meus cards ({creations.length})
            </button>
            <button type="button" className="btn btn--small" onClick={() => setHc((v) => !v)} aria-pressed={hc}>◐ Alto contraste</button>
          </div>
        </div>

        {showGallery && (
          <section className="idol-gallery" aria-label="Galeria de cards salvos">
            {creations.length === 0 ? (
              <p className="idol-tip">Nenhum card salvo ainda. Crie o primeiro! ✨</p>
            ) : (
              <ul className="idol-gallery__list">
                {creations.map((c) => (
                  <li key={c.id}>
                    <button type="button" className="idol-gallery__item" onClick={() => { play('tap'); setViewing(c) }} aria-label={`Abrir card de ${displayName(c.choices)}`}>
                      <IdolCard choices={c.choices} frame={c.frame} date={c.createdAt} mini />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      {viewing && (
        <Modal onClose={() => setViewing(null)} glow="#5FF5C8">
          <div className="idol-viewer">
            <IdolCard ref={viewRef} choices={viewing.choices} frame={viewing.frame} date={viewing.createdAt} />
            {statusBox}
            <div className="idol-actions">
              <button type="button" className="btn btn--play" onClick={() => reopen(viewing)}>✏️ Editar este idol</button>
              <button type="button" className="btn btn--ghost" onClick={() => withPng(viewRef.current, viewing.choices, 'download')} disabled={busy}>⬇️ Baixar PNG</button>
              {shareOk && (
                <button type="button" className="btn btn--ghost" onClick={() => withPng(viewRef.current, viewing.choices, 'share')} disabled={busy}>📤 Compartilhar</button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
