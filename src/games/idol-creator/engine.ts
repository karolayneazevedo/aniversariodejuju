import type { AccessoryType, Bangs, HairStyle, Look } from '../../data/characters'
import { pick, type Rng } from '../../utils/random'

// Lógica pura do Idol Creator: catálogo de opções, nome artístico, contagem de
// personalizações, estrelas/pontos e (de)serialização das criações salvas.
// Nada aqui depende de React ou do navegador, para ser testável.

/* ───────────────────────── Catálogo ───────────────────────── */

export interface Unlock {
  /** quantas notas mágicas a criança precisa ter */
  notes?: number
  /** quantas medalhas a criança precisa ter */
  medals?: number
  /** texto curto mostrado no botão bloqueado */
  label: string
}

export interface Option<Id extends string = string> {
  id: Id
  label: string
  icon?: string
  hint?: string
  color?: string
  unlock?: Unlock
}

export interface ColorOption<Id extends string = string> extends Option<Id> {
  color: string
  shade?: string
}

export type GroupChoice = 'prisma' | 'eclipse' | 'indie'
export type KindId = 'cacadora' | 'demonio' | 'fada' | 'gatinho' | 'lua'
export type OutfitId = 'vestido' | 'vestido-capa' | 'jaqueta' | 'jaqueta-faixa'
export type ShoesId = 'tenis' | 'botas' | 'sapatilhas' | 'plataforma' | 'patins'
export type MicId = 'mao' | 'estrela' | 'coracao' | 'headset' | 'pedestal'
export type PowerId = 'estrelas' | 'notas' | 'escudo' | 'raios' | 'coracoes' | 'lua'
export type BackgroundId = 'camarim' | 'palco' | 'cidade' | 'veu' | 'eclipse' | 'galaxia'
export type PoseId = 'classica' | 'charme' | 'pulo' | 'virada' | 'estrela'
export type FrameId = 'neon' | 'dourada' | 'holografica' | 'eclipse' | 'doce' | 'lendaria'

export const GROUPS: Option<GroupChoice>[] = [
  { id: 'prisma', label: 'PRISMA', icon: '💎', hint: 'Caçadoras de demônios', color: '#F45BB5' },
  { id: 'eclipse', label: 'ECLIPSE', icon: '🌙', hint: 'Banda das sombras', color: '#9B5CFF' },
  { id: 'indie', label: 'Solo', icon: '⭐', hint: 'Idol independente', color: '#54DFF0' },
]

export const GROUP_CARD_NAME: Record<GroupChoice, string> = {
  prisma: 'PRISMA',
  eclipse: 'ECLIPSE',
  indie: 'Idol Independente',
}

export const KINDS: Option<KindId>[] = [
  { id: 'cacadora', label: 'Idol Caçadora', icon: '✨' },
  { id: 'demonio', label: 'Demônio Fofo', icon: '😈' },
  { id: 'fada', label: 'Fada Estelar', icon: '🧚' },
  { id: 'gatinho', label: 'Gatinho Pop', icon: '🐱' },
  { id: 'lua', label: 'Espírito da Lua', icon: '🌙' },
]

export const SKINS: ColorOption[] = [
  { id: 'porcelana', label: 'Pele clara', color: '#fbe3d3' },
  { id: 'pessego', label: 'Pele pêssego', color: '#f6d6c0' },
  { id: 'mel', label: 'Pele mel', color: '#e2b48f' },
  { id: 'canela', label: 'Pele canela', color: '#c48a63' },
  { id: 'cacau', label: 'Pele cacau', color: '#a8714f' },
  { id: 'ebano', label: 'Pele ébano', color: '#6e4630' },
]

export const EYES: ColorOption[] = [
  { id: 'ambar', label: 'Olhos âmbar', color: '#ffb627' },
  { id: 'rosa', label: 'Olhos rosa', color: '#ff3fa0' },
  { id: 'ciano', label: 'Olhos ciano', color: '#54DFF0' },
  { id: 'violeta', label: 'Olhos violeta', color: '#9b7bff' },
  { id: 'castanho', label: 'Olhos castanhos', color: '#8a5a3c' },
  { id: 'verde', label: 'Olhos verdes', color: '#3fc48a' },
]

