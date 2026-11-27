// Banco de perguntas ORIGINAIS da Academia K-pop (Quiz das Guerreiras).
// Conteúdo do universo K-POP UNIVERSE + música, observação, lógica e conhecimentos gerais para 6–10 anos.
// Perguntas sobre personagens e poderes são geradas a partir de src/data/characters.ts (fonte única).
import type { SymbolId } from '../../art/Symbol'
import { CHARACTERS, GROUPS, type CharacterData } from '../../data/characters'
// Perguntas sobre o filme (geradas no ChatGPT; nomes originais do filme mantidos por escolha da Karol)
import filme from './quiz-filme.json'

export type QuizDifficulty = 'easy' | 'medium' | 'hard'

export type QuizCategory = 'filme' | 'musica' | 'personagens' | 'poderes' | 'curiosidades' | 'observacao' | 'logica' | 'gerais'

export const CATEGORY_LABELS: Record<QuizCategory, { label: string; icon: string }> = {
  filme: { label: 'O filme', icon: '🎬' },
  musica: { label: 'Música e ritmo', icon: '🎵' },
  personagens: { label: 'Personagens', icon: '🌟' },
  poderes: { label: 'Poderes mágicos', icon: '✨' },
  curiosidades: { label: 'Curiosidades', icon: '🔮' },
  observacao: { label: 'Observação', icon: '👀' },
  logica: { label: 'Lógica', icon: '🧩' },
  gerais: { label: 'Conhecimentos gerais', icon: '🌍' },
}

export type QuizImage = { kind: 'character'; id: string } | { kind: 'symbol'; id: SymbolId }

export interface QuizOption { id: string; text: string }

export interface Question {
  id: string
  category: QuizCategory
  difficulty: QuizDifficulty
  prompt: string
  options: QuizOption[]
  correctOptionId: string
  explanation: string
  hint?: string
  image?: QuizImage
}

const OPTION_IDS = ['a', 'b', 'c', 'd']

/** Atalho: a 1ª alternativa da lista é sempre a correta (a ordem é embaralhada a cada rodada). */
function q(
  id: string,
  difficulty: QuizDifficulty,
  category: QuizCategory,
  prompt: string,
  answers: [string, string, string, string],
  explanation: string,
  extra: { hint?: string; image?: QuizImage } = {},
): Question {
  return {
    id,
    difficulty,
    category,
    prompt,
    options: answers.map((text, i) => ({ id: OPTION_IDS[i], text })),
    correctOptionId: 'a',
    explanation,
    ...extra,
  }
}

const sym = (id: SymbolId): { image: QuizImage } => ({ image: { kind: 'symbol', id } })
const pic = (id: string): { image: QuizImage } => ({ image: { kind: 'character', id } })

// ───────── Perguntas geradas a partir das fichas dos personagens ─────────

/** Três outros personagens, escolhidos de forma fixa (ids estáveis entre versões). */
const others = (i: number) => [1, 4, 7].map((off) => CHARACTERS[(i + off) % CHARACTERS.length])
const isPrisma = (c: CharacterData) => c.group === 'prisma'
const groupName = (c: CharacterData) => GROUPS[c.group].name

function generated(): Question[] {
  const out: Question[] = []
  CHARACTERS.forEach((c, i) => {
    const [x, y, z] = others(i)
    out.push(
      q(`gen-quem-${c.id}`, 'easy', 'personagens',
        isPrisma(c) ? 'Qual é o nome desta idol?' : 'Qual é o nome deste idol?',
        [c.name, x.name, y.name, z.name],
        `${isPrisma(c) ? 'Esta é a' : 'Este é o'} ${c.name}, da ${groupName(c)}!`,
        { hint: `É ${isPrisma(c) ? 'uma idol' : 'um idol'} da ${groupName(c)}.`, ...pic(c.id) }),
      q(`gen-poder-${c.id}`, 'medium', 'poderes',
        `Qual é o poder mágico de ${c.name}?`,
        [c.power, x.power, y.power, z.power],
        `O poder de ${c.name} é ${c.power}!`,
        { hint: `Pense no papel de ${c.name}: ${c.role}.` }),
      q(`gen-dono-${c.id}`, 'hard', 'poderes',
        `Quem tem o poder ${c.power}?`,
        [c.name, x.name, y.name, z.name],
        `${c.power} é o poder de ${c.name}, da ${groupName(c)}.`,
        { hint: `É alguém da ${groupName(c)}.` }),
      q(`gen-papel-${c.id}`, 'hard', 'personagens',
        `Qual é o papel de ${c.name} no grupo?`,
        [c.role, x.role, y.role, z.role],
        `${c.name} é ${c.role} da ${groupName(c)}. ${c.personality}`,
        { hint: c.personality }),
    )
  })
  return out
}

