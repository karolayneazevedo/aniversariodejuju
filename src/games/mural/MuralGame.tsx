import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { GameProps } from '../../types'
import Modal from '../../components/Modal'
import { play } from '../../systems/audio/audio'
import { getPhoto, isDemo, listPosts, sendPost, WrongCodeError, type MuralPost } from './api'
import { MURAL_DEMO_CODE } from './config'
import { shrinkPhoto } from './photo'
import './mural.css'

const CODE_KEY = 'kpop-universe:mural-code'
const AUTOPLAY_MS = 6000
const REFRESH_MS = 30000
const SLIDE_COLORS = ['#F45BB5', '#9B5CFF', '#54DFF0', '#FFD66B', '#5FF5C8', '#FF8A5C']
const EMOJIS = ['💜', '🎂', '✨', '🎤', '🌟', '🎉', '👑', '💌']

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/**
 * Mural da Festa: carrossel de fotos e recados dos convidados para a Ana Julia.
 * Não é uma partida: quem deixa um recado ganha a Nota da Criatividade (botão depois do envio).
 */
export default function MuralGame({ onFinish }: GameProps) {
  const [code, setCode] = useState(() => localStorage.getItem(CODE_KEY) ?? '')
  const [unlocked, setUnlocked] = useState(false)
  const [codeError, setCodeError] = useState('')
  const [posts, setPosts] = useState<MuralPost[]>([])
  const [index, setIndex] = useState(0)
  const [photos, setPhotos] = useState<Record<number, string | null>>({})
  const [paused, setPaused] = useState(false)
  const [writing, setWriting] = useState(false)
  const [sent, setSent] = useState(false)
  const [loadError, setLoadError] = useState('')
  const stageRef = useRef<HTMLDivElement>(null)
  const touchX = useRef<number | null>(null)

  const load = useCallback(async (c: string) => {
    const list = await listPosts(c)
    setPosts(list)
    return list
  }, [])

  const unlock = useCallback(async (c: string) => {
    setCodeError('')
    try {
      await load(c)
      localStorage.setItem(CODE_KEY, c)
      setCode(c)
      setUnlocked(true)
      play('tap')
    } catch (e) {
      setCodeError(e instanceof WrongCodeError ? 'Senha errada. Pergunte para quem organizou a festa!' : 'Não consegui abrir o mural. Confira a internet e tente de novo.')
    }
  }, [load])

  // entra direto se a senha já foi digitada antes neste aparelho
  useEffect(() => {
    const saved = localStorage.getItem(CODE_KEY)
    if (saved) void unlock(saved)
  }, [unlock])

  // atualiza de tempos em tempos para os recados novos aparecerem no telão
  useEffect(() => {
    if (!unlocked) return
    const t = setInterval(() => {
      load(code).then(() => setLoadError('')).catch(() => setLoadError('Sem conexão: tentando de novo…'))
    }, REFRESH_MS)
    return () => clearInterval(t)
  }, [unlocked, code, load])

  const total = posts.length
  const safeIndex = total ? ((index % total) + total) % total : 0
  const current = posts[safeIndex]

  // carrossel automático
  useEffect(() => {
    if (!unlocked || paused || writing || total < 2) return
    const t = setTimeout(() => setIndex((i) => i + 1), AUTOPLAY_MS)
    return () => clearTimeout(t)
  }, [unlocked, paused, writing, total, index])

  // busca a foto do slide atual e do próximo
  useEffect(() => {
    if (!unlocked || !total) return
    for (const p of [posts[safeIndex], posts[(safeIndex + 1) % total]]) {
      if (p?.hasPhoto && !(p.id in photos)) {
        setPhotos((m) => ({ ...m, [p.id]: null }))
        getPhoto(code, p.id).then((url) => setPhotos((m) => ({ ...m, [p.id]: url }))).catch(() => {})
      }
    }
  }, [unlocked, total, safeIndex, posts, photos, code])

  const go = (delta: number) => { play('tap'); setIndex((i) => i + delta) }

  const toggleFullscreen = () => {
    const el = stageRef.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void el.requestFullscreen?.().catch(() => {})
  }

  if (!unlocked) {
    return (
      <div className="panel mural-lock">
        <div className="mural-lock__icon">💌</div>
        <h2>Mural da Festa</h2>
        <p>Digite a senha da festa para ver as fotos e os recados para a Ana Julia.</p>
        <form onSubmit={(e) => { e.preventDefault(); void unlock(code) }}>
          <input className="mural-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Senha da festa" autoComplete="off" aria-label="Senha da festa" />
          <button className="btn btn--play" type="submit" disabled={!code.trim()}>Entrar ✨</button>
        </form>
        {codeError && <p className="mural-error" role="alert">{codeError}</p>}
        {isDemo && <p className="muted"><small>Modo demonstração: os recados ficam só neste aparelho. Senha: <b>{MURAL_DEMO_CODE}</b></small></p>}
      </div>
    )
  }

  const color = current ? SLIDE_COLORS[current.id % SLIDE_COLORS.length] : '#F45BB5'
  const emoji = current ? EMOJIS[current.id % EMOJIS.length] : '💌'
  const photo = current?.hasPhoto ? photos[current.id] : undefined

  return (
    <div className="mural">
      <div
        ref={stageRef}
        className="mural-stage"
        style={{ ['--slide' as string]: color }}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          touchX.current = null
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
        }}
      >
        {!current ? (
          <div className="mural-empty">
            <div className="mural-empty__icon">🎂</div>
            <p>O mural está esperando o primeiro recado!</p>
            <button className="btn btn--play" onClick={() => setWriting(true)}>💌 Deixar o primeiro recado</button>
          </div>
        ) : (
          <article key={current.id} className={`mural-slide ${current.hasPhoto ? 'mural-slide--photo' : 'mural-slide--text'}`}>
            {current.hasPhoto && (
              <div className="mural-slide__frame">
                {photo ? <img src={photo} alt={`Foto enviada por ${current.name}`} /> : <div className="mural-slide__loading">📸</div>}
              </div>
            )}
            <div className="mural-slide__card">
              {!current.hasPhoto && <div className="mural-slide__emoji">{emoji}</div>}
              {current.message && <p className="mural-slide__msg">“{current.message}”</p>}
              <p className="mural-slide__from">— {current.name} <small>· {fmtWhen(current.createdAt)}</small></p>
            </div>
          </article>
        )}

        {total > 1 && (
          <>
            <button className="mural-nav mural-nav--prev" onClick={() => go(-1)} aria-label="Anterior">‹</button>
            <button className="mural-nav mural-nav--next" onClick={() => go(1)} aria-label="Próximo">›</button>
          </>
        )}
        <div className="mural-sparkles" aria-hidden="true">{'✦✧✦✧✦'.split('').map((s, i) => <span key={i}>{s}</span>)}</div>
      </div>

      {total > 1 && (
        <div className="mural-dots" aria-label={`Recado ${safeIndex + 1} de ${total}`}>
          {posts.slice(0, 30).map((p, i) => (
            <button key={p.id} className={i === safeIndex ? 'on' : ''} onClick={() => { setIndex(i); play('tap') }} aria-label={`Ir para o recado ${i + 1}`} />
          ))}
          {total > 30 && <small>+{total - 30}</small>}
        </div>
      )}

      <div className="mural-actions">
        <button className="btn btn--play" onClick={() => { play('tap'); setWriting(true) }}>💌 Deixar recado</button>
        {total > 1 && <button className="btn btn--ghost" onClick={() => setPaused((p) => !p)}>{paused ? '▶ Continuar' : '⏸ Pausar'}</button>}
        <button className="btn btn--ghost" onClick={toggleFullscreen}>📺 Telão</button>
        {sent && <button className="btn btn--ghost" onClick={() => onFinish({ score: 700, stars: 3, completed: true, message: 'Obrigado pelo recado para a Ana Julia! 💜' })}>🎁 Pegar minha nota</button>}
      </div>
      <p className="muted center"><small>{total} {total === 1 ? 'recado' : 'recados'}{loadError ? ` · ${loadError}` : ''}{isDemo ? ' · modo demonstração' : ''}</small></p>

      {writing && (
        <PostForm
          code={code}
          onClose={() => setWriting(false)}
          onSent={async () => {
            setWriting(false)
            setSent(true)
            play('win')
            await load(code).catch(() => {})
            setIndex(0)
          }}
        />
      )}
    </div>
  )
}

