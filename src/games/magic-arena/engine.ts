// Lógica pura da Arena Mágica (sem React): dano, defesa, escudo, energia, poder especial,
// IA das criaturas, turnos, vitória/derrota, pontuação e estrelas.
// Arena 3.0: desafio de reação (DEFENDER no tempo = defesa perfeita), combos, chefe com fases
// e nova chance depois da derrota. Sem reação o jogo funciona como antes: ela só ajuda.
// O dano é fixo (sem sorteio) — a única aleatoriedade é a ordem inicial do padrão das
// criaturas e o chefe da trilha, então nenhuma batalha fica impossível.
import type { GameResult, Stars } from '../../types'
import type { Rng } from '../../utils/random'
import { characterById } from '../../data/characters'
import { CREATURES, HEROES, MOVE_INFO, trailById, type BossPhase, type CreatureData, type EnemyMove, type HeroData } from './creatures'

export type Action = 'attack' | 'defend' | 'shield' | 'recover' | 'special'
export type Phase = 'player' | 'enemy' | 'stage-clear' | 'victory' | 'defeat'

export const RULES = {
  attackCost: 1,
  shieldCost: 2,
  defendEnergy: 1,
  defendFactor: 0.4,
  guardFactor: 0.5,
  strongFactor: 2,
  exposedFactor: 1.5,
  surpriseBonus: 1.5,
  surpriseRepeat: 0.6,
  comboStep: 4,
  comboMax: 12,
  harmonyDamage: 12,
  lightBonus: 1.5,
  melodyBonus: 2,
  drainEnergy: 2,
  healFraction: 0.2,
  chargeMax: 100,
  charge: { attack: 25, defend: 15, shield: 10, recover: 10, hit: 10, block: 10 },
  minDamage: 2,
  /** ao passar de criatura, recupera esta fração do brilho */
  stageHeal: 0.35,
  /** trava de segurança: após isso a criatura cansa e se purifica sozinha */
  maxRounds: 40,
  /** defesa perfeita: golpe normal some; golpe forte vira 25% */
  perfectStrongFactor: 0.25,
  perfectEnergy: 1,
  perfectCharge: 15,
  /** combos */
  counterBonus: 1.5,
  superBonus: 1.25,
  prismaEnergy: 1,
  prismaCharge: 15,
  /** barreira do Rei (fase 3) */
  barrierFactor: 0.6,
  /** pontos extras da partida */
  points: { perfect: 30, special: 20 },
} as const

export type ComboId = 'x2' | 'x3' | 'counter' | 'super' | 'prisma'
export const COMBO_INFO: Record<ComboId, { label: string; points: number; desc: string }> = {
  x2: { label: 'COMBO x2', points: 10, desc: 'Dois ataques seguidos' },
  x3: { label: 'COMBO x3', points: 20, desc: 'Três ataques seguidos' },
  counter: { label: 'CONTRA-ATAQUE!', points: 20, desc: 'Atacar logo depois de uma defesa perfeita (+50%)' },
  super: { label: 'SUPER COMBO!', points: 30, desc: 'Dois ataques e depois o Poder Especial (+25%)' },
  prisma: { label: 'COMBO PRISMA!', points: 20, desc: 'Três ações diferentes seguidas (+⚡ e poder)' },
}

export interface HeroState {
  id: string
  light: number
  maxLight: number
  energy: number
  maxEnergy: number
  charge: number
  shield: number
  defending: boolean
  /** >0: Poder Especial bloqueado na próxima jogada */
  silenced: number
  lastAction: Action | null
  combo: number
  /** últimas ações nesta batalha (para os combos) */
  recent: Action[]
  /** defendeu perfeitamente o último golpe: o próximo ataque é Contra-ataque */
  counterReady: boolean
}

export interface EnemyState {
  id: string
  hp: number
  maxHp: number
  intent: EnemyMove
  step: number
  offset: number
  healsLeft: number
  guarding: boolean
  exposed: boolean
  armorBroken: boolean
  stunned: boolean
  /** fase do chefe (1 = normal) */
  phase: number
  barrier: boolean
}

