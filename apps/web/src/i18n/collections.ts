import type { Lang } from './config.ts';

/** Hand-made selections across categories. Texts are in the order en, zh, ja, es, pt. */
type Five = [string, string, string, string, string];
interface Entry { name: Five; title: Five; description: Five; lead: Five; games: Record<string, Five> }

const collections = {
  'five-minutes': {
    name: ['Five-minute games', '五分钟小游戏', '5分で遊べるゲーム', 'Juegos de cinco minutos', 'Jogos de cinco minutos'],
    title: ['Five-minute games for a short break', '五分钟小游戏：休息时来一局', '休憩に遊べる5分ゲーム', 'Juegos de cinco minutos para una pausa', 'Jogos de cinco minutos para uma pausa'],
    description: [
      'Six games for a short break: a run starts at once, ends within minutes and leaves nothing half done.',
      '六款适合短暂休息的小游戏：点开就玩，几分钟一局，不会留下没做完的进度。',
      '短い休憩に向いた6本。すぐ始まり、数分で終わり、途中のまま残るものがありません。',
      'Seis juegos para una pausa corta: empiezan al instante, duran minutos y no dejan nada a medias.',
      'Seis jogos para uma pausa curta: começam na hora, duram minutos e não deixam nada pela metade.'],
    lead: [
      'These runs end by themselves, usually sooner than you would like. Good for the time a kettle needs.',
      '这些游戏的一局会自己结束，往往比你希望的更早，正好够等水烧开。',
      'どれも自然に1回が終わります。お湯が沸くのを待つ間にちょうどよい長さです。',
      'Estas partidas terminan solas, casi siempre antes de lo que querrías. Duran lo que tarda en hervir el agua.',
      'Estas partidas terminam sozinhas, quase sempre antes do que você gostaria. Duram o tempo de ferver a água.'],
    games: {
      snake: ['Relaxed at first, twice as fast by the fortieth fruit.', '开头很悠闲，吃到第四十个果子时速度已翻倍。', '始めはゆったり、40個目の実を食べる頃には2倍の速さです。', 'Empieza tranquilo y va al doble de velocidad con la fruta cuarenta.', 'Começa tranquilo e chega ao dobro da velocidade na quadragésima fruta.'],
      'canyon-runner': ['One mistake ends the run, so another try is only seconds away.', '失误一次就结束，几秒后又能重来。', '1回のミスで終わるので、すぐに次の挑戦ができます。', 'Un error termina la carrera, y la revancha llega en segundos.', 'Um erro encerra a corrida, e a revanche vem em segundos.'],
      'sky-stack': ['One button and one question: now, or a moment later?', '只有一个按键，也只有一个问题：现在放，还是再等一下？', 'ボタンは1つ。今落とすか、もう少し待つか、それだけです。', 'Un botón y una pregunta: ¿ahora o un instante después?', 'Um botão e uma pergunta: agora ou um instante depois?'],
      'star-patrol': ['The ship fires by itself, so you can start without reading anything.', '飞船会自动开火，不用看说明就能上手。', '弾は自動で出るので、説明を読まなくても始められます。', 'La nave dispara sola: puedes empezar sin leer nada.', 'A nave atira sozinha: dá para começar sem ler nada.'],
      'highway-dash': ['Three lives, rising speed and a clear finish.', '三次机会，越开越快，结束得干脆利落。', 'ライフは3つ。速度が上がり続け、終わりもはっきりしています。', 'Tres vidas, velocidad creciente y un final claro.', 'Três vidas, velocidade crescente e um final claro.'],
      'four-in-a-row': ['A full round against the computer has 42 discs at most.', '和电脑下一局，最多也只有 42 枚棋子。', 'コンピューターとの1局は、最長でも42枚で終わります。', 'Una partida contra la computadora tiene 42 fichas como máximo.', 'Uma partida contra o computador tem no máximo 42 fichas.'],
    },
  },
  relaxing: {
    name: ['Relaxing games', '休闲解压小游戏', 'のんびり遊べるゲーム', 'Juegos relajantes', 'Jogos relaxantes'],
    title: ['Relaxing games without a clock', '休闲解压小游戏：不计时，慢慢玩', '時間制限のないのんびりゲーム', 'Juegos relajantes sin reloj', 'Jogos relaxantes sem relógio'],
    description: [
      'Six calm games without a timer. Think as long as you like, put the phone down and carry on later.',
      '六款不计时的安静小游戏。想多久都行，放下手机，回头再继续。',
      '時間に追われない静かな6本。好きなだけ考えて、途中で置いて、また続けられます。',
      'Seis juegos tranquilos sin cronómetro. Piensa cuanto quieras, deja el teléfono y sigue después.',
      'Seis jogos calmos sem cronômetro. Pense o quanto quiser, largue o celular e continue depois.'],
    lead: [
      'Nothing falls, chases you or counts down here. The board waits until you move.',
      '这里没有东西掉落、追赶或倒计时，盘面会一直等你走下一步。',
      '落ちてくるものも、追ってくるものも、カウントダウンもありません。盤面はあなたの一手を待ちます。',
      'Aquí nada cae, nada te persigue y nada cuenta hacia atrás. El tablero espera tu jugada.',
      'Aqui nada cai, nada persegue você e nada faz contagem regressiva. O tabuleiro espera a sua jogada.'],
    games: {
      'color-pour': ['Undo is unlimited, so a wrong pour costs nothing.', '可以无限撤销，倒错了也没有代价。', '何度でも元に戻せるので、注ぎ間違えても損はありません。', 'Puedes deshacer sin límite: un error no cuesta nada.', 'Dá para desfazer sem limite: um erro não custa nada.'],
      'block-fit': ['Fill rows at your own speed. The run is saved after every piece.', '按自己的节奏填满行列，每放一块都会保存进度。', '自分のペースで列を埋めます。1つ置くたびに保存されます。', 'Llena filas a tu ritmo. La partida se guarda tras cada pieza.', 'Complete fileiras no seu ritmo. A partida é salva a cada peça.'],
      'triple-tiles': ['A pile that slowly gets smaller. Every level can be cleared.', '看着牌堆慢慢变小，每一关都能清空。', '山が少しずつ減っていきます。どのレベルも必ず片づけられます。', 'Una pila que se reduce poco a poco. Todos los niveles tienen solución.', 'Uma pilha que diminui aos poucos. Todos os níveis têm solução.'],
      'memory-match': ['Counts your moves, never your seconds.', '只记步数，从不计秒。', '数えるのは手数だけで、秒数は数えません。', 'Cuenta tus movimientos, nunca tus segundos.', 'Conta os seus movimentos, nunca os segundos.'],
      'fifteen-puzzle': ['Your hands learn the pattern, and the rest is quiet sliding.', '手法熟了以后，剩下的就是安静地滑动。', '手が手順を覚えたら、あとは静かに滑らせるだけです。', 'Las manos aprenden el patrón y el resto es deslizar en calma.', 'As mãos aprendem o padrão, e o resto é deslizar com calma.'],
      'gem-match': ['Bright and simple, with 24 moves a level and no countdown.', '明亮简单，每关 24 步，没有倒计时。', '明るくて簡単。1レベル24手で、カウントダウンはありません。', 'Vistoso y simple: 24 jugadas por nivel y ninguna cuenta atrás.', 'Colorido e simples: 24 jogadas por nível e nenhuma contagem.'],
    },
  },
  'brain-training': {
    name: ['Brain games', '烧脑益智游戏', '頭を使うゲーム', 'Juegos mentales', 'Jogos de raciocínio'],
    title: ['Brain games: six logic puzzles without luck', '烧脑益智游戏：六款推理与规划', '頭を使うゲーム：考えて解く6本', 'Juegos mentales: seis retos de lógica', 'Jogos de raciocínio: seis desafios de lógica'],
    description: [
      'Six games that reward thinking ahead, from number logic to a duel with the computer. Sorted from gentle to demanding.',
      '六款考验提前思考的游戏，从数字推理到与电脑对弈，按由易到难排列。',
      '先を読む力がものを言う6本。数字の推理からコンピューターとの対局まで、やさしい順に並べました。',
      'Seis juegos que premian pensar por adelantado, de la lógica numérica al duelo con la computadora. De fácil a exigente.',
      'Seis jogos que premiam quem pensa à frente, da lógica numérica ao duelo com o computador. Do leve ao exigente.'],
    lead: [
      'Start at the top if you are new to puzzles. We make no promises about your memory or your IQ, only about the fun of working something out.',
      '刚接触益智游戏的话，从第一款开始。我们不承诺提升记忆力或智商，只保证想通的那一刻很有意思。',
      'パズルが初めてなら上から順にどうぞ。記憶力やIQが上がるとは約束しませんが、解けた瞬間の楽しさは保証します。',
      'Si empiezas con los rompecabezas, ve de arriba abajo. No prometemos más memoria ni más inteligencia, solo el gusto de resolver algo.',
      'Se você está começando, siga de cima para baixo. Não prometemos mais memória nem mais QI, só o prazer de resolver algo.'],
    games: {
      sudoku: ['The best place to learn elimination, with three worked examples on its page.', '学习排除法的最佳起点，页面附三个讲解实例。', '消去法を学ぶのに最適。ページに3つの解説例があります。', 'El mejor lugar para aprender a descartar, con tres ejemplos resueltos.', 'O melhor lugar para aprender a eliminar, com três exemplos resolvidos.'],
      'picture-logic': ['Two sets of clues that check each other, and never a guess.', '行列提示互相印证，完全不用猜。', '縦と横のヒントが互いを裏づけます。勘は要りません。', 'Dos grupos de pistas que se confirman entre sí, sin adivinar nunca.', 'Dois grupos de dicas que se confirmam entre si, sem nunca adivinhar.'],
      minesweeper: ['Short chains of reasoning, one number after another.', '一个数字接一个数字，推理环环相扣。', '数字を1つずつたどる、短い推理の積み重ねです。', 'Cadenas cortas de razonamiento, número tras número.', 'Cadeias curtas de raciocínio, número após número.'],
      reversi: ['Teaches you that having fewer discs can be the better position.', '让你明白，子少有时反而更有利。', '石が少ないほうが有利なこともある、と教えてくれます。', 'Enseña que tener menos fichas puede ser la mejor posición.', 'Ensina que ter menos peças pode ser a melhor posição.'],
      'crate-keeper': ['Twenty-four yards in which each push has to be thought through to the end.', '二十四个仓库，每推一步都要想到底。', '24の倉庫。1回押すごとに最後まで見通す必要があります。', 'Veinticuatro almacenes donde cada empujón se piensa hasta el final.', 'Vinte e quatro pátios em que cada empurrão se pensa até o fim.'],
      gomoku: ['On hard, the computer reads four moves ahead. Can you see five?', '困难难度下电脑会算四步，你能看到第五步吗？', '「むずかしい」の相手は4手先を読みます。5手目まで見えますか。', 'En difícil, la computadora ve cuatro jugadas. ¿Ves tú la quinta?', 'No difícil, o computador vê quatro jogadas. Você enxerga a quinta?'],
    },
  },
  'one-thumb': {
    name: ['One-thumb phone games', '单手手机小游戏', '片手で遊べるゲーム', 'Juegos para una mano', 'Jogos para uma mão'],
    title: ['One-thumb games for your phone', '单手就能玩的手机小游戏', 'スマホで片手で遊べるゲーム', 'Juegos de móvil para una sola mano', 'Jogos de celular para uma mão só'],
    description: [
      'Six games for a phone held in one hand: tap or swipe with your thumb, no small buttons in the way.',
      '六款单手握着手机就能玩的游戏：拇指点按或滑动即可，没有碍事的小按钮。',
      'スマホを片手で持ったまま遊べる6本。親指のタップかスワイプだけで、小さなボタンに悩みません。',
      'Seis juegos para el teléfono en una mano: toca o desliza con el pulgar, sin botones diminutos.',
      'Seis jogos para o celular em uma mão: toque ou deslize com o polegar, sem botões minúsculos.'],
    lead: [
      'All of them fit an upright screen and work without an app. Add the site to your home screen to open it faster.',
      '全部适配竖屏，无需安装应用。把网站添加到主屏幕，打开更快。',
      'すべて縦画面で遊べ、アプリは不要です。ホーム画面に追加するとすぐに開けます。',
      'Todos caben en la pantalla vertical y no necesitan aplicación. Añade el sitio a la pantalla de inicio para abrirlo antes.',
      'Todos cabem na tela em pé e dispensam aplicativo. Adicione o site à tela inicial para abrir mais rápido.'],
    games: {
      'number-merge-2048': ['Swipe anywhere on the board. Your tiles wait for you if a call comes in.', '在棋盘任意位置滑动，来电话也不怕，方块会等你回来。', '盤のどこでスワイプしてもOK。電話が来ても盤面は残ります。', 'Desliza en cualquier parte. Si entra una llamada, el tablero te espera.', 'Deslize em qualquer parte. Se o telefone tocar, o tabuleiro espera.'],
      'river-road': ['A tap is one hop ahead, a swipe a step to the side.', '点一下向前跳，滑一下往旁边走。', 'タップで1歩前へ、スワイプで横へ動きます。', 'Un toque es un salto adelante; deslizar, un paso al lado.', 'Um toque é um pulo à frente; deslizar, um passo ao lado.'],
      'bubble-pop': ['Drag to aim, let go to shoot. The dotted line shows where it lands.', '拖动瞄准，松手发射，虚点会标出落点。', 'ドラッグで狙い、離すと発射。点線が着地点を示します。', 'Arrastra para apuntar y suelta para disparar. Los puntos marcan el destino.', 'Arraste para mirar e solte para atirar. Os pontos mostram o destino.'],
      'brick-breaker': ['The paddle follows your thumb, even from the bottom edge.', '挡板跟着拇指走，按在屏幕底边也行。', 'パドルは親指についてきます。画面の下端に触れていても大丈夫です。', 'La pala sigue a tu pulgar, incluso desde el borde inferior.', 'A raquete segue o seu polegar, mesmo na borda de baixo.'],
      'klondike-solitaire': ['One tap sends a card to its best place, so there is little to drag.', '点一下，牌就去到最合适的位置，几乎不用拖。', 'タップだけでカードが最適な場所へ移るので、ほとんどドラッグ不要です。', 'Un toque lleva la carta a su mejor lugar; casi no hay que arrastrar.', 'Um toque leva a carta ao melhor lugar; quase não é preciso arrastar.'],
      'crystal-defense': ['Build with a tap and call the next wave when your thumb is ready.', '点按即可建塔，准备好了再叫下一波。', 'タップで塔を建て、準備ができたら次のウェーブを呼びます。', 'Construye con un toque y llama a la siguiente oleada cuando quieras.', 'Construa com um toque e chame a próxima onda quando quiser.'],
    },
  },
  'vs-computer': {
    name: ['Play the computer', '人机对弈', 'コンピューター対戦', 'Juega contra la máquina', 'Contra o computador'],
    title: ['Three board games against the computer', '人机对弈，在线下五子棋、四子连珠和黑白棋', 'コンピューターと対戦できるボードゲーム3選', 'Tres juegos de tablero contra la máquina', 'Três jogos de tabuleiro contra o computador'],
    description: [
      'Choose Gomoku, Four in a Row or Reversi. Compare how each computer opponent plays and try a harder level when you are ready.',
      '不用等人匹配。选择五子棋、四子连珠或黑白棋，先熟悉电脑的走法，再挑战更高难度，争取刷新自己的连胜纪录。',
      '五目並べ、四目並べ、リバーシから選んで、すぐにコンピューターと対局。相手の打ち方に慣れたら難易度を上げて連勝に挑みましょう。',
      'Elige entre cinco en raya, cuatro en raya y reversi. Aprende cómo juega la máquina y sube de nivel para intentar una nueva racha.',
      'Escolha entre cinco em linha, quatro em linha e reversi. Observe as jogadas do computador e aumente a dificuldade para testar sua estratégia.'],
    lead: [
      'In the first two games you win by connecting pieces. In Reversi, the winner has more pieces when neither side can move.',
      '想练攻防，试试前两款连线游戏。想练布局，选黑白棋，双方都不能落子时再比棋子数量。',
      '石を並べるなら最初の2本。最後の石の数で勝負したいならリバーシがおすすめです。',
      'En los dos primeros gana quien forma una línea. En reversi importa quién tiene más fichas cuando ya nadie puede mover.',
      'Nos dois primeiros, vença formando uma linha. No reversi, ganha quem tiver mais peças quando ninguém puder jogar.'],
    games: {
      gomoku: ['Try to create two winning lines with one stone.', '一子两用，让对手挡得住一边却挡不住另一边。', '一手で2方向にチャンスを作りましょう。', 'Crea dos amenazas con una sola piedra.', 'Crie duas ameaças com uma só pedra.'],
      'four-in-a-row': ['Look one move ahead. A drop may give your rival the square above.', '落子前先看上面一格，别帮电脑垫出获胜的位置。', '置いた石の真上を相手に使われないか確認しましょう。', 'Comprueba si tu ficha deja una victoria justo encima.', 'Veja se a peça abre uma vitória para o rival na casa de cima.'],
      reversi: ['Take a corner when you can. It can never be flipped back.', '优先抢角，角上的棋子不会被翻回去。', '一度取った角は相手に返されません。', 'Captura las esquinas. Esas fichas nunca se voltean.', 'Conquiste os cantos. Essas peças nunca viram.'],
    },
  },
  'save-and-resume': {
    name: ['Pause and return', '可接着玩', '続きから遊べる', 'Partidas guardadas', 'Continue depois'],
    title: ['Games that save your progress in this browser', '自动存档小游戏，随时回来接着玩', 'ブラウザに自動保存して続きから遊べるゲーム', 'Juegos que guardan tu partida en el navegador', 'Jogos que salvam seu progresso no navegador'],
    description: [
      'Keep your puzzle, cards or café in this browser between visits. See which games save a board and how to take a copy to another device.',
      '数字合并、推箱子、纸牌接龙和咖啡馆经营都能在浏览器里保存进度。下次打开同一款游戏就能接着玩，也可备份后换设备。',
      'パズルやトランプ、カフェ経営の進み具合を同じブラウザに保存。別の端末に移るときはマイゲームからバックアップできます。',
      'Guarda tus puzles, cartas y cafetería en este navegador. Si cambias de dispositivo, guarda primero una copia en Mis juegos.',
      'Guarde seus quebra-cabeças, cartas e café neste navegador. Antes de trocar de aparelho, salve uma cópia em Meus jogos.'],
    lead: [
      'Return in the same browser on this device. Before clearing browser data or switching devices, save a copy in My games.',
      '用同一设备和浏览器回来就能继续。清理浏览器数据或更换设备之前，先到“我的游戏”备份。',
      '同じ端末の同じブラウザで再開できます。データを消す前や機種変更の前にマイゲームで記録を保存してください。',
      'Vuelve con el mismo navegador y dispositivo. Antes de borrar datos o cambiar de dispositivo, guarda una copia en Mis juegos.',
      'Volte usando o mesmo navegador e aparelho. Antes de apagar os dados ou trocar de aparelho, salve uma cópia em Meus jogos.'],
    games: {
      'number-merge-2048': ['Every slide saves the new board.', '每次滑动后都会保存新的盘面。', 'スライドするたびに盤面を保存します。', 'Cada movimiento guarda el tablero.', 'O tabuleiro é salvo a cada jogada.'],
      'crate-keeper': ['Return to the same warehouse and box positions.', '回来时箱子还在你上次推到的位置。', '前回の倉庫と箱の位置から再開できます。', 'Retoma el almacén con las cajas donde las dejaste.', 'Retome o armazém com as caixas onde as deixou.'],
      'klondike-solitaire': ['Keep the deal even when you close the tab.', '关掉标签页后，回来还能继续整理同一副牌。', 'タブを閉じても同じカード配置で再開できます。', 'Conserva el reparto aunque cierres la pestaña.', 'As cartas continuam na mesa mesmo se fechar a aba.'],
      'corner-cafe': ['Plan one business day at a time over a two-week run.', '十四天的经营挑战，可以每天只做一天的计划。', '14日間の経営を1日ずつ進められます。', 'Organiza las dos semanas de negocio día a día.', 'Planeje as duas semanas de negócios um dia de cada vez.'],
    },
  },
} satisfies Record<string, Entry>;

export type CollectionId = keyof typeof collections;
export const collectionIds = Object.keys(collections) as CollectionId[];

const ORDER: Lang[] = ['en', 'zh', 'ja', 'es', 'pt'];
export function collection(id: CollectionId, lang: Lang) {
  const entry: Entry = collections[id];
  const at = ORDER.indexOf(lang);
  return {
    id,
    name: entry.name[at], title: entry.title[at], description: entry.description[at], lead: entry.lead[at],
    games: Object.entries(entry.games).map(([slug, reason]) => ({ slug, reason: reason[at] })),
  };
}
export const collectionsWith = (slug: string): CollectionId[] => collectionIds.filter((id) => slug in collections[id].games);