export const HAIR_STYLES: Option<HairStyle>[] = [
  { id: 'long', label: 'Longo' },
  { id: 'bob', label: 'Chanel' },
  { id: 'buns', label: 'Coquinhos' },
  { id: 'curly', label: 'Cacheado' },
  { id: 'short', label: 'Curto' },
]

export const BANGS: Option<Bangs>[] = [
  { id: 'soft', label: 'Franja suave' },
  { id: 'side', label: 'De lado' },
  { id: 'spiky', label: 'Espetada' },
  { id: 'none', label: 'Sem franja' },
]

export const HAIR_COLORS: ColorOption[] = [
  { id: 'rosa', label: 'Rosa', color: '#F45BB5', shade: '#c2307f' },
  { id: 'lavanda', label: 'Lavanda', color: '#BDA7FF', shade: '#7a5fd6' },
  { id: 'platinado', label: 'Platinado', color: '#fff4fb', shade: '#e8a87c' },
  { id: 'azul', label: 'Azul-noite', color: '#22306e', shade: '#0c1238' },
  { id: 'preto', label: 'Preto', color: '#2a2233', shade: '#0d0a12' },
  { id: 'castanho', label: 'Castanho', color: '#7a4a2c', shade: '#3e2214' },
  { id: 'ruivo', label: 'Ruivo', color: '#ff7a3c', shade: '#b8401a' },
  { id: 'menta', label: 'Menta', color: '#5FF5C8', shade: '#2a9c80' },
  { id: 'dourado', label: 'Dourado', color: '#FFD66B', shade: '#c9962a' },
]

export const OUTFITS: Option<OutfitId>[] = [
  { id: 'vestido', label: 'Vestido de palco', icon: '👗' },
  { id: 'vestido-capa', label: 'Vestido com capa', icon: '🦸' },
  { id: 'jaqueta', label: 'Jaqueta e calça', icon: '🧥' },
  { id: 'jaqueta-faixa', label: 'Jaqueta com faixa', icon: '🎖️' },
]

export const MAIN_COLORS: ColorOption[] = [
  { id: 'rosa', label: 'Rosa', color: '#F45BB5' },
  { id: 'violeta', label: 'Violeta', color: '#7138C8' },
  { id: 'azul', label: 'Azul', color: '#4A7DFF' },
  { id: 'ciano', label: 'Ciano', color: '#54DFF0' },
  { id: 'lavanda', label: 'Lavanda', color: '#BDA7FF' },
  { id: 'branco', label: 'Branco perolado', color: '#efe4ff' },
  { id: 'noite', label: 'Noite', color: '#1a0f2e' },
  { id: 'menta', label: 'Menta', color: '#5FF5C8' },
]

export const ACCENT_COLORS: ColorOption[] = [
  { id: 'dourado', label: 'Dourado', color: '#FFD66B' },
  { id: 'prata', label: 'Prata', color: '#e8ecf8' },
  { id: 'rosa', label: 'Rosa', color: '#ff8fd0' },
  { id: 'ciano', label: 'Ciano', color: '#54DFF0' },
  { id: 'menta', label: 'Menta', color: '#5FF5C8' },
  { id: 'coral', label: 'Coral', color: '#FF8A5C' },
  { id: 'violeta', label: 'Violeta', color: '#9B5CFF' },
  { id: 'azul', label: 'Azul', color: '#4A7DFF' },
]

export const SHOES: Option<ShoesId>[] = [
  { id: 'tenis', label: 'Tênis', icon: '👟' },
  { id: 'botas', label: 'Botas', icon: '👢' },
  { id: 'sapatilhas', label: 'Sapatilhas', icon: '🩰' },
  { id: 'plataforma', label: 'Plataforma', icon: '👠' },
  { id: 'patins', label: 'Patins', icon: '🛼' },
]

export const ACCESSORIES: Option<AccessoryType>[] = [
  { id: 'star', label: 'Estrela', icon: '⭐' },
  { id: 'crown', label: 'Coroa', icon: '👑' },
  { id: 'bow', label: 'Laço', icon: '🎀' },
  { id: 'headphones', label: 'Fones', icon: '🎧' },
  { id: 'visor', label: 'Viseira', icon: '🕶️' },
  { id: 'earring', label: 'Brinco', icon: '💫' },
]

