import type { GameId, GameMeta } from '../types'

export const GAMES: GameMeta[] = [
  {
    id: 'academy', slug: 'quiz', order: 1, name: 'Academia K-pop', subtitle: 'Quiz das Guerreiras',
    description: 'Responda perguntas e mostre o que você sabe!',
    instructions: ['Leia a pergunta.', 'Toque na resposta certa.', 'Use a dica 💡 se precisar.'],
    icon: '🎓', color: '#FFD66B', scene: 'Academia Idol', note: 'sabedoria', medal: 'Medalha da Sabedoria',
    difficulties: [{ id: 'easy', label: 'Fácil' }, { id: 'medium', label: 'Médio' }, { id: 'hard', label: 'Difícil' }],
  },
  {
    id: 'star-sequences', slug: 'sequencias', order: 2, name: 'Desafio das Estrelas', subtitle: 'Sequências mágicas',
    description: 'Observe as luzes e repita a sequência.',
    instructions: ['Escolha o modo e o nível.', 'Olhe os cristais acenderem.', 'Toque neles na mesma ordem. A cada nível fica mais longo!'],
    icon: '⭐', color: '#54DFF0', scene: 'Palco das Estrelas', note: 'memoria', medal: 'Medalha da Memória',
  },
  {
    id: 'magic-arena', slug: 'arena', order: 3, name: 'Arena Mágica', subtitle: 'Batalha dos Demônios',
    description: 'Escolha um idol e purifique as criaturas.',
    instructions: ['Escolha a trilha e sua caçadora da PRISMA.', 'Quando a criatura atacar, toque em DEFENDER bem rápido!', 'Use o poder especial quando a energia encher!'],
    icon: '⚡', color: '#F45BB5', scene: 'Arena Mágica', note: 'coragem', medal: 'Medalha da Coragem',
  },
  {
    id: 'memory', slug: 'memoria', order: 4, name: 'Memória Mágica', subtitle: 'Encontre os pares',
    description: 'Vire as cartas e encontre os pares iguais.',
    instructions: ['Toque em duas cartas.', 'Se forem iguais, ficam viradas.', 'Encontre todos os pares com poucos movimentos!'],
    icon: '🃏', color: '#BDA7FF', scene: 'Sala da Memória', note: 'concentracao', medal: 'Medalha da Concentração', medalMinStars: 1,
    difficulties: [
      { id: '6', label: 'Fácil', hint: '6 pares' },
      { id: '8', label: 'Médio', hint: '8 pares' },
      { id: '12', label: 'Difícil', hint: '12 pares' },
      { id: '15', label: 'Desafio', hint: '15 pares' },
    ],
  },
  {
    id: 'dance-challenge', slug: 'danca', order: 5, name: 'Dance Challenge', subtitle: 'Superstar',
    description: 'Repita os passos da coreografia.',
    instructions: ['Escolha o modo e seu dançarino.', 'Veja os passos e toque nos botões na mesma ordem.', 'Vire Superstar!'],
    icon: '💃', color: '#FF8A5C', scene: 'Palco Superstar', note: 'energia', medal: 'Medalha Superstar',
  },
  {
    id: 'detectives', slug: 'detetives', order: 6, name: 'Detetives Musicais', subtitle: 'Quem sou eu?',
    description: 'Leia as pistas e descubra quem é.',
    instructions: ['Leia a pista.', 'Escolha uma resposta ou peça outra pista.', 'Menos pistas = mais pontos!'],
    icon: '🔍', color: '#4A7DFF', scene: 'Agência de Detetives', note: 'inteligencia', medal: 'Medalha do Detetive',
  },
  {
    id: 'mural', slug: 'mural', order: 7, name: 'Mural da Festa', subtitle: 'Recados para a Ana Julia',
    description: 'Veja as fotos e deixe seu recado.',
    instructions: ['Digite a senha da festa.', 'Veja as fotos e os recados passando.', 'Toque em “Deixar recado” e mande uma foto com a Ana Julia!'],
    icon: '💌', color: '#5FF5C8', scene: 'Mural da Festa', note: 'criatividade', medal: 'Medalha da Criatividade',
  },
]

export const gameById = (id: string) => GAMES.find((g) => g.id === id) as GameMeta | undefined
export const GAME_IDS = GAMES.map((g) => g.id) as GameId[]
export const gameBySlug = (slug: string) => GAMES.find((g) => g.slug === slug)
