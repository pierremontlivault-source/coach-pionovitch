// Extrait une sélection de problèmes de la base Lichess (CC0) vers web/puzzles.json.
// Usage : node scripts/extract-puzzles.mjs _lichess/lichess_db_puzzle.csv.zst
// Colonnes : PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
// Sortie : [[id, fen, coups, classement, thèmes]] — le 1er coup est celui de l'adversaire.
import fs from 'node:fs';
import zlib from 'node:zlib';
import readline from 'node:readline';

const src = process.argv[2];
const THEMES = ['mateIn1', 'mateIn2', 'mateIn3', 'mateIn4', 'fork', 'pin', 'skewer', 'sacrifice', 'discoveredAttack', 'hangingPiece',
  'promotion', 'underPromotion', 'backRankMate', 'smotheredMate', 'doubleCheck', 'deflection', 'attraction', 'trappedPiece',
  'endgame', 'middlegame', 'opening', 'quietMove', 'defensiveMove', 'capturingDefender', 'interference', 'intermezzo', 'xRayAttack',
  'clearance', 'zugzwang', 'enPassant', 'castling', 'exposedKing', 'kingsideAttack', 'queensideAttack', 'advancedPawn'];
const PAR_TRANCHE = 75; // 600 → 2600 par 100 : 20 tranches
const RESERVE = { mateIn1: 120, mateIn2: 120, mateIn3: 80, fork: 80, sacrifice: 80, underPromotion: 40, pin: 60, skewer: 50, discoveredAttack: 50, endgame: 80, smotheredMate: 25, backRankMate: 60, enPassant: 15, doubleCheck: 30 };

const tranches = {};
const reserve = Object.fromEntries(Object.keys(RESERVE).map((k) => [k, []]));
const pris = new Set();
const out = [];
let lu = 0;

const rl = readline.createInterface({ input: fs.createReadStream(src, { start: Number(process.argv[3] || 0) }).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
for await (const line of rl) {
  if (!lu++) continue;
  const [id, fen, moves, rating, rd, pop, plays, themes] = line.split(',');
  const r = +rating;
  const mv = moves.split(' ');
  if (+pop < 88 || +plays < 800 || +rd > 85 || mv.length > 8 || r < 550 || r > 2700) continue;
  const th = themes.split(' ').filter((t) => THEMES.includes(t));
  const p = [id, fen, moves, r, th.join(' ')];
  const k = Math.min(19, Math.max(0, Math.floor((r - 600) / 100)));
  if ((tranches[k] = tranches[k] || 0) < PAR_TRANCHE) { tranches[k]++; out.push(p); pris.add(id); continue; }
  for (const t of th) {
    if (reserve[t] && reserve[t].length < RESERVE[t] && !pris.has(id)) { reserve[t].push(p); pris.add(id); break; }
  }
  const plein = Object.values(tranches).length === 20 && Object.values(tranches).every((n) => n >= PAR_TRANCHE)
    && Object.entries(reserve).every(([t, l]) => l.length >= RESERVE[t]);
  if (plein) break;
}
for (const l of Object.values(reserve)) out.push(...l);
out.sort((a, b) => a[3] - b[3]);
fs.writeFileSync(new URL('../web/puzzles.json', import.meta.url), JSON.stringify(out));
console.log(`${out.length} problèmes (lignes lues : ${lu})`, Object.fromEntries(Object.entries(reserve).map(([t, l]) => [t, l.length])));