export type FxKind = 'hit' | 'big-hit' | 'block' | 'shield' | 'heal' | 'energy' | 'special' | 'guard' | 'drain' | 'silence' | 'stun' | 'purify' | 'perfect' | 'phase'
export interface FxEvent { target: 'hero' | 'enemy'; kind: FxKind; amount?: number }

export interface StageResult { creatureId: string; rounds: number; lightRatio: number }

export interface Battle {
  heroId: string
  trailId: string
  stages: string[]
  stageIndex: number
  hero: HeroState
  enemy: EnemyState
  phase: Phase
  /** rodadas da batalha atual */
  round: number
  totalRounds: number
  log: string[]
  /** efeitos da última ação (a interface anima e depois descarta) */
  fx: FxEvent[]
  hint: string | null
  /** texto grande da última jogada (COMBO x2, DEFESA PERFEITA, FASE 2…) */
  banner: string | null
  combo: ComboId | null
  mistakes: { strongHit: number; guardHit: number; resisted: number; repeat: number }
  stats: { goodBlocks: number; weaknessHits: number; specials: number; perfect: number; combos: number; comboPoints: number; bestChain: number; retries: number }
  results: StageResult[]
}

const LOG_SIZE = 3
const heroName = (id: string) => characterById(id)?.name ?? id
const creature = (id: string): CreatureData => CREATURES[id]
const heroData = (id: string): HeroData => HEROES[id]
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

function pushLog(log: string[], ...lines: string[]) {
  return [...log, ...lines].slice(-LOG_SIZE)
}

const bossPhase = (enemy: EnemyState): BossPhase | undefined => (enemy.phase > 1 ? creature(enemy.id).phases?.[enemy.phase - 2] : undefined)
const patternOf = (enemy: EnemyState) => bossPhase(enemy)?.pattern ?? creature(enemy.id).pattern
const powerOf = (enemy: EnemyState) => bossPhase(enemy)?.power ?? creature(enemy.id).power

/** Decide a próxima ação da criatura (determinística para o mesmo estado). */
export function planIntent(enemy: EnemyState): EnemyMove {
  const data = creature(enemy.id)
  const pattern = patternOf(enemy)
  let move = pattern[(enemy.offset + enemy.step) % pattern.length]
  // com pouca sombra, tenta se recuperar (só enquanto ainda tiver recuperações)
  if (enemy.healsLeft > 0 && data.maxHeals > 0 && enemy.hp <= enemy.maxHp * 0.35) move = 'heal'
  if (move === 'heal' && (enemy.healsLeft <= 0 || enemy.hp > enemy.maxHp * 0.8)) move = 'attack'
  return move
}

function newEnemy(id: string, rng: Rng): EnemyState {
  const data = creature(id)
  const enemy: EnemyState = {
    id, hp: data.hp, maxHp: data.hp, intent: 'attack', step: 0,
    offset: Math.floor(rng() * data.pattern.length), healsLeft: data.maxHeals,
    guarding: false, exposed: false, armorBroken: false, stunned: false, phase: 1, barrier: false,
  }
  return { ...enemy, intent: planIntent(enemy) }
}

export function createBattle(heroId: string, trailId: string, rng: Rng = Math.random): Battle {
  const h = heroData(heroId)
  if (!h) throw new Error(`caçadora desconhecida: ${heroId}`)
  const trail = trailById(trailId)
  const boss = trail.bosses[Math.floor(rng() * trail.bosses.length)]
  const stages = [...trail.creatures, boss]
  const enemy = newEnemy(stages[0], rng)
  return {
    heroId, trailId: trail.id, stages, stageIndex: 0,
    hero: {
      id: heroId, light: h.maxLight, maxLight: h.maxLight, energy: h.maxEnergy, maxEnergy: h.maxEnergy,
      charge: 0, shield: 0, defending: false, silenced: 0, lastAction: null, combo: 0, recent: [], counterReady: false,
    },
    enemy, phase: 'player', round: 0, totalRounds: 0,
    log: [creature(stages[0]).intro],
    fx: [], hint: null, banner: null, combo: null,
    mistakes: { strongHit: 0, guardHit: 0, resisted: 0, repeat: 0 },
    stats: { goodBlocks: 0, weaknessHits: 0, specials: 0, perfect: 0, combos: 0, comboPoints: 0, bestChain: 0, retries: 0 },
    results: [],
  }
}

