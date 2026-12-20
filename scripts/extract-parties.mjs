// Choisit de vraies parties de la base Lichess (CC0) pour le jeu « Devine le Elo » → web/parties.json.
// Usage : node scripts/extract-parties.mjs parties.pgn.zst
// Le fichier peut être seulement le début d'un fichier mensuel (la fin coupée est ignorée).
// Aucun pseudo ni lien n'est gardé.
// Sortie : [[elo blancs, elo noirs, cadence, résultat, coups SAN, précision B, précision N, gaffes B, gaffes N]]
import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const PAR_TRANCHE = 14; // par tranche de 100 points
const MIN = 600; const MAX = 2700;
const tranches = {};
const gain = (cp) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);

// Précision et gaffes de chaque joueur, à partir des évaluations présentes dans la partie.
function mesurer(txt, plies) {
  const evs = [...txt.matchAll(/\[%eval ([^\]]+)\]/g)].map((m) => (m[1][0] === '#' ? (m[1][1] === '-' ? 0 : 100) : gain(parseFloat(m[1]) * 100)));
  if (evs.length < plies - 1) return null;
  const s = [[], []]; const g = [0, 0];
  let av = gain(15);
  evs.slice(0, plies).forEach((w, i) => {
    const perte = Math.max(0, i % 2 ? w - av : av - w);
    s[i % 2].push(Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * perte) - 3.1669)));
    if (perte >= 20) g[i % 2]++;
    av = w;
  });
  const moy = (l) => Math.round(l.reduce((a, b) => a + b, 0) / l.length);
  return [moy(s[0]), moy(s[1]), g[0], g[1]];
}

function garder(h, txt) {
  const a = +h.WhiteElo; const b = +h.BlackElo;
  if (!a || !b || Math.abs(a - b) > 80) return;
  if (h.Termination !== 'Normal' || h.WhiteTitle === 'BOT' || h.BlackTitle === 'BOT') return;
  if (Math.abs(+h.WhiteRatingDiff || 0) > 20 || Math.abs(+h.BlackRatingDiff || 0) > 20) return; // classement encore provisoire
  const [base, inc] = (h.TimeControl || '').split('+').map(Number);
  if (!(base >= 180)) return; // ni bullet, ni par correspondance
  if (!txt.includes('%eval')) return;
  const m = Math.round((a + b) / 2);
  const t = Math.floor(m / 100) * 100;
  if (t < MIN || t >= MAX) return;
  const L = (tranches[t] ||= []);
  if (L.length >= PAR_TRANCHE) return;
  const sans = txt.replace(/\{[^}]*\}/g, ' ').replace(/\d+\.+/g, ' ').replace(/[?!]/g, '').split(/\s+/).filter((x) => x && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(x));
  if (sans.length < 36 || sans.length > 130) return;
  const q = mesurer(txt, sans.length);
  if (!q) return;
  // On écarte les parties trompeuses : débutants presque parfaits, très forts joueurs dans un mauvais jour.
  const prec = (q[0] + q[1]) / 2;
  if (prec > 78 + Math.max(0, m - 600) / 75 || prec < 60 + Math.max(0, m - 600) / 90) return;
  const c = new Chess();
  try { for (const s of sans) c.move(s); } catch { return; }
  L.push([a, b, `${base / 60}+${inc}`, h.Result, c.history().join(' '), ...q]);
}

// Le fichier est une suite de blocs zstd ; avant chacun, un petit bloc de 12 octets donne sa taille.
const buf = fs.readFileSync(process.argv[2]);
let h = {}; let lues = 0; let reste = Buffer.alloc(0);
for (let p = 0; p + 12 < buf.length;) {
  if (buf.readUInt32LE(p) !== 0x184D2A50) throw new Error('Format inattendu à ' + p);
  const n = buf.readUInt32LE(p + 8);
  p += 12;
  if (p + n > buf.length) break; // dernier bloc coupé
  const d = Buffer.concat([reste, zlib.zstdDecompressSync(buf.subarray(p, p + n))]);
  p += n;
  const k = d.lastIndexOf(10) + 1;
  reste = d.subarray(k);
  for (const l of d.toString('utf8', 0, k).split('\n')) {
    if (l[0] === '[') { const m = l.match(/^\[(\w+) "(.*)"\]\r?$/); if (m) h[m[1]] = m[2]; } else if (l.trim()) { lues++; garder(h, l); h = {}; }
  }
}

const out = Object.keys(tranches).sort((x, y) => x - y).flatMap((t) => tranches[t]);
fs.writeFileSync(fileURLToPath(new URL('../web/parties.json', import.meta.url)), '[\n' + out.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log(`${lues} parties lues, ${out.length} gardées`);
for (const t of Object.keys(tranches)) {
  const L = tranches[t]; const moy = (i) => (L.reduce((s, x) => s + x[i] + x[i + 1], 0) / (2 * L.length)).toFixed(1);
  console.log(`${t} : ${L.length} parties · précision ${moy(5)} · gaffes ${moy(7)}`);
}
