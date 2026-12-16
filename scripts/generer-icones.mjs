// Icônes de Coach Pionovitch, dessinées à partir du même SVG que le coach de l'appli,
// photographiées avec Chrome headless.  Usage : node scripts/generer-icones.mjs
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!chrome) throw new Error('Chrome ou Edge introuvable.');
const tmp = join(tmpdir(), 'pionovitch-icones');
mkdirSync(tmp, { recursive: true });

// coach.js est un module du navigateur : on l'empaquette pour Node.
const mod = join(tmp, 'coach.mjs');
await build({ entryPoints: [join(root, 'web/coach.js')], bundle: true, format: 'esm', outfile: mod, logLevel: 'error' });
const { coachSVG } = await import(pathToFileURL(mod).href);

const GOLD = '#E9C46A';
const DARK = '#1E1A16';
const out = join(root, 'assets/images');

// Pion décoratif (ombre portée) derrière le coach.
const pawn = (color) => `<svg viewBox="0 0 100 120" style="position:absolute;left:4%;bottom:0;width:30%;opacity:.9"><path d="M50 8a14 14 0 0 1 9 25c8 4 12 11 12 19H29c0-8 4-15 12-19a14 14 0 0 1 9-25zM36 56h28l5 34H31zM20 96h60l6 16H14z" fill="${color}"/></svg>`;

function page(size, { bg, scale, dy = 0, disc, withPawn }) {
  const w = size * scale;
  return `<!doctype html><html><head><style>html,body{margin:0;width:${size}px;height:${size}px;overflow:hidden;background:${bg || 'transparent'}}
    .box{position:relative;width:${size}px;height:${size}px}
    .disc{position:absolute;inset:0;border-radius:50%;background:${disc}}
    .c{position:absolute;left:${(size - w) / 2}px;top:${(size - w * 1.15) / 2 + dy * size}px;width:${w}px}</style></head>
    <body><div class="box" style="${disc ? 'border-radius:50%;overflow:hidden' : ''}">${disc ? '<div class="disc"></div>' : ''}${withPawn ? pawn('#C9A24A') : ''}<div class="c">${coachSVG('fier')}</div></div></body></html>`;
}

function shoot(name, html, size) {
  const file = join(tmp, name + '.html');
  writeFileSync(file, html);
  const png = join(out, name + '.png');
  rmSync(png, { force: true });
  const profile = join(tmp, 'profil-' + name);
  spawnSync(chrome, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${size},${size}`,
    '--default-background-color=00000000', `--user-data-dir=${profile}`, `--screenshot=${png}`, pathToFileURL(file).href], { stdio: 'ignore', timeout: 120000 });
  rmSync(profile, { recursive: true, force: true });
  console.log(existsSync(png) ? `OK  ${name}` : `ECHEC  ${name}`);
}

// Icône classique et icône Play Store : fond doré plein, coach en grand (coupé en bas, comme un buste).
shoot('icon', page(1024, { bg: GOLD, scale: 0.9, dy: 0.07, withPawn: true }), 1024);
shoot('play-store-icon', page(512, { bg: GOLD, scale: 0.9, dy: 0.07, withPawn: true }), 512);
// Icône adaptative Android : fond doré fourni par app.json, coach dans la zone sûre (66 % du centre).
shoot('adaptive-foreground', page(1024, { scale: 0.6, dy: 0.04 }), 1024);
// Écran de démarrage (fond sombre fourni par app.json) et favicon.
shoot('splash', page(1024, { scale: 0.82, dy: 0.06, disc: GOLD }), 1024);
shoot('favicon', page(48, { bg: GOLD, scale: 0.95, dy: 0.06 }), 48);