export const currentCreature = (b: Battle) => creature(b.enemy.id)
export const isBoss = (b: Battle) => b.stageIndex === b.stages.length - 1
export const reactionMs = (b: Battle) => trailById(b.trailId).reactionMs

const HITTING: EnemyMove[] = ['attack', 'strong', 'drain', 'silence']

/** O que a criatura vai fazer de verdade (o Ecoador copia a sua última ação). */
function resolveMove(b: Battle): EnemyMove {
  const move = b.enemy.intent
  if (move !== 'copy') return move
  const mirror: Record<Action, EnemyMove> = { attack: 'attack', special: 'strong', defend: 'guard', shield: 'guard', recover: b.enemy.healsLeft > 0 ? 'heal' : 'attack' }
  return b.hero.lastAction ? mirror[b.hero.lastAction] : 'attack'
}

/** A criatura vai atacar agora? Então a criança pode tentar a defesa perfeita. */
export function reactionNeeded(b: Battle): boolean {
  return b.phase === 'enemy' && !b.enemy.stunned && HITTING.includes(resolveMove(b))
}

/** Qual combo esta ação faria agora (para a interface sugerir). */
export function comboFor(b: Battle, action: Action): ComboId | null {
  const { hero } = b
  const last2 = hero.recent.slice(-2)
  const weak = currentCreature(b).weakness
  const chain = hero.lastAction === 'attack' ? hero.combo : 0
  if (action === 'special' && last2.length === 2 && last2.every((a) => a === 'attack')) return 'super'
  if (action === 'attack' && hero.counterReady) return 'counter'
  if (last2.length === 2 && new Set([...last2, action]).size === 3) return 'prisma'
  if (action === 'attack' && weak !== 'surprise' && chain >= 2) return 'x3'
  if (action === 'attack' && weak !== 'surprise' && chain === 1) return 'x2'
  return null
}
export const isOver = (b: Battle) => b.phase === 'victory' || b.phase === 'defeat'

export function canUse(b: Battle, action: Action): boolean {
  if (b.phase !== 'player') return false
  const { hero } = b
  switch (action) {
    case 'attack': return hero.energy >= RULES.attackCost
    case 'shield': return hero.energy >= RULES.shieldCost
    case 'special': return hero.charge >= RULES.chargeMax && hero.silenced === 0
    default: return true
  }
}

/** Texto curto de por que a ação está desligada (para a interface). */
export function whyDisabled(b: Battle, action: Action): string | null {
  if (canUse(b, action) || b.phase !== 'player') return null
  if (action === 'special') return b.hero.silenced > 0 ? 'Silenciado!' : 'Carregando…'
  return 'Sem energia'
}

export const intentText = (b: Battle) => {
  const info = MOVE_INFO[b.enemy.intent]
  return { ...info, text: `${currentCreature(b).name} ${info.hint}` }
}

const charge = (h: HeroState, amount: number) => clamp(Math.round(h.charge + amount * heroData(h.id).chargeRate), 0, RULES.chargeMax)

function addMistake(b: Battle, kind: keyof Battle['mistakes'], hint: string): Battle {
  const n = b.mistakes[kind] + 1
  return { ...b, mistakes: { ...b.mistakes, [kind]: n }, hint: n >= 2 ? hint : b.hint }
}

