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
    title: ['Chess, checkers and six more duels with the computer', '人机对弈：国际象棋、跳棋、五子棋等八款', 'コンピューターと対戦できるゲーム8選', 'Ocho duelos contra la máquina: ajedrez, damas y más', 'Oito duelos contra o computador: xadrez, damas e mais'],
    description: [
      'Chess, checkers, mancala, Gomoku, Reversi, Sea Battle and more, each against a computer with three levels. No waiting for an opponent.',
      '国际象棋、跳棋、播棋、五子棋、四子连珠、黑白棋、点格棋和海战棋，每款都有三档难度的电脑对手，不用等人匹配，随时开局。',
      'チェス、チェッカー、マンカラ、五目並べ、リバーシ、海戦ゲームなど。どれも3段階のコンピューターが相手で、対戦相手を待つ必要はありません。',
      'Ajedrez, damas, mancala, cinco en raya, reversi, batalla naval y más, cada uno con tres niveles de computadora. Sin esperar a nadie.',
      'Xadrez, damas, mancala, cinco em linha, reversi, batalha de navios e mais, cada um com três níveis de computador. Sem esperar ninguém.'],
    lead: [
      'Start on easy, watch how the computer answers and move up when you win twice in a row. Your streak is kept for each level.',
      '先从简单难度开始，看看电脑怎样应对，连赢两局就升一档。每个难度分别记录连胜。',
      'まず「かんたん」で相手の指し方を観察し、2連勝したら次の難易度へ。連勝は難易度ごとに記録されます。',
      'Empieza en fácil, mira cómo responde la máquina y sube de nivel cuando ganes dos seguidas. La racha se guarda por nivel.',
      'Comece no fácil, veja como o computador responde e suba de nível ao vencer duas seguidas. A sequência é guardada por nível.'],
    games: {
      chess: ['The full rules, and undo as often as you like while you learn.', '规则完整，学习时可以随意悔棋。', 'すべてのルールに対応。何手でも戻せるので練習にもなります。', 'Reglas completas, y puedes deshacer cuanto quieras mientras aprendes.', 'Regras completas, e dá para desfazer à vontade enquanto aprende.'],
      checkers: ['You must capture when you can, so offer a piece to pull the computer out of position.', '能吃必须吃，所以可以送一子把电脑引出来。', '取れるときは必ず取る決まり。駒を差し出して相手を誘い出しましょう。', 'Capturar es obligatorio: ofrece una ficha para sacar a la máquina de su sitio.', 'Capturar é obrigatório: ofereça uma peça para tirar o computador do lugar.'],
      gomoku: ['Try to create two winning lines with one stone.', '一子两用，让对手挡得住一边却挡不住另一边。', '一手で2方向にチャンスを作りましょう。', 'Crea dos amenazas con una sola piedra.', 'Crie duas ameaças com uma só pedra.'],
      'four-in-a-row': ['Look one move ahead. A drop may give your rival the square above.', '落子前先看上面一格，别帮电脑垫出获胜的位置。', '置いた石の真上を相手に使われないか確認しましょう。', 'Comprueba si tu ficha deja una victoria justo encima.', 'Veja se a peça abre uma vitória para o rival na casa de cima.'],
      reversi: ['Take a corner when you can. It can never be flipped back.', '优先抢角，角上的棋子不会被翻回去。', '一度取った角は相手に返されません。', 'Captura las esquinas. Esas fichas nunca se voltean.', 'Conquiste os cantos. Essas peças nunca viram.'],
      mancala: ['Extra turns come in chains, so count the seeds before you move.', '可以连续多走几次，动手之前先数种子。', '続けて動けるのが魅力。動かす前に種を数えましょう。', 'Los turnos extra se encadenan: cuenta las semillas antes de mover.', 'Os turnos extras se encadeiam: conte as sementes antes de jogar.'],
      'dots-and-boxes': ['Whoever has to open the first long chain usually loses.', '谁被迫打开第一条长串，谁多半会输。', '長い列を先に開けた方がたいてい負けます。', 'Quien abre la primera cadena larga suele perder.', 'Quem abre a primeira cadeia longa costuma perder.'],
      'sea-battle': ['Search the sea in a checkerboard pattern and sink six ships first.', '隔格开火搜索海面，抢先击沉六艘船。', '市松模様に撃って、先に6隻を沈めましょう。', 'Busca en el mar como en un tablero de ajedrez y hunde primero los seis barcos.', 'Procure no mar como em um tabuleiro de xadrez e afunde primeiro os seis navios.'],
    },
  },
  'save-and-resume': {
    name: ['Pause and return', '可接着玩', '続きから遊べる', 'Partidas guardadas', 'Continue depois'],
    title: ['Games that save your progress in this browser', '自动存档小游戏，随时回来接着玩', 'ブラウザに自動保存して続きから遊べるゲーム', 'Juegos que guardan tu partida en el navegador', 'Jogos que salvam seu progresso no navegador'],
    description: [
      'Keep your puzzle, cards or café in this browser between visits. See which games save a board and how to take a copy to another device.',
      '数字合并、推箱子、纸牌接龙、国际象棋、蜂巢和咖啡馆经营都能在浏览器里保存进度。下次打开同一款游戏就能接着玩，也可备份后换设备。',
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
      freecell: ['A deal can take a while. The table waits exactly as you left it.', '一副牌可能要想很久，牌局会原样等你回来。', '1回が長くなりがちなゲーム。席を外しても同じ状態で待っています。', 'Un reparto puede llevar su tiempo. La mesa te espera tal como la dejaste.', 'Uma mesa pode demorar. Ela espera exatamente como você deixou.'],
      chess: ['Play a few moves in the morning and finish in the evening.', '早上走几步，晚上接着下完。', '朝に数手、続きは夜に。', 'Haz unas jugadas por la mañana y termina por la noche.', 'Faça alguns lances de manhã e termine à noite.'],
      'honey-hive': ['The bees keep working at half speed while you are away.', '你离开时，蜜蜂会以一半的速度继续干活。', '留守の間も、ミツバチは半分の速さで働き続けます。', 'Las abejas siguen trabajando a media velocidad cuando no estás.', 'As abelhas seguem trabalhando na metade da velocidade quando você sai.'],
    },
  },
  'two-players': {
    name: ['Two players, one screen', '双人同屏', '2人で遊べるゲーム', 'Dos jugadores, una pantalla', 'Dois jogadores, uma tela'],
    title: ['Games for two players on one screen', '双人同屏小游戏：两个人一台设备就能玩', '1つの画面で2人で遊べる無料ゲーム', 'Juegos para dos en una misma pantalla', 'Jogos para dois na mesma tela'],
    description: [
      'Chess, mancala, air hockey and more for two people at one phone, tablet or computer. No accounts, no invitations, no second device.',
      '国际象棋、播棋、点格棋、井字棋和桌上冰球，两个人用一部手机、平板或一台电脑就能对战。不用注册，不用邀请，也不需要第二台设备。',
      'チェス、マンカラ、三目並べ、エアホッケーなどを、スマホ、タブレット、パソコン1台で2人で。登録も招待も、もう1台の端末も要りません。',
      'Ajedrez, mancala, tres en raya, hockey de aire y más para dos personas en un teléfono, una tableta o una computadora. Sin cuentas ni invitaciones.',
      'Xadrez, mancala, jogo da velha, hóquei de mesa e mais para duas pessoas em um celular, tablet ou computador. Sem contas nem convites.'],
    lead: [
      'Choose “Two players” in the menu at the top of the game. Lay a phone flat between you, or share a keyboard for air hockey.',
      '在游戏上方的菜单里选“双人同屏”。手机平放在两人中间就行，桌上冰球还可以共用一个键盘。',
      'ゲーム上部のメニューで「2人で対戦」を選びます。スマホなら2人の間に平らに置き、エアホッケーは1つのキーボードでも遊べます。',
      'Elige «Dos jugadores» en el menú de arriba. Pon el teléfono plano entre los dos o compartan el teclado en el hockey de aire.',
      'Escolha “Dois jogadores” no menu do alto. Deixe o celular deitado entre vocês ou dividam o teclado no hóquei de mesa.'],
    games: {
      'air-hockey': ['The loud one: both of you play at the same time, first to seven.', '最热闹的一款：两人同时上阵，先进七球获胜。', 'いちばん盛り上がる1本。2人同時に動き、7点先取です。', 'El más ruidoso: juegan los dos a la vez y gana quien llega a siete.', 'O mais barulhento: os dois jogam ao mesmo tempo, até sete gols.'],
      chess: ['The long one, with every rule checked for you.', '最耐玩的一款，规则由程序把关。', 'じっくり派に。ルールはすべてゲームが確認します。', 'El más largo, con todas las reglas vigiladas por el juego.', 'O mais longo, com todas as regras conferidas pelo jogo.'],
      mancala: ['Easy to explain, and a game takes about five minutes.', '规则好讲，一局大约五分钟。', '説明が簡単で、1局5分ほど。', 'Fácil de explicar, y una partida dura unos cinco minutos.', 'Fácil de explicar, e uma partida dura uns cinco minutos.'],
      'dots-and-boxes': ['The school notebook game, without the notebook.', '作业本上的老游戏，这次不用纸笔。', 'ノートのすみのあのゲームを、ノートなしで。', 'El juego del cuaderno, pero sin cuaderno.', 'O jogo do caderno, só que sem caderno.'],
      'tic-tac-toe': ['The quick one: a round takes less than a minute, and wins are counted.', '最快的一款：一局不到一分钟，自动记录胜局。', 'いちばん手軽。1回1分足らずで、勝ち数も数えます。', 'El más rápido: una ronda dura menos de un minuto y se cuentan las victorias.', 'O mais rápido: uma rodada leva menos de um minuto e as vitórias são contadas.'],
    },
  },
  'cards-and-tiles': {
    name: ['Cards and tiles', '纸牌和麻将', 'トランプと牌のゲーム', 'Cartas y fichas', 'Cartas e peças'],
    title: ['Free solitaire, FreeCell, Spider and mahjong', '免费纸牌接龙、蜘蛛纸牌、空当接龙和麻将消除', '無料ソリティア、フリーセル、スパイダー、麻雀パズル', 'Solitario, FreeCell, Spider y mahjong gratis', 'Paciência, FreeCell, Spider e mahjong grátis'],
    description: [
      'Six quiet games with cards and tiles: Klondike, Spider, FreeCell, mahjong, triple tiles and a memory game. Free and without sign-up.',
      '六款安静的纸牌和牌类游戏：经典接龙、蜘蛛纸牌、空当接龙、麻将消除、三张消除和翻牌记忆。免费，无需注册。',
      'カードと牌の静かなゲーム6本。クロンダイク、スパイダー、フリーセル、麻雀ソリティア、3枚合わせ、神経衰弱。無料、登録不要です。',
      'Seis juegos tranquilos de cartas y fichas: Klondike, Spider, FreeCell, mahjong, tríos de fichas y memoria. Gratis y sin registro.',
      'Seis jogos calmos de cartas e peças: Klondike, Spider, FreeCell, mahjong, trios de peças e memória. Grátis e sem cadastro.'],
    lead: [
      'New to solitaire? Begin with Klondike. If you hate losing to bad luck, choose FreeCell, where every deal can be won.',
      '刚接触纸牌接龙，就从经典接龙开始。讨厌输给运气的话，选空当接龙，每副牌都有解。',
      '初めてならクロンダイクから。運で負けるのがいやなら、どの配置も必ず解けるフリーセルをどうぞ。',
      '¿Primera vez? Empieza con Klondike. Si odias perder por mala suerte, elige FreeCell: todo reparto tiene solución.',
      'Primeira vez? Comece pelo Klondike. Se você odeia perder por azar, escolha FreeCell: toda mesa tem solução.'],
    games: {
      'klondike-solitaire': ['The classic with seven columns, drawing one card or three.', '七列的经典玩法，可选每次翻一张或三张。', '7列の定番。1枚めくりと3枚めくりを選べます。', 'El clásico de siete columnas, robando una carta o tres.', 'O clássico de sete colunas, comprando uma carta ou três.'],
      freecell: ['Everything lies open, and each deal has been solved before you get it.', '所有牌都摊开，发牌前已经验证有解。', '全部表向きで、配る前に解けることを確かめてあります。', 'Todo a la vista, y cada reparto se resuelve antes de dártelo.', 'Tudo aberto, e cada mesa é resolvida antes de chegar a você.'],
      'spider-solitaire': ['Two packs and up to four suits. Start with one suit.', '两副牌，最多四种花色，先从单花色开始。', '2組のカードで最大4種類のマーク。まずは1種類から。', 'Dos barajas y hasta cuatro palos. Empieza con uno.', 'Dois baralhos e até quatro naipes. Comece com um.'],
      'mahjong-solitaire': ['Clear the pile in pairs. Only free tiles can be taken.', '成对消除牌堆，只有没被压住的牌才能拿。', '同じ牌を2枚ずつ取ります。取れるのは空いている牌だけ。', 'Retira la pila por parejas. Solo valen las fichas libres.', 'Limpe a pilha em pares. Só valem as peças livres.'],
      'triple-tiles': ['Collect three of a kind before your seven places are full.', '七个位置放满之前，凑齐三张相同的。', '7つの場所が埋まる前に、同じ絵を3枚そろえます。', 'Junta tres iguales antes de llenar tus siete lugares.', 'Junte três iguais antes de encher os sete lugares.'],
      'memory-match': ['Turn over two cards at a time, a good one with children.', '每次翻两张，很适合和孩子一起玩。', '2枚ずつめくる定番。子どもと一緒にも遊べます。', 'Voltea dos cartas por turno. Ideal también con niños.', 'Vire duas cartas por vez. Boa também com crianças.'],
    },
  },
  sports: {
    name: ['Sports games', '体育小游戏', 'スポーツゲーム', 'Juegos de deportes', 'Jogos de esportes'],
    title: ['Free sports games: bowling, pool, darts and more', '体育小游戏：保龄球、台球、飞镖等免费在线玩', '無料スポーツゲーム：ボウリング、ビリヤード、ダーツほか', 'Juegos de deportes gratis: boliche, billar, dardos', 'Jogos de esportes grátis: boliche, sinuca, dardos'],
    description: [
      'Seven sports for a few minutes at the screen: bowling, pool, darts, archery, basketball, penalties and curling. All free, with nothing to install.',
      '七种坐在屏幕前就能玩几分钟的运动：保龄球、台球、飞镖、射箭、投篮、点球和冰壶。全部免费，无需安装。',
      '画面の前で数分楽しめる7つのスポーツ。ボウリング、ビリヤード、ダーツ、アーチェリー、バスケ、PK、カーリング。すべて無料でインストール不要です。',
      'Siete deportes para unos minutos frente a la pantalla: boliche, billar, dardos, tiro con arco, básquet, penales y curling. Gratis y sin instalar nada.',
      'Sete esportes para alguns minutos na tela: boliche, sinuca, dardos, arco e flecha, basquete, pênaltis e curling. Grátis e sem instalar nada.'],
    lead: [
      'Most of these ask for one good throw at a time. The scores follow the real sport, so what you know from the lane or the pub works here too.',
      '这些游戏大多只要求你把下一投做好。计分方式参照真实运动，在球馆里学到的经验在这里同样有用。',
      'どれも「次の1投」に集中するゲームです。得点の数え方は本物の競技に合わせているので、知っているコツがそのまま役立ちます。',
      'Casi todos piden un buen tiro a la vez. Los puntos siguen al deporte real, así que lo que ya sabes también sirve aquí.',
      'Quase todos pedem um bom lance por vez. Os pontos seguem o esporte real, então o que você já sabe também vale aqui.'],
    games: {
      bowling: ['Ten frames with real strikes and spares, and spin while the ball rolls.', '正规十局计分，球滚动时还能加旋转。', '本格的なスコア計算の10フレーム。転がる間に回転もかけられます。', 'Diez turnos con puntuación real y efecto mientras rueda la bola.', 'Dez rodadas com pontuação real e efeito enquanto a bola rola.'],
      'pool-table': ['No opponent and no clock: clear the table in as few shots as you can.', '没有对手也不计时，用最少的杆数清台。', '相手も時間制限もなし。少ないショットで全部落とします。', 'Sin rival ni reloj: limpia la mesa con pocos tiros.', 'Sem rival nem relógio: limpe a mesa com poucas tacadas.'],
      darts: ['Your hand trembles a little, just like at a real board.', '手会微微晃动，和站在真靶前一样。', '本物の的の前と同じように、手が少し揺れます。', 'La mano tiembla un poco, como frente a un tablero real.', 'A mão treme um pouco, como diante de um alvo de verdade.'],
      archery: ['Read the wind, hold your breath and let go.', '看清风向，屏住呼吸，松手放箭。', '風を読み、息を止めて、放ちます。', 'Lee el viento, aguanta la respiración y suelta.', 'Leia o vento, prenda a respiração e solte.'],
      'hoop-shots': ['Easy at first. Then the basket starts to move.', '开始很容易，之后篮筐会动起来。', '最初は簡単。やがてリングが動き始めます。', 'Fácil al principio, hasta que el aro empieza a moverse.', 'Fácil no começo, até a cesta começar a se mexer.'],
      'penalty-kick': ['You against the keeper, who learns where you like to shoot.', '和守门员一对一，他会记住你爱踢的方向。', 'キーパーとの一騎打ち。あなたの好きなコースを覚えます。', 'Tú contra el portero, que aprende hacia dónde tiras.', 'Você contra o goleiro, que aprende para onde você chuta.'],
      curling: ['The thoughtful one: guards, take-outs and sweeping against the computer.', '最讲策略的一款：防守、撞击、擦冰，对战电脑。', 'いちばん頭を使う1本。守り、はじき出し、スイープでコンピューターと対戦します。', 'El más táctico: guardias, golpes y barrido contra la computadora.', 'O mais tático: guardas, batidas e varrida contra o computador.'],
    },
  },
  'retro-arcade': {
    name: ['Retro arcade games', '复古街机小游戏', 'レトロアーケードゲーム', 'Juegos arcade retro', 'Jogos de fliperama retrô'],
    title: ['Retro arcade games in the browser, free and rebuilt', '复古街机小游戏：经典玩法，免费在线玩', 'レトロアーケードゲーム：懐かしい遊びを無料で', 'Juegos arcade retro gratis en el navegador', 'Jogos de fliperama retrô grátis no navegador'],
    description: [
      'Eight games with ideas from the arcades of the seventies and eighties, newly drawn and written. One coin less, one more try.',
      '八款源自七八十年代街机厅的玩法，画面和程序全部重新制作。不用投币，随时再来一局。',
      '70〜80年代のゲームセンター生まれの遊びを8本、絵もプログラムも新しく作りました。コインなしで何度でも。',
      'Ocho juegos con ideas de las salas de los setenta y ochenta, dibujados y programados de nuevo. Sin monedas, una partida más.',
      'Oito jogos com ideias dos fliperamas dos anos setenta e oitenta, redesenhados e reprogramados. Sem fichas, mais uma partida.'],
    lead: [
      'Three lives, a high score and rules you understand in ten seconds. That was all these games needed then, and it still is.',
      '三条命、一个最高分，规则十秒就懂。当年的街机只靠这些就让人停不下来，现在也一样。',
      'ライフ3つとハイスコア、10秒でわかるルール。当時も今も、それだけで十分です。',
      'Tres vidas, un récord y reglas que se entienden en diez segundos. Entonces bastaba con eso, y ahora también.',
      'Três vidas, um recorde e regras que se entendem em dez segundos. Naquela época bastava, e ainda basta.'],
    games: {
      'alien-rows': ['One shot in the air at a time makes every miss count.', '空中只能有一发炮弹，打空一次都心疼。', '撃てるのは一度に1発。外すと響きます。', 'Solo un disparo a la vez: cada fallo se nota.', 'Só um tiro por vez: cada erro pesa.'],
      'space-rocks': ['Drift, turn, fire. Big rocks break into smaller, faster ones.', '漂移、转向、开火，大石头会碎成更快的小石头。', '漂い、向きを変え、撃つ。大きな岩は速い小岩に割れます。', 'Flota, gira y dispara. Las rocas grandes se parten en otras más rápidas.', 'Flutue, gire e atire. Pedras grandes viram outras menores e mais rápidas.'],
      'paddle-duel': ['Two paddles, one ball and a computer that can be beaten.', '两块球拍、一个球，电脑并非不可战胜。', '2本のラケットと1つの球。コンピューターにも勝てます。', 'Dos paletas, una bola y una computadora a la que se puede ganar.', 'Duas raquetes, uma bola e um computador que dá para vencer.'],
      pinball: ['Light the lanes first, then the targets are worth five times as much.', '先点亮通道，再打目标，得分能翻五倍。', 'まずレーンを光らせると、的の点が最大5倍になります。', 'Enciende primero los carriles y las dianas valdrán hasta cinco veces más.', 'Acenda primeiro as pistas e os alvos valem até cinco vezes mais.'],
      'moon-landing': ['Gravity, fuel and nerves. Narrow pads pay four times.', '考验引力、燃料和耐心，最窄的平台得四倍分。', '引力と燃料と度胸の勝負。狭い台は4倍です。', 'Gravedad, combustible y nervios. Las plataformas angostas pagan cuádruple.', 'Gravidade, combustível e nervos. As plataformas estreitas pagam o quádruplo.'],
      'bomb-maze': ['Plan your way out before you light the fuse.', '点燃引线之前，先想好退路。', '火をつける前に逃げ道を考えましょう。', 'Piensa la salida antes de encender la mecha.', 'Pense na saída antes de acender o pavio.'],
      'light-trails': ['Shut your rival in before you run out of room yourself.', '在自己没路之前，先把对手围住。', '自分の場所がなくなる前に、相手を閉じ込めます。', 'Encierra a tu rival antes de quedarte sin espacio.', 'Cerque o rival antes de ficar sem espaço.'],
      'area-cut': ['Every wall is a bet that no ball comes by for a second.', '每筑一道墙，都是在赌球这一秒不会过来。', '壁を作るたび、球が来ないことに賭けます。', 'Cada muro es una apuesta a que ninguna bola pase por ahí.', 'Cada muro é uma aposta de que nenhuma bola vai passar.'],
    },
  },
  dice: {
    name: ['Dice games', '骰子游戏', 'サイコロゲーム', 'Juegos de dados', 'Jogos de dados'],
    title: ['Free dice games: five dice, ludo, backgammon and more', '骰子游戏：五骰计分、飞行棋、双陆棋免费在线玩', '無料サイコロゲーム：ファイブダイス、ルドー、バックギャモン', 'Juegos de dados gratis: cinco dados, ludo, backgammon', 'Jogos de dados grátis: cinco dados, ludo, gamão'],
    description: [
      'Eight games in which the dice fall and you decide what to make of it. From a quick risk against the computer to a game four and a half thousand years old.',
      '八款掷骰子的游戏，点数靠运气，怎么用由你决定。从几分钟的冒险对决，到四千五百年前的古老棋戏。',
      'サイコロを振り、出た目をどう生かすかを決める8つのゲーム。数分の度胸だめしから、4500年前のボードゲームまで。',
      'Ocho juegos en los que caen los dados y tú decides qué hacer con ellos. Desde un riesgo rápido hasta un juego de hace cuatro mil quinientos años.',
      'Oito jogos em que os dados caem e você decide o que fazer com eles. De um risco rápido a um jogo de quatro mil e quinhentos anos.'],
    lead: [
      'Nobody controls the dice, but every game here gives you a choice after the throw. That choice is what separates a lucky evening from a good player.',
      '没人能控制骰子，但这里每款游戏都让你在掷出之后再做选择。好手和运气好的区别，就在这个选择里。',
      '出る目は選べません。でも、ここのゲームはどれも、振ったあとに選ぶ場面があります。運のいい人と上手な人の差はそこに出ます。',
      'Nadie controla los dados, pero aquí siempre eliges algo después de tirar. Esa elección separa la suerte del buen juego.',
      'Ninguém controla os dados, mas aqui você sempre escolhe algo depois de rolar. Essa escolha separa a sorte do bom jogo.'],
    games: {
      'five-dice': ['Thirteen lines to fill and three rolls for each. The best one to start with.', '十三行要填，每行最多掷三次，最适合入门。', '13行を埋めるゲーム。1行につき3回まで。はじめての1本に。', 'Trece líneas y tres tiradas para cada una. El mejor para empezar.', 'Treze linhas e três rolagens para cada uma. O melhor para começar.'],
      'pig-dice': ['One die and one question: roll again or stop?', '一颗骰子，一个问题：再掷还是停手？', 'サイコロ1つ、問いも1つ。振るか、やめるか。', 'Un dado y una pregunta: ¿sigues o paras?', 'Um dado e uma pergunta: continua ou para?'],
      'ten-thousand': ['Six dice, more points and much more temptation.', '六颗骰子，分数更高，诱惑也更大。', 'サイコロ6つ。点も誘惑もぐっと大きくなります。', 'Seis dados, más puntos y mucha más tentación.', 'Seis dados, mais pontos e muito mais tentação.'],
      'shut-the-box': ['Add, choose and close nine flaps. Good for a quiet minute alone.', '做加法，选数字，关上九张牌，适合一个人静静玩。', '足し算をして9枚の札を閉じます。ひとりで静かに楽しめます。', 'Suma, elige y cierra nueve números. Ideal para jugar en calma.', 'Some, escolha e feche nove números. Ideal para jogar com calma.'],
      'snakes-and-ladders': ['The childhood board, but you choose between two dice.', '小时候的蛇梯棋，不过这次可以二选一。', '子どものころのすごろくを、2つのサイコロから選んで進みます。', 'El tablero de la infancia, pero eliges entre dos dados.', 'O tabuleiro da infância, mas você escolhe entre dois dados.'],
      ludo: ['Bring four pieces home and send the others back.', '四枚棋子回家，顺便把对方撞回去。', '4つのコマをゴールへ。相手のコマはふりだしへ。', 'Lleva cuatro fichas a casa y manda las otras de vuelta.', 'Leve quatro peões para casa e mande os outros de volta.'],
      backgammon: ['The deepest of them all. Two dice, fifteen pieces and a lifetime to learn.', '其中最耐玩的一款：两颗骰子、十五枚棋子，值得学一辈子。', 'いちばん奥が深い1本。サイコロ2つと15個の駒。', 'El más profundo de todos: dos dados, quince fichas y toda una vida para aprender.', 'O mais profundo de todos: dois dados, quinze peças e uma vida para aprender.'],
      'royal-ur': ['A race played in Mesopotamia long before chess existed.', '比国际象棋古老得多的美索不达米亚竞赛棋。', 'チェスよりはるか昔、メソポタミアで遊ばれた競走ゲームです。', 'Una carrera que se jugaba en Mesopotamia mucho antes del ajedrez.', 'Uma corrida jogada na Mesopotâmia muito antes do xadrez.'],
    },
  },
  'mental-math': {
    name: ['Mental math games', '口算和数学游戏', '計算ゲーム', 'Juegos de cálculo', 'Jogos de cálculo'],
    title: ['Free mental math games: make 24, magic square and more', '数学游戏：24 点、幻方、速算免费在线玩', '無料計算ゲーム：メイク24、魔方陣、暗算など', 'Juegos de cálculo mental gratis: 24, cuadrado mágico', 'Jogos de cálculo mental grátis: 24, quadrado mágico'],
    description: [
      'Eight games that need nothing but plus, minus, times and divide. Some race the clock, others let you think as long as you like.',
      '八款只用加减乘除的游戏。有的要和时间赛跑，有的可以慢慢想。',
      'たし算、ひき算、かけ算、わり算だけで遊べる8つのゲーム。時間と競うものも、じっくり考えるものもあります。',
      'Ocho juegos que solo piden sumar, restar, multiplicar y dividir. Unos corren contra el reloj; otros te dejan pensar sin prisa.',
      'Oito jogos que só pedem somar, subtrair, multiplicar e dividir. Uns correm contra o relógio; outros deixam você pensar sem pressa.'],
    lead: [
      'Short rounds help more than long ones. Play one of the fast games to warm up, then take your time with a square or a pyramid.',
      '短时间多练几次，比一次练很久更有用。先用快的热身，再慢慢解一道幻方或金字塔。',
      '長く続けるより、短く何度も。速いゲームで頭を温めてから、魔方陣やピラミッドにじっくり取り組みましょう。',
      'Ayudan más varias partidas cortas que una larga. Calienta con uno rápido y luego resuelve con calma un cuadrado o una pirámide.',
      'Várias partidas curtas ajudam mais que uma longa. Aqueça com um rápido e depois resolva com calma um quadrado ou uma pirâmide.'],
    games: {
      'math-sprint': ['Right or wrong? One minute to warm up.', '对还是错？用一分钟热热身。', '正しい？まちがい？1分のウォーミングアップに。', '¿Verdadero o falso? Un minuto para calentar.', 'Verdadeiro ou falso? Um minuto para aquecer.'],
      'sum-ten': ['Draw boxes around oranges that add up to ten.', '把加起来等于十的橘子框起来。', '足して10になるみかんを囲みます。', 'Encierra naranjas que sumen diez.', 'Cerque laranjas que somem dez.'],
      'make-24': ['Four numbers, four signs, one goal.', '四个数、四种运算、一个目标。', '4つの数、4つの記号、目標は1つ。', 'Cuatro números, cuatro signos y una meta.', 'Quatro números, quatro sinais e uma meta.'],
      'next-number': ['See the rule behind a row and read the explanation afterwards.', '看出数列的规律，答完还有讲解。', '数列の決まりを見つけます。解説つき。', 'Descubre la regla de la serie y lee la explicación después.', 'Descubra a regra da série e leia a explicação depois.'],
      'number-pyramid': ['Add upwards, subtract downwards, until the wall stands.', '往上加，往下减，直到整面墙完成。', '上へは足し算、下へは引き算で石垣を完成させます。', 'Suma hacia arriba y resta hacia abajo hasta completar el muro.', 'Some para cima e subtraia para baixo até completar o muro.'],
      'cross-math': ['Equations across and down that share their numbers.', '横竖算式共用数字，全部都要成立。', '縦と横の式が同じ数を分け合います。', 'Cuentas a lo ancho y a lo alto que comparten números.', 'Contas na horizontal e na vertical que dividem números.'],
      'magic-square': ['Two thousand years old and still a good puzzle for tonight.', '两千多年的老题，今晚照样值得一解。', '2000年以上前からある、今夜も楽しめるパズル。', 'Tiene más de dos mil años y sigue siendo un buen reto.', 'Tem mais de dois mil anos e continua um bom desafio.'],
      'cage-math': ['The step up: cages with a sum, a product or a difference.', '想更难一点：每个笼子给出和、积或差。', 'もう一歩上へ。囲みの和、積、差から考えます。', 'Un paso más: jaulas con una suma, un producto o una resta.', 'Um passo além: gaiolas com soma, produto ou diferença.'],
    },
  },
  'memory-and-attention': {
    name: ['Memory and attention games', '记忆力和专注力游戏', '記憶力と集中力のゲーム', 'Juegos de memoria y atención', 'Jogos de memória e atenção'],
    title: ['Free memory and attention games, playable at once', '记忆力和专注力小游戏，免费在线玩', '記憶力と集中力の無料ゲーム、すぐに遊べます', 'Juegos de memoria y atención gratis, sin descargas', 'Jogos de memória e atenção grátis, sem baixar nada'],
    description: [
      'Nine short games that test how much you can hold in mind and how quickly you notice things. Each round takes a few minutes at most.',
      '九款短小的游戏，看看你能记住多少，又多快能发现不同。每局最多几分钟。',
      'どれだけ覚えられるか、どれだけ速く気づけるか。1回数分までの短いゲームを9つ集めました。',
      'Nueve juegos cortos que miden cuánto retienes y qué tan rápido notas las cosas. Cada partida dura pocos minutos.',
      'Nove jogos curtos que medem quanto você guarda e com que rapidez nota as coisas. Cada partida dura poucos minutos.'],
    lead: [
      'You get better at what you practise here. Whether it helps elsewhere is an open question, so choose the one you enjoy.',
      '玩得越多，这些游戏本身会越来越拿手。对别的事有没有帮助还没有定论，挑你喜欢的玩就好。',
      '遊ぶほど、そのゲームは上手になります。ほかのことに役立つかどうかはまだはっきりしていないので、好きなものを選びましょう。',
      'Mejoras en lo que practicas aquí. Si ayuda en otras cosas sigue en discusión, así que elige el que más te guste.',
      'Você melhora naquilo que pratica aqui. Se ajuda em outras coisas ainda se discute, então escolha o que mais lhe agrada.'],
    games: {
      'memory-match': ['The classic with pairs of cards, fine for children too.', '经典的翻牌配对，孩子也能玩。', 'おなじみの神経衰弱。お子さんにも。', 'El clásico de las parejas, también para niños.', 'O clássico dos pares, bom também para crianças.'],
      'tile-memory': ['A pattern shines for two seconds. Where was it?', '图形亮两秒，刚才在哪里？', '2秒だけ光る模様。どこだったでしょう。', 'Una figura brilla dos segundos. ¿Dónde estaba?', 'Uma figura brilha dois segundos. Onde estava?'],
      'number-memory': ['Can you hold seven digits? Eight? Nine?', '能记住七位吗？八位？九位？', '7けた覚えられますか？8けた、9けたは？', '¿Retienes siete cifras? ¿Ocho? ¿Nueve?', 'Você guarda sete algarismos? Oito? Nove?'],
      'echo-lights': ['Lights and tones in a row that gets longer and longer.', '灯光和音符的顺序越来越长。', '光と音の順番がどんどん長くなります。', 'Luces y tonos en una fila cada vez más larga.', 'Luzes e sons em uma fila cada vez mais longa.'],
      'steps-back': ['The hardest one: compare each place with an earlier one.', '最难的一款：每次都和几步之前的位置比较。', 'いちばん難しい1本。何歩か前の場所とくらべます。', 'El más difícil: compara cada lugar con uno anterior.', 'O mais difícil: compare cada lugar com um anterior.'],
      'number-hunt': ['Tap the numbers in order and learn to look wide.', '按顺序点数字，学会放宽视野。', '数字を順にタップして、広く見る練習を。', 'Toca los números en orden y aprende a mirar amplio.', 'Toque nos números em ordem e aprenda a ver mais amplo.'],
      'color-words': ['The word says red, the letters are blue. Stay calm.', '写着红色，字却是蓝的，别被骗了。', '「あか」と青い文字。落ち着いて。', 'Dice rojo, pero las letras son azules. Calma.', 'Está escrito vermelho, mas as letras são azuis. Calma.'],
      'odd-one-out': ['One tile in a slightly different shade.', '有一块颜色稍微不一样。', '1枚だけ、ほんの少しちがう明るさ。', 'Una casilla de un tono apenas distinto.', 'Uma peça de um tom quase igual.'],
      'quick-count': ['How many ladybugs sat on the leaf just now?', '刚才叶子上有几只瓢虫？', '今、葉の上に何匹いましたか？', '¿Cuántas mariquitas había en la hoja?', 'Quantas joaninhas havia na folha?'],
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
