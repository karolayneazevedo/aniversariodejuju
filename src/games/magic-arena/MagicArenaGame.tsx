import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import type { GameProps } from '../../types'
import CharacterArt from '../../art/CharacterArt'
import { backgroundArt } from '../../art/assets'
import { characterById } from '../../data/characters'
import { play, playPitch } from '../../systems/audio/audio'
import CreatureArt, { type CreatureArtId } from './CreatureArt'
import ArenaIntro, { INTRO_KEY } from './ArenaIntro'
import { CREATURES, HEROES, HERO_IDS, TRAILS, trailById, type CreatureData } from './creatures'
import {
  COMBO_INFO, RULES, canUse, comboFor, createBattle, currentCreature, enemyAct, intentText, isBoss, nextStage, playerAct,
  reactionMs, reactionNeeded, resultFor, retryStage, whyDisabled,
  type Action, type Battle, type FxEvent,
} from './engine'
import './magic-arena.css'

const HERO_ANIM = 900
const SPECIAL_ANIM = 1500
const ENEMY_ANIM = 900
const FINISH_DELAY = 2800

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** "Câmera": aproxima, treme ou escurece a arena inteira conforme a jogada. */
const CAMERA: Record<string, { frames: Keyframe[]; ms: number }> = {
  special: { frames: [{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], ms: 900 },
  attack: { frames: [{ transform: 'scale(1)' }, { transform: 'scale(1.02) translateY(-4px)' }, { transform: 'scale(1)' }], ms: 450 },
  shake: { frames: [0, -7, 7, -5, 5, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })), ms: 500 },
  phase: { frames: [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(0.97)', filter: 'brightness(0.5)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], ms: 1200 },
}

function cameraFor(b: Battle): string | null {
  if (b.fx.some((f) => f.kind === 'phase')) return 'phase'
  if (b.fx.some((f) => f.target === 'hero' && f.kind === 'special')) return 'special'
  if (b.fx.some((f) => f.target === 'hero' && f.kind === 'big-hit')) return 'shake'
  if (b.fx.some((f) => f.target === 'enemy' && (f.kind === 'hit' || f.kind === 'big-hit'))) return 'attack'
  return null
}

function bannerKind(text: string) {
  if (text.startsWith('DEFESA')) return 'perfect'
  if (text.startsWith('FASE') || text.startsWith('BARREIRA')) return 'phase'
  if (text.startsWith('PODER')) return 'power'
  return 'combo'
}

const ACTIONS: { id: Exclude<Action, 'special'>; icon: string; label: string; cost: string }[] = [
  { id: 'attack', icon: '🎵', label: 'Atacar', cost: `⚡${RULES.attackCost}` },
  { id: 'defend', icon: '🛡️', label: 'Defender', cost: `+⚡${RULES.defendEnergy}` },
  { id: 'shield', icon: '💠', label: 'Escudo', cost: `⚡${RULES.shieldCost}` },
  { id: 'recover', icon: '🔋', label: 'Recuperar', cost: '+⚡ +💖' },
]

const STARS = ['', '★', '★★', '★★★', '★★★★']

function Foe({ data, size }: { data: CreatureData; size: number }) {
  const ch = data.characterId ? characterById(data.characterId) : undefined
  if (ch) return <CharacterArt character={ch} crop="full" size={Math.round(size * 0.72)} title={data.name} />
  return <CreatureArt id={data.id as CreatureArtId} size={size} title={data.name} />
}

/** Cenário ilustrado da trilha (src/assets/backgrounds/arena-<trilha>.webp), se existir. */
function TrailBackdrop({ trailId }: { trailId: string }) {
  const art = backgroundArt(`arena-${trailId}`)
  if (!art) return null
  return (
    <div className="arena-backdrop" aria-hidden="true">
      <img key={art} src={art} alt="" decoding="async" />
    </div>
  )
}

function Bar({ label, icon, value, max, kind }: { label: string; icon: string; value: number; max: number; kind: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={`arena-bar arena-bar--${kind}`} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <span className="arena-bar__label" aria-hidden="true">{icon}</span>
      <span className="arena-bar__track"><span className="arena-bar__fill" style={{ width: `${pct}%` }} /></span>
      <span className="arena-bar__num">{value}</span>
    </div>
  )
}