/** Chefe com fases: muda de fase ao cair abaixo do limite (uma fase por golpe). */
function checkPhase(enemy: EnemyState): { enemy: EnemyState; phase?: BossPhase } {
  const next = creature(enemy.id).phases?.[enemy.phase - 1]
  if (!next || enemy.hp <= 0 || enemy.hp > enemy.maxHp * next.at) return { enemy }
  return { enemy: { ...enemy, phase: enemy.phase + 1, barrier: !!next.barrier, step: 0 }, phase: next }
}

function finishStage(b: Battle, extraLog: string): Battle {
  const data = currentCreature(b)
  const results = [...b.results, { creatureId: data.id, rounds: b.round + 1, lightRatio: b.hero.light / b.hero.maxLight }]
  const last = b.stageIndex >= b.stages.length - 1
  return {
    ...b,
    enemy: { ...b.enemy, hp: 0 },
    results,
    totalRounds: b.totalRounds + b.round + 1,
    phase: last ? 'victory' : 'stage-clear',
    fx: [...b.fx, { target: 'enemy', kind: 'purify' }],
    log: pushLog(b.log, extraLog, `✨ ${data.name} foi purificado e virou notinhas de luz!`),
  }
}

/** 1ª metade do turno: a caçadora age. */
export function playerAct(b: Battle, action: Action): Battle {
  if (!canUse(b, action)) return b
  const h = heroData(b.heroId)
  const data = currentCreature(b)
  const name = heroName(b.heroId)
  const combo = comboFor(b, action)
  let hero: HeroState = { ...b.hero, defending: false, silenced: 0, counterReady: false }
  let enemy: EnemyState = { ...b.enemy, guarding: b.enemy.intent === 'guard' && !b.enemy.stunned }
  const fx: FxEvent[] = []
  let line = ''
  let out: Battle = { ...b, banner: null, combo: null }
  let damage = 0
  let banner: string | null = null
  const weak = data.weakness
  const prev = b.hero.lastAction

  if (action === 'attack') {
    const prevCombo = prev === 'attack' ? hero.combo : 0
    let d: number = h.attack
    if (weak === 'combo' && prevCombo > 0) d += Math.min(RULES.comboMax, prevCombo * RULES.comboStep)
    if (weak === 'surprise' && prev) d *= prev === 'attack' ? RULES.surpriseRepeat : RULES.surpriseBonus
    const resisted = data.resist.attack !== undefined && !(weak === 'melody' && enemy.armorBroken)
    if (resisted) d *= data.resist.attack!
    if (enemy.guarding) d *= RULES.guardFactor
    if (enemy.exposed) d *= RULES.exposedFactor
    if (combo === 'counter') d *= RULES.counterBonus
    else if (enemy.barrier) d *= RULES.barrierFactor
    damage = Math.max(RULES.minDamage, Math.round(d))
    hero = { ...hero, energy: hero.energy - RULES.attackCost, charge: charge(hero, RULES.charge.attack), combo: prevCombo + 1 }
    line = `🎵 ${name} cantou uma nota mágica: −${damage} de sombra!`
    fx.push({ target: 'enemy', kind: 'hit', amount: damage })
    if ((weak === 'combo' && prevCombo > 0) || (weak === 'surprise' && prev && prev !== 'attack')) out = { ...out, stats: { ...out.stats, weaknessHits: out.stats.weaknessHits + 1 } }
    if (enemy.guarding) out = addMistake(out, 'guardHit', `Dica: quando aparecer 🧱, a criatura está protegida. Use Escudo ou Recuperar nessa hora!`)
    if (resisted && data.resist.attack! <= 0.5) out = addMistake(out, 'resisted', `Dica: ${data.weaknessHint}`)
    if (weak === 'surprise' && prev === 'attack') out = addMistake(out, 'repeat', `Dica: ${data.weaknessHint}`)
  } else if (action === 'special') {
    const sp = h.special
    let d = sp.damage * sp.hits
    if (weak === 'light') d *= RULES.lightBonus
    if (weak === 'melody') d *= RULES.melodyBonus
    if (data.resist.special !== undefined) d *= data.resist.special
    if (enemy.guarding && !sp.ignoresGuard) d *= RULES.guardFactor
    if (enemy.exposed) d *= RULES.exposedFactor
    if (combo === 'super') d *= RULES.superBonus
    damage = Math.max(RULES.minDamage, Math.round(d))
    hero = {
      ...hero, charge: 0, combo: 0,
      shield: hero.shield + (sp.shield ?? 0),
      light: Math.min(hero.maxLight, hero.light + (sp.heal ?? 0)),
      energy: sp.refillEnergy ? hero.maxEnergy : hero.energy,
    }
    if (sp.stun) enemy = { ...enemy, stunned: true }
    if (weak === 'melody') enemy = { ...enemy, armorBroken: true }
    if (weak === 'light' || weak === 'melody') out = { ...out, stats: { ...out.stats, weaknessHits: out.stats.weaknessHits + 1 } }
    out = { ...out, stats: { ...out.stats, specials: out.stats.specials + 1 } }
    const powerName = characterById(b.heroId)?.power ?? 'Poder Especial'
    line = `🌟 ${powerName}! −${damage} de sombra!`
    fx.push({ target: 'hero', kind: 'special' }, { target: 'enemy', kind: 'big-hit', amount: damage })
    if (sp.shield) fx.push({ target: 'hero', kind: 'shield' })
    if (sp.heal) fx.push({ target: 'hero', kind: 'heal', amount: sp.heal })
    if (sp.stun) fx.push({ target: 'enemy', kind: 'stun' })
  } else if (action === 'defend') {
    hero = { ...hero, defending: true, combo: 0, energy: Math.min(hero.maxEnergy, hero.energy + RULES.defendEnergy), charge: charge(hero, RULES.charge.defend) }
    line = `🛡️ ${name} ficou em posição de defesa (+1 ⚡).`
    fx.push({ target: 'hero', kind: 'block' })
  } else if (action === 'shield') {
    hero = { ...hero, combo: 0, energy: hero.energy - RULES.shieldCost, shield: Math.min(h.shieldPower * 2, hero.shield + h.shieldPower), charge: charge(hero, RULES.charge.shield) }
    line = `💠 ${name} criou um escudo de luz!`
    fx.push({ target: 'hero', kind: 'shield' })
  } else {
    const healed = Math.min(h.recoverHeal, hero.maxLight - hero.light)
    hero = { ...hero, combo: 0, light: hero.light + healed, energy: Math.min(hero.maxEnergy, hero.energy + h.recoverEnergy), charge: charge(hero, RULES.charge.recover) }
    line = `🔋 ${name} respirou fundo: +${h.recoverEnergy} ⚡ e +${healed} de brilho.`
    fx.push({ target: 'hero', kind: 'heal', amount: healed })
    if (weak === 'harmony') {
      damage = RULES.harmonyDamage
      line += ` A nota afinada purificou −${damage}!`
      fx.push({ target: 'enemy', kind: 'hit', amount: damage })
      out = { ...out, stats: { ...out.stats, weaknessHits: out.stats.weaknessHits + 1 } }
    }
  }

  // barreira do Rei: o Poder Especial ou um Contra-ataque quebram
  if (enemy.barrier && damage > 0 && (action === 'special' || combo === 'counter')) {
    enemy = { ...enemy, barrier: false }
    banner = 'BARREIRA QUEBRADA!'
    line += ' A barreira de sombras quebrou!'
  }
  if (combo) {
    const info = COMBO_INFO[combo]
    banner = banner ?? info.label
    if (combo === 'prisma') hero = { ...hero, energy: Math.min(hero.maxEnergy, hero.energy + RULES.prismaEnergy), charge: charge(hero, RULES.prismaCharge) }
    out = { ...out, combo, stats: { ...out.stats, combos: out.stats.combos + 1, comboPoints: out.stats.comboPoints + info.points } }
  }
  if (action === 'attack') out = { ...out, stats: { ...out.stats, bestChain: Math.max(out.stats.bestChain, hero.combo) } }
  if (damage > 0) enemy = { ...enemy, hp: Math.max(0, enemy.hp - damage), exposed: false }
  let phaseLine: string | null = null
  const ph = checkPhase(enemy)
  if (ph.phase) {
    enemy = ph.enemy
    banner = ph.phase.title
    phaseLine = `🌘 ${ph.phase.text}`
    fx.push({ target: 'enemy', kind: 'phase' })
  }
  hero = { ...hero, lastAction: action, recent: [...hero.recent, action].slice(-3) }
  out = { ...out, hero, enemy, fx, banner, log: phaseLine ? pushLog(out.log, line, phaseLine) : pushLog(out.log, line) }
  if (enemy.hp <= 0) return finishStage({ ...out, log: out.log.slice(0, -1) }, line)
  return { ...out, phase: 'enemy' }
}

