import type { Random } from '@gp/game-sdk';
import { blank, type Base, type Lang } from '../desk/desk.ts';
import { letters } from '../desk/words.ts';

export const TRIES = 6;
/** Words without accents. Chinese uses sayings of four signs. */
export const LIST: Record<Lang, string> = {
  en: 'APPLE BEACH BREAD BRICK BRUSH CABIN CANDY CHAIR CHALK CHESS CLOCK CLOUD COACH CORAL CRANE CREAM CROWN DAISY DANCE DREAM DRESS DRIVE EAGLE EARTH FAIRY FEAST FENCE FIELD FLAME FLOUR FLUTE FROST FRUIT GHOST GIANT GLASS GLOVE GRAPE GRASS GREEN GUEST HEART HONEY HORSE HOTEL HOUSE IVORY JELLY JUICE KNIFE LAUGH LEMON LIGHT LUNCH MAGIC MAPLE MARCH MEDAL MELON METAL MONEY MONTH MOUSE MOUTH MUSIC NIGHT NURSE OCEAN OLIVE ONION OTTER PAINT PANDA PAPER PARTY PEACH PEARL PHONE PIANO PILOT PLANE PLANT PLATE POINT PRIZE QUEEN QUILT RADIO RIVER ROBOT ROUND SALAD SCARF SHARK SHEEP SHELF SHELL SHIRT SHOES SKATE SLEEP SMILE SNAKE SPICE SPOON SQUAD STAGE STAIR STAMP STONE STORM STORY SUGAR SWORD TABLE TIGER TOAST TOOTH TOWER TRAIN TRUCK TULIP UNCLE VOICE WAGON WATCH WATER WHALE WHEAT WHEEL WORLD YOUTH ZEBRA',
  es: 'ABEJA ACTOR AGUJA AMIGO ANCLA ARENA AVION BAILE BANCO BARCO BOLSA BRAZO BRISA BURRO CABRA CALLE CALOR CAMPO CARTA CERDO CIELO CINTA CLASE CLAVO COCHE COLOR COMER CORAL CUERO DANZA DISCO DUCHA ERIZO FERIA FLOTA FRESA FRUTA FUEGO GANSO GLOBO GORRA GRANO GRUPO HIELO HOJAS HOTEL HUEVO JARRA JUEGO JUGAR LAPIZ LECHE LETRA LIBRO LIMON LLAVE LUGAR MADRE MANGO MARCO METAL MONTE MUNDO MUSEO NARIZ NIEVE NOCHE NUBES OREJA OVEJA PADRE PAPEL PARED PASTA PATIO PERLA PERRO PIANO PLATA PLATO PLAYA POEMA QUESO RADIO RATON REINA RELOJ RUEDA SALSA SELVA SILLA SOPAS SUELO TARDE TAZAS TECHO TIGRE TORRE TRAJE TRIGO VERDE VIAJE VIDEO VOCES ZORRO NIÑOS SUEÑO',
  pt: 'ABRIL ALUNO AMIGO AREIA ATLAS AVIAO AZEDO BAILE BALAO BANCO BARCO BEIJO BOLSA BOMBA BRACO BRISA CABRA CAIXA CALOR CAMPO CANTO CARRO CARTA CASAL CHAVE CHUVA CINTO CLIMA COBRA COPOS CORAL COURO CREME DANCA DENTE DISCO DOCES FEIRA FESTA FOLHA FORNO FRUTA FUNDO GARFO GENTE GLOBO GRAMA GRUPO HOTEL IDEIA IRMAO JANTA JARRA JOVEM LAGOA LEITE LETRA LIMAO LINHA LIVRO LOUSA LUGAR MAPAS MARCO MASSA MESAS METAL MILHO MOLHO MONTE MUNDO MUSEU NARIZ NAVIO NOITE NUVEM OLHOS PADRE PALCO PAPEL PEDRA PEIXE PIANO PLANO PORTA PRAIA PRATO PRETO RADIO RISCO SALTO SELVA SONHO SOPRO TARDE TERRA TEXTO TIGRE TINTA TORRE TREVO TRIGO URUBU VASOS VENTO VERDE VIDRO VIOLA ZEBRA',
  zh: '一心一意 画龙点睛 守株待兔 井底之蛙 对牛弹琴 亡羊补牢 掩耳盗铃 狐假虎威 杯弓蛇影 刻舟求剑 愚公移山 水滴石穿 如鱼得水 马到成功 风和日丽 自相矛盾 百发百中 半途而废 不可思议 车水马龙 画蛇添足 打草惊蛇 大同小异 东张西望 翻山越岭 奋不顾身 风雨同舟 各种各样 光明正大 鹤立鸡群 花好月圆 胡思乱想 鸡飞蛋打 金玉良言 惊天动地 九牛一毛 口是心非 雷厉风行 理直气壮 两全其美 龙飞凤舞 落叶归根 满载而归 眉飞色舞 名不虚传 目不转睛 鸟语花香 前所未有 青出于蓝 全力以赴 人山人海 日新月异 三心二意 山清水秀 声东击西 十全十美 四面八方 天长地久 万众一心 望梅止渴 无中生有 五颜六色 喜出望外 心想事成 雪中送炭 眼明手快 叶公好龙 一举两得 一鸣惊人 异想天开 引人入胜 勇往直前 与众不同 再接再厉 朝三暮四 纸上谈兵 专心致志 走马观花',
  ja: 'かたつむり さくらんぼ せんぷうき なつやすみ ゆきだるま ものがたり わすれもの ながれぼし めだまやき おにごっこ うでどけい おかあさん おとうさん おにいさん おねえさん あまのがわ いなりずし かぶとむし こうさてん さつまいも じてんしゃ すべりだい とけいだい にわかあめ はりねずみ ひとりごと まちあわせ もみじがり らんどせる れいぞうこ わたりどり くだものや こいのぼり たからもの ひるやすみ ふゆやすみ はるやすみ みずたまり ゆうえんち おべんとう あさごはん ひるごはん ばんごはん しおひがり ひなまつり こうのとり おとしだま さかなつり すなどけい たまごやき はなことば ひつじぐも ふゆげしき ゆびずもう あみだくじ いとでんわ かくれんぼ かざぐるま かしわもち ころもがえ じゃんけん たけとんぼ ちらしずし にらめっこ わらべうた',
};
export const answers = (lang: Lang): string[] => LIST[lang].split(' ');
export interface State extends Base { word: string; keys: string[]; rows: string[]; draft: string }
export function make(random: Random, _: unknown, lang: Lang): State {
  const list = answers(lang);
  const word = list[Math.floor(random() * list.length)];
  return { ...blank(), word, keys: letters(lang, word, 21, random, list.join('')), rows: [], draft: '' };
}
/** 2 right place, 1 in the word, 0 not in the word. Letters are counted, so a double only lights up twice if it is there twice. */
export function marks(word: string, guess: string): number[] {
  const out: number[] = [...guess].map((c, i) => (word[i] === c ? 2 : 0));
  const rest = [...word].filter((_, i) => out[i] !== 2);
  [...guess].forEach((c, i) => {
    if (out[i]) return;
    const at = rest.indexOf(c);
    if (at < 0) return;
    rest.splice(at, 1);
    out[i] = 1;
  });
  return out;
}
/** What is known about each letter so far. */
export function known(s: State): Record<string, number> {
  const out: Record<string, number> = {};
  for (const row of s.rows) marks(s.word, row).forEach((m, i) => (out[row[i]] = Math.max(out[row[i]] ?? 0, m)));
  return out;
}
export function act(s: State, name: string): void {
  if (name[0] === 'k' && s.draft.length < s.word.length && s.keys.includes(name.slice(1))) {
    s.draft += name.slice(1);
    s.noise.push('tap');
  } else if (name === 'back' && s.draft) {
    s.draft = s.draft.slice(0, -1);
    s.noise.push('tap');
  } else if (name === 'enter' && s.draft.length === s.word.length) {
    s.rows.push(s.draft);
    s.won = s.draft === s.word;
    s.over = s.won || s.rows.length === TRIES;
    s.draft = '';
    s.noise.push(s.won ? 'score' : 'move');
    if (!s.over) s.won = undefined;
  } else s.noise.push('bad');
}
