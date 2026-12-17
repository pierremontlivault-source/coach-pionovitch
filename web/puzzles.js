// Mode « Problèmes » : positions tactiques à résoudre (base libre de Lichess, CC0).
// Chaque problème : [id, fen, coups, classement, thèmes]. Le 1er coup est celui de l'adversaire ;
// ensuite le joueur doit trouver chacun de ses coups (le dernier peut être n'importe quel mat).
// Classement du joueur (type Elo), série, record ; modes : suivant (adapté au niveau), thème, problème du jour.
import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import { pickFresh } from './coach.js';
import { frSan } from './analysis.js';
import { byLang, isEn, tr } from './i18n.js';
import PUZZLES from './puzzles.json';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (l) => pickFresh(l);
const KEY = 'analyse-echecs-problemes';
const uciOf = (m) => m.from + m.to + (m.promotion || '');

let ctx;
let cg = null;
let P = null; // problème en cours
const st = Object.assign({ elo: 1000, n: 0, ok: 0, serie: 0, record: 0, faits: [], jour: '' }, (() => {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
})());
function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} }

// ---------- Thèmes ----------
const THEMES = {
  mateIn1: ['Mat en 1', 'Mate in 1'], mateIn2: ['Mat en 2', 'Mate in 2'], mateIn3: ['Mat en 3', 'Mate in 3'], mateIn4: ['Mat en 4', 'Mate in 4'],
  fork: ['Fourchette', 'Fork'], pin: ['Clouage', 'Pin'], skewer: ['Enfilade', 'Skewer'], sacrifice: ['Sacrifice', 'Sacrifice'],
  discoveredAttack: ['Attaque à la découverte', 'Discovered attack'], hangingPiece: ['Pièce en prise', 'Hanging piece'],
  promotion: ['Promotion', 'Promotion'], underPromotion: ['Sous-promotion', 'Underpromotion'], backRankMate: ['Mat du couloir', 'Back-rank mate'],
  smotheredMate: ['Mat à l\'étouffée', 'Smothered mate'], doubleCheck: ['Échec double', 'Double check'], deflection: ['Déviation', 'Deflection'],
  attraction: ['Attraction', 'Attraction'], trappedPiece: ['Pièce piégée', 'Trapped piece'], endgame: ['Finale', 'Endgame'],
  middlegame: ['Milieu de partie', 'Middlegame'], opening: ['Ouverture', 'Opening'], quietMove: ['Coup tranquille', 'Quiet move'],
  defensiveMove: ['Coup défensif', 'Defensive move'], capturingDefender: ['Élimination du défenseur', 'Capturing the defender'],
  interference: ['Interception', 'Interference'], intermezzo: ['Coup intermédiaire', 'Intermezzo'], xRayAttack: ['Attaque rayon X', 'X-ray attack'],
  clearance: ['Dégagement', 'Clearance'], zugzwang: ['Zugzwang', 'Zugzwang'], enPassant: ['Prise en passant', 'En passant'],
  castling: ['Roque', 'Castling'], exposedKing: ['Roi exposé', 'Exposed king'], kingsideAttack: ['Attaque à l\'aile roi', 'Kingside attack'],
  queensideAttack: ['Attaque à l\'aile dame', 'Queenside attack'], advancedPawn: ['Pion avancé', 'Advanced pawn'],
};
const themeNom = (t) => (THEMES[t] ? THEMES[t][isEn() ? 1 : 0] : t);
const CHOIX = ['mateIn1', 'mateIn2', 'mateIn3', 'fork', 'pin', 'skewer', 'sacrifice', 'discoveredAttack', 'backRankMate', 'smotheredMate', 'doubleCheck', 'underPromotion', 'endgame'];