function damageHero(b: Battle, raw: number, strong: boolean, perfect = false): { b: Battle; taken: number; blocked: boolean } {
  const h = heroData(b.heroId)
  let d = Math.max(1, raw - h.defense)
  if (b.hero.defending) d = Math.max(1, Math.ceil(d * RULES.defendFactor))
  if (perfect) d = strong ? Math.max(1, Math.ceil(d * RULES.perfectStrongFactor)) : 0
  const absorbed = Math.min(b.hero.shield, d)
  const taken = d - absorbed
  const blocked = b.hero.defending || taken === 0
  const hero = {
    ...b.hero,
    shield: b.hero.shield - absorbed,
    light: Math.max(0, b.hero.light - taken),
    charge: charge(b.hero, RULES.charge.hit + (strong && blocked ? RULES.charge.block : 0) + (perfect ? RULES.perfectCharge : 0)),
    energy: perfect ? Math.min(b.hero.maxEnergy, b.hero.energy + RULES.perfectEnergy) : b.hero.energy,
  }
  return { b: { ...b, hero }, taken, blocked }
}

/**
 * 2ª metade do turno: a criatura faz a ação que anunciou.
 * `reaction`: 'perfect' quando a criança tocou em DEFENDER a tempo (ver reactionNeeded).
 */
