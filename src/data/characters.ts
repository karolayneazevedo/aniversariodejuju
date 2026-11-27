// Elenco do K-POP UNIVERSE.
// Nomes escolhidos pela usuária; aparência, poderes e grupos são criação original deste projeto.
// A ficha `look` é a referência visual única usada em todos os jogos (ver docs/PROPOSTA.md).

export type GroupId = 'prisma' | 'eclipse'
export type HairStyle = 'long' | 'bob' | 'buns' | 'curly' | 'short'
export type Bangs = 'soft' | 'side' | 'spiky' | 'none'
export type AccessoryType = 'crown' | 'star' | 'headphones' | 'bow' | 'visor' | 'earring'

export interface Look {
  skin: string
  hair: string
  hairShade: string
  hairStyle: HairStyle
  bangs: Bangs
  eyes: string
  outfit: 'dress' | 'jacket'
  main: string
  accent: string
  accessory: AccessoryType
  aura: string
}
type LookInput = Omit<Look, 'outfit' | 'hairStyle'> & { hairStyle?: HairStyle }

export interface GroupData { id: GroupId; name: string; tagline: string; description: string; color: string }
export interface CharacterData { id: string; name: string; group: GroupId; role: string; power: string; personality: string; look: Look }

export const GROUPS: Record<GroupId, GroupData> = {
  prisma: {
    id: 'prisma',
    name: 'PRISMA',
    tagline: 'Idols Caçadoras de Demônios',
    description: 'De dia, estrelas do K-pop. De noite, guerreiras que mantêm o Véu de Luz de pé cantando — a barreira mágica que protege o mundo dos demônios.',
    color: '#F45BB5',
  },
  eclipse: {
    id: 'eclipse',
    name: 'ECLIPSE',
    tagline: 'A Boy Band de Demônios',
    description: 'Cinco demônios disfarçados de idols, enviados pelo Rei das Sombras para roubar as sete notas mágicas e apagar o Véu de Luz.',
    color: '#9B5CFF',
  },
}

const P = (id: string, name: string, role: string, power: string, personality: string, look: LookInput): CharacterData => ({ id, name, group: 'prisma', role, power, personality, look: { outfit: 'dress', ...look } as Look })
const S = (id: string, name: string, role: string, power: string, personality: string, look: LookInput): CharacterData => ({ id, name, group: 'eclipse', role, power, personality, look: { outfit: 'jacket', hairStyle: 'short', ...look } as Look })

export const CHARACTERS: CharacterData[] = [
  P('rumi', 'Rumi', 'Líder', 'Escudo Prismático', 'Confiante, estratégica e protetora.',
    { skin: '#f6d6c0', hair: '#fff4fb', hairShade: '#e8a87c', hairStyle: 'long', bangs: 'soft', eyes: '#ffb627', main: '#efe4ff', accent: '#FFD66B', accessory: 'star', aura: '#FFD66B' }),
  P('zoey', 'Zoey', 'Energia', 'Rajada Rítmica', 'Alegre, impulsiva e contagiante.',
    { skin: '#ffe0cc', hair: '#F45BB5', hairShade: '#c2307f', hairStyle: 'bob', bangs: 'spiky', eyes: '#ff3fa0', main: '#F45BB5', accent: '#FFF8FF', accessory: 'bow', aura: '#FFB9DC' }),
  P('mira', 'Mira', 'Mistério', 'Visão de Cristal', 'Elegante, observadora e enigmática.',
    { skin: '#f3d9c8', hair: '#22306e', hairShade: '#0c1238', hairStyle: 'long', bangs: 'soft', eyes: '#54DFF0', main: '#4A7DFF', accent: '#54DFF0', accessory: 'crown', aura: '#54DFF0' }),
  P('iris', 'Íris', 'Criatividade', 'Pincel Holográfico', 'Expressiva, ousada e imprevisível.',
    { skin: '#a8714f', hair: '#BDA7FF', hairShade: '#5FC8B0', hairStyle: 'curly', bangs: 'none', eyes: '#9b7bff', main: '#BDA7FF', accent: '#5FF5C8', accessory: 'star', aura: '#BDA7FF' }),
  S('jinu', 'Jinu', 'Líder dos demônios', 'Voz Encantada', 'Charmoso e misterioso, mas tem um coração que quer mudar de lado.',
    { skin: '#e9c2a2', hair: '#1f2a5c', hairShade: '#0a0f2a', bangs: 'side', eyes: '#FFD66B', main: '#1a0f2e', accent: '#FFD66B', accessory: 'earring', aura: '#9B5CFF' }),
  S('abby', 'Abby', 'Força · Rapper', 'Batida Trovão', 'Exibido, competitivo e adora mostrar os músculos.',
    { skin: '#b07a55', hair: '#ff4a3c', hairShade: '#ffcf3c', bangs: 'spiky', eyes: '#FF8A5C', main: '#3a1d2e', accent: '#FF8A5C', accessory: 'headphones', aura: '#FF8A5C' }),
  S('mystery', 'Mystery', 'Mistério · Dançarino', 'Passo das Sombras', 'Quase não fala. Some e aparece onde ninguém espera.',
    { skin: '#f3dcc8', hair: '#eef3ff', hairShade: '#a9b4d6', bangs: 'side', eyes: '#54DFF0', main: '#123f4a', accent: '#54DFF0', accessory: 'earring', aura: '#54DFF0' }),
  S('baby', 'Baby', 'Caçula', 'Olhar Fofo Hipnótico', 'Parece um anjinho, mas é o mais travesso.',
    { skin: '#ffe3d0', hair: '#5FF5C8', hairShade: '#2f9e8f', bangs: 'soft', eyes: '#2fd4a8', main: '#2d1b4e', accent: '#5FF5C8', accessory: 'star', aura: '#c45cff' }),
  S('romance', 'Romance', 'Visual · Vocal', 'Eco Holográfico', 'Romântico e dramático, faz pose em tudo.',
    { skin: '#eac0a0', hair: '#7138C8', hairShade: '#3d1d7a', bangs: 'soft', eyes: '#BDA7FF', main: '#2a1660', accent: '#BDA7FF', accessory: 'visor', aura: '#7138C8' }),
]

export const byGroup = (groupId: GroupId) => CHARACTERS.filter((c) => c.group === groupId)

export const characterById = (id: string) => CHARACTERS.find((c) => c.id === id)
