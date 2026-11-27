import { useState } from 'react'
import CharacterArt from '../art/CharacterArt'
import TopBar from '../components/TopBar'
import Modal from '../components/Modal'
import { CHARACTERS, GROUPS, byGroup, type CharacterData } from '../data/characters'

export default function CharactersPage() {
  const [open, setOpen] = useState<CharacterData | null>(null)
  return (
    <section className="screen characters">
      <TopBar back="/" backLabel="Início" />
      {Object.values(GROUPS).map((g) => (
        <div key={g.id} className="group">
          <h2 className="group__title" style={{ color: g.color }}>{g.name}</h2>
          <p className="group__tagline"><strong>{g.tagline}.</strong> {g.description}</p>
          <div className="group__cards">
            {byGroup(g.id).map((c) => (
              <button key={c.id} className="card" onClick={() => setOpen(c)} style={{ ['--glow' as string]: c.look.aura }}>
                <div className="card__art"><CharacterArt character={c} size={130} title={c.name} /></div>
                <div className="card__name">{c.name}</div>
                <div className="card__group" style={{ color: g.color }}>{c.role}</div>
              </button>
            ))}
          </div>
        </div>
      ))}
      {open && (
        <Modal onClose={() => setOpen(null)} glow={open.look.aura}>
          <div className="sheet__art"><CharacterArt character={open} size={220} title={open.name} className="float" /></div>
          <div className="sheet__info">
            <div className="sheet__number">#{String(CHARACTERS.indexOf(open) + 1).padStart(2, '0')}</div>
            <h2>{open.name}</h2>
            <div className="sheet__group" style={{ color: GROUPS[open.group].color }}>{GROUPS[open.group].name} · {open.role}</div>
            <dl>
              <dt>Poder</dt><dd>{open.power}</dd>
              <dt>Jeito</dt><dd>{open.personality}</dd>
            </dl>
            <div className="sheet__swatches" title="Paleta">
              {[open.look.hair, open.look.main, open.look.accent, open.look.eyes, open.look.skin].map((col, k) => <span key={k} style={{ background: col }} />)}
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}
