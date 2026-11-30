import { describe, expect, it } from 'vitest'
import { seeded } from '../../utils/random'
import { CREATURES, HERO_IDS, HEROES, TRAILS } from './creatures'
import {
  RULES, canUse, comboFor, createBattle, enemyAct, nextStage, planIntent, playerAct, reactionMs, reactionNeeded, resultFor, retryStage, scoreFor, starsFor,
  type Action, type Battle,
} from './engine'

/** Monta uma batalha contra uma criatura específica, com a intenção escolhida. */
function vs(heroId: string, creatureId: string, patch: Partial<Battle['enemy']> = {}, hero: Partial<Battle['hero']> = {}): Battle {
  const b = createBattle(heroId, 'luz', seeded(1))
  const c = CREATURES[creatureId]
  return {
    ...b,
    stages: [creatureId, 'sombrinha'],
    enemy: { ...b.enemy, id: creatureId, hp: c.hp, maxHp: c.hp, healsLeft: c.maxHeals, offset: 0, step: 0, intent: 'attack', ...patch },
    hero: { ...b.hero, ...hero },
  }
}

const round = (b: Battle, a: Action) => {
  const p = playerAct(b, a)
  return p.phase === 'enemy' ? enemyAct(p) : p
}

/** Jogadora "atenta": segue as pistas. */
function smart(b: Battle): Action {
  const c = CREATURES[b.enemy.id]
  const intent = b.enemy.intent
  if (canUse(b, 'special') && intent !== 'guard') return 'special'
  if (intent === 'strong' || intent === 'silence' || (intent === 'copy' && b.hero.lastAction === 'attack')) return 'defend'
  if (b.hero.light < b.hero.maxLight * 0.35) return 'recover'
  if (b.hero.shield === 0 && b.hero.light < b.hero.maxLight * 0.6 && canUse(b, 'shield')) return 'shield'
  if (c.weakness === 'harmony' && b.hero.light < b.hero.maxLight * 0.9) return 'recover'
  if (intent === 'guard') return b.hero.energy < b.hero.maxEnergy ? 'recover' : 'defend'
  if (c.weakness === 'surprise' && b.hero.lastAction === 'attack') return 'defend'
  if (canUse(b, 'attack')) return 'attack'
  return 'recover'
}

function playOut(heroId: string, trailId: string, seed: number, policy: (b: Battle) => Action) {
  const rng = seeded(seed)
  let b = createBattle(heroId, trailId, rng)
  for (let i = 0; i < 500 && b.phase !== 'victory' && b.phase !== 'defeat'; i++) {
    b = b.phase === 'stage-clear' ? nextStage(b, rng) : round(b, policy(b))
  }
  return b
}

describe('dados', () => {
  it('tem pelo menos 6 criaturas com padrão, fraqueza e dificuldade; trilhas com 3 batalhas', () => {
    expect(Object.keys(CREATURES).length).toBeGreaterThanOrEqual(6)
    for (const c of Object.values(CREATURES)) {
      expect(c.pattern.length).toBeGreaterThan(0)
      expect(c.weaknessHint.length).toBeGreaterThan(10)
      expect(c.hp).toBeGreaterThan(0)
    }
    for (const t of TRAILS) {
      expect(t.creatures.every((id) => CREATURES[id])).toBe(true)
      expect(t.bosses.every((id) => CREATURES[id])).toBe(true)
      expect(createBattle('rumi', t.id, seeded(3)).stages).toHaveLength(3)
    }
    expect(HERO_IDS.sort()).toEqual(['iris', 'mira', 'rumi', 'zoey'])
  })
})