function PostForm({ code, onClose, onSent }: { code: string; onClose: () => void; onSent: () => void }) {
  const [name, setName] = useState(() => localStorage.getItem('kpop-universe:player-name') ?? '')
  const [message, setMessage] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const pick = async (file?: File) => {
    if (!file) return
    setError('')
    setBusy(true)
    try {
      setPhoto(await shrinkPhoto(file))
    } catch (e) {
      const why = e instanceof Error ? e.message : ''
      const heic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
      setError(heic
        ? 'Essa foto está em HEIC e este navegador não abre. Tire um print da foto ou escolha outra (JPG/PNG).'
        : `Não consegui abrir essa foto${why ? ` (${why})` : ''}. Tente outra.`)
    }
    setBusy(false)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || (!message.trim() && !photo)) return
    setBusy(true)
    setError('')
    try {
      await sendPost(code, { name: name.trim().slice(0, 40), message: message.trim().slice(0, 300), photo: photo ?? undefined })
      onSent()
    } catch (err) {
      setError(err instanceof Error ? `Não deu para enviar: ${err.message}` : 'Não deu para enviar.')
      setBusy(false)
    }
  }

  return (
    <Modal onClose={onClose} glow="#5FF5C8">
      <form className="mural-form" onSubmit={submit}>
        <h2>💌 Recado para a Ana Julia</h2>
        <label>Seu nome
          <input className="mural-input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Tia Carla" required />
        </label>
        <label>Mensagem
          <textarea className="mural-input" value={message} maxLength={300} rows={3} onChange={(e) => setMessage(e.target.value)} placeholder="Feliz aniversário, Ana Julia! 🎂" />
          <small className="muted">{message.length}/300</small>
        </label>
        <label className="mural-photo-pick">
          {photo ? <img src={photo} alt="Foto escolhida" /> : <span>📸 Adicionar foto com a Ana Julia</span>}
          <input type="file" accept="image/*" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} hidden />
        </label>
        {photo && <button type="button" className="btn btn--link" onClick={() => setPhoto(null)}>Tirar a foto</button>}
        {error && <p className="mural-error" role="alert">{error}</p>}
        <button className="btn btn--play" type="submit" disabled={busy || !name.trim() || (!message.trim() && !photo)}>
          {busy ? 'Enviando…' : 'Enviar ✨'}
        </button>
      </form>
    </Modal>
  )
}