export function enemyAct(b: Battle, reaction?: 'perfect' | 'miss'): Battle {
  if (b.phase !== 'enemy') return b
  const data = currentCreature(b)
  let out: Battle = { ...b, fx: [], banner: null, combo: null, hero: { ...b.hero, counterReady: false } }
  let enemy = { ...b.enemy }
  const fx: FxEvent[] = []
  let line = ''
  const move = resolveMove(b)
  const perfect = reaction === 'perfect' && reactionNeeded(b)

  if (enemy.stunned) {
    line = `🔮 ${data.name} ficou parado, encantado pela visão!`
    enemy.stunned = false
    fx.push({ target: 'enemy', kind: 'stun' })
  } else if (move === 'attack' || move === 'strong' || move === 'drain' || move === 'silence') {
    const strong = move === 'strong'
    const power = powerOf(enemy)
    const raw = strong ? power * RULES.strongFactor : move === 'attack' ? power : Math.round(power * 0.5)
    const r = damageHero(out, raw, strong, perfect)
    out = r.b
    const copied = enemy.intent === 'copy' ? ' (imitando você!)' : ''
    if (strong) {
      if (r.blocked) {
        out = { ...out, stats: { ...out.stats, goodBlocks: out.stats.goodBlocks + 1 } }
        line = `🛡️ Golpe forte bloqueado${copied}! Só −${r.taken} de brilho.`
        if (data.weakness === 'counter') {
          enemy.exposed = true
          line += ` ${data.name} ficou tonto!`
        }
      } else {
        line = `⚠️ Golpe forte${copied}! −${r.taken} de brilho.`
        out = addMistake(out, 'strongHit', 'Dica: quando aparecer ⚠️, use Defender ou Escudo antes do golpe forte!')
      }
    } else {
      line = `💥 ${data.name} jogou sombra${copied}: −${r.taken} de brilho.`
    }
    fx.push({ target: 'hero', kind: r.blocked ? 'block' : strong ? 'big-hit' : 'hit', amount: r.taken })
    if (perfect) {
      line = `✨ DEFESA PERFEITA! ${strong ? `Golpe forte quase todo bloqueado (−${r.taken}).` : 'Nada passou!'} +1 ⚡`
      out = { ...out, banner: 'DEFESA PERFEITA!', hero: { ...out.hero, counterReady: true }, stats: { ...out.stats, perfect: out.stats.perfect + 1 } }
      fx.push({ target: 'hero', kind: 'perfect' })
      if (strong && data.weakness === 'counter') line += ` ${data.name} ficou tonto!`
    } else if (move === 'drain') {
      out = { ...out, hero: { ...out.hero, energy: Math.max(0, out.hero.energy - RULES.drainEnergy) } }
      line = `🫧 ${data.name} roubou ${RULES.drainEnergy} ⚡ e −${r.taken} de brilho.`
      fx.push({ target: 'hero', kind: 'drain' })
    }
    if (move === 'silence' && !perfect) {
      out = { ...out, hero: { ...out.hero, silenced: 1 } }
      line = `🤫 ${data.name} silenciou o Poder Especial por 1 turno (−${r.taken}).`
      fx.push({ target: 'hero', kind: 'silence' })
    }
  } else if (move === 'heal') {
    const amount = Math.round(enemy.maxHp * RULES.healFraction)
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + amount)
    enemy.healsLeft -= 1
    line = `🌀 ${data.name} juntou sombra: +${amount}.`
    fx.push({ target: 'enemy', kind: 'heal', amount })
  } else {
    line = enemy.guarding ? `🧱 ${data.name} se protegeu.` : `🧱 ${data.name} se encolheu.`
    fx.push({ target: 'enemy', kind: 'guard' })
  }

  enemy = { ...enemy, guarding: false, step: enemy.step + 1 }
  out = { ...out, hero: { ...out.hero, defending: false }, fx, round: b.round + 1, log: pushLog(out.log, line) }

  if (out.hero.light <= 0) return { ...out, enemy, phase: 'defeat', totalRounds: b.totalRounds + out.round, log: pushLog(out.log, `💫 ${heroName(b.heroId)} ficou sem brilho… mas pode tentar de novo!`) }
  if (out.round >= RULES.maxRounds) return finishStage({ ...out, enemy, round: out.round - 1 }, `😴 ${data.name} cansou de tanto brincar.`)
  enemy.intent = planIntent(enemy)
  return { ...out, enemy, phase: 'player' }
}

