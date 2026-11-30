// Dados da Arena Mágica: criaturas, chefes da ECLIPSE, trilhas e caçadoras.
// Só configuração — toda a regra de batalha fica em engine.ts.

/** Ações possíveis de uma criatura (sempre anunciadas antes, com uma pista). */
export type EnemyMove = 'attack' | 'strong' | 'guard' | 'heal' | 'drain' | 'silence' | 'copy'

/**
 * Fraquezas:
 * - light: o Poder Especial (luz) purifica 50% a mais.
 * - combo: ataques seguidos ficam mais fortes (batida constante).
 * - harmony: Recuperar canta uma nota afinada que também purifica.
 * - surprise: atacar depois de outra ação rende 50% a mais; repetir ataque rende menos.
 * - melody: o Poder Especial rende o dobro e quebra a armadura.
 * - counter: bloquear o golpe forte deixa a criatura tonta (próximo golpe +50%).
 */
export type Weakness = 'light' | 'combo' | 'harmony' | 'surprise' | 'melody' | 'counter'

export interface CreatureData {
  id: string
  name: string
  /** 'creature' e 'king' usam CreatureArt; 'eclipse' usa <Character> do elenco. */
  kind: 'creature' | 'eclipse' | 'king'
  characterId?: string
  color: string
  personality: string
  powerName: string
  weakness: Weakness
  weaknessHint: string
  /** multiplicadores de dano recebido (1 = normal) */
  resist: { attack?: number; special?: number }
  resistHint?: string
  hp: number
  power: number
  pattern: EnemyMove[]
  maxHeals: number
  difficulty: 1 | 2 | 3 | 4
  /** número de rodadas considerado "ótimo" para as estrelas */
  par: number
  intro: string
  /** chefe com fases: ao cair abaixo de `at` (fração da sombra), muda de padrão */
  phases?: BossPhase[]
}

export interface BossPhase {
  at: number
  title: string
  text: string
  pattern: EnemyMove[]
  power: number
  /** barreira: ataques rendem menos até o Poder Especial ou um Contra-ataque quebrá-la */
  barrier?: boolean
}

