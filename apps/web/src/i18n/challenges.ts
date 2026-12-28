import type { Lang } from './config.ts';

/** Text of the page with the goals of the day. The rules are in lib/challenges.ts. */
interface Text { title: string; heading: string; description: string; lead: string; sections: { heading: string; text: string }[]; all: string; allLead: string }
export const challenges: Record<Lang, Text> = {
  en: {
    title: 'Daily Challenges: Three Free Mini-Game Goals a Day', heading: 'Daily challenges',
    description: 'Three small goals every day: one for quick hands, one for a clear head and one to relax. Free, no sign-up, with a day streak kept in your browser.',
    lead: 'One goal for quick hands, one for a clear head and one to relax. Finish all three and the day counts toward your streak.',
    sections: [
      { heading: 'How it works', text: 'The goals follow from the date, so everyone sees the same three, and they change at midnight on your own clock. Open a game from here or from anywhere else on the site and play as usual. The goal is ticked off by itself. A score counts when the run ends.' },
      { heading: 'Your streak', text: 'A day counts once all three goals are done. Miss a day and the streak starts again, but the total number of finished goals stays. Everything is kept in this browser. Save a copy in My games to take it to another device.' },
      { heading: 'Are the goals hard?', text: 'They are meant for one coffee break, not for experts. Any level counts, so easy is fine, and you can try as often as you like. Rounds for two players on one screen do not count.' },
    ],
    all: 'Every goal in the rotation', allLead: 'Each game comes up once before its group starts over. You can play all of them at any time.',
  },
  zh: {
    title: '每日挑战：每天三个免费小游戏目标', heading: '每日挑战',
    description: '每天三个小目标：一个练手速，一个动脑筋，一个用来放松。免费，无需注册，连续天数保存在你的浏览器里。',
    lead: '一个练手速，一个动脑筋，一个用来放松。三个都完成，当天就计入连续天数。',
    sections: [
      { heading: '怎么玩', text: '目标由日期推算出来，所以每个人看到的三个都一样，在你设备时间的零点更换。从这里或站内任何地方打开游戏，照常玩就行，达成后会自动打勾。得分类目标在一局结束时结算。' },
      { heading: '连续天数', text: '三个目标全部完成，这一天才算数。漏掉一天，连续天数会重新开始，但累计完成的目标数会保留。记录只存在本浏览器里，换设备前可以在“我的游戏”里保存备份。' },
      { heading: '目标难吗？', text: '一次喝咖啡的时间就够，不需要是高手。任何难度都算，选简单也可以，次数不限。双人同屏的对局不计入。' },
    ],
    all: '轮换中的全部目标', allLead: '同一组里的游戏全部出现过一遍，才会重新开始。平时也随时可以玩。',
  },
  ja: {
    title: '今日のチャレンジ：毎日3つの無料ミニゲーム目標', heading: '今日のチャレンジ',
    description: '毎日3つの小さな目標。反射神経、考える力、そしてのんびり用にひとつずつ。無料、登録不要で、連続日数はブラウザに残ります。',
    lead: '反射神経にひとつ、考える力にひとつ、のんびり用にひとつ。3つとも達成すると、その日が連続日数に加わります。',
    sections: [
      { heading: '遊び方', text: '目標は日付から決まるので、だれが見ても同じ3つです。切り替わるのは端末の時刻で午前0時。ここからでも、サイトのほかの場所からでも、ゲームを開いていつもどおり遊べば、達成したときに自動でチェックがつきます。スコアの目標は1回のプレイが終わったときに判定します。' },
      { heading: '連続日数', text: '3つすべてを達成した日だけが数えられます。1日休むと連続日数は最初からですが、達成した目標の合計は残ります。記録はこのブラウザにだけ保存されます。別の端末に移すときは「マイゲーム」で保存してください。' },
      { heading: '難しいですか？', text: 'コーヒー1杯の休憩で終わる程度で、上級者向けではありません。どの難易度でもよく、「かんたん」でもかまいません。何度でも挑戦できます。1つの画面での2人対戦は対象外です。' },
    ],
    all: '出題されるすべての目標', allLead: '同じグループのゲームが一巡してから、次の回が始まります。どのゲームもいつでも遊べます。',
  },
  es: {
    title: 'Retos diarios: tres metas gratis en minijuegos cada día', heading: 'Retos diarios',
    description: 'Tres metas pequeñas cada día: una de reflejos, una para pensar y una para relajarse. Gratis, sin registro y con tu racha guardada en el navegador.',
    lead: 'Una meta de reflejos, una para pensar y una para relajarse. Si cumples las tres, el día suma a tu racha.',
    sections: [
      { heading: 'Cómo funciona', text: 'Las metas salen de la fecha, así que todos ven las mismas tres, y cambian a medianoche según tu reloj. Abre el juego desde aquí o desde cualquier parte del sitio y juega como siempre: la meta se marca sola. Los puntos se cuentan al terminar la partida.' },
      { heading: 'Tu racha', text: 'Un día cuenta cuando cumples las tres metas. Si te saltas uno, la racha vuelve a empezar, pero el total de metas cumplidas se conserva. Todo queda en este navegador. Guarda una copia en Mis juegos para llevarlo a otro dispositivo.' },
      { heading: '¿Son difíciles?', text: 'Están pensadas para una pausa de café, no para expertos. Vale cualquier nivel, también el fácil, y puedes intentarlo cuantas veces quieras. Las partidas de dos jugadores en una pantalla no cuentan.' },
    ],
    all: 'Todas las metas que se turnan', allLead: 'Cada juego aparece una vez antes de que su grupo vuelva a empezar. Puedes jugarlos todos cuando quieras.',
  },
  pt: {
    title: 'Desafios diários: três metas grátis em minijogos por dia', heading: 'Desafios diários',
    description: 'Três metas pequenas por dia: uma de reflexo, uma para pensar e uma para relaxar. Grátis, sem cadastro e com a sequência salva no navegador.',
    lead: 'Uma meta de reflexo, uma para pensar e uma para relaxar. Cumpra as três e o dia entra na sua sequência.',
    sections: [
      { heading: 'Como funciona', text: 'As metas saem da data, então todo mundo vê as mesmas três, e elas mudam à meia-noite no seu relógio. Abra o jogo por aqui ou por qualquer parte do site e jogue normalmente: a meta é marcada sozinha. Os pontos contam quando a partida termina.' },
      { heading: 'A sua sequência', text: 'Um dia conta quando as três metas estão cumpridas. Se você pular um dia, a sequência recomeça, mas o total de metas cumpridas fica. Tudo é guardado neste navegador. Salve uma cópia em Meus jogos para levar a outro aparelho.' },
      { heading: 'As metas são difíceis?', text: 'Elas cabem em uma pausa para o café e não são só para craques. Vale qualquer nível, inclusive o fácil, e dá para tentar quantas vezes quiser. Partidas de dois jogadores na mesma tela não contam.' },
    ],
    all: 'Todas as metas do rodízio', allLead: 'Cada jogo aparece uma vez antes de o grupo recomeçar. Você pode jogar todos a qualquer hora.',
  },
};
