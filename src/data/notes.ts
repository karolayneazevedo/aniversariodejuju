import type { NoteId } from '../types'

export interface NoteData { id: NoteId; name: string; color: string; symbol: string }

export const NOTES: NoteData[] = [
  { id: 'sabedoria', name: 'Nota da Sabedoria', color: '#FFD66B', symbol: '♪' },
  { id: 'memoria', name: 'Nota da Memória', color: '#54DFF0', symbol: '♫' },
  { id: 'coragem', name: 'Nota da Coragem', color: '#F45BB5', symbol: '♬' },
  { id: 'concentracao', name: 'Nota da Concentração', color: '#BDA7FF', symbol: '♩' },
  { id: 'energia', name: 'Nota da Energia', color: '#FF8A5C', symbol: '♪' },
  { id: 'inteligencia', name: 'Nota da Inteligência', color: '#4A7DFF', symbol: '♫' },
  { id: 'criatividade', name: 'Nota da Criatividade', color: '#5FF5C8', symbol: '♬' },
]

export const noteById = (id: NoteId) => NOTES.find((n) => n.id === id)!
