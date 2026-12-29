import type { Game } from '@gp/games/schema';
import type { Lang } from './config.ts';
import { categoryText, fill } from './ui.ts';

/** Says in a few words what two games have in common. Tags without a line here fall back to the category. */
const shared: Record<Lang, Record<string, string> & { category: string }> = {
  en: {
    category: 'Also in {name}', numbers: 'Also played with numbers', brain: 'Also solved by reasoning alone', classic: 'Another classic you know at once',
    'versus-computer': 'Another duel with the computer', strategy: 'Also rewards planning ahead', cards: 'Also played with cards', sliding: 'Also about sliding tiles',
    levels: 'Also goes level by level', puzzle: 'Also a puzzle without time pressure', casual: 'Also good for a short break', reflex: 'Also a test of reactions',
    retro: 'Also from the arcade era', jumping: 'Also about well-timed jumps', endless: 'Also goes on until you slip',
    memory: 'Also trains your memory', 'two-players': 'Also for two on one screen', waves: 'Also about holding out wave after wave', cars: 'Also on four wheels',
    sports: 'Also a sport for the screen', aiming: 'Also about taking good aim', physics: 'Also plays with weight and swing', timing: 'Also about the right moment', 'one-button': 'Also played with a single button', space: 'Also set in space', fruit: 'Also full of fruit', maze: 'Also set in a maze', merging: 'Also about joining equal pieces', lines: 'Also about drawing lines', quick: 'Also over in a minute or two',
    dice: 'Also played with dice', luck: 'Also luck with a decision', words: 'Also played with words', vocabulary: 'Also a hunt for the right word', math: 'Also a bit of mental math', attention: 'Also a test of attention',
  },
  zh: {
    category: '同属{name}', numbers: '同样和数字打交道', brain: '同样只靠推理求解', classic: '同样是一看就会的经典',
    'versus-computer': '同样与电脑对弈', strategy: '同样讲究提前布局', cards: '同样是纸牌玩法', sliding: '同样靠滑动方块',
    levels: '同样逐关推进', puzzle: '同样不赶时间的益智玩法', casual: '同样适合休息几分钟', reflex: '同样考验反应',
    retro: '同样来自街机年代', jumping: '同样讲究起跳时机', endless: '同样是坚持越久越好',
    memory: '同样考验记性', 'two-players': '同样可以双人同屏', waves: '同样要一波波守住', cars: '同样是开车',
    sports: '同样是体育项目', aiming: '同样考验瞄准', physics: '同样讲究重量和惯性', timing: '同样要抓准时机', 'one-button': '同样只用一个按键', space: '同样发生在太空', fruit: '同样有很多水果', maze: '同样要走迷宫', merging: '同样是两两合成', lines: '同样靠画线求解', quick: '同样一两分钟一局',
    dice: '同样要掷骰子', luck: '同样三分运气七分选择', words: '同样和文字打交道', vocabulary: '同样是猜词拼词', math: '同样要心算', attention: '同样考验专注力',
  },
  ja: {
    category: '同じ「{name}」のゲーム', numbers: '同じく数字を使うゲーム', brain: '同じく推理だけで解けます', classic: '同じくおなじみの定番',
    'versus-computer': '同じくコンピューターと対戦', strategy: '同じく先を読む力がものを言います', cards: '同じくカードで遊びます', sliding: '同じくタイルを滑らせます',
    levels: '同じくレベル制で進みます', puzzle: '同じく急がず遊べるパズル', casual: '同じくちょっとした休憩に', reflex: '同じく反射神経の勝負',
    retro: '同じくレトロなアーケード風', jumping: '同じくジャンプのタイミングが鍵', endless: '同じくどこまで続くかを競います',
    memory: '同じく記憶力がものを言います', 'two-players': '同じく1つの画面で2人で遊べます', waves: '同じく押し寄せる波を防ぎます', cars: '同じく車を走らせます',
    sports: '同じくスポーツのゲーム', aiming: '同じくねらいが大切', physics: '同じく重さと勢いを使います', timing: '同じくタイミングが勝負', 'one-button': '同じくボタン1つで遊べます', space: '同じく宇宙が舞台', fruit: '同じく果物がたくさん', maze: '同じく迷路が舞台', merging: '同じく同じものを合わせます', lines: '同じく線を引いて解きます', quick: '同じく1、2分で終わります',
    dice: '同じくサイコロを使います', luck: '同じく運と判断の両方が大切', words: '同じくことばで遊びます', vocabulary: '同じくことばを当てます', math: '同じく計算で遊びます', attention: '同じく集中力がものを言います',
  },
  es: {
    category: 'También en {name}', numbers: 'También se juega con números', brain: 'También se resuelve solo razonando', classic: 'Otro clásico conocido por todos',
    'versus-computer': 'Otro duelo contra la computadora', strategy: 'También premia planear con tiempo', cards: 'También se juega con cartas', sliding: 'También se deslizan fichas',
    levels: 'También avanza nivel por nivel', puzzle: 'También para pensar sin prisa', casual: 'También ideal para una pausa corta', reflex: 'También pone a prueba tus reflejos',
    retro: 'También con aire de arcade antiguo', jumping: 'También depende de saltar a tiempo', endless: 'También sigue hasta que fallas',
    memory: 'También entrena la memoria', 'two-players': 'También para dos en una pantalla', waves: 'También se resiste oleada tras oleada', cars: 'También sobre cuatro ruedas',
    sports: 'También es un deporte', aiming: 'También pide buena puntería', physics: 'También juega con peso e impulso', timing: 'También depende del momento justo', 'one-button': 'También se juega con un botón', space: 'También ocurre en el espacio', fruit: 'También lleno de frutas', maze: 'También ocurre en un laberinto', merging: 'También se unen piezas iguales', lines: 'También se trazan líneas', quick: 'También dura uno o dos minutos',
    dice: 'También se juega con dados', luck: 'También mezcla suerte y decisión', words: 'También se juega con palabras', vocabulary: 'También busca la palabra justa', math: 'También pide un poco de cálculo', attention: 'También pone a prueba la atención',
  },
  pt: {
    category: 'Também em {name}', numbers: 'Também se joga com números', brain: 'Também se resolve só com raciocínio', classic: 'Outro clássico conhecido por todos',
    'versus-computer': 'Outro duelo contra o computador', strategy: 'Também premia quem planeja', cards: 'Também se joga com cartas', sliding: 'Também é de deslizar peças',
    levels: 'Também avança nível a nível', puzzle: 'Também para pensar sem pressa', casual: 'Também bom para uma pausa curta', reflex: 'Também testa os reflexos',
    retro: 'Também com jeito de fliperama antigo', jumping: 'Também depende de pular na hora certa', endless: 'Também segue até você errar',
    memory: 'Também treina a memória', 'two-players': 'Também para dois na mesma tela', waves: 'Também resiste onda após onda', cars: 'Também sobre quatro rodas',
    sports: 'Também é um esporte', aiming: 'Também pede boa mira', physics: 'Também brinca com peso e impulso', timing: 'Também depende da hora certa', 'one-button': 'Também se joga com um botão', space: 'Também se passa no espaço', fruit: 'Também cheio de frutas', maze: 'Também se passa em um labirinto', merging: 'Também junta peças iguais', lines: 'Também se traçam linhas', quick: 'Também dura um ou dois minutos',
    dice: 'Também se joga com dados', luck: 'Também mistura sorte e decisão', words: 'Também se joga com palavras', vocabulary: 'Também busca a palavra certa', math: 'Também pede um pouco de cálculo', attention: 'Também testa a atenção',
  },
};

/** The rarest tag that both games carry says the most. */
export function reasonFor(game: Game, other: Game, lang: Lang, weights: Map<string, number>): string | undefined {
  const [tag] = game.tags.filter((t) => other.tags.includes(t) && shared[lang][t]).sort((a, b) => weights.get(b)! - weights.get(a)!);
  if (tag) return shared[lang][tag];
  return game.category === other.category ? fill(shared[lang].category, { name: categoryText[lang][game.category].name }) : undefined;
}