export const MICS: Option<MicId>[] = [
  { id: 'mao', label: 'De mão', icon: '🎤' },
  { id: 'estrela', label: 'Estrela', icon: '🌟' },
  { id: 'coracao', label: 'Coração', icon: '💖' },
  { id: 'headset', label: 'Headset', icon: '🎧' },
  { id: 'pedestal', label: 'Pedestal', icon: '🎙️' },
]

export const POWERS: Option<PowerId>[] = [
  { id: 'estrelas', label: 'Chuva de Estrelas', icon: '🌠', color: '#FFD66B' },
  { id: 'notas', label: 'Onda de Notas', icon: '🎵', color: '#54DFF0' },
  { id: 'escudo', label: 'Escudo de Luz', icon: '🛡️', color: '#BDA7FF' },
  { id: 'raios', label: 'Raio Pop', icon: '⚡', color: '#FFE36B' },
  { id: 'coracoes', label: 'Corações Mágicos', icon: '💕', color: '#F45BB5' },
  { id: 'lua', label: 'Brilho Lunar', icon: '🌙', color: '#5FF5C8' },
]

export const BACKGROUNDS: Option<BackgroundId>[] = [
  { id: 'camarim', label: 'Camarim Idol', icon: '💄' },
  { id: 'palco', label: 'Palco Principal', icon: '🎤' },
  { id: 'cidade', label: 'Cidade à Noite', icon: '🌃' },
  { id: 'veu', label: 'Véu de Luz', icon: '🌈' },
  { id: 'eclipse', label: 'Lua de Eclipse', icon: '🌑' },
  { id: 'galaxia', label: 'Galáxia', icon: '🪐', unlock: { notes: 3, label: 'Junte 3 notas mágicas' } },
]

export const POSES: Option<PoseId>[] = [
  { id: 'classica', label: 'Clássica', icon: '🧍' },
  { id: 'charme', label: 'Charme', icon: '💁' },
  { id: 'pulo', label: 'Pulo!', icon: '🤸' },
  { id: 'virada', label: 'Virada', icon: '🔄' },
  { id: 'estrela', label: 'Estrela', icon: '🌟' },
]

export const FRAMES: Option<FrameId>[] = [
  { id: 'neon', label: 'Neon', icon: '💡' },
  { id: 'dourada', label: 'Dourada', icon: '🏆' },
  { id: 'holografica', label: 'Holográfica', icon: '🌈' },
  { id: 'eclipse', label: 'Eclipse', icon: '🌙' },
  { id: 'doce', label: 'Doce', icon: '🍬' },
  { id: 'lendaria', label: 'Lendária', icon: '👑', unlock: { medals: 3, label: 'Ganhe 3 medalhas' } },
]

/* ───────────────────────── Escolhas ───────────────────────── */

export interface IdolChoices {
  group: GroupChoice
  kind: KindId
  skin: string
  eyes: string
  hairStyle: HairStyle
  bangs: Bangs
  hairColor: string
  outfit: OutfitId
  main: string
  accent: string
  shoes: ShoesId
  accessory: AccessoryType
  mic: MicId
  power: PowerId
  background: BackgroundId
  pose: PoseId
  /** nome artístico opcional (nunca o nome real) */
  name: string
}

type ChoiceKey = Exclude<keyof IdolChoices, 'name'>

/** Para cada campo, a lista de opções válidas. */
export const FIELD_OPTIONS: Record<ChoiceKey, readonly Option[]> = {
  group: GROUPS,
  kind: KINDS,
  skin: SKINS,
  eyes: EYES,
  hairStyle: HAIR_STYLES,
  bangs: BANGS,
  hairColor: HAIR_COLORS,
  outfit: OUTFITS,
  main: MAIN_COLORS,
  accent: ACCENT_COLORS,
  shoes: SHOES,
  accessory: ACCESSORIES,
  mic: MICS,
  power: POWERS,
  background: BACKGROUNDS,
  pose: POSES,
}

export const DEFAULT_CHOICES: IdolChoices = {
  group: 'prisma',
  kind: 'cacadora',
  skin: 'pessego',
  eyes: 'ambar',
  hairStyle: 'long',
  bangs: 'soft',
  hairColor: 'lavanda',
  outfit: 'vestido',
  main: 'branco',
  accent: 'dourado',
  shoes: 'tenis',
  accessory: 'star',
  mic: 'mao',
  power: 'estrelas',
  background: 'camarim',
  pose: 'classica',
  name: '',
}