function Floaters({ fx, target, seq }: { fx: FxEvent[]; target: 'hero' | 'enemy'; seq: number }) {
  return (
    <>
      {fx.filter((f) => f.target === target && f.amount !== undefined && f.kind !== 'drain').map((f, i) => {
        const good = f.kind === 'heal'
        const sign = good ? '+' : '−'
        return (
          <span key={`${seq}-${i}`} className={`arena-float ${good ? 'arena-float--heal' : ''}`} style={{ animationDelay: `${i * 0.15}s` }}>
            {f.kind === 'block' && f.amount === 0 ? '🛡️' : `${sign}${f.amount}`}
          </span>
        )
      })}
    </>
  )
}

function fxClasses(fx: FxEvent[], target: 'hero' | 'enemy') {
  return fx.filter((f) => f.target === target).map((f) => `arena-fx--${f.kind}`).join(' ')
}

export default function MagicArenaGame({ onFinish }: GameProps) {
  const [trailId, setTrailId] = useState(TRAILS[0].id)
  const [heroId, setHeroId] = useState(HERO_IDS[0])
  const [b, setB] = useState<Battle | null>(null)
  const [busy, setBusy] = useState(false)
  const [seq, setSeq] = useState(0)
  const [showIntro, setShowIntro] = useState(false)
  const [cinematic, setCinematic] = useState(() => !localStorage.getItem(INTRO_KEY))
  const [banner, setBanner] = useState<string | null>(null)
  const [reaction, setReaction] = useState<{ id: number; ms: number } | null>(null)
  const [specialScene, setSpecialScene] = useState(false)
  const pending = useRef<{ id: number; battle: Battle } | null>(null)
  const reactionSeq = useRef(0)
  const stageRef = useRef<HTMLDivElement>(null)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const finished = useRef(false)
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => { timers.current.delete(t); fn() }, ms)
    timers.current.add(t)
  }, [])

  useEffect(() => {
    const set = timers.current
    return () => { set.forEach(clearTimeout); set.clear() }
  }, [])

  const melody = useCallback((notes: number[], step = 90) => {
    notes.forEach((n, i) => (i === 0 ? playPitch(n, 0.2) : later(() => playPitch(n, 0.2), i * step)))
  }, [later])

  const show = useCallback((next: Battle, prev?: Battle) => {
    setB(next)
    setSeq((s) => s + 1)
    const powerUp = prev && prev.hero.charge < RULES.chargeMax && next.hero.charge >= RULES.chargeMax && next.phase === 'player'
    setBanner(next.banner ?? (powerUp ? 'PODER DISPONÍVEL!' : null))
    const cam = cameraFor(next)
    const el = stageRef.current
    if (cam && el && !reducedMotion() && typeof el.animate === 'function') el.animate(CAMERA[cam].frames, { duration: CAMERA[cam].ms, easing: 'ease-out' })
  }, [])

  const finish = useCallback((final: Battle, delay = FINISH_DELAY) => {
    if (finished.current) return
    finished.current = true
    later(() => onFinishRef.current(resultFor(final)), delay)
  }, [later])

  const start = () => {
    play('tap')
    finished.current = false
    pending.current = null
    setReaction(null)
    setBanner(null)
    setB(createBattle(heroId, trailId))
    setBusy(false)
    setShowIntro(true)
  }

  const soundForHero = (a: Action, next: Battle) => {
    if (a === 'attack') melody([0, 4, 7])
    else if (a === 'special') { play('success'); melody([12, 16, 19, 24], 80) }
    else if (a === 'recover') melody([7, 4, 12], 110)
    else { play('tap'); playPitch(12, 0.25) }
    if (next.phase === 'stage-clear' || next.phase === 'victory') later(() => melody([12, 16, 19, 24, 28], 100), 400)
  }

  const soundForEnemy = (next: Battle) => {
    const f = next.fx.find((x) => x.target === 'hero')
    if (next.fx.some((x) => x.kind === 'perfect')) { play('match'); melody([12, 19, 24], 70) }
    else if (!f) play('flip')
    else if (f.kind === 'block') play('match')
    else play('miss')
    if (next.phase === 'defeat') later(() => play('lose'), 300)
  }

  // 2ª metade do turno: a criatura age (com ou sem a defesa perfeita da criança)
  const enemyTurn = useCallback((next: Battle, reactionResult?: 'perfect' | 'miss') => {
    const after = enemyAct(next, reactionResult)
    soundForEnemy(after)
    show(after, next)
    if (after.phase === 'victory') finish(after)
    else if (after.phase !== 'defeat') later(() => setBusy(false), ENEMY_ANIM)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, finish, later])

  const resolveReaction = useCallback((id: number, result: 'perfect' | 'miss') => {
    const p = pending.current
    if (!p || p.id !== id) return // já resolvida (toque e tempo esgotado não contam duas vezes)
    pending.current = null
    setReaction(null)
    enemyTurn(p.battle, result)
  }, [enemyTurn])

  const startReaction = useCallback((next: Battle) => {
    const id = ++reactionSeq.current
    const ms = reactionMs(next)
    pending.current = { id, battle: next }
    setReaction({ id, ms })
    playPitch(-5, 0.15)
    later(() => playPitch(-5, 0.15), 180)
    later(() => resolveReaction(id, 'miss'), ms)
  }, [later, resolveReaction])

  const act = (a: Action) => {
    if (!b || busy || !canUse(b, a)) return
    setBusy(true)
    const next = playerAct(b, a)
    soundForHero(a, next)
    if (a === 'special') {
      setSpecialScene(true)
      later(() => setSpecialScene(false), SPECIAL_ANIM - 200)
    }
    show(next, b)
    if (next.phase === 'victory') return finish(next)
    if (next.phase === 'stage-clear') return
    later(() => (reactionNeeded(next) ? startReaction(next) : enemyTurn(next)), a === 'special' ? SPECIAL_ANIM : HERO_ANIM)
  }

  const goNext = () => {
    if (!b) return
    play('tap')
    setB(nextStage(b))
    setBanner(null)
    setBusy(false)
    setShowIntro(true)
  }

  const retry = () => {
    if (!b) return
    play('tap')
    setB(retryStage(b))
    setBanner(null)
    setBusy(false)
  }

  const changeHero = () => {
    play('tap')
    setB(null)
    setBanner(null)
    setBusy(false)
  }

  // ───────── Escolha da trilha e da caçadora ─────────
  if (!b) {
    if (cinematic) return <div className="arena"><ArenaIntro onDone={() => setCinematic(false)} /></div>
    return (
      <div className="arena arena-select">
        <TrailBackdrop trailId={trailId} />
        <button className="btn btn--link arena-replay" onClick={() => { play('tap'); setCinematic(true) }}>🎬 Ver a abertura</button>
        <h2 className="arena-title">Escolha o portal</h2>
        <div className="arena-portals" role="radiogroup" aria-label="Trilha">
          {TRAILS.map((t) => (
            <button key={t.id} role="radio" aria-checked={trailId === t.id} className={`arena-portal arena-portal--${t.id} ${trailId === t.id ? 'arena-portal--on' : ''}`}
              onClick={() => { play('tap'); setTrailId(t.id) }}>
              <span className="arena-portal__ring" aria-hidden="true">{t.icon}</span>
              <strong>{t.name}</strong>
              <small className="arena-portal__level">{t.label}</small>
              <small>{t.hint}</small>
            </button>
          ))}
        </div>
        <p className="arena-muted">🌌 {trailById(trailId).scene}</p>

        <h2 className="arena-title">Escolha sua caçadora da PRISMA</h2>
        <div className="arena-heroes" role="radiogroup" aria-label="Caçadora">
          {HERO_IDS.map((id) => {
            const ch = characterById(id)!
            const h = HEROES[id]
            const on = heroId === id
            return (
              <button key={id} role="radio" aria-checked={on} className={`arena-hero-card ${on ? 'arena-hero-card--on' : ''}`}
                style={{ ['--hc' as string]: ch.look.aura }} onClick={() => { play('tap'); setHeroId(id) }}>
                <CharacterArt character={ch} crop="bust" size={64} aura={false} title={ch.name} />
                <strong>{ch.name}</strong>
                <small className="arena-hero-card__role">{h.title}</small>
                <span className="arena-stats" aria-label={`Brilho ${h.bars.brilho}, ataque ${h.bars.ataque}, defesa ${h.bars.defesa}, energia ${h.bars.energia}, de 5`}>
                  {([['💖', h.bars.brilho], ['🎵', h.bars.ataque], ['🛡️', h.bars.defesa], ['⚡', h.bars.energia]] as const).map(([icon, n]) => (
                    <span key={icon} className="arena-stat"><span aria-hidden="true">{icon}</span><span className="arena-pips">{'●'.repeat(n)}<i>{'●'.repeat(5 - n)}</i></span></span>
                  ))}
                </span>
                <span className="arena-hero-card__power">🌟 {ch.power}</span>
                <small className="arena-hero-card__desc">{h.special.desc}</small>
              </button>
            )
          })}
        </div>
        <button className="btn btn--play" onClick={start}>⚔️ Entrar na arena</button>
      </div>
    )
  }

  // ───────── Batalha ─────────
  const data = currentCreature(b)
  const hero = b.hero
  const heroCh = characterById(b.heroId)!
  const intent = intentText(b)
  const myTurn = b.phase === 'player' && !busy && !showIntro
  const boss = isBoss(b)
  const trail = trailById(b.trailId)
  const purified = b.phase === 'stage-clear' || b.phase === 'victory'
  const nextData: CreatureData | undefined = b.phase === 'stage-clear' ? CREATURES[b.stages[b.stageIndex + 1]] : undefined
  const turnLabel = b.phase === 'victory' ? '🌈 Vitória!'
    : b.phase === 'defeat' ? '💫 Fim da batalha'
      : b.phase === 'stage-clear' ? '✨ Purificado!'
        : myTurn ? `✨ Sua vez, ${heroCh.name}!` : `⏳ Vez de ${data.name}…`

  return (
    <div className={`arena arena--${b.trailId} arena--phase-${b.enemy.phase} ${reaction ? 'arena--danger' : ''}`}
      style={{ ['--foe' as string]: data.color, ['--hc' as string]: heroCh.look.aura }}>
      <TrailBackdrop trailId={b.trailId} />
      <div className="arena-top">
        <ol className="arena-path" aria-label="Batalhas">
          {b.stages.map((id, i) => (
            <li key={`${id}-${i}`} className={i < b.stageIndex || (i === b.stageIndex && purified) ? 'is-done' : i === b.stageIndex ? 'is-now' : ''}
              title={CREATURES[id].name}>
              {i < b.stageIndex || (i === b.stageIndex && purified) ? '♪' : i === b.stages.length - 1 ? '👑' : i + 1}
            </li>
          ))}
        </ol>
        <span className={`arena-turn ${myTurn ? 'arena-turn--me' : ''}`} role="status">{turnLabel}</span>
      </div>

      <div ref={stageRef} className="arena-field">
      <section className={`arena-foe ${purified ? 'arena-foe--purified' : ''}`} aria-label={data.name}>
        <div className="arena-foe__head">
          <strong>{boss && <span className="arena-boss-tag">👑 CHEFE</span>}{data.name}</strong>
          <span className="arena-foe__stars" aria-label={`Dificuldade ${data.difficulty}`}>{STARS[data.difficulty]}</span>
          <button className="arena-info" onClick={() => { play('tap'); setShowIntro(true) }} disabled={busy || b.phase !== 'player'} aria-label="Ver pista da criatura">?</button>
        </div>
        <Bar label="Energia sombria" icon="🌑" value={b.enemy.hp} max={b.enemy.maxHp} kind="shadow" />
        {b.enemy.barrier && !purified && <span className="arena-barrier-tag">🔮 Barreira de sombras: Poder Especial ou Contra-ataque quebram!</span>}
        <div key={`foe-${seq}`} className={`arena-foe__art ${fxClasses(b.fx, 'enemy')} ${b.enemy.guarding ? 'arena-fx--guard' : ''} ${b.enemy.barrier ? 'arena-foe__art--barrier' : ''}`}>
          <Foe data={data} size={112} />
          {purified && <span className="arena-notes" aria-hidden="true"><i>♪</i><i>♫</i><i>♪</i><i>♬</i><i>♪</i></span>}
          <Floaters fx={b.fx} target="enemy" seq={seq} />
        </div>
        {!purified && b.phase !== 'defeat' && (
          <p className={`arena-intent ${intent.danger ? 'arena-intent--danger' : ''}`}>
            <span aria-hidden="true">{intent.icon}</span> {intent.text}
          </p>
        )}
      </section>

      <div key={`waves-${seq}`} className={`arena-waves ${b.fx.some((f) => f.target === 'enemy' && (f.kind === 'hit' || f.kind === 'big-hit')) ? 'arena-waves--up' : ''} ${b.fx.some((f) => f.target === 'hero' && (f.kind === 'hit' || f.kind === 'big-hit' || f.kind === 'block' || f.kind === 'drain')) ? 'arena-waves--down' : ''}`} aria-hidden="true">
        <span /><span /><span />
      </div>

      <section className="arena-me" aria-label={heroCh.name}>
        <div key={`me-${seq}`} className={`arena-me__art ${fxClasses(b.fx, 'hero')} ${hero.shield > 0 ? 'arena-me__art--shield' : ''}`}>
          <CharacterArt character={heroCh} crop="bust" size={72} aura={false} title={heroCh.name} />
          <Floaters fx={b.fx} target="hero" seq={seq} />
        </div>
        <div className="arena-me__bars">
          <Bar label="Brilho" icon="💖" value={hero.light} max={hero.maxLight} kind="light" />
          <div className="arena-me__row">
            <span className="arena-energy" aria-label={`Energia ${hero.energy} de ${hero.maxEnergy}`}>
              {Array.from({ length: hero.maxEnergy }, (_, i) => <i key={i} className={i < hero.energy ? 'on' : ''}>⚡</i>)}
            </span>
            {hero.shield > 0 && <span className="arena-shield" title="Escudo de luz">💠 {hero.shield}</span>}
            {hero.silenced > 0 && <span className="arena-shield arena-shield--mute" title="Poder silenciado">🤫</span>}
          </div>
          <Bar label="Poder especial" icon="🌟" value={hero.charge} max={RULES.chargeMax} kind="power" />
        </div>
      </section>

      </div>

      <ul className="arena-log" aria-live="polite">
        {b.log.map((line, i) => <li key={`${seq}-${i}`} className={i === b.log.length - 1 ? 'is-new' : ''}>{line}</li>)}
      </ul>
      {b.hint && b.phase === 'player' && <p className="arena-hint">💡 {b.hint}</p>}

      <div className="arena-actions" aria-label="Ações">
        {ACTIONS.map((a) => {
          const why = whyDisabled(b, a.id)
          const combo = myTurn && canUse(b, a.id) ? comboFor(b, a.id) : null
          return (
            <button key={a.id} className={`arena-act arena-act--${a.id}`} onClick={() => act(a.id)} disabled={!myTurn || !canUse(b, a.id)}
              title={combo ? COMBO_INFO[combo].desc : undefined}>
              <span className="arena-act__icon" aria-hidden="true">{a.icon}</span>
              <span className="arena-act__label">{a.label}</span>
              <small>{why ?? a.cost}</small>
              {combo && <em className="arena-act__combo">{COMBO_INFO[combo].label}</em>}
            </button>
          )
        })}
        <button className={`arena-act arena-act--special ${canUse(b, 'special') ? 'is-ready' : ''}`} onClick={() => act('special')} disabled={!myTurn || !canUse(b, 'special')}>
          <span className="arena-act__icon" aria-hidden="true">🌟</span>
          <span className="arena-act__label">{heroCh.power}</span>
          <small>{whyDisabled(b, 'special') === 'Silenciado!' ? 'Silenciado!' : canUse(b, 'special') ? `Pronto! ${HEROES[b.heroId].special.desc}` : `${hero.charge}%`}</small>
          {myTurn && comboFor(b, 'special') === 'super' && canUse(b, 'special') && <em className="arena-act__combo">SUPER COMBO!</em>}
        </button>
      </div>

      {banner && <div key={`banner-${seq}`} className={`arena-banner arena-banner--${bannerKind(banner)}`} role="status">{banner}</div>}

      {specialScene && (
        <div className="arena-special" aria-hidden="true">
          <div className="arena-special__rays" />
          <div className="arena-special__hero"><CharacterArt character={heroCh} crop="full" size={150} title={heroCh.name} /></div>
          <p className="arena-special__name">🌟 {heroCh.power}!</p>
        </div>
      )}

      {reaction && (
        <div className="arena-react" role="alertdialog" aria-label="Ataque inimigo">
          <p className="arena-react__warn">⚠️ CUIDADO! ATAQUE INIMIGO!</p>
          <span className="arena-react__timer" aria-hidden="true">
            <span key={reaction.id} className="arena-react__bar" style={{ ['--ms' as string]: `${reaction.ms}ms` } as CSSProperties} />
          </span>
          <button className="arena-react__btn" autoFocus onClick={() => resolveReaction(reaction.id, 'perfect')}>
            🛡️ DEFENDER!
          </button>
          <small>Toque antes da barra acabar para uma <b>defesa perfeita</b>!</small>
        </div>
      )}

      {showIntro && b.phase === 'player' && (
        <div className="arena-overlay" role="dialog" aria-modal="true" aria-label={data.name}>
          <div className={`panel arena-card ${b.round === 0 ? 'arena-card--entrance' : ''} ${boss ? 'arena-card--boss' : ''}`}>
            {b.round === 0 && <p className="arena-card__kicker">{boss ? `👑 CHEFE DA ${trail.name.toUpperCase()}` : `${trail.icon} ${trail.name} · batalha ${b.stageIndex + 1} de ${b.stages.length}`}</p>}
            <div className="arena-card__art"><Foe data={data} size={boss ? 120 : 96} /></div>
            <h2>{data.name}</h2>
            <p>{b.round === 0 ? data.intro : `${data.personality}. Poder: ${data.powerName}.`}</p>
            <p className="arena-card__tip">🔎 {data.weaknessHint}</p>
            {data.resistHint && <p className="arena-muted">{data.resistHint}</p>}
            {data.phases && <p className="arena-muted">⚔️ Batalha em 3 fases: Despertar, Eclipse Total e Purificação.</p>}
            <p className="arena-muted">Olhe a pista em cima da criatura. Quando ela atacar, toque em <b>DEFENDER</b> bem rápido!</p>
            <button className="btn btn--play" autoFocus onClick={() => { play('tap'); setShowIntro(false) }}>{b.round === 0 ? '✨ Começar!' : 'Voltar'}</button>
          </div>
        </div>
      )}

      {b.phase === 'stage-clear' && nextData && (
        <div className="arena-overlay arena-overlay--delay" role="dialog" aria-modal="true" aria-label="Criatura purificada">
          <div className="panel arena-card arena-card--purified">
            <div className="arena-card__notes" aria-hidden="true">♪ ♫ ♪</div>
            <h2>CRIATURA PURIFICADA!</h2>
            <p><strong>Você recuperou mais uma nota musical!</strong></p>
            <p className="arena-muted">{data.name} virou luz. Você ganhou um pouco de brilho e toda a energia.</p>
            <p className="arena-muted">Próximo: <strong>{nextData.name}</strong> {STARS[nextData.difficulty]}</p>
            <button className="btn btn--play" autoFocus onClick={goNext}>Próxima batalha ▶</button>
          </div>
        </div>
      )}

      {b.phase === 'victory' && (
        <div className="arena-overlay arena-overlay--delay" role="dialog" aria-modal="true" aria-label="Trilha concluída">
          <div className="panel arena-card arena-card--purified">
            <div className="arena-card__notes" aria-hidden="true">♪ ♫ ♬ ♫ ♪</div>
            <h2>CRIATURA PURIFICADA!</h2>
            <p><strong>{trail.name} concluída!</strong> {boss && data.kind === 'king' ? 'O Rei das Sombras reencontrou a luz!' : 'Todas as notas desta trilha voltaram!'}</p>
            <p className="arena-muted">Quando a música se une à coragem, até as sombras encontram a luz.</p>
          </div>
        </div>
      )}

      {b.phase === 'defeat' && (
        <div className="arena-overlay arena-overlay--delay" role="dialog" aria-modal="true" aria-label="Quase lá">
          <div className="panel arena-card">
            <div className="arena-card__art"><CharacterArt character={heroCh} crop="bust" size={90} title={heroCh.name} /></div>
            <h2>QUASE LÁ!</h2>
            <p>Sua guerreira precisa de mais uma chance!</p>
            <p className="arena-muted">💡 Toque em DEFENDER quando aparecer o aviso de ataque: a defesa perfeita não deixa a sombra passar.</p>
            <button className="btn btn--play" autoFocus onClick={retry}>💪 Tentar novamente</button>
            <button className="btn btn--ghost" onClick={changeHero}>🔄 Escolher outra guerreira</button>
            <button className="btn btn--link" onClick={() => finish(b, 0)}>🏁 Terminar e ver a pontuação</button>
          </div>
        </div>
      )}
    </div>
  )
}
