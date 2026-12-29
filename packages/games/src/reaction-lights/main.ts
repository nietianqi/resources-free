import { desk } from '../desk/desk.ts';
import { art, box, text } from '../desk/part.ts';
import { act, make, ROUNDS, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { ready: 'Tap to switch on the red lights', wait: 'Wait for green …', go: 'Now!', early: 'Too early!', again: 'Tap for the next start', average: 'Average', ms: 'ms' },
  zh: { ready: '点一下，亮起红灯', wait: '等绿灯……', go: '快点！', early: '抢跑了！', again: '点一下，再来一次', average: '平均', ms: '毫秒' },
  ja: { ready: 'タップすると赤いランプがつきます', wait: '緑を待ちましょう…', go: '今！', early: '早すぎます！', again: 'タップで次のスタート', average: '平均', ms: 'ミリ秒' },
  es: { ready: 'Toca para encender las luces rojas', wait: 'Espera el verde…', go: '¡Ya!', early: '¡Muy pronto!', again: 'Toca para la próxima salida', average: 'Promedio', ms: 'ms' },
  pt: { ready: 'Toque para acender as luzes vermelhas', wait: 'Espere o verde…', go: 'Agora!', early: 'Cedo demais!', again: 'Toque para a próxima largada', average: 'Média', ms: 'ms' },
};
const mean = (s: State) => {
  const good = s.list.filter((v): v is number => v !== null);
  return good.length ? Math.round(good.reduce((a, b) => a + b, 0) / good.length) : 0;
};
const lamp = (x: number, color: string) => `<circle cx="${x}" cy="60" r="38" fill="#111317"/><circle cx="${x}" cy="60" r="31" fill="${color}"/><path d="M${x - 18} 48a22 22 0 0 1 22-12" stroke="#fff5" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const game = desk<State>({
  width: 360, height: 460, make, act, tick, css: style, words, timed: true, fast: true,
  stats: (s) => [['level', `${Math.min(ROUNDS, s.list.length + (s.phase === 'seen' ? 0 : 1))}/${ROUNDS}`]],
  detail: (s, w) => `${w.average}: ${mean(s) || '–'} ${w.ms}`,
  key: (_, key) => (key === ' ' || key === 'Enter' ? 'press' : undefined),
  view(s, w) {
    const last = s.list.at(-1);
    const seen = s.phase === 'seen';
    const colors = [0, 1, 2].map((i) => (s.phase === 'go' ? '#35d06a' : s.phase === 'wait' && s.lamps >= i + 1 ? '#f0383f' : '#3a3d47'));
    return [
      box('times', Array.from({ length: ROUNDS }, (_, i) => text(`time${s.list[i] === null ? ' none' : ''}`, s.list[i] === undefined ? '–' : s.list[i] ?? '✕'))),
      { c: `field ${s.phase}${seen && last === null ? ' early' : ''}`, act: 'press', off: s.over, label: s.phase === 'go' ? w.go : s.phase === 'wait' ? w.wait : w.ready, kids: [
        art('lights', '0 0 300 120', `<rect x="4" y="10" width="292" height="100" rx="24" fill="#1c1e24"/>${[60, 150, 240].map((x, i) => lamp(x, colors[i])).join('')}`),
        text('big', seen ? (last === null ? w.early : `${last} ${w.ms}`) : s.phase === 'go' ? w.go : ' '),
        text('say', seen ? (s.over ? '' : w.again) : s.phase === 'ready' ? w.ready : s.phase === 'wait' ? w.wait : ' '),
      ] },
    ];
  },
});

export default game.default;
export const { css } = game;