describe('ações da caçadora', () => {
  it('ataque gasta energia, causa dano e carrega o poder', () => {
    const b = playerAct(vs('zoey', 'sombrinha'), 'attack')
    expect(b.enemy.hp).toBe(40 - HEROES.zoey.attack)
    expect(b.hero.energy).toBe(HEROES.zoey.maxEnergy - RULES.attackCost)
    expect(b.hero.charge).toBe(RULES.charge.attack)
    expect(b.phase).toBe('enemy')
  })

  it('criatura protegida (🧱) recebe metade; Golem resiste até a melodia quebrar a armadura', () => {
    expect(playerAct(vs('zoey', 'sombrinha', { intent: 'guard' }), 'attack').enemy.hp).toBe(40 - Math.round(HEROES.zoey.attack * RULES.guardFactor))
    const g = vs('rumi', 'golem', { intent: 'attack' }, { charge: 100 })
    expect(playerAct(g, 'attack').enemy.hp).toBe(75 - 7) // 13 × 0.5 ≈ 7
    const afterSpecial = playerAct(g, 'special')
    expect(afterSpecial.enemy.hp).toBe(75 - 40) // 20 × 2 (melodia)
    expect(afterSpecial.enemy.armorBroken).toBe(true)
    const again = playerAct(enemyAct(afterSpecial), 'attack')
    expect(afterSpecial.enemy.hp - again.enemy.hp).toBe(HEROES.rumi.attack)
  })

  it('defender reduz o dano e dá energia; escudo absorve e dura até acabar', () => {
    const base = vs('rumi', 'sombrinha', { intent: 'strong' }, { energy: 3 })
    const hit = round(base, 'recover') // golpe forte sem defesa: 10×2 − 2 = 18
    expect(hit.hero.light).toBe(100 - 18)
    const def = playerAct(base, 'defend')
    expect(def.hero.energy).toBe(4)
    const defended = enemyAct(def)
    expect(defended.hero.light).toBe(100 - Math.ceil(18 * RULES.defendFactor))
    expect(defended.stats.goodBlocks).toBe(1)
    expect(defended.hero.defending).toBe(false) // defesa vale só uma rodada

    const sh = playerAct(base, 'shield')
    expect(sh.hero.shield).toBe(HEROES.rumi.shieldPower)
    expect(sh.hero.energy).toBe(1)
    const shielded = enemyAct(sh)
    expect(shielded.hero.light).toBe(100)
    expect(shielded.hero.shield).toBe(HEROES.rumi.shieldPower - 18)
  })

  it('recuperar devolve energia e brilho; harmonia purifica o Desafinado', () => {
    const b = round(vs('iris', 'sombrinha', {}, { energy: 0, light: 50 }), 'recover')
    expect(b.hero.energy).toBe(HEROES.iris.recoverEnergy)
    expect(b.hero.light).toBe(50 + HEROES.iris.recoverHeal - (CREATURES.sombrinha.power - HEROES.iris.defense))
    expect(playerAct(vs('rumi', 'desafinado'), 'recover').enemy.hp).toBe(55 - RULES.harmonyDamage)
  })

  it('ações inválidas ficam bloqueadas', () => {
    const b = vs('mira', 'sombrinha', {}, { energy: 1, charge: 90 })
    expect(canUse(b, 'attack')).toBe(true)
    expect(canUse(b, 'shield')).toBe(false)
    expect(canUse(b, 'special')).toBe(false)
    expect(playerAct(b, 'special')).toBe(b)
    const empty = { ...b, hero: { ...b.hero, energy: 0 } }
    expect(canUse(empty, 'attack')).toBe(false)
    expect(canUse(empty, 'defend') && canUse(empty, 'recover')).toBe(true) // nunca fica sem jogada
    const enemyTurn = playerAct(b, 'defend')
    expect(canUse(enemyTurn, 'defend')).toBe(false) // turno da criatura: input travado
  })
})