/** Passa para a próxima criatura (depois de "stage-clear"). */
export function nextStage(b: Battle, rng: Rng = Math.random): Battle {
  if (b.phase !== 'stage-clear') return b
  const idx = b.stageIndex + 1
  const id = b.stages[idx]
  const h = b.hero
  return {
    ...b,
    stageIndex: idx,
    enemy: newEnemy(id, rng),
    hero: {
      ...h, light: Math.min(h.maxLight, h.light + Math.round(h.maxLight * RULES.stageHeal)), energy: h.maxEnergy,
      shield: 0, defending: false, silenced: 0, lastAction: null, combo: 0, recent: [], counterReady: false,
    },
    phase: 'player', round: 0, fx: [], hint: null, banner: null, combo: null,
    mistakes: { strongHit: 0, guardHit: 0, resisted: 0, repeat: 0 },
    log: [creature(id).intro],
  }
}

/** Depois da derrota: nova chance contra a mesma criatura, com brilho e energia cheios (o progresso fica). */
export function retryStage(b: Battle, rng: Rng = Math.random): Battle {
  if (b.phase !== 'defeat') return b
  const id = b.stages[b.stageIndex]
  const h = b.hero
  return {
    ...b,
    enemy: newEnemy(id, rng),
    hero: { ...h, light: h.maxLight, energy: h.maxEnergy, shield: 0, defending: false, silenced: 0, lastAction: null, combo: 0, recent: [], counterReady: false },
    phase: 'player', round: 0, fx: [], hint: null, banner: null, combo: null,
    mistakes: { strongHit: 0, guardHit: 0, resisted: 0, repeat: 0 },
    stats: { ...b.stats, retries: b.stats.retries + 1 },
    log: [`💪 Nova chance! ${creature(id).intro}`],
  }
}