export const CREATURES: Record<string, CreatureData> = {
  sombrinha: {
    id: 'sombrinha', name: 'Sombrinha', kind: 'creature', color: '#3B2470',
    personality: 'Medrosa e risonha', powerName: 'Rouba sons pequenos',
    weakness: 'light', weaknessHint: 'Sombrinhas têm medo de luz: o Poder Especial brilha mais forte nelas!',
    resist: {}, hp: 40, power: 10, pattern: ['attack', 'drain', 'attack', 'strong'], maxHeals: 0,
    difficulty: 1, par: 5, intro: 'Uma Sombrinha risonha apareceu!',
  },
  estatico: {
    id: 'estatico', name: 'Estático', kind: 'creature', color: '#7d8fb3',
    personality: 'Ranzinza', powerName: 'Embaralha o ritmo',
    weakness: 'combo', weaknessHint: 'Estáticos odeiam batida constante: ataques seguidos ficam cada vez mais fortes!',
    resist: { special: 0.8 }, resistHint: 'O chuvisco abafa um pouco o Poder Especial.',
    hp: 50, power: 11, pattern: ['attack', 'guard', 'strong', 'drain'], maxHeals: 0,
    difficulty: 2, par: 6, intro: 'Um Estático ranzinza chiou na arena!',
  },
  desafinado: {
    id: 'desafinado', name: 'Desafinado', kind: 'creature', color: '#B8F04A',
    personality: 'Bagunceiro', powerName: 'Faz tudo soar errado',
    weakness: 'harmony', weaknessHint: 'Desafinados não aguentam harmonia: Recuperar canta uma nota afinada que também os purifica!',
    resist: { attack: 0.8 }, resistHint: 'A bagunça dele abafa um pouco seus ataques.',
    hp: 55, power: 12, pattern: ['attack', 'strong', 'attack', 'heal'], maxHeals: 1,
    difficulty: 2, par: 7, intro: 'Um Desafinado bagunceiro pulou no palco!',
  },
  ecoador: {
    id: 'ecoador', name: 'Ecoador', kind: 'creature', color: '#B0287A',
    personality: 'Imitador', powerName: 'Copia seu último movimento',
    weakness: 'surprise', weaknessHint: 'Ecoadores adoram imitar: varie suas ações! Atacar depois de outra ação surpreende e rende mais.',
    resist: {}, hp: 60, power: 13, pattern: ['copy', 'copy', 'attack', 'copy'], maxHeals: 1,
    difficulty: 3, par: 7, intro: 'Um Ecoador bateu as asinhas de alto-falante!',
  },
  golem: {
    id: 'golem', name: 'Golem de Cristal Rachado', kind: 'creature', color: '#BDA7FF',
    personality: 'Sonolento e teimoso', powerName: 'Defesa altíssima',
    weakness: 'melody', weaknessHint: 'O Golem é duro como cristal: o Poder Especial (melodia) rende o dobro e quebra a armadura dele!',
    resist: { attack: 0.5 }, resistHint: 'A armadura de cristal segura metade dos ataques — até ser quebrada.',
    hp: 75, power: 14, pattern: ['guard', 'attack', 'strong', 'attack'], maxHeals: 0,
    difficulty: 3, par: 11, intro: 'O Golem de Cristal Rachado acordou bocejando!',
  },
  baby: {
    id: 'baby', name: 'Baby', kind: 'eclipse', characterId: 'baby', color: '#5FF5C8',
    personality: 'Parece um anjinho, mas é travesso', powerName: 'Olhar Fofo Hipnótico',
    weakness: 'light', weaknessHint: 'O olhar fofo do Baby some com luz: use o Poder Especial!',
    resist: {}, hp: 70, power: 12, pattern: ['drain', 'attack', 'strong', 'guard', 'attack'], maxHeals: 1,
    difficulty: 2, par: 8, intro: 'Baby, da ECLIPSE, piscou os olhinhos travessos!',
  },
  abby: {
    id: 'abby', name: 'Abby', kind: 'eclipse', characterId: 'abby', color: '#FF8A5C',
    personality: 'Exibido e competitivo', powerName: 'Batida Trovão',
    weakness: 'counter', weaknessHint: 'Abby se exibe demais: bloqueie a Batida Trovão e ele fica tonto!',
    resist: {}, hp: 85, power: 15, pattern: ['attack', 'strong', 'guard', 'strong', 'attack'], maxHeals: 1,
    difficulty: 3, par: 9, intro: 'Abby, da ECLIPSE, chegou mostrando os músculos!',
  },
  mystery: {
    id: 'mystery', name: 'Mystery', kind: 'eclipse', characterId: 'mystery', color: '#54DFF0',
    personality: 'Quase não fala', powerName: 'Passo das Sombras',
    weakness: 'surprise', weaknessHint: 'Mystery some e aparece: varie suas ações para surpreendê-lo!',
    resist: {}, hp: 80, power: 14, pattern: ['guard', 'strong', 'attack', 'drain', 'attack'], maxHeals: 1,
    difficulty: 3, par: 9, intro: 'Mystery, da ECLIPSE, apareceu do nada!',
  },
  romance: {
    id: 'romance', name: 'Romance', kind: 'eclipse', characterId: 'romance', color: '#BDA7FF',
    personality: 'Romântico e dramático', powerName: 'Eco Holográfico',
    weakness: 'harmony', weaknessHint: 'Romance desafina quando você canta afinado: use Recuperar!',
    resist: {}, hp: 80, power: 14, pattern: ['copy', 'attack', 'strong', 'heal', 'copy'], maxHeals: 1,
    difficulty: 3, par: 9, intro: 'Romance, da ECLIPSE, entrou fazendo pose!',
  },
  jinu: {
    id: 'jinu', name: 'Jinu', kind: 'eclipse', characterId: 'jinu', color: '#FFD66B',
    personality: 'Charmoso e misterioso', powerName: 'Voz Encantada',
    weakness: 'harmony', weaknessHint: 'O coração do Jinu quer mudar de lado: sua harmonia (Recuperar) o purifica!',
    resist: {}, hp: 85, power: 15, pattern: ['attack', 'silence', 'strong', 'attack', 'heal'], maxHeals: 1,
    difficulty: 3, par: 10, intro: 'Jinu, líder da ECLIPSE, cantou uma nota encantada!',
  },
  rei: {
    id: 'rei', name: 'Rei das Sombras', kind: 'king', color: '#9B5CFF',
    personality: 'Triste e solitário', powerName: 'Silencia poderes',
    weakness: 'counter', weaknessHint: 'O Rei das Sombras se cansa quando você bloqueia o golpe forte dele: aí ele fica tonto!',
    resist: { attack: 0.9 }, hp: 105, power: 16, pattern: ['attack', 'silence', 'strong', 'guard', 'attack', 'strong', 'heal'], maxHeals: 2,
    difficulty: 4, par: 15, intro: 'O Rei das Sombras surgiu num manto de estrelas apagadas…',
    phases: [
      { at: 0.66, title: 'FASE 2: ECLIPSE TOTAL!', text: 'A arena escureceu e os cristais mudaram de cor!',
        pattern: ['strong', 'attack', 'silence', 'attack', 'guard', 'heal'], power: 17 },
      { at: 0.33, title: 'FASE 3: PURIFICAÇÃO!', text: 'Uma barreira de sombras protege o Rei: quebre com o Poder Especial ou um Contra-ataque!',
        pattern: ['attack', 'strong', 'guard', 'attack', 'drain'], power: 17, barrier: true },
    ],
  },
}