describe('poder especial', () => {
  it('só com a barra cheia; zera a barra; Sombrinha tem fraqueza a luz', () => {
    const b = vs('iris', 'sombrinha', {}, { charge: 100, energy: 0, light: 40 })
    const s = playerAct(b, 'special')
    expect(s.enemy.hp).toBe(40 - 36) // 24 × 1.5 (luz)
    expect(s.hero.charge).toBe(0)
    expect(s.hero.energy).toBe(HEROES.iris.maxEnergy)
    expect(s.hero.light).toBe(62)
  })

  it('Zoey passa pela proteção; Mira faz a criatura perder a vez; Rumi ganha escudo', () => {
    expect(playerAct(vs('zoey', 'abby', { intent: 'guard' }, { charge: 100 }), 'special').enemy.hp).toBe(85 - HEROES.zoey.special.damage * 3)
    const m = enemyAct(playerAct(vs('mira', 'abby', { intent: 'strong' }, { charge: 100 }), 'special'))
    expect(m.hero.light).toBe(HEROES.mira.maxLight)
    expect(m.enemy.stunned).toBe(false)
    expect(playerAct(vs('rumi', 'abby', {}, { charge: 100 }), 'special').hero.shield).toBe(HEROES.rumi.special.shield)
  })

  it('Mira enche a barra mais rápido', () => {
    expect(playerAct(vs('mira', 'sombrinha'), 'attack').hero.charge).toBe(Math.round(25 * 1.3))
  })

  it('silêncio bloqueia o poder por um turno', () => {
    const b = enemyAct(playerAct(vs('rumi', 'jinu', { intent: 'silence', step: 1 }, { charge: 100 }), 'defend'))
    expect(b.hero.silenced).toBe(1)
    expect(canUse(b, 'special')).toBe(false)
    const after = enemyAct(playerAct(b, 'defend'))
    expect(after.hero.silenced).toBe(0)
    expect(canUse(after, 'special')).toBe(true)
  })
})

describe('IA das criaturas', () => {
  it('segue o padrão e se recupera só o número de vezes permitido', () => {
    let e = { ...vs('rumi', 'estatico').enemy }
    const seen = [0, 1, 2, 3, 4].map((step) => planIntent({ ...e, step }))
    expect(seen).toEqual(['attack', 'guard', 'strong', 'drain', 'attack'])
    e = { ...vs('rumi', 'desafinado').enemy, hp: 10 }
    expect(planIntent(e)).toBe('heal')
    expect(planIntent({ ...e, healsLeft: 0 })).not.toBe('heal')
  })

  it('Ecoador imita a última ação', () => {
    const b = enemyAct(playerAct(vs('rumi', 'ecoador', { intent: 'copy' }), 'attack'))
    expect(b.hero.light).toBe(100 - (CREATURES.ecoador.power - HEROES.rumi.defense))
    const d = enemyAct(playerAct(vs('rumi', 'ecoador', { intent: 'copy' }), 'defend'))
    expect(d.hero.light).toBe(100)
  })

  it('é determinística com a mesma seed', () => {
    const a = playOut('zoey', 'ritmo', 42, smart)
    const b = playOut('zoey', 'ritmo', 42, smart)
    expect(a.stages).toEqual(b.stages)
    expect(a.totalRounds).toBe(b.totalRounds)
    expect(a.log).toEqual(b.log)
  })

  it('bloquear o golpe forte do Abby o deixa tonto (+50%)', () => {
    const b = enemyAct(playerAct(vs('zoey', 'abby', { intent: 'strong' }), 'defend'))
    expect(b.enemy.exposed).toBe(true)
    const hp = b.enemy.hp
    expect(hp - playerAct(b, 'attack').enemy.hp).toBe(Math.round(HEROES.zoey.attack * RULES.exposedFactor))
  })
})

