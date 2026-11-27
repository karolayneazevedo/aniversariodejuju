import { NOTES } from '../data/notes'
import type { NoteId } from '../types'

export default function Logo({ small = false, litNotes }: { small?: boolean; litNotes?: NoteId[] }) {
  return (
    <div className={`logo ${small ? 'logo--small' : ''}`} aria-label="K-POP UNIVERSE">
      <div className="logo__kpop">
        <span>K</span>
        <span className="logo__dash">★</span>
        <span>POP</span>
      </div>
      <div className="logo__universe">UNIVERSE</div>
      {litNotes && (
        <div className="logo__notes" aria-label={`${litNotes.length} de 7 notas recuperadas`}>
          {NOTES.map((n) => (
            <span key={n.id} className={litNotes.includes(n.id) ? 'lit' : ''} style={{ color: n.color }} title={n.name}>
              {n.symbol}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
