import type { Random } from '@gp/game-sdk';
import { shortest } from '../sketch/search.ts';
import type { Level } from '../sketch/sketch.ts';

/** A car keeps its lane: the row when it lies, the column when it stands. The first car is the one that has to leave to the right. */
export interface Car { lying: boolean; lane: number; long: number }
export interface Puzzle { cars: Car[]; start: number[]; steps: number }
export const SIZE = 6;
export const EXIT = 2;
export const cellsOf = (car: Car, at: number): number[] => Array.from({ length: car.long }, (_, k) => (car.lying ? car.lane * SIZE + at + k : (at + k) * SIZE + car.lane));
const board = (cars: Car[], s: number[]): Int8Array => {
  const out = new Int8Array(SIZE * SIZE).fill(-1);
  cars.forEach((car, i) => cellsOf(car, s[i]).forEach((c) => (out[c] = i)));
  return out;
};
/** How far a car can go back and forward. */
export function reach(cars: Car[], s: number[], i: number, on = board(cars, s)): [number, number] {
  const car = cars[i];
  const cell = (k: number) => (car.lying ? car.lane * SIZE + k : k * SIZE + car.lane);
  let [low, high] = [s[i], s[i]];
  while (low > 0 && on[cell(low - 1)] < 0) low--;
  while (high + car.long < SIZE && on[cell(high + car.long)] < 0) high++;
  return [low, high];
}
const next = (cars: Car[]) => (s: number[]): number[][] => {
  const on = board(cars, s);
  return cars.flatMap((_, i) => {
    const [low, high] = reach(cars, s, i, on);
    return Array.from({ length: high - low + 1 }, (_, k) => low + k).filter((at) => at !== s[i]).map((at) => s.map((v, j) => (j === i ? at : v)));
  });
};
export const solved = (p: Puzzle, s: number[]): boolean => s[0] === SIZE - p.cars[0].long;
export const solve = (p: Pick<Puzzle, 'cars'>, s: number[], budget?: number): number[][] | null => shortest(s, String, next(p.cars), (v) => v[0] === SIZE - p.cars[0].long, budget);
/** Parking lots as text, 36 squares and the shortest number of moves. Equal letters are one car, A is the one that has to leave. */
export const LOTS: Record<Level, string[]> = {
  easy: [
    '.F..G..F..G.AA..G.CCCE...DDEBB......5',
    '.........GGCAA..FC..BBFCE...DDE.....4',
    '..CBB...C..GAAC..G...FF..D.....DEE..4',
    '..CEEEFFCDG..AADG.....G....B.....B..6',
    '..D.....D...AAD.G..C.FG..C.F....EEBB4',
    '...FFF...DBBGAAD.EG..CCE............4',
    'CCC.D.....DE.AA.DE.G.....GFFF...BB..6',
    '....F.DD..F.AA..F..BB.CCG....EG....E4',
    '..D...BBD...AAD.EC.F..EC.F...CGG....4',
    '.......FF.E.AA..EC....EC.D.GBB.D.G..5',
    '.GGFF.....E..AA.E...CC..BBBDD.......4',
    '..DD....F...AAF...G.F..CG.BB.C.EE..C4',
    'B.....B......AA.ED....ED...CCDGGG.FF4',
    '....GE.BB.GE.AAFDE...FD.CC.FD.......4',
    '...DDD..EE..AA.G.....G.F..CB.F..CB..4',
    '.EEF.....F..AA.FD.....D.CBB...C..GG.4',
    'FDDG..F..G...AAG....BCC...B.....EE..4',
    '......D..BEEDAAB.GD.FB.G..F.....FCC.4',
    'EEE....BBBF..AAGF....GF.D..CCCD.....5',
    '....FF...DC..AADCG...D.G.E.BB..E....6',
    '...E.....E..BAAE..BF..CCGF....G.DDD.5',
    'FFC.D...C.D.AACBD....B.....EE.GG....5',
    '..BBBF...DGF.AADG....DE.....E..CC...4',
    '.....FBB...FAA.G.F...GDD..EEE..CCC..4',
    '...........EAA.DBE..GDBE..GDCC.FFF..8',
    '.CC.DD.EE.F.AA..F....GB....GB.....B.4',
    '...DDDCC..F..AA.F...B.F.E.B.GGE.....5',
    '...C..DDDCFFAA.C.B.EE..B..GG.B......4',
    'E.....EDDDBGAAF.BG..F......CC.......4',
    '.....FEEGG.FAA..CF.B..C..B..C..BDDD.6',
    '.FF......BE..AABE..DDB.....GG.....CC4',
    '.CBBB..C..E.AA..E.DD..F.....F....GG.5',
    '.CCC.G...D.GAA.D.G..BD....BEE.FFF...6',
    'F.....F.DDD.AA.G.E...GBE....BE....CC4',
    '.CEG...CEGB..AAGB...D.....D......FFF4',
    '..FFEE..C...AACBG....BG.D.....D.....4',
    'EEEB..DD.B.GAA.BFG....F..C.....C....4',
    '...GG....B.D.AAB.D...CCC.F.E...F.E..4',
    'G..BBBG..C...AAC.....EE..F.DD..F....4',
    '..EF....EF...AAB.....B.....B.CGG.DDC4',
  ],
  medium: [
    '..IIIF.....FAAD.C...D.C...BBBGHHEE.G10',
    '..DFB...DFBCAA...C.IGE.C.IGEHH......10',
    '.EEIC...HIC.AAH.....H...GDD.FBG...FB11',
    'H.D...H.D..IAAD..I.E...GFEBBBGFE..CC9',
    '..DD.G..CI.GAACI.GFFFHEE...HBB......9',
    '...CCE..HHHEAA.DGE...DG..BBIII....FF9',
    '....C....IC.BAAIC.B..IGGFD..EEFD..HH11',
    'HGGG..H...F.AA.DFC...DFC...B.C.IIBEE10',
    '.D.....DBBBGIAAEHGI.FEHGI.FCC.......9',
    '...EBH...EBH.AAE...D...C.DIFFC..IGGG14',
    '..CDHH..CD.BIAA.EBI..GE.I..G.F...G.F9',
    'HHH.II..BBC..AA.C.EE....D.FGG.D.F...10',
    '.GGG.E..DIBEAADIBE....B....CFF.HHC..9',
    'D.CCB.D...B.AAF.B.I.F...IE.HHHIE..GG9',
    '....GH..CCGHFAA.G.F.....E.I.DDE.IBBB9',
    '...E..IIFE..AAF.BC.GGGBC..D.B...DHH.10',
    'IBB...I..D.GFAAD.GF.CD.G..CEE...HHH.9',
    '..D.....DC.IAADCGIEE..G.BHH.GFB....F15',
    '..GCCE..GFHE.AAFHB....HBII..DD......9',
    '.BBB..E...CIEAA.CI...GC.H.DGFFH.D...10',
    'CCEDDF..E..FAAEH.F...H....GGG..BBII.11',
    '.ICFEE.ICF..AAC...HHH...B.DDDGB....G10',
    '...HE....HEB.AA.EB.DCCC..DIFFF..I.GG11',
    'C..ID.C.HIDFAAH..F..HEE.BBB..G.....G9',
    '.FB....FBHHDAABC.D.E.C.D.EII.....GGG10',
    '..C.....CDFF.AADIG.BBDIG.EEHH.......10',
    '..FFC...IHCEAAIHCE.BI.DD.B...G.....G9',
    'IEE.HHIGGG.CAAF..C..F.B..DDDB.....B.14',
    'HDDDF.H.IIF.GAA.F.G.E....CE.BB.C....9',
    'DDD.....IFFBAAIGHB...GHE..C..E..C...9',
    '....C....DC.AAGDCB..GFFB..HEEBIIH...9',
    'HB.CIIHB.CG.AAD.G...D......EF....EF.9',
    'B.FGG.B.F.CE.AA.CE.IIIDEHHH.D.....D.9',
    'IIB.H...B.H.AABCE.D..CE.D..CFFGG....12',
    'EE.HB...GHB.AAG..C..G..CI.DDF.I...F.13',
    'G.FCC.G.FI..AAFI..HBBB.EH...DEH...DE12',
    '..HFD...HFD.AAGED..IGE...I..BB.CC...12',
    'H.CC..H.B...AAB.IG..B.IG.EFFID.E...D12',
    '.....DC..G.DCAAG..E..GI.EBFFI.EBHHI.13',
    '.F..C..F..CIAAH.EI..H.E.B.HGGDB....D10',
  ],
  hard: [
    'CCCII...FK.HAAFK.HB..DDDB..JJE.GG..E15',
    'KKII..GG.BC..AABC.JHDDC.JHFEEEJ.F...14',
    'J.GGG.J.B..IAABKCI..BKC.H.DDDFH.EE.F15',
    '.K.....K.FBB.AAFGJDDICGJH.IC.EH....E14',
    'F..KD.FGGKD.AAJ.D.B.JICCBEEI......HH17',
    'E.BBB.E.C..DAACIHD..CIHG.KJJJG.K.FFF14',
    'HEEEDCH..GDCAA.GDC...GIIJ.BFFFJ.BKK.21',
    'DDD.B..FFFB.AA..KIG.E.KIGHECCI.HJJJ.22',
    'H..BBBHJJGGEAAD..E..DFF.KKKI.....ICC16',
    '.EKK.D.E.HGDAABHGD..BCCCJ...F.JIIIF.16',
    'JEEE..JFF.IIAAKDGB..KDGBCCCD......HH16',
    'ICC.JKIBB.JKAAD.....D...FFFEEG.HH..G21',
    'I.ED..I.EDHFAA.DHFGJJ.KFGB..K..B.CCC16',
    '.FB.DD.FBHE.AABHE..JJJKI.CC.KIGG...I17',
    '.EDDD..EH..CAAH..C.JJKKC..BFGG..BFII22',
    'BBB.E.D.GGEIDAA.EIJJK..FH.KCCFH.....14',
    'IHH.FFI..DDKAAB.CK..B.CEJJJ..E..GG..14',
    'B.KK.IB....IAAGJHE..GJHEFCCDHEF..D..16',
    'I.EKKBI.E..B.AA.C.JJ..CGHHHDDG..FFF.16',
    '.FDDJ..F..J.AAB..HKKBEGHC.BEGHCIIE..20',
    '..BD....BD.CAABE.CGKKE.IGJJ..I..FFHH18',
    'HDDIIIH.B..KAAB.EKGG..E.FFF....JJ.CC14',
    'JJGFFF..GD...AAD.C.BHHIC.B..IC.EEEKK20',
    'FFF.C.KK.EC.AAGE..I.G...I.HBB.JJH.DD14',
    '....HHCCCK.GAADKFGI.DKF.IBBEE.....JJ15',
    '...CC...EDDDAAEFGJKBBFGJKIIHG....H..16',
    'KK.DBB.FFD.JAA..CJGIIICJG.HEE.G.H...14',
    'FGHHDJFG..DJFAA.DJ..KKK..BEICC.BEI..14',
    'EEE.HH...BI.AA.BI..FFKKCJ.GDDCJ.G..C15',
    '.KKKC..GG.C.AAIB....IBHHJ.EEF.JDDDF.20',
    '.FF.KCEEJJKC.AA.KCD.HGG.D.HBII...B..14',
    '.FF...DDDCCB.AAK.BJJ.K..E.HGGIE.H..I15',
    '..HKKK..H.DEAA..DE.FGG.JIFBCCJI.B...14',
    '.H.JJJ.HBBBKAAFDCK..FDC...FGGI..EEEI14',
  ],
};
export function parse(text: string): Puzzle {
  const cells = [...text.slice(0, SIZE * SIZE)];
  const names = [...new Set(cells)].filter((c) => c !== '.').sort();
  const spots = names.map((name) => cells.flatMap((c, i) => (c === name ? [i] : [])));
  const lying = spots.map(([a, b]) => b === a + 1);
  return {
    cars: spots.map((own, i) => ({ lying: lying[i], lane: lying[i] ? Math.floor(own[0] / SIZE) : own[0] % SIZE, long: own.length })),
    start: spots.map(([a], i) => (lying[i] ? a % SIZE : Math.floor(a / SIZE))),
    steps: Number(text.slice(SIZE * SIZE)),
  };
}
export const make = (level: Level, random: Random): Puzzle => parse(LOTS[level][Math.floor(random() * LOTS[level].length)]);