describe('vitória, derrota e estrelas', () => {
  it.each(HERO_IDS.flatMap((h) => TRAILS.map((t) => [h, t.id] as const)))('%s vence a trilha %s seguindo as pistas', (hero, trail) => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const b = playOut(hero, trail, seed, smart)
      expect(b.phase).toBe('victory')
      expect(starsFor(b)).toBeGreaterThanOrEqual(1)
      const r = resultFor(b)
      expect(r.completed).toBe(true)
      expect(r.score).toBe(scoreFor(b))
    }
  })

  it('só atacar sem olhar as pistas costuma perder nas trilhas difíceis', () => {
    const b = playOut('zoey', 'eclipse', 1, (x) => (canUse(x, 'attack') ? 'attack' : 'recover'))
    expect(b.phase).toBe('defeat')
    const r = resultFor(b)
    expect(r.completed).toBe(false)
    expect(r.stars).toBe(0)
    expect(r.message).toMatch(/tente de novo/)
  })

  it('derrota quando o brilho chega a zero', () => {
    const b = round(vs('zoey', 'abby', { intent: 'strong' }, { light: 5 }), 'recover')
    expect(b.phase).toBe('defeat')
    expect(starsFor(b)).toBe(0)
  })

  it('purificar todas dá vitória; entre batalhas recupera brilho', () => {
    let b = vs('zoey', 'sombrinha', { hp: 5 }, { light: 20 })
    b = playerAct(b, 'attack')
    expect(b.phase).toBe('stage-clear')
    expect(b.fx.some((f) => f.kind === 'purify')).toBe(true)
    b = nextStage(b, seeded(1))
    expect(b.enemy.id).toBe('sombrinha')
    expect(b.hero.light).toBe(20 + Math.round(HEROES.zoey.maxLight * RULES.stageHeal))
    expect(b.hero.energy).toBe(HEROES.zoey.maxEnergy)
    b = playerAct({ ...b, enemy: { ...b.enemy, hp: 1 } }, 'attack')
    expect(b.phase).toBe('victory')
    expect(b.results).toHaveLength(2)
  })

  it('não existe turno infinito: a criatura cansa depois do limite', () => {
    let b = vs('rumi', 'golem')
    for (let i = 0; i < RULES.maxRounds + 5 && b.phase === 'player'; i++) b = round(b, 'defend')
    expect(['stage-clear', 'defeat']).toContain(b.phase)
  })

  it('estrelas por desempenho: brilho restante e rodadas', () => {
    const base = { ...createBattle('rumi', 'luz', seeded(1)), phase: 'victory' as const }
    const par = base.stages.reduce((s, id) => s + CREATURES[id].par, 0)
    const mk = (ratio: number, rounds: number) => ({ ...base, totalRounds: rounds, results: base.stages.map((id) => ({ creatureId: id, rounds: 1, lightRatio: ratio })) })
    expect(starsFor(mk(0.8, par))).toBe(3)
    expect(starsFor(mk(0.8, par + 5))).toBe(2)
    expect(starsFor(mk(0.1, par + 5))).toBe(1)
    expect(starsFor({ ...mk(0.9, 1), phase: 'defeat' })).toBe(0)
  })

  it('dá dica depois de levar dois golpes fortes sem defender', () => {
    let b = vs('rumi', 'abby', { intent: 'strong' })
    b = round(b, 'recover')
    expect(b.hint).toBeNull()
    b = round({ ...b, enemy: { ...b.enemy, intent: 'strong' } }, 'recover')
    expect(b.hint).toMatch(/Defender/)
  })
})

