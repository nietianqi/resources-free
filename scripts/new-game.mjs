// Creates a draft game: pnpm new:game my-new-game
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const slug = process.argv[2];
if (['site', 'page'].includes(slug) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) {
  console.error('Usage: pnpm new:game my-new-game (lower case letters, digits and hyphens)');
  process.exit(1);
}
const dir = fileURLToPath(new URL(`../packages/games/src/${slug}/`, import.meta.url));
if (existsSync(dir)) {
  console.error(`${slug} already exists`);
  process.exit(1);
}
const title = slug.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');
const manifest = {
  status: 'draft',
  category: 'arcade',
  tags: ['casual'],
  added: new Date().toISOString().slice(0, 10),
  rank: 999,
  color: '#12343b',
  scoreUnit: 'score',
  scoreOrder: 'high',
  input: ['keyboard', 'mouse', 'touch'],
  source: { type: 'internal' },
  i18n: {
    en: {
      title: title.length < 2 ? title + ' Game' : title,
      tagline: 'One sentence that says what the player does.',
      description: 'Two or three sentences on what makes this game worth a try. Replace this text.',
      howTo: ['First rule.', 'Second rule.'],
      tips: ['One useful tip.'],
      index: false,
    },
  },
};
const main = `import { h, type GameMain } from '@gp/game-sdk';
import css from './style.css?inline';

const main: GameMain = (shell) => {
  const { client } = shell;
  let score = 0;
  const button = h('button', { type: 'button', class: 'gp-cta', onclick: () => {
    score++;
    shell.stat('score', score);
    shell.sound('score');
    client.submitScore(score);
  } }, '+1');
  shell.stage.append(button);
  shell.stat('score', score);
  client.start();
};
export { css };
export default main;
`;
mkdirSync(dir);
writeFileSync(`${dir}game.json`, `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync(`${dir}main.ts`, main);
writeFileSync(`${dir}style.css`, ':root { --bg: #12343b; --panel: #1c464e; --muted: #a9c3c6; }\n');
writeFileSync(`${dir}cover.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><rect width="640" height="400" fill="#12343b"/><circle cx="320" cy="200" r="90" fill="#ffc933"/></svg>\n`);
console.log(`Created packages/games/src/${slug}. Drafts show up in "pnpm dev" only. Set "status" to "published" when it is ready, and "index" to true for each language that meets the standard in the README.`);
