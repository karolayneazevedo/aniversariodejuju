import MagicSymbol, { type SymbolId } from '../../art/Symbol'
import type { ModeId } from './engine'

/**
 * Os seis cristais do Palco das Estrelas. Cada um tem cor, forma/símbolo e nota próprios,
 * para que dê para jogar sem som e sem depender só da cor (daltonismo).
 */
export interface PadDef {
  color: string
  colorName: string
  semitone: number
  shape: Shape
  shapeName: string
  symbol: SymbolId
  symbolName: string
  glyph: string
  glyphName: string
}

type Shape = 'circle' | 'triangle' | 'square' | 'star' | 'diamond' | 'hexagon'

export const PADS: PadDef[] = [
  { color: '#F45BB5', colorName: 'rosa', semitone: 0, shape: 'circle', shapeName: 'Círculo', symbol: 'mic', symbolName: 'Microfone', glyph: '♪', glyphName: 'Nota' },
  { color: '#54DFF0', colorName: 'azul-claro', semitone: 2, shape: 'triangle', shapeName: 'Triângulo', symbol: 'gem', symbolName: 'Cristal', glyph: '♫', glyphName: 'Notas duplas' },
  { color: '#FFD66B', colorName: 'dourado', semitone: 4, shape: 'square', shapeName: 'Quadrado', symbol: 'crown', symbolName: 'Coroa', glyph: '♩', glyphName: 'Nota simples' },
  { color: '#BDA7FF', colorName: 'lilás', semitone: 7, shape: 'star', shapeName: 'Estrela', symbol: 'moon', symbolName: 'Lua', glyph: '♬', glyphName: 'Notas rápidas' },
  { color: '#4A7DFF', colorName: 'azul', semitone: 9, shape: 'diamond', shapeName: 'Losango', symbol: 'heart', symbolName: 'Coração', glyph: '♭', glyphName: 'Bemol' },
  { color: '#FF8A5C', colorName: 'coral', semitone: 12, shape: 'hexagon', shapeName: 'Hexágono', symbol: 'fan', symbolName: 'Leque', glyph: '♯', glyphName: 'Sustenido' },
]

export const MODES: { id: ModeId; label: string; icon: string }[] = [
  { id: 'lights', label: 'Luzes', icon: '💡' },
  { id: 'symbols', label: 'Símbolos', icon: '💎' },
  { id: 'notes', label: 'Notas', icon: '🎵' },
  { id: 'mystery', label: 'Mistério', icon: '❓' },
]

type Kind = 'lights' | 'symbols' | 'notes'
const MYSTERY_ORDER: Kind[] = ['lights', 'symbols', 'notes']

const kindFor = (mode: ModeId, index: number): Kind => (mode === 'mystery' ? MYSTERY_ORDER[index % 3] : mode)

export function padLabel(mode: ModeId, index: number): string {
  const p = PADS[index]
  const k = kindFor(mode, index)
  const name = k === 'lights' ? p.shapeName : k === 'symbols' ? p.symbolName : p.glyphName
  return `${name} ${p.colorName}`
}

const SHAPES: Record<Shape, JSX.Element> = {
  circle: <circle cx="50" cy="50" r="34" />,
  triangle: <path d="M50,14 L88,82 H12 Z" />,
  square: <rect x="18" y="18" width="64" height="64" rx="8" />,
  star: <path d="M50,10 L61,38 L91,39 L67,58 L76,88 L50,71 L24,88 L33,58 L9,39 L39,38 Z" />,
  diamond: <path d="M50,8 L88,50 L50,92 L12,50 Z" />,
  hexagon: <path d="M30,14 H70 L90,50 L70,86 H30 L10,50 Z" />,
}

export function PadFace({ mode, index }: { mode: ModeId; index: number }) {
  const p = PADS[index]
  const k = kindFor(mode, index)
  if (k === 'symbols') return <MagicSymbol id={p.symbol} size={72} />
  if (k === 'notes') return <span className="seq-glyph" style={{ color: p.color }} aria-hidden="true">{p.glyph}</span>
  return (
    <svg viewBox="0 0 100 100" width={72} height={72} aria-hidden="true">
      <g fill={p.color} stroke="#fff" strokeWidth="4" strokeLinejoin="round">{SHAPES[p.shape]}</g>
    </svg>
  )
}