export const DEFAULT_FRAME: FrameId = 'neon'

/** As categorias que contam para a nota de criatividade (cada uma vale 1). */
export const CATEGORIES: { id: string; label: string; icon: string; keys: (keyof IdolChoices)[] }[] = [
  { id: 'grupo', label: 'Grupo', icon: '💎', keys: ['group'] },
  { id: 'tipo', label: 'Tipo', icon: '✨', keys: ['kind', 'skin', 'eyes'] },
  { id: 'cabelo', label: 'Cabelo', icon: '💇', keys: ['hairStyle', 'bangs', 'hairColor'] },
  { id: 'roupa', label: 'Roupa', icon: '👗', keys: ['outfit', 'main', 'accent'] },
  { id: 'calcados', label: 'Calçados', icon: '👟', keys: ['shoes'] },
  { id: 'acessorios', label: 'Acessório', icon: '👑', keys: ['accessory'] },
  { id: 'microfone', label: 'Microfone', icon: '🎤', keys: ['mic'] },
  { id: 'poder', label: 'Poder', icon: '🌠', keys: ['power'] },
  { id: 'fundo', label: 'Fundo', icon: '🌃', keys: ['background'] },
  { id: 'pose', label: 'Pose', icon: '🤸', keys: ['pose'] },
  { id: 'nome', label: 'Nome', icon: '🏷️', keys: ['name'] },
]

export interface UnlockProgress { notes: number; medals: number }

export function isUnlocked(opt: Option, progress: UnlockProgress): boolean {
  if (!opt.unlock) return true
  return progress.notes >= (opt.unlock.notes ?? 0) && progress.medals >= (opt.unlock.medals ?? 0)
}

export function optionById<T extends Option>(list: readonly T[], id: string): T {
  return list.find((o) => o.id === id) ?? list[0]
}

export const colorOf = (list: readonly ColorOption[], id: string) => optionById(list, id).color

/** Converte as escolhas para a ficha `Look` usada por `src/art/Character.tsx`. */
export function toLook(c: IdolChoices): Look {
  const hair = optionById(HAIR_COLORS, c.hairColor)
  return {
    skin: colorOf(SKINS, c.skin),
    hair: hair.color,
    hairShade: hair.shade ?? hair.color,
    hairStyle: c.hairStyle,
    bangs: c.bangs,
    eyes: colorOf(EYES, c.eyes),
    outfit: c.outfit.startsWith('vestido') ? 'dress' : 'jacket',
    main: colorOf(MAIN_COLORS, c.main),
    accent: colorOf(ACCENT_COLORS, c.accent),
    accessory: c.accessory,
    aura: optionById(POWERS, c.power).color ?? '#FFD66B',
  }
}

/** "Surpreenda-me": sorteia tudo (menos o nome), só entre opções desbloqueadas. */
export function randomChoices(progress: UnlockProgress, rng: Rng = Math.random, keepName = ''): IdolChoices {
  const out = { ...DEFAULT_CHOICES, name: keepName } as Record<string, string>
  for (const [key, list] of Object.entries(FIELD_OPTIONS)) {
    out[key] = pick(list.filter((o) => isUnlocked(o, progress)), rng).id
  }
  return out as unknown as IdolChoices
}

/* ───────────────────────── Nome artístico ───────────────────────── */

export const NAME_MAX = 16

// Filtro simples (comparado sem acentos, em minúsculas, ignorando espaços e símbolos).
const BLOCKED = [
  'merda', 'bosta', 'porra', 'caralho', 'puta', 'puto', 'idiota', 'burro', 'burra', 'otario', 'otaria',
  'imbecil', 'cretino', 'babaca', 'fdp', 'vtnc', 'buceta', 'pinto', 'rola', 'cu', 'viado', 'macaco',
  'retardado', 'feio', 'feia', 'nojento', 'lixo', 'chato', 'odio', 'matar', 'morte', 'droga', 'sexo',
  'shit', 'fuck', 'bitch', 'damn', 'stupid',
]

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Saneamento enquanto a criança digita: só letras (com acento), números, espaço e
 * alguns símbolos fofos; sem espaços duplos; no máximo NAME_MAX caracteres.
 * Sequências longas de números (telefone, idade+data…) são cortadas.
 */
