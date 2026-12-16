// Construit src/game/gameHtml.ts (page unique, hors ligne) à partir de web/ :
// - intègre Stockfish (JS + WASM « lite » mono-thread) dans web/_sf.js,
// - assemble web/main.js + chess.js + chessground avec esbuild,
// - intègre le CSS de chessground et les polices (TTF en base64).
// Usage : npm.cmd run build-game   (à relancer après chaque modification de web/)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = (p) => join(root, 'node_modules', p);

// 1. Stockfish
const sfJs = readFileSync(nm('stockfish/bin/stockfish-19-lite-single.js'), 'utf8');
const sfWasm = readFileSync(nm('stockfish/bin/stockfish-19-lite-single.wasm')).toString('base64');
writeFileSync(join(root, 'web/_sf.js'),
  `// Généré par scripts/build-game.mjs — Stockfish.js (GPL v3), https://github.com/nmrugg/stockfish.js\n` +
  `export const SF_JS = ${JSON.stringify(sfJs)};\nexport const SF_WASM = "${sfWasm}";\n`);

// 2. Code de l'appli
const res = await build({
  entryPoints: [join(root, 'web/main.js')], bundle: true, minify: true, format: 'iife',
  target: ['chrome90'], write: false, legalComments: 'none', charset: 'utf8',
});
const app = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// 3. CSS chessground + polices
const cg = ['chessground.base.css', 'chessground.brown.css', 'chessground.cburnett.css']
  .map((f) => readFileSync(nm('chessground/assets/' + f), 'utf8')).join('\n');
const fonts = [
  ['Bricolage Grotesque', 400, 'bricolage-grotesque/400Regular/BricolageGrotesque_400Regular.ttf'],
  ['Bricolage Grotesque', 500, 'bricolage-grotesque/500Medium/BricolageGrotesque_500Medium.ttf'],
  ['Bricolage Grotesque', 600, 'bricolage-grotesque/600SemiBold/BricolageGrotesque_600SemiBold.ttf'],
  ['Bricolage Grotesque', 700, 'bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.ttf'],
  ['Bricolage Grotesque', 800, 'bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf'],
  ['Playfair Display', 700, 'playfair-display/700Bold/PlayfairDisplay_700Bold.ttf'],
  ['Playfair Display', 800, 'playfair-display/800ExtraBold/PlayfairDisplay_800ExtraBold.ttf'],
];
const faces = fonts.map(([family, weight, file]) => {
  const b64 = readFileSync(nm('@expo-google-fonts/' + file)).toString('base64');
  return `@font-face{font-family:'${family}';font-weight:${weight};font-style:normal;font-display:block;src:url(data:font/ttf;base64,${b64}) format('truetype')}`;
}).join('\n');

let html = readFileSync(join(root, 'web/index.html'), 'utf8');
html = html.replace(/<meta name=viewport[^>]*>/,
  '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">');
html = html.replace('/*__CG_CSS__*/', () => faces + '\n' + cg);
html = html.replace('/*__APP__*/', () => app);
if (html.includes('__APP__') || html.includes('__CG_CSS__')) throw new Error('Remplacement incomplet');

mkdirSync(join(root, 'src/game'), { recursive: true });
writeFileSync(join(root, 'src/game/gameHtml.ts'),
  `// Fichier généré par scripts/build-game.mjs — ne pas modifier à la main.\nexport const GAME_HTML = ${JSON.stringify(html)};\n`);
console.log(`OK : src/game/gameHtml.ts (${Math.round(html.length / 1024)} Ko)`);