describe('Arena 3.0: reação, combos, chefe com fases e nova chance', () => {
  it('pede reação só quando a criatura vai bater (e não quando está tonta)', () => {
    expect(reactionNeeded(playerAct(vs('rumi', 'abby', { intent: 'attack' }), 'defend'))).toBe(true)
    expect(reactionNeeded(playerAct(vs('rumi', 'abby', { intent: 'guard' }), 'defend'))).toBe(false)
    expect(reactionNeeded(playerAct(vs('rumi', 'abby', { intent: 'heal', hp: 10 }), 'defend'))).toBe(false)
    expect(reactionNeeded({ ...playerAct(vs('rumi', 'abby', { intent: 'attack' }), 'defend'), enemy: { ...vs('rumi', 'abby').enemy, stunned: true } })).toBe(false)
    expect(reactionMs(createBattle('rumi', 'luz'))).toBeGreaterThan(reactionMs(createBattle('rumi', 'eclipse')))
  })

  it('defesa perfeita: golpe normal não tira brilho, dá energia, pontos e prepara o contra-ataque', () => {
    const p = playerAct(vs('zoey', 'abby', { intent: 'attack' }), 'attack')
    const miss = enemyAct(p)
    const ok = enemyAct(p, 'perfect')
    expect(miss.hero.light).toBeLessThan(p.hero.light)
    expect(ok.hero.light).toBe(p.hero.light)
    expect(ok.hero.energy).toBe(p.hero.energy + RULES.perfectEnergy)
    expect(ok.banner).toBe('DEFESA PERFEITA!')
    expect(ok.stats.perfect).toBe(1)
    expect(ok.hero.counterReady).toBe(true)
    expect(comboFor(ok, 'attack')).toBe('counter')
    const c = playerAct(ok, 'attack')
    expect(c.combo).toBe('counter')
    expect(p.enemy.hp - c.enemy.hp).toBe(Math.round(HEROES.zoey.attack * RULES.counterBonus))
  })

  it('defesa perfeita no golpe forte reduz muito e anula o silêncio', () => {
    const p = playerAct(vs('rumi', 'abby', { intent: 'strong' }), 'attack')
    expect(p.hero.light - enemyAct(p, 'perfect').hero.light).toBeLessThan(p.hero.light - enemyAct(p).hero.light)
    const s = playerAct(vs('rumi', 'jinu', { intent: 'silence' }), 'attack')
    expect(enemyAct(s).hero.silenced).toBe(1)
    expect(enemyAct(s, 'perfect').hero.silenced).toBe(0)
  })

  it('combos: x2, x3, prisma e super combo dão pontos', () => {
    let b = vs('zoey', 'golem', {}, { energy: 6 })
    b = { ...b, enemy: { ...b.enemy, hp: 999, maxHp: 999 } }
    b = round(b, 'attack')
    expect(b.stats.combos).toBe(0)
    b = playerAct({ ...b, enemy: { ...b.enemy, intent: 'attack' } }, 'attack')
    expect(b.combo).toBe('x2')
    b = enemyAct(b)
    b = playerAct({ ...b, enemy: { ...b.enemy, intent: 'attack' } }, 'attack')
    expect(b.combo).toBe('x3')
    b = enemyAct(b)
    expect(comboFor({ ...b, hero: { ...b.hero, charge: 100 } }, 'special')).toBe('super')
    b = round(b, 'defend')
    expect(comboFor(b, 'recover')).toBe('prisma')
    expect(b.stats.comboPoints).toBe(30)
    expect(b.stats.bestChain).toBe(3)
  })

  it('Rei das Sombras muda de fase e na fase 3 tem barreira que o poder especial quebra', () => {
    let b = vs('rumi', 'rei', { intent: 'attack' })
    const max = b.enemy.maxHp
    b = playerAct({ ...b, enemy: { ...b.enemy, hp: Math.floor(max * 0.66) + 5 } }, 'attack')
    expect(b.enemy.phase).toBe(2)
    expect(b.banner).toMatch(/FASE 2/)
    b = enemyAct(b)
    b = playerAct({ ...b, enemy: { ...b.enemy, hp: Math.floor(max * 0.33) + 5, intent: 'attack' } }, 'attack')
    expect(b.enemy.phase).toBe(3)
    expect(b.enemy.barrier).toBe(true)
    b = enemyAct(b)
    b = playerAct({ ...b, hero: { ...b.hero, charge: 100 }, enemy: { ...b.enemy, intent: 'attack' } }, 'special')
    expect(b.enemy.barrier).toBe(false)
    expect(b.banner).toBe('BARREIRA QUEBRADA!')
  })

  it('nova chance depois da derrota: mesma criatura, brilho cheio, progresso mantido', () => {
    const lost = round(vs('zoey', 'abby', { intent: 'strong' }, { light: 5 }), 'recover')
    expect(lost.phase).toBe('defeat')
    const again = retryStage(lost, seeded(2))
    expect(again.phase).toBe('player')
    expect(again.enemy.id).toBe('abby')
    expect(again.enemy.hp).toBe(again.enemy.maxHp)
    expect(again.hero.light).toBe(again.hero.maxLight)
    expect(again.stats.retries).toBe(1)
    expect(retryStage(again)).toBe(again)
  })

  it('reagindo sempre, todas vencem todas as trilhas com mais pontos', () => {
    for (const hero of HERO_IDS) for (const t of TRAILS) {
      const rng = seeded(7)
      let b = createBattle(hero, t.id, rng)
      for (let i = 0; i < 500 && b.phase !== 'victory' && b.phase !== 'defeat'; i++) {
        if (b.phase === 'stage-clear') { b = nextStage(b, rng); continue }
        const p = playerAct(b, smart(b))
        b = p.phase === 'enemy' ? enemyAct(p, 'perfect') : p
      }
      expect(b.phase).toBe('victory')
      expect(b.stats.perfect).toBeGreaterThan(0)
    }
  })
})
