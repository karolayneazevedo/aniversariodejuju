import CharacterArt from '../../art/CharacterArt'
import MagicSymbol, { type SymbolId } from '../../art/Symbol'
import { characterById } from '../../data/characters'
import { NOTES } from '../../data/notes'
import { ANSWERS } from './riddles'

/**
 * Ilustrações das alternativas. Personagens e símbolos usam a arte comum;
 * criaturas, conceitos, notas e grupos são SVGs simples deste jogo (substituíveis pela arte final).
 */

const EYE = '#21113F'

const CREATURE_ART: Record<string, JSX.Element> = {
  sombrinhas: (
    <g>
      <path d="M22,70 C10,62 14,40 30,38 C30,20 54,14 62,30 C80,26 92,46 80,60 C90,72 74,84 60,78 C50,88 30,86 22,70 Z" fill="#3B2470" stroke="#7a5cc8" strokeWidth="3" />
      <circle cx="52" cy="54" r="17" fill="#fff" />
      <circle cx="54" cy="56" r="9" fill="#9B5CFF" />
      <circle cx="56" cy="53" r="3" fill="#fff" />
    </g>
  ),
  estaticos: (
    <g>
      <rect x="20" y="22" width="60" height="60" rx="8" fill="#8fa3c4" stroke="#5c6f94" strokeWidth="3" />
      {[30, 40, 50, 60, 70].map((y) => <path key={y} d={`M24,${y} H76`} stroke="#d6e1f5" strokeWidth="2" strokeDasharray="4 3 1 3" />)}
      <rect x="32" y="40" width="10" height="10" fill={EYE} />
      <rect x="58" y="40" width="10" height="10" fill={EYE} />
      <path d="M38,66 H62" stroke={EYE} strokeWidth="4" />
    </g>
  ),
  desafinados: (
    <g>
      <path d="M34,32 L28,12 M28,12 L22,16 M28,12 L32,8 M66,32 L74,14 M74,14 L68,10 M74,14 L80,18" stroke="#c8d86b" strokeWidth="4" strokeLinecap="round" fill="none" />
      <ellipse cx="50" cy="56" rx="30" ry="28" fill="#B6F23C" stroke="#6f9c12" strokeWidth="3" />
      <path d="M20,52 L10,44 L20,62 Z M80,52 L90,44 L80,62 Z" fill="#B6F23C" />
      <circle cx="40" cy="52" r="5" fill={EYE} />
      <circle cx="61" cy="50" r="5" fill={EYE} />
      <path d="M38,68 Q44,62 50,68 Q56,74 62,66" stroke={EYE} strokeWidth="3" fill="none" />
    </g>
  ),
  ecoadores: (
    <g>
      <path d="M40,48 L8,30 L12,66 L40,60 Z M60,48 L92,30 L88,66 L60,60 Z" fill="#8a1f6a" stroke="#d04aa0" strokeWidth="2" />
      <circle cx="22" cy="48" r="7" fill="none" stroke="#ffb9dc" strokeWidth="3" />
      <circle cx="78" cy="48" r="7" fill="none" stroke="#ffb9dc" strokeWidth="3" />
      <path d="M36,34 L38,22 L46,32 M64,34 L62,22 L54,32" fill="#8a1f6a" />
      <ellipse cx="50" cy="54" rx="16" ry="20" fill="#a0287c" />
      <circle cx="44" cy="48" r="4" fill="#fff" />
      <circle cx="56" cy="48" r="4" fill="#fff" />
      <path d="M44,62 L47,66 L50,62 L53,66 L56,62" stroke="#fff" strokeWidth="2" fill="none" />
    </g>
  ),
  golem: (
    <g>
      <path d="M30,30 L50,12 L70,30 L76,62 L62,88 H38 L24,62 Z" fill="#BDA7FF" stroke="#7138C8" strokeWidth="3" />
      <path d="M14,46 L24,40 L26,66 L16,70 Z M86,46 L76,40 L74,66 L84,70 Z" fill="#a58cf0" stroke="#7138C8" strokeWidth="2" />
      <path d="M44,20 L50,34 L44,44 L52,58 M64,60 L58,70 L64,80" stroke="#3d1d7a" strokeWidth="3" fill="none" />
      <path d="M38,44 H46 M56,44 H64" stroke={EYE} strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  rei: (
    <g>
      <path d="M50,26 C26,26 20,60 16,90 H84 C80,60 74,26 50,26 Z" fill="#1a0f2e" stroke="#9B5CFF" strokeWidth="3" />
      <path d="M32,24 L36,8 L44,18 L50,4 L56,18 L64,8 L68,24 Z" fill="#9B5CFF" />
      <ellipse cx="50" cy="44" rx="16" ry="14" fill="#2d1b4e" />
      <path d="M40,42 L47,45 M60,42 L53,45" stroke="#ff4a8a" strokeWidth="4" strokeLinecap="round" />
      <path d="M24,70 Q36,62 50,72 Q64,62 76,70" stroke="#9B5CFF" strokeWidth="2" fill="none" opacity=".7" />
    </g>
  ),
}

const CONCEPT_ART: Record<string, JSX.Element> = {
  veu: (
    <g fill="none" strokeLinecap="round">
      <path d="M10,84 A40,40 0 0,1 90,84" stroke="#FFD66B" strokeWidth="5" />
      <path d="M20,84 A30,30 0 0,1 80,84" stroke="#54DFF0" strokeWidth="4" opacity=".8" />
      <path d="M30,84 A20,20 0 0,1 70,84" stroke="#F45BB5" strokeWidth="3" opacity=".8" />
      <path d="M8,86 H92" stroke="#fff" strokeWidth="3" />
      <circle cx="50" cy="26" r="3" fill="#fff" />
      <circle cx="24" cy="44" r="2" fill="#fff" />
      <circle cx="76" cy="44" r="2" fill="#fff" />
    </g>
  ),
  notas: (
    <g>
      <circle cx="50" cy="50" r="30" fill="none" stroke="#ffffff55" strokeWidth="2" strokeDasharray="3 4" />
      {NOTES.map((n, i) => {
        const a = (i / NOTES.length) * Math.PI * 2 - Math.PI / 2
        return <circle key={n.id} cx={50 + Math.cos(a) * 30} cy={50 + Math.sin(a) * 30} r="9" fill={n.color} stroke="#fff" strokeWidth="2" />
      })}
      <text x="50" y="60" textAnchor="middle" fontSize="28" fontWeight="800" fill="#fff">7</text>
    </g>
  ),
  portal: (
    <g fill="none">
      <ellipse cx="50" cy="52" rx="32" ry="38" stroke="#9B5CFF" strokeWidth="8" />
      <ellipse cx="50" cy="52" rx="22" ry="28" stroke="#54DFF0" strokeWidth="4" />
      <ellipse cx="50" cy="52" rx="12" ry="16" fill="#F45BB5" opacity=".6" />
      <path d="M50,8 L53,14 L50,20 L47,14 Z" fill="#FFD66B" />
    </g>
  ),
}

function GroupArt({ id }: { id: string }) {
  if (id === 'prisma') {
    return (
      <g>
        <path d="M50,14 L86,80 H14 Z" fill="#F45BB5" fillOpacity=".35" stroke="#fff" strokeWidth="3" />
        <path d="M70,52 L96,40 M74,60 L98,58 M74,68 L96,76" stroke="#FFD66B" strokeWidth="3" />
        <path d="M4,52 L36,52" stroke="#fff" strokeWidth="3" />
      </g>
    )
  }
  return (
    <g>
      <circle cx="50" cy="50" r="30" fill="#FFD66B" />
      <circle cx="60" cy="44" r="28" fill="#1a0f2e" stroke="#9B5CFF" strokeWidth="3" />
    </g>
  )
}

function NoteArt({ id }: { id: string }) {
  const n = NOTES.find((x) => `n-${x.id}` === id)
  if (!n) return null
  return (
    <g>
      <circle cx="50" cy="50" r="36" fill={n.color} fillOpacity=".25" stroke={n.color} strokeWidth="4" />
      <text x="50" y="66" textAnchor="middle" fontSize="46" fontWeight="800" fill={n.color}>{n.symbol}</text>
    </g>
  )
}

export default function ClueArt({ id, size = 80 }: { id: string; size?: number }) {
  const info = ANSWERS[id]
  if (!info) return null
  if (info.kind === 'character') {
    const ch = characterById(id)!
    return <CharacterArt character={ch} crop="bust" aura={false} size={size} title={ch.name} />
  }
  if (info.kind === 'symbol') return <MagicSymbol id={id as SymbolId} size={size} />
  const body =
    info.kind === 'creature' ? CREATURE_ART[id]
      : info.kind === 'concept' ? CONCEPT_ART[id]
        : info.kind === 'group' ? <GroupArt id={id} />
          : <NoteArt id={id} />
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={info.label}>
      {body}
    </svg>
  )
}