// ───────── Fácil ─────────

const EASY: Question[] = [
  q('e01', 'easy', 'curiosidades', 'Quantas idols fazem parte do grupo PRISMA?', ['4', '3', '5', '7'], 'Rumi, Zoey, Mira e Íris: são 4 idols!', { hint: 'Conte: Rumi, Zoey, Mira…' }),
  q('e02', 'easy', 'curiosidades', 'Como se chama a barreira mágica que a PRISMA protege cantando?', ['Véu de Luz', 'Muro de Pedra', 'Cortina de Fumaça', 'Ponte de Gelo'], 'O Véu de Luz protege o mundo dos demônios.', { hint: 'Ela brilha!' }),
  q('e03', 'easy', 'personagens', 'Quem é a líder da PRISMA?', ['Rumi', 'Zoey', 'Baby', 'Abby'], 'Rumi é a líder: confiante e protetora.', { hint: 'O nome dela começa com R.' }),
  q('e04', 'easy', 'personagens', 'Como se chama a boy band de demônios?', ['ECLIPSE', 'PRISMA', 'ARCO-ÍRIS', 'COMETA'], 'A ECLIPSE são cinco demônios disfarçados de idols.', { hint: 'Lembra quando a lua esconde o sol.' }),
  q('e05', 'easy', 'curiosidades', 'Quem enviou a ECLIPSE para roubar as notas mágicas?', ['O Rei das Sombras', 'A Rainha das Flores', 'O Mago do Mar', 'A Fada do Sol'], 'Foi o Rei das Sombras, que quer apagar o Véu de Luz.', { hint: 'Ele gosta do escuro.' }),
  q('e06', 'easy', 'curiosidades', 'Quantas notas mágicas existem?', ['7', '3', '10', '2'], 'São 7 notas mágicas, uma para cada jogo!', { hint: 'É o mesmo número de dias da semana.' }),
  q('e07', 'easy', 'curiosidades', 'O que a PRISMA faz com os demônios?', ['Purifica com música', 'Dá bolo para eles', 'Esconde no armário', 'Pinta de azul'], 'A PRISMA purifica os demônios cantando!', { hint: 'Elas são cantoras.' }),
  q('e08', 'easy', 'musica', 'Qual objeto usamos para a voz ficar mais alta no palco?', ['Microfone', 'Garfo', 'Travesseiro', 'Escova'], 'O microfone deixa a voz mais forte para todos ouvirem.', { hint: 'Toda idol segura um no show.' }),
  q('e09', 'easy', 'musica', 'Qual instrumento tem teclas brancas e pretas?', ['Piano', 'Tambor', 'Flauta', 'Violão'], 'O piano tem teclas brancas e pretas.', { hint: 'Tocamos com os dedos numa fileira de teclas.' }),
  q('e10', 'easy', 'musica', 'Qual instrumento tocamos batendo com baquetas?', ['Bateria', 'Piano', 'Violino', 'Flauta'], 'A bateria se toca com baquetas: tum, tum, tá!', { hint: 'Faz bastante barulho!' }),
  q('e11', 'easy', 'musica', 'Bater palmas no tempo certo da música é seguir o…', ['Ritmo', 'Silêncio', 'Cheiro', 'Sono'], 'Ritmo é a batida da música que a gente acompanha.', { hint: 'Tum-tá, tum-tá…' }),
  q('e12', 'easy', 'musica', 'Uma dança com passos combinados se chama…', ['Coreografia', 'Receita', 'Fotografia', 'Geografia'], 'Coreografia é a sequência de passos da dança.', { hint: 'Os idols ensaiam muito ela.' }),
  q('e13', 'easy', 'observacao', 'Que símbolo mágico é este?', ['Lua', 'Coroa', 'Raio', 'Coração'], 'É a Lua, que brilha à noite!', { hint: 'Aparece no céu à noite.', ...sym('moon') }),
  q('e14', 'easy', 'observacao', 'Que símbolo mágico é este?', ['Microfone', 'Leque', 'Cristal', 'Espírito'], 'É um microfone, o objeto favorito das idols.', { hint: 'Serve para cantar.', ...sym('mic') }),
  q('e15', 'easy', 'observacao', 'Que símbolo mágico é este?', ['Coroa', 'Lua', 'Nota musical', 'Máscara de demônio'], 'É uma coroa, digna de uma rainha do palco!', { hint: 'Reis e rainhas usam na cabeça.', ...sym('crown') }),
  q('e16', 'easy', 'observacao', 'Que símbolo mágico é este?', ['Coração', 'Raio', 'Cristal', 'Leque'], 'É um coração, símbolo do carinho dos fãs.', { hint: 'Fazemos com as mãos para mandar amor.', ...sym('heart') }),
  q('e17', 'easy', 'observacao', 'De que cor é o cabelo desta idol?', ['Rosa', 'Verde', 'Azul-escuro', 'Vermelho'], 'A Zoey tem o cabelo rosa e curtinho!', { hint: 'É a cor do chiclete.', ...pic('zoey') }),
  q('e18', 'easy', 'observacao', 'O que este idol usa na cabeça?', ['Fones de ouvido', 'Coroa', 'Laço', 'Chapéu de chef'], 'O Abby usa fones de ouvido para ouvir as batidas.', { hint: 'Serve para ouvir música.', ...pic('abby') }),
  q('e19', 'easy', 'gerais', 'Quantas cores tem o arco-íris?', ['7', '5', '3', '12'], 'O arco-íris tem 7 cores, igual às 7 notas mágicas!', { hint: 'Mesmo número de dias da semana.' }),
  q('e20', 'easy', 'gerais', 'Quantos dias tem uma semana?', ['7', '5', '10', '30'], 'Domingo a sábado: são 7 dias.', { hint: 'Comece no domingo e conte.' }),
  q('e21', 'easy', 'gerais', 'Quantas pernas tem uma aranha?', ['8', '6', '4', '10'], 'A aranha tem 8 pernas.', { hint: 'É mais do que um inseto, que tem 6.' }),
  q('e22', 'easy', 'gerais', 'Qual destes é uma estrela?', ['O Sol', 'A Lua', 'A Terra', 'Uma nuvem'], 'O Sol é uma estrela bem pertinho da gente!', { hint: 'Ela esquenta o nosso dia.' }),
  q('e23', 'easy', 'logica', '🌟 🌙 🌟 🌙 🌟 … Qual vem depois?', ['🌙 Lua', '🌟 Estrela', '☀️ Sol', '❤️ Coração'], 'A sequência alterna: estrela, lua, estrela, lua…', { hint: 'Veja o que se repete.' }),
  q('e24', 'easy', 'logica', 'Zoey tinha 2 microfones e ganhou mais 1. Quantos ela tem agora?', ['3', '2', '4', '1'], '2 + 1 = 3 microfones.', { hint: 'Ela ganhou, então aumentou.' }),
  q('e25', 'easy', 'logica', 'Qual número vem depois do 9?', ['10', '8', '11', '7'], 'Depois do 9 vem o 10!', { hint: 'É quando contamos os dedos das duas mãos.' }),
  q('e26', 'easy', 'personagens', 'Qual destes é um idol da ECLIPSE?', ['Jinu', 'Rumi', 'Mira', 'Íris'], 'Jinu é o líder da ECLIPSE. As outras são da PRISMA.', { hint: 'Os outros três são da PRISMA.' }),
  q('e27', 'easy', 'personagens', 'Qual destas idols é da PRISMA?', ['Mira', 'Abby', 'Baby', 'Romance'], 'Mira é da PRISMA. Os outros são da ECLIPSE.', { hint: 'Ela tem uma coroa.' }),
  q('e28', 'easy', 'personagens', 'Quem é o caçula, o mais novo, da ECLIPSE?', ['Baby', 'Jinu', 'Abby', 'Romance'], 'Baby é o caçula: parece um anjinho, mas é travesso!', { hint: 'O nome dele quer dizer “bebê” em inglês.' }),
  q('e29', 'easy', 'gerais', 'Qual forma tem 3 lados?', ['Triângulo', 'Quadrado', 'Círculo', 'Retângulo'], 'O triângulo tem 3 lados.', { hint: 'O nome tem “tri”, de três.' }),
  q('e30', 'easy', 'musica', 'Qual destes sons é bem baixinho?', ['Um cochicho', 'Um trovão', 'Uma buzina', 'Um tambor'], 'O cochicho é um som bem baixinho, quase um segredo.', { hint: 'Usamos para contar segredos.' }),
  q('e31', 'easy', 'curiosidades', 'Quando a PRISMA canta, o Véu de Luz fica…', ['Mais forte', 'Mais fraco', 'Molhado', 'Com sono'], 'A música da PRISMA deixa o Véu de Luz mais forte!', { hint: 'A música dá energia a ele.' }),
  q('e32', 'easy', 'gerais', 'De qual país vem o K-pop?', ['Coreia do Sul', 'Brasil', 'França', 'Egito'], 'O “K” de K-pop vem de Korea, a Coreia do Sul.', { hint: 'O “K” é a pista!' }),
  q('e33', 'easy', 'logica', 'Qual é o maior número?', ['9', '4', '6', '2'], 'O 9 é o maior desses números.', { hint: 'Conte até onde cada um chega.' }),
  q('e34', 'easy', 'observacao', 'Que acessório esta idol usa na cabeça?', ['Coroa', 'Fones de ouvido', 'Boné', 'Óculos'], 'A Mira usa uma coroa brilhante.', { hint: 'Princesas usam.', ...pic('mira') }),
]