/** Média do brilho que sobrou ao fim de cada batalha vencida (0–1). */
export const avgLight = (b: Battle) => (b.results.length ? b.results.reduce((s, r) => s + r.lightRatio, 0) / b.results.length : 0)
export const parRounds = (b: Battle) => b.stages.reduce((s, id) => s + creature(id).par, 0)

export function starsFor(b: Battle): Stars {
  if (b.phase !== 'victory') return 0
  let s = 1
  if (avgLight(b) >= 0.4) s++
  if (b.totalRounds <= parRounds(b)) s++
  return s as Stars
}

const TRAIL_MULT: Record<string, number> = { luz: 1, ritmo: 1.3, eclipse: 1.6 }

export function scoreFor(b: Battle): number {
  const base = b.results.length * 100 + b.stats.goodBlocks * 15 + b.stats.weaknessHits * 10
    + b.stats.perfect * RULES.points.perfect + b.stats.specials * RULES.points.special + b.stats.comboPoints
  const finish = b.phase === 'victory' ? 200 + Math.round(avgLight(b) * 200) + Math.max(0, parRounds(b) - b.totalRounds) * 10 : 0
  return Math.round((base + finish) * (TRAIL_MULT[b.trailId] ?? 1))
}

export function resultFor(b: Battle): GameResult {
  const won = b.phase === 'victory'
  const trail = trailById(b.trailId)
  const purified = b.results.length
  const records: GameResult['records'] = [
    { key: `purificadas-${trail.id}`, value: purified, label: `Mais purificações (${trail.name})` },
    ...b.results.map((r) => ({ key: `rodadas-${r.creatureId}`, value: r.rounds, lowerIsBetter: true, label: `Menos rodadas contra ${creature(r.creatureId).name}` })),
  ]
  if (b.stats.perfect) records.push({ key: 'defesas-perfeitas', value: b.stats.perfect, label: 'Mais defesas perfeitas' })
  if (b.stats.bestChain) records.push({ key: 'maior-combo', value: b.stats.bestChain, label: 'Maior sequência de ataques' })
  if (won) records.push({ key: `rodadas-total-${trail.id}`, value: b.totalRounds, lowerIsBetter: true, label: `Menos rodadas (${trail.name})` })
  return {
    score: scoreFor(b),
    stars: starsFor(b),
    completed: won,
    message: won
      ? `${heroName(b.heroId)} purificou todas as criaturas da ${trail.name} e protegeu o Véu de Luz!`
      : purified > 0
        ? `Você purificou ${purified} de ${b.stages.length} criaturas! Descanse um pouquinho e tente de novo.`
        : 'As sombras foram espertas desta vez. Observe as pistas e tente de novo!',
    stats: [
      { label: 'Purificadas', value: `${purified}/${b.stages.length}` },
      { label: 'Rodadas', value: b.totalRounds },
      { label: 'Golpes bloqueados', value: b.stats.goodBlocks },
      { label: 'Defesas perfeitas', value: b.stats.perfect },
      { label: 'Combos', value: b.stats.combos },
      { label: 'Brilho médio', value: `${Math.round(avgLight(b) * 100)}%` },
    ],
    records,
  }
}