export function sanitizeName(raw: string): string {
  const cleaned = (raw ?? '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} .\-★☆♥♡♪]/gu, '')
    .replace(/\p{N}{3,}/gu, (m) => m.slice(0, 2))
    .replace(/\s+/g, ' ')
    .replace(/^ /, '')
  return Array.from(cleaned).slice(0, NAME_MAX).join('')
}

export function isNameBlocked(name: string): boolean {
  const words = fold(name).split(/[^a-z0-9]+/).filter(Boolean)
  const joined = words.join('')
  return BLOCKED.some((w) => words.includes(w) || (w.length >= 5 && joined.includes(w)))
}

/** Valor final do nome: saneado, sem espaço nas pontas, e vazio se bloqueado. */
export function finalizeName(raw: string): { name: string; blocked: boolean } {
  const name = sanitizeName(raw).trim()
  if (name && isNameBlocked(name)) return { name: '', blocked: true }
  return { name, blocked: false }
}

/* ───────────────────────── Criatividade ───────────────────────── */

export function customizedCategories(c: IdolChoices): string[] {
  return CATEGORIES.filter((cat) =>
    cat.keys.some((k) => (k === 'name' ? finalizeName(c.name).name !== '' : c[k] !== DEFAULT_CHOICES[k])),
  ).map((cat) => cat.id)
}

export function starsFor(customized: number): 1 | 2 | 3 {
  if (customized >= 6) return 3
  if (customized >= 3) return 2
  return 1
}

export function scoreFor(customized: number): number {
  const n = Math.max(0, Math.min(CATEGORIES.length, customized))
  return Math.round(200 + (n / CATEGORIES.length) * 800)
}

/* ───────────────────────── Criações salvas ───────────────────────── */

export const CREATION_KIND = 'idol-creator'
export const CREATION_VERSION = 1
/** limite razoável de cards guardados no aparelho */
export const MAX_CREATIONS = 30

export interface IdolCreation {
  kind: typeof CREATION_KIND
  v: typeof CREATION_VERSION
  id: string
  createdAt: string
  frame: FrameId
  choices: IdolChoices
}

/** Valida campo a campo; o que vier inválido volta para o padrão (nunca quebra). */
export function validateChoices(raw: unknown): IdolChoices {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const out = { ...DEFAULT_CHOICES } as Record<string, string>
  for (const [key, list] of Object.entries(FIELD_OPTIONS)) {
    const v = r[key]
    if (typeof v === 'string' && list.some((o) => o.id === v)) out[key] = v
  }
  out.name = typeof r.name === 'string' ? finalizeName(r.name).name : ''
  return out as unknown as IdolChoices
}

export function createCreation(choices: IdolChoices, frame: FrameId, now: Date = new Date(), id?: string): IdolCreation {
  return {
    kind: CREATION_KIND,
    v: CREATION_VERSION,
    id: id ?? `idol-${now.getTime().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    createdAt: now.toISOString(),
    frame: FRAMES.some((f) => f.id === frame) ? frame : DEFAULT_FRAME,
    choices: validateChoices(choices),
  }
}

export function parseCreation(raw: unknown): IdolCreation | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (r.kind !== CREATION_KIND || typeof r.id !== 'string' || typeof r.createdAt !== 'string') return null
  if (Number.isNaN(Date.parse(r.createdAt))) return null
  const frame = FRAMES.some((f) => f.id === r.frame) ? (r.frame as FrameId) : DEFAULT_FRAME
  return { kind: CREATION_KIND, v: CREATION_VERSION, id: r.id, createdAt: r.createdAt, frame, choices: validateChoices(r.choices) }
}

/** Só as criações deste jogo, válidas, da mais nova para a mais antiga. */
export function listCreations(all: readonly unknown[]): IdolCreation[] {
  return all
    .map(parseCreation)
    .filter((c): c is IdolCreation => c !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const displayName = (c: IdolChoices) => finalizeName(c.name).name || 'Idol Estrela'

/** Nome de arquivo seguro para o PNG. */
export function fileNameFor(c: IdolChoices): string {
  const slug = fold(displayName(c)).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'idol'
  return `card-${slug}.png`
}