// ───────── Médio ─────────

const MEDIUM: Question[] = [
  q('m01', 'medium', 'musica', 'Qual nota musical vem logo depois do DÓ?', ['Ré', 'Mi', 'Sol', 'Si'], 'Dó, Ré, Mi, Fá, Sol, Lá, Si!', { hint: 'Cante: Dó, …' }),
  q('m02', 'medium', 'musica', 'Quantas notas tem a escala Dó, Ré, Mi, Fá, Sol, Lá, Si?', ['7', '5', '8', '12'], 'São 7 notas, igual às 7 notas mágicas!', { hint: 'Conte nos dedos.' }),
  q('m03', 'medium', 'musica', 'Duas pessoas cantando juntas formam um…', ['Dueto', 'Solo', 'Coral gigante', 'Quarteto'], 'Dueto é uma música cantada por duas pessoas.', { hint: 'Parece com a palavra “dois”.' }),
  q('m04', 'medium', 'musica', 'Um grupo com 4 cantoras, como a PRISMA, é um…', ['Quarteto', 'Trio', 'Dueto', 'Solo'], 'Quarteto é um grupo de 4.', { hint: 'Parece com a palavra “quatro”.' }),
  q('m05', 'medium', 'musica', 'A parte da música que se repete e todo mundo canta junto é o…', ['Refrão', 'Silêncio', 'Título', 'Palco'], 'O refrão volta várias vezes e é fácil de decorar.', { hint: 'É a parte que gruda na cabeça.' }),
  q('m06', 'medium', 'musica', 'Qual destes instrumentos tem cordas?', ['Violão', 'Tambor', 'Flauta', 'Trompete'], 'O violão tem cordas que vibram quando tocamos.', { hint: 'Tocamos puxando com os dedos.' }),
  q('m07', 'medium', 'musica', 'A flauta é um instrumento de…', ['Sopro', 'Corda', 'Teclas', 'Pedal'], 'Na flauta, o som sai quando sopramos.', { hint: 'Usamos a boca para tocar.' }),
  q('m08', 'medium', 'musica', 'Um som fino, como o canto de um passarinho, é um som…', ['Agudo', 'Grave', 'Mudo', 'Pesado'], 'Sons finos são agudos; sons grossos são graves.', { hint: 'É o contrário de grave.' }),
  q('m09', 'medium', 'personagens', 'Qual idol da PRISMA é alegre, impulsiva e cheia de energia?', ['Zoey', 'Mira', 'Rumi', 'Íris'], 'A Zoey é a energia da PRISMA!', { hint: 'Ela tem cabelo rosa.' }),
  q('m10', 'medium', 'personagens', 'Qual idol da ECLIPSE quase não fala e aparece de surpresa?', ['Mystery', 'Abby', 'Romance', 'Baby'], 'O Mystery some e aparece onde ninguém espera.', { hint: 'O nome dele quer dizer “mistério”.' }),
  q('m11', 'medium', 'personagens', 'Qual idol da ECLIPSE adora mostrar os músculos?', ['Abby', 'Baby', 'Mystery', 'Jinu'], 'O Abby é exibido e competitivo.', { hint: 'Ele é o rapper do grupo.' }),
  q('m12', 'medium', 'personagens', 'Quem é romântico, dramático e faz pose em tudo?', ['Romance', 'Mystery', 'Abby', 'Rumi'], 'O Romance é o visual da ECLIPSE e adora fazer pose.', { hint: 'O nome já diz tudo!' }),
  q('m13', 'medium', 'personagens', 'Qual demônio da ECLIPSE tem um coração que quer mudar de lado?', ['Jinu', 'Abby', 'Baby', 'Mystery'], 'O Jinu é o líder, mas no fundo quer ser do bem.', { hint: 'É o líder dos demônios.' }),
  q('m14', 'medium', 'curiosidades', 'Quantos integrantes tem a ECLIPSE?', ['5', '4', '3', '7'], 'Jinu, Abby, Mystery, Baby e Romance: são 5.', { hint: 'É um a mais que a PRISMA.' }),
  q('m15', 'medium', 'observacao', 'De que cor é o cabelo desta idol?', ['Lilás', 'Preto', 'Laranja', 'Amarelo'], 'A Íris tem cachos lilás, cheios de cor!', { hint: 'É um roxinho claro.', ...pic('iris') }),
  q('m16', 'medium', 'observacao', 'O que este idol usa sobre os olhos?', ['Um visor', 'Uma coroa', 'Um laço', 'Um chapéu'], 'O Romance usa um visor estiloso.', { hint: 'Parece óculos futuristas.', ...pic('romance') }),
  q('m17', 'medium', 'observacao', 'Este símbolo combina com o poder Batida Trovão. Que símbolo é?', ['Raio', 'Lua', 'Coroa', 'Leque'], 'É um raio, que aparece nas tempestades com o trovão.', { hint: 'Aparece no céu em dia de chuva forte.', ...sym('bolt') }),
  q('m18', 'medium', 'observacao', 'Que símbolo mágico é este?', ['Cristal', 'Coração', 'Microfone', 'Espírito'], 'É um cristal, como o da Visão de Cristal da Mira.', { hint: 'É uma pedra brilhante.', ...sym('gem') }),
  q('m19', 'medium', 'observacao', 'Que símbolo mágico é este?', ['Máscara de demônio', 'Coroa', 'Leque', 'Nota musical'], 'É uma máscara de demônio, com chifrinhos!', { hint: 'Repare nos chifrinhos.', ...sym('mask') }),
  q('m20', 'medium', 'logica', '1, 3, 5, 7… Qual número vem depois?', ['9', '8', '10', '11'], 'Os números pulam de 2 em 2: 7 + 2 = 9.', { hint: 'Quanto aumenta de um para o outro?' }),
  q('m21', 'medium', 'logica', 'A PRISMA tem 4 idols e a ECLIPSE tem 5. Quantos são ao todo?', ['9', '8', '10', '7'], '4 + 5 = 9 personagens.', { hint: 'Some os dois grupos.' }),
  q('m22', 'medium', 'logica', 'Rumi chegou antes de Zoey. Zoey chegou antes de Mira. Quem chegou primeiro?', ['Rumi', 'Zoey', 'Mira', 'Íris'], 'Rumi chegou antes de todas!', { hint: 'Quem chegou antes da Zoey?' }),
  q('m23', 'medium', 'logica', '🎤 🎵 🎵 🎤 🎵 🎵 🎤 … Qual vem depois?', ['🎵 Nota', '🎤 Microfone', '⭐ Estrela', '🌙 Lua'], 'O padrão é: microfone, nota, nota. Depois do microfone vem nota!', { hint: 'O que vem depois de cada 🎤?' }),
  q('m24', 'medium', 'logica', 'Mira tinha 10 cristais e deu 4 para Íris. Com quantos ela ficou?', ['6', '4', '14', '5'], '10 − 4 = 6 cristais.', { hint: 'Ela deu, então diminuiu.' }),
  q('m25', 'medium', 'logica', 'Cada idol da PRISMA tem 2 sapatos. Quantos sapatos as 4 têm juntas?', ['8', '6', '4', '10'], '2 + 2 + 2 + 2 = 8 sapatos.', { hint: 'Conte de 2 em 2, quatro vezes.' }),
  q('m26', 'medium', 'gerais', 'Quantos minutos tem uma hora?', ['60', '100', '30', '24'], 'Uma hora tem 60 minutos.', { hint: 'É mais que 50.' }),
  q('m27', 'medium', 'gerais', 'Qual animal pula e carrega o filhote numa bolsa na barriga?', ['Canguru', 'Elefante', 'Pinguim', 'Girafa'], 'O canguru carrega o filhote numa bolsa!', { hint: 'Ele vive na Austrália.' }),
  q('m28', 'medium', 'gerais', 'Qual é a capital da Coreia do Sul?', ['Seul', 'Paris', 'Tóquio', 'Lima'], 'Seul é a capital da Coreia do Sul.', { hint: 'O nome tem 4 letras e começa com S.' }),
  q('m29', 'medium', 'gerais', 'Em qual planeta nós moramos?', ['Terra', 'Marte', 'Júpiter', 'Saturno'], 'Nós moramos no planeta Terra!', { hint: 'Também é o nome do chão do jardim.' }),
  q('m30', 'medium', 'curiosidades', 'Qual nota mágica a Academia K-pop ajuda a recuperar?', ['Nota da Sabedoria', 'Nota da Energia', 'Nota da Coragem', 'Nota da Memória'], 'Responder perguntas traz de volta a Nota da Sabedoria!', { hint: 'Quem sabe muitas coisas tem…' }),
  q('m31', 'medium', 'curiosidades', 'O que o Rei das Sombras quer apagar?', ['O Véu de Luz', 'As estrelas do céu', 'O arco-íris', 'A lua'], 'Ele quer apagar o Véu de Luz que protege o mundo.', { hint: 'É a barreira mágica.' }),
  q('m32', 'medium', 'curiosidades', 'Por que a ECLIPSE se disfarça de boy band?', ['Para roubar as notas mágicas', 'Para vender sorvete', 'Para aprender a nadar', 'Para plantar flores'], 'Eles querem roubar as sete notas mágicas.', { hint: 'Tem a ver com as sete notas.' }),
  q('m33', 'medium', 'gerais', '“Annyeong” quer dizer “olá” em qual língua?', ['Coreano', 'Inglês', 'Espanhol', 'Italiano'], '“Annyeong” é um jeito de dizer olá em coreano.', { hint: 'É a língua do país do K-pop.' }),
  q('m34', 'medium', 'curiosidades', 'Como a PRISMA mantém o Véu de Luz de pé?', ['Cantando', 'Dormindo', 'Correndo', 'Cozinhando'], 'A voz da PRISMA dá força ao Véu de Luz!', { hint: 'Elas são idols.' }),
]

