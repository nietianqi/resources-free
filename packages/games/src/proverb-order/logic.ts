import { shuffle, type Random } from '@gp/game-sdk';
import { blank, type Base, type Lang } from '../desk/desk.ts';

export const HEARTS = 5;
/** Old sayings, cut into pieces at the spaces. Chinese ones are cut into single signs. */
export const SAYINGS: Record<Lang, string[]> = {
  en: ['The early bird catches the worm', 'A stitch in time saves nine', 'All that glitters is not gold', 'Actions speak louder than words', 'Better late than never', 'Birds of a feather flock together', 'Do not count your chickens before they hatch', 'Every cloud has a silver lining', 'Honesty is the best policy', 'Look before you leap', 'Many hands make light work', 'Practice makes perfect', 'Rome was not built in a day', 'Slow and steady wins the race', 'The grass is always greener on the other side', 'Too many cooks spoil the broth', 'Two heads are better than one', 'When in Rome do as the Romans do', 'Where there is smoke there is fire', 'You cannot judge a book by its cover', 'An apple a day keeps the doctor away', 'A rolling stone gathers no moss', 'Good things come to those who wait', 'Let sleeping dogs lie', 'No news is good news', 'Out of sight out of mind', 'Strike while the iron is hot', 'The pen is mightier than the sword', 'When the cat is away the mice will play', 'A friend in need is a friend indeed'],
  zh: ['千里之行始于足下', '三人行必有我师', '温故而知新', '学而时习之不亦说乎', '己所不欲勿施于人', '有志者事竟成', '功夫不负有心人', '只要功夫深铁杵磨成针', '书山有路勤为径', '学海无涯苦作舟', '百闻不如一见', '天下无难事只怕有心人', '近朱者赤近墨者黑', '失败是成功之母', '一寸光阴一寸金', '少壮不努力老大徒伤悲', '读书破万卷下笔如有神', '海内存知己天涯若比邻', '欲穷千里目更上一层楼', '床前明月光疑是地上霜', '谁知盘中餐粒粒皆辛苦', '春眠不觉晓处处闻啼鸟', '路遥知马力日久见人心', '塞翁失马焉知非福', '不入虎穴焉得虎子', '智者千虑必有一失', '远亲不如近邻', '良药苦口利于病', '种瓜得瓜种豆得豆', '活到老学到老'],
  ja: ['石 の 上 にも 三年', '猿 も 木 から 落ちる', '花 より 団子', '石橋 を 叩いて 渡る', '塵 も 積もれば 山 と なる', '七 転び 八 起き', '猫 に 小判', '笑う 門 には 福 来る', '早起き は 三文 の 徳', '時 は 金 なり', '井 の 中 の 蛙 大海 を 知らず', '千里 の 道 も 一歩 から', '雨 降って 地 固まる', '親しき 仲 にも 礼儀 あり', '好き こそ ものの 上手 なれ', '聞く は 一時 の 恥', '二兎 を 追う 者 は 一兎 をも 得ず', '良薬 は 口 に 苦し', '百聞 は 一見 に 如かず', '蛙 の 子 は 蛙', '鬼 に 金棒', '棚 から ぼた餅', '馬 の 耳 に 念仏', '口 は 災い の 元', '案ずる より 産む が 易し', '住め ば 都', '類 は 友 を 呼ぶ', '虎穴 に 入らずんば 虎子 を 得ず', '火 の ない 所 に 煙 は 立たぬ', '能ある 鷹 は 爪 を 隠す'],
  es: ['Más vale tarde que nunca', 'No todo lo que brilla es oro', 'Al que madruga Dios lo ayuda', 'En boca cerrada no entran moscas', 'A caballo regalado no se le mira el diente', 'Más vale pájaro en mano que cien volando', 'Ojos que no ven corazón que no siente', 'Perro que ladra no muerde', 'Quien mucho abarca poco aprieta', 'Dime con quién andas y te diré quién eres', 'Cuando el río suena agua lleva', 'El que ríe último ríe mejor', 'No dejes para mañana lo que puedes hacer hoy', 'Más vale prevenir que lamentar', 'A mal tiempo buena cara', 'Cada oveja con su pareja', 'De tal palo tal astilla', 'Dos cabezas piensan mejor que una', 'El que busca encuentra', 'Hablando se entiende la gente', 'La práctica hace al maestro', 'La unión hace la fuerza', 'No hay mal que por bien no venga', 'Poco a poco se llega lejos', 'Quien siembra vientos recoge tempestades', 'Sobre gustos no hay nada escrito', 'Una golondrina no hace verano', 'En casa de herrero cuchillo de palo', 'Quien tiene un amigo tiene un tesoro', 'El hábito no hace al monje'],
  pt: ['Antes tarde do que nunca', 'Nem tudo o que reluz é ouro', 'Deus ajuda quem cedo madruga', 'Em boca fechada não entra mosca', 'A cavalo dado não se olham os dentes', 'Mais vale um pássaro na mão do que dois voando', 'O que os olhos não veem o coração não sente', 'Cão que ladra não morde', 'Quem tudo quer tudo perde', 'Diga com quem andas e eu te direi quem és', 'Onde há fumaça há fogo', 'Quem ri por último ri melhor', 'Não deixe para amanhã o que pode fazer hoje', 'É melhor prevenir do que remediar', 'Água mole em pedra dura tanto bate até que fura', 'Cada macaco no seu galho', 'Filho de peixe peixinho é', 'Duas cabeças pensam melhor do que uma', 'Quem procura acha', 'A pressa é inimiga da perfeição', 'A prática leva à perfeição', 'A união faz a força', 'Há males que vêm para bem', 'De grão em grão a galinha enche o papo', 'Quem semeia vento colhe tempestade', 'Gosto não se discute', 'Uma andorinha só não faz verão', 'Casa de ferreiro espeto de pau', 'Quem canta seus males espanta', 'O hábito não faz o monge'],
};
export const pieces = (lang: Lang, saying: string): string[] => (lang === 'zh' ? [...saying] : saying.split(' '));
export interface State extends Base { list: number[]; parts: string[]; mix: string[]; used: number[]; hearts: number; solved: number; wrong: number }
function draw(s: State, random: Random, lang: Lang): void {
  if (!s.list.length) s.list = shuffle(SAYINGS[lang].map((_, i) => i), random);
  s.parts = pieces(lang, SAYINGS[lang][s.list.pop()!]);
  s.mix = s.parts;
  for (let i = 0; i < 20 && s.mix.join() === s.parts.join(); i++) s.mix = shuffle(s.parts, random);
  s.used = [];
  s.wrong = -1;
}
export function make(random: Random, _: unknown, lang: Lang): State {
  const s = { ...blank(), list: [], hearts: HEARTS, solved: 0 } as unknown as State;
  draw(s, random, lang);
  return s;
}
export const done = (s: State): boolean => s.used.length === s.parts.length;
export function act(s: State, name: string, random: Random, lang: Lang): void {
  if (name === 'next' && done(s)) {
    s.noise.push('move');
    return draw(s, random, lang);
  }
  const n = Number(name.slice(1));
  if (name[0] !== 'w' || !s.mix[n] || s.used.includes(n) || done(s)) return void s.noise.push('bad');
  if (s.mix[n] !== s.parts[s.used.length]) {
    s.wrong = n;
    s.hearts--;
    s.noise.push('bad');
    s.over = !s.hearts;
    return;
  }
  s.wrong = -1;
  s.used.push(n);
  s.score++;
  s.noise.push(done(s) ? 'score' : 'tap');
  if (done(s)) s.solved++;
}
