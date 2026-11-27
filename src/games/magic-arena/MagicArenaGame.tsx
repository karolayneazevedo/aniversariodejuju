import { useCallback, useEffect, useRef, useState } from 'react'
import type { GameProps } from '../../types'
import CharacterArt from '../../art/CharacterArt'
import { characterById } from '../../data/characters'
import { play, playPitch } from '../../systems/audio/audio'
import CreatureArt, { type CreatureArtId } from './CreatureArt'
import { CREATURES, HEROES, HERO_IDS, TRAILS, type CreatureData } from './creatures'
import {
  RULES, canUse, createBattle, currentCreature, enemyAct, intentText, nextStage, playerAct, resultFor, whyDisabled,
  type Action, type Battle, type FxEvent,
} from './engine'
import './magic-arena.css'

const HERO_ANIM = 900
const ENEMY_ANIM = 900
const FINISH_DELAY = 1600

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

  const show = useCallback((next: Battle) => { setB(next); setSeq((s) => s + 1) }, [])

  const finish = useCallback((final: Battle) => {
    if (finished.current) return
    finished.current = true
    later(() => onFinishRef.current(resultFor(final)), FINISH_DELAY)
  }, [later])

  const start = () => {
    play('tap')
    finished.current = false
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
    if (!f) play('flip')
    else if (f.kind === 'block') play('match')
    else play('miss')
  }

  const act = (a: Action) => {
    if (!b || busy || !canUse(b, a)) return
    setBusy(true)
    const next = playerAct(b, a)
    soundForHero(a, next)
    show(next)
    if (next.phase === 'victory') return finish(next)
    if (next.phase === 'stage-clear') return
    later(() => {
      const after = enemyAct(next)
      soundForEnemy(after)
      show(after)
      if (after.phase === 'defeat' || after.phase === 'victory') finish(after)
      else later(() => setBusy(false), ENEMY_ANIM)
    }, HERO_ANIM)
  }

  const goNext = () => {
    if (!b) return
    play('tap')
    setB(nextStage(b))
    setBusy(false)
    setShowIntro(true)
  }

  // ───────── Escolha da trilha e da caçadora ─────────
  if (!b) {
    return (
      <div className="arena arena-select">
        <h2 className="arena-title">Escolha a trilha</h2>
        <div className="choices" role="radiogroup" aria-label="Trilha">
          {TRAILS.map((t) => (
            <button key={t.id} role="radio" aria-checked={trailId === t.id} className={`choice ${trailId === t.id ? 'choice--on' : ''}`}
              onClick={() => { play('tap'); setTrailId(t.id) }}>
              <strong>{t.label}</strong>
              <small>{t.name}</small>
            </button>
          ))}
        </div>
        <p className="arena-muted">{TRAILS.find((t) => t.id === trailId)?.hint}</p>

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
        <button className="btn btn--play" onClick={start}>▶ Entrar na arena</button>
      </div>
    )
  }

  // ───────── Batalha ─────────
  const data = currentCreature(b)
  const hero = b.hero
  const heroCh = characterById(b.heroId)!
  const intent = intentText(b)
  const myTurn = b.phase === 'player' && !busy && !showIntro
  const purified = b.phase === 'stage-clear' || b.phase === 'victory'
  const nextData: CreatureData | undefined = b.phase === 'stage-clear' ? CREATURES[b.stages[b.stageIndex + 1]] : undefined
  const turnLabel = b.phase === 'victory' ? '🌈 Vitória!'
    : b.phase === 'defeat' ? '💫 Fim da batalha'
      : b.phase === 'stage-clear' ? '✨ Purificado!'
        : myTurn ? `✨ Sua vez, ${heroCh.name}!` : `⏳ Vez de ${data.name}…`

  return (
    <div className="arena" style={{ ['--foe' as string]: data.color, ['--hc' as string]: heroCh.look.aura }}>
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

      <section className={`arena-foe ${purified ? 'arena-foe--purified' : ''}`} aria-label={data.name}>
        <div className="arena-foe__head">
          <strong>{data.name}</strong>
          <span className="arena-foe__stars" aria-label={`Dificuldade ${data.difficulty}`}>{STARS[data.difficulty]}</span>
          <button className="arena-info" onClick={() => { play('tap'); setShowIntro(true) }} disabled={busy || b.phase !== 'player'} aria-label="Ver pista da criatura">?</button>
        </div>
        <Bar label="Energia sombria" icon="🌑" value={b.enemy.hp} max={b.enemy.maxHp} kind="shadow" />
        <div key={`foe-${seq}`} className={`arena-foe__art ${fxClasses(b.fx, 'enemy')} ${b.enemy.guarding ? 'arena-fx--guard' : ''}`}>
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

      <ul className="arena-log" aria-live="polite">
        {b.log.map((line, i) => <li key={`${seq}-${i}`} className={i === b.log.length - 1 ? 'is-new' : ''}>{line}</li>)}
      </ul>
      {b.hint && b.phase === 'player' && <p className="arena-hint">💡 {b.hint}</p>}

      <div className="arena-actions" aria-label="Ações">
        {ACTIONS.map((a) => {
          const why = whyDisabled(b, a.id)
          return (
            <button key={a.id} className={`arena-act arena-act--${a.id}`} onClick={() => act(a.id)} disabled={!myTurn || !canUse(b, a.id)}>
              <span className="arena-act__icon" aria-hidden="true">{a.icon}</span>
              <span className="arena-act__label">{a.label}</span>
              <small>{why ?? a.cost}</small>
            </button>
          )
        })}
        <button className={`arena-act arena-act--special ${canUse(b, 'special') ? 'is-ready' : ''}`} onClick={() => act('special')} disabled={!myTurn || !canUse(b, 'special')}>
          <span className="arena-act__icon" aria-hidden="true">🌟</span>
          <span className="arena-act__label">{heroCh.power}</span>
          <small>{whyDisabled(b, 'special') === 'Silenciado!' ? 'Silenciado!' : canUse(b, 'special') ? 'Pronto!' : `${hero.charge}%`}</small>
        </button>
      </div>

      {showIntro && b.phase === 'player' && (
        <div className="arena-overlay" role="dialog" aria-modal="true" aria-label={data.name}>
          <div className="panel arena-card">
            <div className="arena-card__art"><Foe data={data} size={96} /></div>
            <h2>{data.name}</h2>
            <p>{b.round === 0 ? data.intro : `${data.personality}. Poder: ${data.powerName}.`}</p>
            <p className="arena-card__tip">🔎 {data.weaknessHint}</p>
            {data.resistHint && <p className="arena-muted">{data.resistHint}</p>}
            <p className="arena-muted">Olhe a pista em cima da criatura: ela mostra o que vai acontecer!</p>
            <button className="btn btn--play" autoFocus onClick={() => { play('tap'); setShowIntro(false) }}>{b.round === 0 ? '✨ Começar!' : 'Voltar'}</button>
          </div>
        </div>
      )}

      {b.phase === 'stage-clear' && nextData && (
        <div className="arena-overlay arena-overlay--delay" role="dialog" aria-modal="true" aria-label="Criatura purificada">
          <div className="panel arena-card">
            <div className="arena-card__notes" aria-hidden="true">♪ ♫ ♪</div>
            <h2>{data.name} purificado!</h2>
            <p>Virou notinhas de luz e o Véu de Luz brilhou mais forte. Você recuperou um pouco de brilho e toda a energia.</p>
            <p className="arena-muted">Próximo: <strong>{nextData.name}</strong> {STARS[nextData.difficulty]}</p>
            <button className="btn btn--play" autoFocus onClick={goNext}>Próxima batalha ▶</button>
          </div>
        </div>
      )}
    </div>
  )
}