// ───────── Difícil ─────────

const HARD: Question[] = [
  q('h01', 'hard', 'musica', 'Quantas linhas tem a pauta, onde escrevemos as notas musicais?', ['5', '4', '7', '3'], 'A pauta, ou pentagrama, tem 5 linhas.', { hint: '“Penta” quer dizer cinco.' }),
  q('h02', 'hard', 'musica', 'Qual aparelho faz “tic-tac” para marcar o tempo da música?', ['Metrônomo', 'Termômetro', 'Telescópio', 'Microscópio'], 'O metrônomo ajuda músicos a manter o ritmo certinho.', { hint: 'Os outros medem calor ou mostram coisas de longe e de perto.' }),
  q('h03', 'hard', 'musica', 'Qual nota musical vem logo antes do LÁ?', ['Sol', 'Si', 'Fá', 'Mi'], 'Dó, Ré, Mi, Fá, SOL, Lá, Si.', { hint: 'Cante a escala até chegar no Lá.' }),
  q('h04', 'hard', 'musica', 'Qual destes é um instrumento de percussão?', ['Pandeiro', 'Violino', 'Flauta', 'Trompete'], 'Instrumentos de percussão são tocados batendo, como o pandeiro.', { hint: 'Percussão é bater ou chacoalhar.' }),
  q('h05', 'hard', 'musica', 'Se a música vai ficando cada vez mais alta, o volume está…', ['Aumentando', 'Diminuindo', 'Parado', 'Dormindo'], 'Mais alto quer dizer volume aumentando.', { hint: 'O som está crescendo.' }),
  q('h06', 'hard', 'logica', '2, 4, 8, 16… Qual número vem depois?', ['32', '18', '20', '24'], 'Cada número é o dobro do anterior: 16 + 16 = 32.', { hint: 'Cada número vale duas vezes o de antes.' }),
  q('h07', 'hard', 'logica', 'Abby tem 3 caixas com 5 fones em cada uma. Quantos fones ele tem?', ['15', '8', '10', '20'], '5 + 5 + 5 = 15 fones.', { hint: 'Conte de 5 em 5, três vezes.' }),
  q('h08', 'hard', 'logica', 'Se hoje é segunda-feira, que dia será depois de amanhã?', ['Quarta-feira', 'Terça-feira', 'Quinta-feira', 'Domingo'], 'Amanhã é terça, e depois de amanhã é quarta!', { hint: 'Primeiro descubra o dia de amanhã.' }),
  q('h09', 'hard', 'logica', 'Zoey é mais alta que Íris. Íris é mais alta que Mira. Quem é a mais baixa das três?', ['Mira', 'Zoey', 'Íris', 'Rumi'], 'Zoey > Íris > Mira. Então a Mira é a mais baixa.', { hint: 'Coloque as três em fila, da maior para a menor.' }),
  q('h10', 'hard', 'logica', 'Um show começa às 3 horas e dura 2 horas. A que horas ele termina?', ['5 horas', '4 horas', '6 horas', '1 hora'], '3 + 2 = 5. O show termina às 5 horas.', { hint: 'Some as horas.' }),
  q('h11', 'hard', 'logica', 'Das 7 notas mágicas, 3 já foram salvas. Quantas faltam salvar?', ['4', '3', '5', '10'], '7 − 3 = 4 notas faltando.', { hint: 'Tire 3 de 7.' }),
  q('h12', 'hard', 'logica', '🔺 🔺 🟦 🔺 🔺 🟦 🔺 … Qual vem depois?', ['🔺 Triângulo', '🟦 Quadrado', '🟢 Círculo', '⭐ Estrela'], 'O padrão é: triângulo, triângulo, quadrado. Falta o 2º triângulo!', { hint: 'Quantos 🔺 vêm antes de cada 🟦?' }),
  q('h13', 'hard', 'logica', '20 fãs vão ao show e cada fila tem 5 fãs. Quantas filas são?', ['4', '5', '15', '25'], '5 + 5 + 5 + 5 = 20. São 4 filas.', { hint: 'Quantos grupos de 5 cabem em 20?' }),
  q('h14', 'hard', 'observacao', 'De que cor é o cabelo deste idol?', ['Verde-água', 'Vermelho', 'Roxo', 'Branco'], 'O Baby tem o cabelo verde-água, bem fofo!', { hint: 'Lembra a cor do mar do Caribe.', ...pic('baby') }),
  q('h15', 'hard', 'observacao', 'De que cor são os olhos deste idol?', ['Dourados', 'Verdes', 'Rosa', 'Vermelhos'], 'O Jinu tem olhos dourados e misteriosos.', { hint: 'É a cor do ouro.', ...pic('jinu') }),
  q('h16', 'hard', 'observacao', 'Que símbolo mágico é este?', ['Leque', 'Coroa', 'Cristal', 'Raio'], 'É um leque, que abre como um semicírculo.', { hint: 'Usamos para nos abanar no calor.', ...sym('fan') }),
  q('h17', 'hard', 'observacao', 'Que símbolo mágico é este?', ['Espírito', 'Máscara de demônio', 'Lua', 'Nota musical'], 'É um espírito, flutuando com a barra ondulada.', { hint: 'Ele não tem chifres e parece flutuar.', ...sym('spirit') }),
  q('h18', 'hard', 'personagens', 'Que palavra descreve melhor a Mira?', ['Observadora', 'Exibida', 'Travessa', 'Dramática'], 'A Mira é elegante, observadora e enigmática.', { hint: 'O poder dela é a Visão de Cristal.' }),
  q('h19', 'hard', 'personagens', 'Que palavra descreve melhor a Íris?', ['Criativa', 'Preguiçosa', 'Medrosa', 'Calada'], 'A Íris é a criatividade da PRISMA!', { hint: 'O poder dela é um pincel.' }),
  q('h20', 'hard', 'personagens', 'Qual idol da PRISMA é estratégica e protetora?', ['Rumi', 'Zoey', 'Íris', 'Mira'], 'A Rumi pensa em tudo para proteger o grupo.', { hint: 'É a líder, com o Escudo Prismático.' }),
  q('h21', 'hard', 'curiosidades', 'Qual destas NÃO é uma das sete notas mágicas?', ['Nota da Preguiça', 'Nota da Coragem', 'Nota da Memória', 'Nota da Energia'], 'Preguiça não é nota mágica! As notas são qualidades das guerreiras.', { hint: 'Uma guerreira não precisaria dela.' }),
  q('h22', 'hard', 'curiosidades', 'Quantas notas mágicas têm nome começando com a letra C?', ['3', '2', '4', '1'], 'Coragem, Concentração e Criatividade: são 3!', { hint: 'Lembre: Coragem, Concentração…' }),
  q('h23', 'hard', 'gerais', 'Quantos lados tem um hexágono?', ['6', '5', '8', '4'], 'O hexágono tem 6 lados, como um favo de mel.', { hint: 'Pense no favo das abelhas.' }),
  q('h24', 'hard', 'gerais', 'Qual é o maior oceano do mundo?', ['Pacífico', 'Atlântico', 'Índico', 'Ártico'], 'O Oceano Pacífico é o maior de todos.', { hint: 'O nome dele quer dizer “calmo”.' }),
  q('h25', 'hard', 'gerais', 'Como se chama o alfabeto coreano?', ['Hangul', 'Kanji', 'Braille', 'Morse'], 'O Hangul é o alfabeto usado na Coreia.', { hint: 'Os outros são de outros lugares ou códigos.' }),
  q('h26', 'hard', 'gerais', 'Quantas horas tem um dia inteiro?', ['24', '12', '60', '100'], 'Um dia, com a noite junto, tem 24 horas.', { hint: 'É o dobro de 12.' }),
]