/** Pista mostrada antes da criatura agir. */
export const MOVE_INFO: Record<EnemyMove, { icon: string; hint: string; danger?: boolean }> = {
  attack: { icon: '💥', hint: 'vai mandar uma bolinha de sombra' },
  strong: { icon: '⚠️', hint: 'está juntando sombra… GOLPE FORTE!', danger: true },
  guard: { icon: '🧱', hint: 'vai se proteger (seus golpes rendem menos)' },
  heal: { icon: '🌀', hint: 'vai juntar sombra para se recuperar' },
  drain: { icon: '🫧', hint: 'quer roubar sua energia' },
  silence: { icon: '🤫', hint: 'vai silenciar seu Poder Especial', danger: true },
  copy: { icon: '🪞', hint: 'vai imitar o que você fizer!' },
}

export interface TrailData {
  id: string
  /** tempo (ms) para tocar em DEFENDER quando a criatura ataca */
  reactionMs: number
  icon: string
  scene: string
  label: string
  name: string
  hint: string
  creatures: string[]
  /** um chefe é sorteado (com a seed) desta lista */
  bosses: string[]
}

export const TRAILS: TrailData[] = [
  { id: 'luz', label: 'Fácil', name: 'Trilha da Luz', icon: '☀️', reactionMs: 3000, scene: 'Cristais rosa, violeta e azul',
    hint: 'Sombrinha, Estático e Baby', creatures: ['sombrinha', 'estatico'], bosses: ['baby'] },
  { id: 'ritmo', label: 'Médio', name: 'Trilha do Ritmo', icon: '🎵', reactionMs: 2500, scene: 'Ondas sonoras e palcos flutuantes',
    hint: 'Desafinado, Ecoador e um chefe da ECLIPSE', creatures: ['desafinado', 'ecoador'], bosses: ['abby', 'mystery', 'romance'] },
  { id: 'eclipse', label: 'Difícil', name: 'Trilha do Eclipse', icon: '🌑', reactionMs: 2000, scene: 'Céu escuro e o grande portal',
    hint: 'Golem, Jinu e o Rei das Sombras', creatures: ['golem', 'jinu'], bosses: ['rei'] },
]

export const trailById = (id: string) => TRAILS.find((t) => t.id === id) ?? TRAILS[0]

/** Atributos das caçadoras da PRISMA. Todas são viáveis em todas as trilhas (ver teste de equilíbrio). */
export interface HeroData {
  id: string
  title: string
  maxLight: number
  attack: number
  defense: number
  maxEnergy: number
  shieldPower: number
  recoverHeal: number
  recoverEnergy: number
  /** multiplica o ganho da barra de poder */
  chargeRate: number
  special: {
    desc: string
    damage: number
    hits: number
    ignoresGuard?: boolean
    shield?: number
    heal?: number
    refillEnergy?: boolean
    stun?: boolean
  }
  /** 1–5 para mostrar na seleção */
  bars: { brilho: number; ataque: number; defesa: number; energia: number }
}

export const HEROES: Record<string, HeroData> = {
  rumi: {
    id: 'rumi', title: 'Protetora', maxLight: 100, attack: 13, defense: 2, maxEnergy: 5, shieldPower: 24, recoverHeal: 10, recoverEnergy: 3, chargeRate: 1,
    special: { desc: 'Purifica e cria um escudo grande de luz.', damage: 20, hits: 1, shield: 26 },
    bars: { brilho: 5, ataque: 3, defesa: 5, energia: 3 },
  },
  zoey: {
    id: 'zoey', title: 'Ataque rápido', maxLight: 95, attack: 15, defense: 2, maxEnergy: 6, shieldPower: 20, recoverHeal: 10, recoverEnergy: 3, chargeRate: 1,
    special: { desc: 'Três notas seguidas que passam por qualquer proteção.', damage: 13, hits: 3, ignoresGuard: true },
    bars: { brilho: 3, ataque: 5, defesa: 2, energia: 4 },
  },
  mira: {
    id: 'mira', title: 'Estrategista', maxLight: 92, attack: 13, defense: 2, maxEnergy: 6, shieldPower: 22, recoverHeal: 10, recoverEnergy: 3, chargeRate: 1.3,
    special: { desc: 'Prevê o futuro: purifica e a criatura perde a vez. A barra enche mais rápido.', damage: 26, hits: 1, stun: true },
    bars: { brilho: 4, ataque: 3, defesa: 3, energia: 4 },
  },
  iris: {
    id: 'iris', title: 'Criativa', maxLight: 96, attack: 13, defense: 2, maxEnergy: 7, shieldPower: 22, recoverHeal: 16, recoverEnergy: 4, chargeRate: 1,
    special: { desc: 'Pinta luz: purifica, recupera brilho e enche a energia.', damage: 24, hits: 1, heal: 22, refillEnergy: true },
    bars: { brilho: 4, ataque: 3, defesa: 3, energia: 5 },
  },
}

export const HERO_IDS = Object.keys(HEROES)
