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
    memory: 'Also trains your memory', 'two-players': 'Also for two on one screen', waves: 'Also about holding out wave after wave', cars: 'Also on four wheels', ball: 'Also about bouncing a ball',
  },
  zh: {
    category: '同属{name}', numbers: '同样和数字打交道', brain: '同样只靠推理求解', classic: '同样是一看就会的经典',
    'versus-computer': '同样与电脑对弈', strategy: '同样讲究提前布局', cards: '同样是纸牌玩法', sliding: '同样靠滑动方块',
    levels: '同样逐关推进', puzzle: '同样不赶时间的益智玩法', casual: '同样适合休息几分钟', reflex: '同样考验反应',
    retro: '同样来自街机年代', jumping: '同样讲究起跳时机', endless: '同样是坚持越久越好',
    memory: '同样考验记性', 'two-players': '同样可以双人同屏', waves: '同样要一波波守住', cars: '同样是开车', ball: '同样靠球的反弹',
  },
  ja: {
    category: '同じ「{name}」のゲーム', numbers: '同じく数字を使うゲーム', brain: '同じく推理だけで解けます', classic: '同じくおなじみの定番',
    'versus-computer': '同じくコンピューターと対戦', strategy: '同じく先を読む力がものを言います', cards: '同じくカードで遊びます', sliding: '同じくタイルを滑らせます',
    levels: '同じくレベル制で進みます', puzzle: '同じく急がず遊べるパズル', casual: '同じくちょっとした休憩に', reflex: '同じく反射神経の勝負',
    retro: '同じくレトロなアーケード風', jumping: '同じくジャンプのタイミングが鍵', endless: '同じくどこまで続くかを競います',
    memory: '同じく記憶力がものを言います', 'two-players': '同じく1つの画面で2人で遊べます', waves: '同じく押し寄せる波を防ぎます', cars: '同じく車を走らせます', ball: '同じくボールのはね返りが鍵',
  },
  es: {
    category: 'También en {name}', numbers: 'También se juega con números', brain: 'También se resuelve solo razonando', classic: 'Otro clásico conocido por todos',
    'versus-computer': 'Otro duelo contra la computadora', strategy: 'También premia planear con tiempo', cards: 'También se juega con cartas', sliding: 'También se deslizan fichas',
    levels: 'También avanza nivel por nivel', puzzle: 'También para pensar sin prisa', casual: 'También ideal para una pausa corta', reflex: 'También pone a prueba tus reflejos',
    retro: 'También con aire de arcade antiguo', jumping: 'También depende de saltar a tiempo', endless: 'También sigue hasta que fallas',
    memory: 'También entrena la memoria', 'two-players': 'También para dos en una pantalla', waves: 'También se resiste oleada tras oleada', cars: 'También sobre cuatro ruedas', ball: 'También depende de los rebotes',
  },
  pt: {
    category: 'Também em {name}', numbers: 'Também se joga com números', brain: 'Também se resolve só com raciocínio', classic: 'Outro clássico conhecido por todos',
    'versus-computer': 'Outro duelo contra o computador', strategy: 'Também premia quem planeja', cards: 'Também se joga com cartas', sliding: 'Também é de deslizar peças',
    levels: 'Também avança nível a nível', puzzle: 'Também para pensar sem pressa', casual: 'Também bom para uma pausa curta', reflex: 'Também testa os reflexos',
    retro: 'Também com jeito de fliperama antigo', jumping: 'Também depende de pular na hora certa', endless: 'Também segue até você errar',
    memory: 'Também treina a memória', 'two-players': 'Também para dois na mesma tela', waves: 'Também resiste onda após onda', cars: 'Também sobre quatro rodas', ball: 'Também depende dos rebotes',
  },
};

/** The rarest tag that both games carry says the most. */
export function reasonFor(game: Game, other: Game, lang: Lang, weights: Map<string, number>): string | undefined {
  const [tag] = game.tags.filter((t) => other.tags.includes(t) && shared[lang][t]).sort((a, b) => weights.get(b)! - weights.get(a)!);
  if (tag) return shared[lang][tag];
  return game.category === other.category ? fill(shared[lang].category, { name: categoryText[lang][game.category].name }) : undefined;
}