// ───────── Perguntas do filme (src/games/academy/quiz-filme.json) ─────────

const FILM_LEVEL: Record<string, QuizDifficulty> = { facil: 'easy', medio: 'medium', dificil: 'hard' }

interface FilmQuestion {
  id: string
  nivel: string
  pergunta: string
  opcoes: { id: string; texto: string }[]
  respostaCorreta: string
  explicacao: string
}

function fromFilm(x: FilmQuestion): Question {
  const difficulty = FILM_LEVEL[x.nivel]
  if (!difficulty) throw new Error(`quiz-filme.json: nível desconhecido em ${x.id}`)
  return {
    id: `filme-${x.id}`,
    difficulty,
    category: 'filme',
    prompt: x.pergunta,
    options: x.opcoes.map((o) => ({ id: o.id.toLowerCase(), text: o.texto })),
    correctOptionId: x.respostaCorreta.toLowerCase(),
    explanation: x.explicacao,
  }
}

const FILM: Question[] = Object.values(filme.niveis as Record<string, FilmQuestion[]>).flat().map(fromFilm)

export const QUESTIONS: Question[] = [...EASY, ...MEDIUM, ...HARD, ...generated(), ...FILM]

export const questionsFor = (difficulty: QuizDifficulty) => QUESTIONS.filter((x) => x.difficulty === difficulty)
