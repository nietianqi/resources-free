/** Text shared by all games. Game rules and descriptions live in each game.json. */
const en = {
  score: 'Score', best: 'Best', moves: 'Moves', time: 'Time', lives: 'Lives', level: 'Level',
  mines: 'Mines', streak: 'Win streak', goal: 'Goal',
  play: 'Play', again: 'Play again', resume: 'Resume', next: 'Next level', keepGoing: 'Keep going',
  newGame: 'New game', paused: 'Paused', pause: 'Pause', win: 'You win', lose: 'Game over', draw: 'Draw', newBest: 'New best',
  easy: 'Easy', medium: 'Medium', hard: 'Hard', difficulty: 'Difficulty',
  undo: 'Undo', erase: 'Erase', notes: 'Notes', hint: 'Hint', flag: 'Flag', dig: 'Dig',
  wave: 'Wave', gold: 'Gold', fill: 'Fill', mark: 'Mark', upgrade: 'Upgrade', sell: 'Sell', you: 'You', computer: 'Computer', nextWave: 'Next wave', speed: 'Speed', restart: 'Restart level', brake: 'Brake',
  daily: 'Daily', dailyDone: "Today's puzzle is done", dayStreak: 'Day streak', freePlay: 'Free play', share: 'Share result', copied: 'Result copied',
  mute: 'Mute sound', unmute: 'Turn sound on', twoPlayers: 'Two players', player1: 'Player 1', player2: 'Player 2', yourTurn: 'Your turn', thinking: 'Computer is thinking',
};
export type StringKey = keyof typeof en;
type Strings = Record<StringKey, string>;