// ---------- Répliques du coach ----------
const L = {
  debut: {
    moqueur: ['À toi. Il y a un coup gagnant. Un seul. Bonne chance.', 'Ton adversaire vient de faire une bêtise. Punis-le.', 'Trouve le coup. Je ne chronomètre pas… quoique.', 'Regarde bien. Les échecs, les prises, les menaces. Dans cet ordre.'],
    gentil: ['Prends ton temps, il y a un très beau coup à trouver !', 'Observe bien la position, je suis sûr que tu vas trouver.', 'Un joli problème pour toi ! Regarde d\'abord les échecs et les prises.'],
    serieux: ['Trouve le meilleur coup.', 'Position tactique : cherche le coup gagnant.'],
    extreme: ['Allez, rate-le. Je sais que tu en es capable.', 'Un coup gagnant. Toi. Ha.', 'Même mon chat a résolu celui-là. Hier. En dormant.', 'Vas-y, déçois-moi. Comme d\'habitude.'],
  },
  bon: {
    moqueur: ['Bien. Continue, ce n\'est pas fini.', 'Oui… et ensuite ?', 'Pas mal. La suite, maintenant.'],
    gentil: ['Bravo ! Continue comme ça !', 'Excellent ! Encore un effort, tu y es presque.'],
    serieux: ['Correct. Continue.'],
    extreme: ['Coup de chance. Voyons la suite.', 'Bon. Ne t\'emballe pas, ce n\'est pas fini.', 'Même un singe trouve un coup sur deux. Le suivant ?'],
  },
  resolu: {
    moqueur: ['Résolu ! Je suis presque impressionné. Presque.', 'Bravo. Tu vois, quand tu réfléchis…', 'Joli ! Je le note dans mon carnet.'],
    gentil: ['Bravo, magnifique ! Tu as tout trouvé !', 'Superbe ! Tu progresses à vue d\'œil !', 'Quelle belle combinaison, je suis fier de toi !'],
    serieux: ['Problème résolu.', 'Solution trouvée.'],
    extreme: ['Résolu. Le problème devait être trop facile.', 'Bon. Même une pendule arrêtée donne l\'heure juste deux fois par jour.', 'Bravo. Tu as eu de la chance, avoue.'],
  },
  resoluApres: {
    moqueur: ['Résolu… au bout du compte. Il t\'en a fallu, des essais.', 'Trouvé, enfin. Je commençais à m\'endormir.'],
    gentil: ['Tu as trouvé ! Se tromper puis trouver, c\'est comme ça qu\'on apprend.', 'Bravo d\'avoir persévéré !'],
    serieux: ['Résolu après une erreur.'],
    extreme: ['Résolu. Après combien d\'essais ? Ne réponds pas, j\'ai honte pour toi.', 'Trouvé au hasard, à force de cliquer partout. Bravo.'],
  },
  rate: {
    moqueur: ['Non. Essaie encore, et cette fois, regarde l\'échiquier.', 'Raté ! Ce coup ne fait peur à personne.', 'Hmm, non. Il y a beaucoup mieux.'],
    gentil: ['Pas tout à fait ! Il y a encore mieux, essaie encore.', 'Presque ! Cherche un coup plus fort.', 'Ce n\'est pas ça, mais tu n\'en es pas loin. Regarde les échecs et les prises !'],
    serieux: ['Incorrect. Réessaie.', 'Ce n\'est pas le meilleur coup.'],
    extreme: ['Alerte, coup pourri. Recommence.', 'C\'est une blague ??? Rejoue. Mieux. Beaucoup mieux.', 'Arrête les échecs. Bon, essaie encore une fois, pour rire.', 'Non. NON. Tu le fais exprès ?'],
  },
  indice: {
    moqueur: ['Indice : regarde {p} en {sq}. Je ne fais pas tout, hein.', 'Pssst… {p} en {sq}.'],
    gentil: ['Petit coup de pouce : {p} en {sq} a un rôle à jouer !'],
    serieux: ['Pièce à jouer : {p} en {sq}.'],
    extreme: ['{P} en {sq}. Et si tu rates encore, je démissionne.'],
  },
  solution: {
    moqueur: ['Voilà la solution. Mémorise-la, elle reviendra.'],
    gentil: ['Voici la solution. Regarde bien, la prochaine fois tu la trouveras !'],
    serieux: ['Solution affichée.'],
    extreme: ['La solution. Tu ne l\'aurais pas trouvée avant 2040.'],
  },
};
const L_EN = {
  debut: {
    moqueur: ['Your turn. There is a winning move. Just one. Good luck.', 'Your opponent just did something silly. Punish it.', 'Find the move. I am not timing you… or am I.', 'Look carefully. Checks, captures, threats. In that order.'],
    gentil: ['Take your time, there is a beautiful move to find!', 'Look closely at the position, I am sure you will find it.', 'A nice puzzle for you! Look at checks and captures first.'],
    serieux: ['Find the best move.', 'Tactical position: look for the winning move.'],
    extreme: ['Go on, miss it. I know you can.', 'A winning move. You. Ha.', 'Even my cat solved this one. Yesterday. Asleep.', 'Go on, disappoint me. As usual.'],
  },
  bon: {
    moqueur: ['Good. Keep going, it is not over.', 'Yes… and then?', 'Not bad. Now the follow-up.'],
    gentil: ['Bravo! Keep it up!', 'Excellent! One more effort, you are nearly there.'],
    serieux: ['Correct. Continue.'],
    extreme: ['Lucky. Let\'s see the rest.', 'Fine. Don\'t get excited, it is not over.', 'Even a monkey gets one move in two. Next?'],
  },
  resolu: {
    moqueur: ['Solved! I am almost impressed. Almost.', 'Bravo. See, when you think…', 'Nice! I am writing it down in my notebook.'],
    gentil: ['Bravo, magnificent! You found everything!', 'Superb! You are improving fast!', 'What a lovely combination, I am proud of you!'],
    serieux: ['Puzzle solved.', 'Solution found.'],
    extreme: ['Solved. The puzzle must have been too easy.', 'Fine. Even a stopped clock is right twice a day.', 'Bravo. You got lucky, admit it.'],
  },
  resoluApres: {
    moqueur: ['Solved… eventually. That took a few tries.', 'Found it, finally. I was dozing off.'],
    gentil: ['You found it! Making a mistake then finding it is how we learn.', 'Well done for persevering!'],
    serieux: ['Solved after a mistake.'],
    extreme: ['Solved. After how many tries? Don\'t answer, I am embarrassed for you.', 'Found at random by clicking everywhere. Bravo.'],
  },
  rate: {
    moqueur: ['No. Try again, and this time, look at the board.', 'Missed! That move scares nobody.', 'Hmm, no. There is much better.'],
    gentil: ['Not quite! There is something better, try again.', 'Nearly! Look for a stronger move.', 'Not that one, but you are close. Look at checks and captures!'],
    serieux: ['Incorrect. Try again.', 'That is not the best move.'],
    extreme: ['Alert, rotten move. Start again.', 'Is this a joke??? Play again. Better. Much better.', 'Quit chess. Fine, try once more, for a laugh.', 'No. NO. Are you doing this on purpose?'],
  },
  indice: {
    moqueur: ['Hint: look at {p} on {sq}. I am not doing everything, eh.', 'Psst… {p} on {sq}.'],
    gentil: ['A little nudge: {p} on {sq} has a role to play!'],
    serieux: ['Piece to move: {p} on {sq}.'],
    extreme: ['{P} on {sq}. And if you miss again, I resign.'],
  },
  solution: {
    moqueur: ['There is the solution. Memorise it, it will come back.'],
    gentil: ['Here is the solution. Look carefully, next time you will find it!'],
    serieux: ['Solution shown.'],
    extreme: ['The solution. You would not have found it before 2040.'],
  },
};
const PIECE_FR = { p: 'ton pion', n: 'ton cavalier', b: 'ton fou', r: 'ta tour', q: 'ta dame', k: 'ton roi' };
const PIECE_EN = { p: 'your pawn', n: 'your knight', b: 'your bishop', r: 'your rook', q: 'your queen', k: 'your king' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function line(key, vars = {}) {
  const T = byLang(L, L_EN)[key];
  return pick(T[ctx.settings.tone] || T.moqueur).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
function say(expr, text, anim = 'nod', instant = false) {
  ctx.setCoach($('#pzCoach'), ctx.settings.tone === 'serieux' ? 'sage' : expr, anim);
  ctx.say($('#pzBubble'), text, instant);
}

// ---------- Choix d'un problème ----------
function choisir(theme) {
  const faits = new Set(st.faits);
  const base = PUZZLES.filter((p) => !faits.has(p[0]) && (!theme || p[4].split(' ').includes(theme)));
  const pool = base.length ? base : PUZZLES.filter((p) => !theme || p[4].split(' ').includes(theme));
  for (const w of [120, 200, 350, 600, 5000]) {
    const near = pool.filter((p) => Math.abs(p[3] - st.elo) <= w);
    if (near.length >= (w < 5000 ? 5 : 1)) return near[Math.floor(Math.random() * near.length)];
  }
  return pool[Math.floor(Math.random() * pool.length)];
}
const today = () => new Date().toISOString().slice(0, 10);
function duJour() {
  const d = today();
  let h = 0;
  for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  // Un problème de niveau moyen (1300–1900), le même pour tout le monde ce jour-là.
  const moyens = PUZZLES.filter((p) => p[3] >= 1300 && p[3] <= 1900);
  return moyens[h % moyens.length];
}

// ---------- Accueil des problèmes ----------
export function openHub() {
  ctx.show('puzzleHub');
  const taux = st.n ? Math.round((st.ok / st.n) * 100) : 0;
  $('#pzStats').innerHTML = `<div class="accBox"><div class="v">${st.elo}</div><div class="l">${tr('Mon classement', 'My rating')}</div></div>`
    + `<div class="accBox"><div class="v">${st.ok}<small style="font-size:.5em;opacity:.7"> / ${st.n}</small></div><div class="l">${tr('Résolus', 'Solved')} · ${taux} %</div></div>`
    + `<div class="accBox"><div class="v">🔥 ${st.serie}</div><div class="l">${tr('Série', 'Streak')} · ${tr('record', 'best')} ${st.record}</div></div>`;
  $('#pzThemes').innerHTML = CHOIX.map((t) => `<button class="chip" data-t="${t}">${themeNom(t)}</button>`).join('');
  $$('#pzThemes .chip').forEach((b) => b.addEventListener('click', () => start(choisir(b.dataset.t), { theme: b.dataset.t })));
  const fait = st.jour === today();
  $('#pzDaily').innerHTML = `📅 ${tr('Problème du jour', 'Puzzle of the day')} <small>${fait ? tr('✓ résolu aujourd\'hui', '✓ solved today') : tr('le même pour tout le monde', 'the same for everyone')}</small>`;
  ctx.setCoach($('#pzHubCoach'), st.serie >= 5 ? 'fier' : 'neutre', 'nod');
  const T = {
    moqueur: [tr('Des problèmes, des vrais. Montre-moi si tu sais calculer.', 'Puzzles, real ones. Show me whether you can calculate.')],
    gentil: [tr('Les problèmes, c\'est le meilleur moyen de progresser. Allez, on s\'entraîne ensemble !', 'Puzzles are the best way to improve. Come on, let\'s train together!')],
    serieux: [tr('Entraînement tactique. Ton classement s\'adapte à tes résultats.', 'Tactical training. Your rating adapts to your results.')],
    extreme: [tr('Des problèmes. Pour toi. Je vais bien rigoler.', 'Puzzles. For you. This will be hilarious.')],
  };
  ctx.say($('#pzHubBubble'), pick(T[ctx.settings.tone] || T.moqueur));
}

// ---------- Partie ----------
function setupBoard() {
  if (cg) return;
  cg = Chessground($('#pzBoard'), {
    coordinates: true, animation: { enabled: true, duration: 260 },
    movable: { free: false, showDests: true, events: { after: (o, d) => onUserMove(o, d) } },
    premovable: { enabled: false }, draggable: { enabled: true, showGhost: true },
    drawable: { enabled: false, visible: true }, highlight: { lastMove: true, check: true },
  });
}
function dests(c) {
  const m = new Map();
  for (const mv of c.moves({ verbose: true })) {
    if (!m.has(mv.from)) m.set(mv.from, []);
    m.get(mv.from).push(mv.to);
  }
  return m;
}
function draw(shapes = []) {
  const c = P.chess;
  const mine = !P.done && !P.busy && c.turn() === P.color;
  cg.set({
    fen: c.fen(), orientation: P.color === 'w' ? 'white' : 'black', turnColor: c.turn() === 'w' ? 'white' : 'black',
    lastMove: P.last || undefined, check: c.inCheck() ? (c.turn() === 'w' ? 'white' : 'black') : false,
    movable: { color: mine ? (P.color === 'w' ? 'white' : 'black') : undefined, dests: mine ? dests(c) : new Map() },
    drawable: { autoShapes: shapes },
  });
}
function playUci(u) {
  const m = P.chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  P.last = [m.from, m.to];
  return m;
}

async function start(pz, opts = {}) {
  if (!pz) return;
  const gen = (P ? P.gen : 0) + 1;
  const chess = new Chess(pz[1]);
  P = {
    gen, pz, chess, moves: pz[2].split(' '), step: 0, color: chess.turn() === 'w' ? 'b' : 'w',
    theme: opts.theme || null, daily: !!opts.daily, failed: false, counted: false, hint: 0, busy: true, done: false, last: null,
  };
  ctx.show('puzzleGame');
  setupBoard();
  $('#pzTitle').textContent = P.daily ? tr('Problème du jour', 'Puzzle of the day') : P.theme ? themeNom(P.theme) : tr('Problème', 'Puzzle');
  $('#pzInfo').textContent = tr('Classement', 'Rating') + ' ' + st.elo;
  $('#pzActs').innerHTML = `<button class="btn alt" id="pzHint">💡 ${tr('Indice', 'Hint')}</button><button class="btn dark" id="pzSol">👁 ${tr('Solution', 'Solution')}</button>`;
  $('#pzHint').addEventListener('click', hint);
  $('#pzSol').addEventListener('click', solution);
  $('#pzTurn').textContent = '';
  draw();
  say('pensif', line('debut'), 'tilt');
  await sleep(800);
  if (!P || P.gen !== gen) return;
  playUci(P.moves[0]);
  P.step = 1;
  P.busy = false;
  ctx.sfx.click();
  draw();
  const mat = (P.theme || '').startsWith('mateIn') ? ` · ${themeNom(P.theme)}` : '';
  $('#pzTurn').textContent = (P.color === 'w' ? tr('Trait aux Blancs', 'White to move') : tr('Trait aux Noirs', 'Black to move')) + mat;
}

function askPromotion(color) {
  return new Promise((res) => {
    const S = color === 'w' ? { q: '♕', r: '♖', b: '♗', n: '♘' } : { q: '♛', r: '♜', b: '♝', n: '♞' };
    $('#promoRow').innerHTML = Object.entries(S).map(([k, s]) => `<button data-p="${k}">${s}</button>`).join('');
    $('#playPromo').classList.add('on');
    $('#playPromo').onclick = (e) => {
      const b = e.target.closest('[data-p]');
      if (!b && e.target.id !== 'playPromo') return;
      $('#playPromo').classList.remove('on');
      $('#playPromo').onclick = null;
      res(b ? b.dataset.p : null);
    };
  });
}

async function onUserMove(orig, dest) {
  if (!P || P.done || P.busy) return;
  const gen = P.gen;
  const piece = P.chess.get(orig);
  let promotion;
  if (piece && piece.type === 'p' && (dest[1] === '8' || dest[1] === '1')) {
    promotion = await askPromotion(P.color);
    if (!promotion) { draw(); return; }
  }
  if (!P || P.gen !== gen) return;
  const uci = orig + dest + (promotion || '');
  const attendu = P.moves[P.step];
  const dernier = P.step === P.moves.length - 1;
  const test = new Chess(P.chess.fen());
  let m;
  try { m = test.move({ from: orig, to: dest, promotion }); } catch { draw(); return; }
  // Bon coup : celui de la solution, ou n'importe quel mat au dernier coup.
  if (uci === attendu || (dernier && test.isCheckmate())) {
    playUci(uciOf(m));
    P.step++;
    if (P.step >= P.moves.length) return solved();
    P.busy = true;
    draw();
    ctx.sfx.ding();
    say('content', line('bon'), 'nod', true);
    await sleep(550);
    if (!P || P.gen !== gen) return;
    playUci(P.moves[P.step]);
    P.step++;
    P.busy = false;
    ctx.sfx.click();
    draw();
    return;
  }
  // Mauvais coup : on le montre un instant, puis la pièce revient.
  fail();
  P.busy = true;
  cg.set({ fen: test.fen(), lastMove: [orig, dest], movable: { dests: new Map() } });
  ctx.sfx.hmm();
  say(ctx.settings.tone === 'extreme' ? 'furieux' : ctx.settings.tone === 'gentil' ? 'bienveillant' : 'doute', line('rate'), ctx.settings.tone === 'extreme' ? 'shake' : 'nod');
  await sleep(700);
  if (!P || P.gen !== gen) return;
  P.busy = false;
  draw();
}

// Un problème compte une seule fois : raté dès la première erreur, l'indice ou la solution.
function compter(ok) {
  if (P.counted) return 0;
  P.counted = true;
  const exp = 1 / (1 + 10 ** ((P.pz[3] - st.elo) / 400));
  const K = st.n < 20 ? 40 : 20;
  const d = Math.round(K * ((ok ? 1 : 0) - exp));
  st.elo = Math.max(400, st.elo + d);
  st.n++;
  if (ok) { st.ok++; st.serie++; st.record = Math.max(st.record, st.serie); } else st.serie = 0;
  st.faits = [...st.faits.filter((x) => x !== P.pz[0]), P.pz[0]].slice(-800);
  save();
  P.delta = d;
  return d;
}
function fail() { if (!P.failed) { P.failed = true; compter(false); } }

function solved() {
  P.done = true;
  if (!P.failed) compter(true);
  if (P.daily) { st.jour = today(); save(); }
  draw();
  const net = !P.failed;
  if (net) { ctx.confetti(); ctx.sfx.fanfare(); }
  else ctx.sfx.ding();
  say(net ? (ctx.settings.tone === 'extreme' ? 'blase' : 'extase') : ctx.settings.tone === 'extreme' ? 'blase' : 'content', line(net ? 'resolu' : 'resoluApres'), net ? 'jump' : 'nod');
  finish(true);
}

function hint() {
  if (!P || P.done || P.busy) return;
  const u = P.moves[P.step];
  fail();
  P.hint++;
  if (P.hint === 1) {
    const pc = P.chess.get(u.slice(0, 2));
    const p = (isEn() ? PIECE_EN : PIECE_FR)[pc.type];
    say('pensif', line('indice', { p, P: cap(p), sq: u.slice(0, 2) }), 'tilt');
    draw([{ orig: u.slice(0, 2), brush: 'green' }]);
  } else {
    const c = new Chess(P.chess.fen());
    const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    say('pensif', (isEn() ? m.san : frSan(m.san)) + ' !', 'tilt', true);
    draw([{ orig: u.slice(0, 2), dest: u.slice(2, 4), brush: 'green' }]);
  }
}

async function solution() {
  if (!P || P.done || P.busy) return;
  const gen = P.gen;
  fail();
  P.busy = true;
  P.done = true;
  say('sage', line('solution'), 'nod');
  while (P && P.gen === gen && P.step < P.moves.length) {
    const u = P.moves[P.step];
    draw([{ orig: u.slice(0, 2), dest: u.slice(2, 4), brush: 'green' }]);
    await sleep(650);
    if (!P || P.gen !== gen) return;
    playUci(u);
    P.step++;
    ctx.sfx.click();
    draw();
    await sleep(450);
  }
  if (!P || P.gen !== gen) return;
  finish(false);
}

function finish(ok) {
  P.busy = false;
  const d = P.delta || 0;
  const th = P.pz[4].split(' ').filter((t) => THEMES[t] && !['middlegame', 'opening', 'endgame'].includes(t)).slice(0, 3).map(themeNom).join(' · ');
  $('#pzTurn').innerHTML = `${ok ? '✅ ' + tr('Résolu', 'Solved') : '❌ ' + tr('Raté', 'Missed')} · ${tr('problème', 'puzzle')} ${P.pz[3]}${th ? ' · ' + th : ''}`;
  $('#pzInfo').innerHTML = `${tr('Classement', 'Rating')} ${st.elo} <b style="color:${d >= 0 ? '#7FB069' : '#E07A5F'}">${d >= 0 ? '+' : ''}${d}</b>${st.serie >= 2 ? ` · 🔥 ${st.serie}` : ''}`;
  $('#pzActs').innerHTML = `<button class="btn" id="pzNext">${tr('Problème suivant ▶', 'Next puzzle ▶')}</button><button class="btn dark" id="pzBack">🧩 ${tr('Menu', 'Menu')}</button>`;
  $('#pzNext').addEventListener('click', () => start(choisir(P.theme), { theme: P.theme }));
  $('#pzBack').addEventListener('click', () => { P = null; openHub(); });
}

export function puzzleBack() {
  if (!P) { ctx.show('home'); return true; }
  P = null;
  openHub();
  return true;
}

export function initPuzzles(c) {
  ctx = c;
  $('#btnPuzzles').addEventListener('click', openHub);
  $('#pzGo').addEventListener('click', () => start(choisir(null)));
  $('#pzDaily').addEventListener('click', () => start(duJour(), { daily: true }));
  $$('[data-zback]').forEach((b) => b.addEventListener('click', () => { if (ctx.current() === 'puzzleHub') { P = null; ctx.show('home'); } else puzzleBack(); }));
}
