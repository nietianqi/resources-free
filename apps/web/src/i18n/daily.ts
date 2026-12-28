import type { Lang } from './config.ts';

/** Text of the page for the puzzle of the day. The numbers come from sudoku/logic.ts and sudoku/main.ts. */
interface Daily { title: string; heading: string; description: string; lead: string; sections: { heading: string; text: string }[]; free: string }
export const daily: Record<Lang, Daily> = {
  en: {
    title: 'Daily Sudoku: One New Free Puzzle Every Day', heading: 'Daily Sudoku',
    description: 'One Sudoku a day, the same for every player. Medium level with 34 given digits, one solution, a clock and a day streak. Free, with no sign-up.',
    lead: 'One puzzle a day, and everyone gets the same one. Finish it, keep your streak alive and send your time to a friend.',
    sections: [
      { heading: 'How the puzzle of the day works', text: 'The puzzle is worked out from the date, so no download is needed and two people who play on the same date see the same grid. It changes at midnight on your own clock. The level is always medium: 34 digits are given and there is exactly one solution.' },
      { heading: 'Your streak', text: 'Each finished day adds one to your streak. Miss a day and the count starts again at one. You can stop halfway: the grid, your notes and the clock wait for you until the day is over. If you cross midnight in the middle of a puzzle, you can still finish it.' },
      { heading: 'Comparing times', text: 'After the last digit you see your time and streak, and Share result turns both into a short text with a link. A hint fills in one correct digit and adds 30 seconds, so times with and without hints stay roughly comparable. The daily puzzle cannot be restarted, which keeps the clock honest.' },
      { heading: 'A routine for a medium grid', text: 'Go through the digits from 1 to 9 once and place whatever has only one cell left in a box. Then look for rows and columns with three or fewer gaps. Only after that is it worth writing notes, and then for one box at a time.' },
    ],
    free: 'Free Sudoku at three levels, with worked examples',
  },
  zh: {
    title: '每日数独：每天一道免费新题', heading: '每日数独',
    description: '每天一道数独，所有玩家题目相同。中等难度，给出 34 个数字，只有一个解，记录用时和连续天数。免费，无需注册。',
    lead: '每天一道题，所有人都一样。解完它，保持连续天数，再把用时发给朋友比一比。',
    sections: [
      { heading: '每日一题怎样产生', text: '题目由日期推算出来，不需要下载，同一天玩的两个人看到的是同一个盘面。题目在你设备时间的零点更换。难度固定为中等：给出 34 个数字，并且只有一个解。' },
      { heading: '连续天数', text: '每完成一天，连续天数加一；漏掉一天，下次从一重新计算。可以中途离开，盘面、笔记和计时会保留到当天结束。如果解题时跨过了零点，仍然可以把这一题做完。' },
      { heading: '和朋友比用时', text: '填完最后一个数字后，会显示用时和连续天数，点“分享成绩”会生成一段带网址的文字。每次提示填入一个正确数字，同时加 30 秒，所以用没用提示的成绩大致可以相比。每日题不能重新开始，计时因此更可信。' },
      { heading: '中等难度的解题顺序', text: '先把 1 到 9 各过一遍，填上在某个宫里只剩一个位置的数字。再看空格不超过三个的行和列。这两步都做完还没解开，才值得写笔记，而且一次只写一个宫。' },
    ],
    free: '三种难度的自由数独，附图解',
  },
  ja: {
    title: '今日の数独：毎日1問の無料ナンプレ', heading: '今日の数独',
    description: '毎日1問、全員が同じ問題に挑戦。難易度は「ふつう」、最初の数字は34個、答えはひとつだけ。タイムと連続日数を記録します。無料、登録不要。',
    lead: '1日1問、全員が同じ問題です。解いて連続日数を伸ばし、タイムを友だちに送りましょう。',
    sections: [
      { heading: '今日の問題のしくみ', text: '問題は日付から計算して作られるため、ダウンロードは不要で、同じ日付に遊ぶ人には同じ盤面が出ます。切り替わるのは端末の時刻で午前0時です。難易度は常に「ふつう」。最初から34個の数字が入っていて、答えはひとつだけです。' },
      { heading: '連続日数', text: '1日解くごとに連続日数が1つ増えます。1日休むと、次は1から数え直しです。途中でやめても、盤面とメモとタイムはその日のうちは残ります。解いている間に午前0時を過ぎても、その問題は最後まで解けます。' },
      { heading: 'タイムを比べる', text: '最後の数字を入れるとタイムと連続日数が表示され、「結果を共有」でリンク付きの短い文章になります。ヒントは正しい数字を1つ入れる代わりに30秒加算されるので、使った人と使わなかった人のタイムもおおよそ比べられます。今日の問題はやり直しができず、タイムはごまかせません。' },
      { heading: '「ふつう」を解く順番', text: 'まず1から9までを一通り見て、ブロックの中で入る場所が1つしかない数字を埋めます。次に、空きが3つ以下の行と列を調べます。それでも進まなくなってからメモを使い、1ブロックずつ書き込みます。' },
    ],
    free: '3つの難易度で遊べる数独（図解つき）',
  },
  es: {
    title: 'Sudoku diario: un sudoku nuevo y gratis cada día', heading: 'Sudoku diario',
    description: 'Un sudoku al día, igual para todos. Nivel medio con 34 números dados, una sola solución, reloj y días seguidos. Gratis y sin registro.',
    lead: 'Un sudoku al día y el mismo para todos. Resuélvelo, mantén tu racha y envía tu tiempo a un amigo.',
    sections: [
      { heading: 'Cómo funciona el sudoku del día', text: 'El tablero se calcula a partir de la fecha, así que no hay que descargar nada y dos personas que juegan en la misma fecha ven el mismo. Cambia a la medianoche de tu reloj. El nivel siempre es medio: hay 34 números dados y una sola solución.' },
      { heading: 'Tus días seguidos', text: 'Cada día resuelto suma uno. Si te saltas un día, la cuenta vuelve a empezar en uno. Puedes parar a la mitad: el tablero, las notas y el reloj te esperan hasta que termine el día. Si llega la medianoche mientras juegas, todavía puedes terminarlo.' },
      { heading: 'Comparar tiempos', text: 'Con el último número aparecen tu tiempo y tus días seguidos, y Compartir resultado los convierte en un texto corto con un enlace. Una pista coloca un número correcto y suma 30 segundos, de modo que los tiempos con y sin pistas se pueden comparar más o menos. El sudoku del día no se puede reiniciar, y así el reloj es justo.' },
      { heading: 'Un orden para el nivel medio', text: 'Repasa los números del 1 al 9 y coloca los que solo tengan un lugar posible en una caja. Después mira las filas y columnas con tres huecos o menos. Solo entonces vale la pena escribir notas, y de una caja a la vez.' },
    ],
    free: 'Sudoku libre en tres niveles, con ejemplos explicados',
  },
  pt: {
    title: 'Sudoku diário: um sudoku novo e grátis por dia', heading: 'Sudoku diário',
    description: 'Um sudoku por dia, igual para todos. Nível médio com 34 números dados, uma única solução, relógio e dias seguidos. Grátis e sem cadastro.',
    lead: 'Um sudoku por dia, o mesmo para todos. Resolva, mantenha a sequência e mande o seu tempo para um amigo.',
    sections: [
      { heading: 'Como funciona o sudoku do dia', text: 'O tabuleiro é calculado a partir da data, então não há nada para baixar, e duas pessoas que jogam na mesma data veem o mesmo. Ele muda à meia-noite do seu relógio. O nível é sempre médio: 34 números dados e uma única solução.' },
      { heading: 'Seus dias seguidos', text: 'Cada dia resolvido soma um. Se você pular um dia, a contagem recomeça do um. Dá para parar no meio: o tabuleiro, as notas e o relógio esperam até o fim do dia. Se passar da meia-noite enquanto você joga, ainda é possível terminar.' },
      { heading: 'Comparar tempos', text: 'Depois do último número aparecem o seu tempo e os dias seguidos, e Compartilhar resultado transforma os dois em um texto curto com link. Uma dica coloca um número correto e soma 30 segundos, então os tempos com e sem dicas continuam mais ou menos comparáveis. O sudoku do dia não pode ser reiniciado, o que mantém o relógio justo.' },
      { heading: 'Uma ordem para o nível médio', text: 'Passe pelos números de 1 a 9 e coloque os que só têm um lugar possível em uma caixa. Depois procure linhas e colunas com três espaços vazios ou menos. Só então vale a pena fazer notas, e uma caixa de cada vez.' },
    ],
    free: 'Sudoku livre em três níveis, com exemplos explicados',
  },
};