const zh: Strings = {
  score: '得分', best: '最佳', moves: '步数', time: '用时', lives: '生命', level: '关卡',
  mines: '地雷', streak: '连胜', goal: '目标',
  play: '开始', again: '再来一局', resume: '继续', next: '下一关', keepGoing: '继续挑战',
  newGame: '新游戏', paused: '已暂停', pause: '暂停', win: '你赢了', lose: '游戏结束', draw: '平局', newBest: '新纪录',
  easy: '简单', medium: '中等', hard: '困难', difficulty: '难度',
  undo: '撤销', erase: '擦除', notes: '笔记', hint: '提示', flag: '插旗', dig: '翻开',
  wave: '波次', gold: '金币', fill: '填色', mark: '打叉', upgrade: '升级', sell: '出售', you: '你', computer: '电脑', nextWave: '下一波', speed: '速度', restart: '重玩本关', brake: '刹车',
  daily: '每日一题', dailyDone: '今天的题目已完成', dayStreak: '连续天数', freePlay: '自由模式', share: '分享成绩', copied: '成绩已复制',
  mute: '静音', unmute: '打开声音', twoPlayers: '双人同屏', player1: '玩家 1', player2: '玩家 2', yourTurn: '轮到你了', thinking: '电脑思考中',
};
const ja: Strings = {
  score: 'スコア', best: 'ベスト', moves: '手数', time: 'タイム', lives: 'ライフ', level: 'レベル',
  mines: '地雷', streak: '連勝', goal: '目標',
  play: 'スタート', again: 'もう一度', resume: '再開', next: '次のレベル', keepGoing: '続ける',
  newGame: '新しいゲーム', paused: '一時停止中', pause: '一時停止', win: 'あなたの勝ち', lose: 'ゲームオーバー', draw: '引き分け', newBest: '自己ベスト',
  easy: 'かんたん', medium: 'ふつう', hard: 'むずかしい', difficulty: '難易度',
  undo: '元に戻す', erase: '消す', notes: 'メモ', hint: 'ヒント', flag: '旗', dig: '開く',
  wave: 'ウェーブ', gold: 'ゴールド', fill: '塗る', mark: '×印', upgrade: '強化', sell: '売却', you: 'あなた', computer: 'コンピューター', nextWave: '次のウェーブ', speed: '速さ', restart: 'レベルをやり直す', brake: 'ブレーキ',
  daily: '今日の問題', dailyDone: '今日の問題はクリア済み', dayStreak: '連続日数', freePlay: 'フリープレイ', share: '結果を共有', copied: '結果をコピーしました',
  mute: '音を消す', unmute: '音を出す', twoPlayers: '2人で対戦', player1: 'プレイヤー1', player2: 'プレイヤー2', yourTurn: 'あなたの番です', thinking: 'コンピューターが考え中',
};
const es: Strings = {
  score: 'Puntos', best: 'Récord', moves: 'Movimientos', time: 'Tiempo', lives: 'Vidas', level: 'Nivel',
  mines: 'Minas', streak: 'Racha', goal: 'Meta',
  play: 'Jugar', again: 'Jugar otra vez', resume: 'Continuar', next: 'Siguiente nivel', keepGoing: 'Seguir jugando',
  newGame: 'Nueva partida', paused: 'En pausa', pause: 'Pausa', win: 'Ganaste', lose: 'Fin de la partida', draw: 'Empate', newBest: 'Nuevo récord',
  easy: 'Fácil', medium: 'Medio', hard: 'Difícil', difficulty: 'Dificultad',
  undo: 'Deshacer', erase: 'Borrar', notes: 'Notas', hint: 'Pista', flag: 'Bandera', dig: 'Abrir',
  wave: 'Oleada', gold: 'Oro', fill: 'Rellenar', mark: 'Marcar', upgrade: 'Mejorar', sell: 'Vender', you: 'Tú', computer: 'Computadora', nextWave: 'Siguiente oleada', speed: 'Velocidad', restart: 'Reiniciar nivel', brake: 'Frenar',
  daily: 'Diario', dailyDone: 'Ya resolviste el de hoy', dayStreak: 'Días seguidos', freePlay: 'Modo libre', share: 'Compartir resultado', copied: 'Resultado copiado',
  mute: 'Silenciar', unmute: 'Activar sonido', twoPlayers: 'Dos jugadores', player1: 'Jugador 1', player2: 'Jugador 2', yourTurn: 'Tu turno', thinking: 'La computadora está pensando',
};
const pt: Strings = {
  score: 'Pontos', best: 'Recorde', moves: 'Movimentos', time: 'Tempo', lives: 'Vidas', level: 'Nível',
  mines: 'Minas', streak: 'Sequência', goal: 'Meta',
  play: 'Jogar', again: 'Jogar de novo', resume: 'Continuar', next: 'Próximo nível', keepGoing: 'Continuar jogando',
  newGame: 'Novo jogo', paused: 'Pausado', pause: 'Pausar', win: 'Você venceu', lose: 'Fim de jogo', draw: 'Empate', newBest: 'Novo recorde',
  easy: 'Fácil', medium: 'Médio', hard: 'Difícil', difficulty: 'Dificuldade',
  undo: 'Desfazer', erase: 'Apagar', notes: 'Notas', hint: 'Dica', flag: 'Bandeira', dig: 'Abrir',
  wave: 'Onda', gold: 'Ouro', fill: 'Preencher', mark: 'Marcar', upgrade: 'Melhorar', sell: 'Vender', you: 'Você', computer: 'Computador', nextWave: 'Próxima onda', speed: 'Velocidade', restart: 'Reiniciar nível', brake: 'Frear',
  daily: 'Diário', dailyDone: 'Você já resolveu o de hoje', dayStreak: 'Dias seguidos', freePlay: 'Modo livre', share: 'Compartilhar resultado', copied: 'Resultado copiado',
  mute: 'Silenciar', unmute: 'Ativar som', twoPlayers: 'Dois jogadores', player1: 'Jogador 1', player2: 'Jogador 2', yourTurn: 'Sua vez', thinking: 'O computador está pensando',
};

const table: Record<string, Strings> = { en, zh, ja, es, pt };
export type Translate = (key: StringKey) => string;

export function translator(locale: string): Translate {
  const strings = table[locale.toLowerCase().split('-')[0]] ?? en;
  return (key) => strings[key];
}

/** Picks a game's own text for a language, with English as fallback. */
export const localized = <T>(locale: string, texts: { en: T } & Record<string, T>): T => texts[locale.toLowerCase().split('-')[0]] ?? texts.en;
