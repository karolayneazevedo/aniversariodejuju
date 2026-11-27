// Lógica pura da Arena Mágica (sem React): dano, defesa, escudo, energia, poder especial,
// IA das criaturas, turnos, vitória/derrota, pontuação e estrelas.
// O dano é fixo (sem sorteio) — a única aleatoriedade é a ordem inicial do padrão das
// criaturas e o chefe da trilha, então nenhuma batalha fica impossível.
import type { GameResult, Stars } from '../../types'
import type { Rng } from '../../utils/random'
import { characterById } from '../../data/characters'
import { CREATURES, HEROES, MOVE_INFO, trailById, type CreatureData, type EnemyMove, type HeroData } from './creatures'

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
} as const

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
}

export type FxKind = 'hit' | 'big-hit' | 'block' | 'shield' | 'heal' | 'energy' | 'special' | 'guard' | 'drain' | 'silence' | 'stun' | 'purify'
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
  mistakes: { strongHit: number; guardHit: number; resisted: number; repeat: number }
  stats: { goodBlocks: number; weaknessHits: number; specials: number }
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

/** Decide a próxima ação da criatura (determinística para o mesmo estado). */
export function planIntent(enemy: EnemyState): EnemyMove {
  const data = creature(enemy.id)
  let move = data.pattern[(enemy.offset + enemy.step) % data.pattern.length]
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
    guarding: false, exposed: false, armorBroken: false, stunned: false,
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
      charge: 0, shield: 0, defending: false, silenced: 0, lastAction: null, combo: 0,
    },
    enemy, phase: 'player', round: 0, totalRounds: 0,
    log: [creature(stages[0]).intro],
    fx: [], hint: null,
    mistakes: { strongHit: 0, guardHit: 0, resisted: 0, repeat: 0 },
    stats: { goodBlocks: 0, weaknessHits: 0, specials: 0 },
    results: [],
  }
}

export const currentCreature = (b: Battle) => creature(b.enemy.id)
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
  let hero: HeroState = { ...b.hero, defending: false, silenced: 0 }
  let enemy: EnemyState = { ...b.enemy, guarding: b.enemy.intent === 'guard' && !b.enemy.stunned }
  const fx: FxEvent[] = []
  let line = ''
  let out: Battle = b
  let damage = 0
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

  if (damage > 0) enemy = { ...enemy, hp: Math.max(0, enemy.hp - damage), exposed: false }
  hero = { ...hero, lastAction: action }
  out = { ...out, hero, enemy, fx, log: pushLog(out.log, line) }
  if (enemy.hp <= 0) return finishStage({ ...out, log: out.log.slice(0, -1) }, line)
  return { ...out, phase: 'enemy' }
}

function damageHero(b: Battle, raw: number, strong: boolean): { b: Battle; taken: number; blocked: boolean } {
  const h = heroData(b.heroId)
  let d = Math.max(1, raw - h.defense)
  if (b.hero.defending) d = Math.max(1, Math.ceil(d * RULES.defendFactor))
  const absorbed = Math.min(b.hero.shield, d)
  const taken = d - absorbed
  const blocked = b.hero.defending || taken === 0
  const hero = {
    ...b.hero,
    shield: b.hero.shield - absorbed,
    light: Math.max(0, b.hero.light - taken),
    charge: charge(b.hero, RULES.charge.hit + (strong && blocked ? RULES.charge.block : 0)),
  }
  return { b: { ...b, hero }, taken, blocked }
}

/** 2ª metade do turno: a criatura faz a ação que anunciou. */
export function enemyAct(b: Battle): Battle {
  if (b.phase !== 'enemy') return b
  const data = currentCreature(b)
  let out: Battle = { ...b, fx: [] }
  let enemy = { ...b.enemy }
  const fx: FxEvent[] = []
  let line = ''

  let move: EnemyMove = enemy.intent
  if (move === 'copy') {
    const mirror: Record<Action, EnemyMove> = { attack: 'attack', special: 'strong', defend: 'guard', shield: 'guard', recover: enemy.healsLeft > 0 ? 'heal' : 'attack' }
    move = b.hero.lastAction ? mirror[b.hero.lastAction] : 'attack'
  }

  if (enemy.stunned) {
    line = `🔮 ${data.name} ficou parado, encantado pela visão!`
    enemy.stunned = false
    fx.push({ target: 'enemy', kind: 'stun' })
  } else if (move === 'attack' || move === 'strong' || move === 'drain' || move === 'silence') {
    const strong = move === 'strong'
    const raw = strong ? data.power * RULES.strongFactor : move === 'attack' ? data.power : Math.round(data.power * 0.5)
    const r = damageHero(out, raw, strong)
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
    if (move === 'drain') {
      out = { ...out, hero: { ...out.hero, energy: Math.max(0, out.hero.energy - RULES.drainEnergy) } }
      line = `🫧 ${data.name} roubou ${RULES.drainEnergy} ⚡ e −${r.taken} de brilho.`
      fx.push({ target: 'hero', kind: 'drain' })
    }
    if (move === 'silence') {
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
      shield: 0, defending: false, silenced: 0, lastAction: null, combo: 0,
    },
    phase: 'player', round: 0, fx: [], hint: null,
    mistakes: { strongHit: 0, guardHit: 0, resisted: 0, repeat: 0 },
    log: [creature(id).intro],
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
      { label: 'Brilho médio', value: `${Math.round(avgLight(b) * 100)}%` },
    ],
    records,
  }
}
