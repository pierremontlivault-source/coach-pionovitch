// Mode « Jouer » : une vraie partie sur l'échiquier.
// - contre l'ordinateur (Stockfish, 8 niveaux, pendule facultative) ;
// - contre le coach : Maître Pionovitch joue contre toi et commente chacun de tes coups
//   (badge, explication « Pourquoi ? », indice, reprise du coup) ;
// - contre un ami en ligne (online.js).
import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import { classInfo, moveExpr, moveLine, pickFresh, verdict } from './coach.js';
import { VAL, frSan, isObvious, isSacrifice, materielPerdu, uciToSan, winWhite } from './analysis.js';
import { explain } from './explain.js';
import { byLang, isEn, tr } from './i18n.js';
import { VarChess, depart960, roquesDe, RESERVE, ORDRE_PIECES, casesPosables, posable, fenPlacement, posePc, pieceImposee } from './varchess.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (l) => pickFresh(l);
const KEY = 'analyse-echecs-jouer';
const lineWin = (l) => (!l ? 50 : l.mate != null ? (l.mate > 0 ? 100 : 0) : winWhite({ cp: l.cp }));
const uciOf = (m) => m.from + m.to + (m.promotion || '');
const accuracyOf = (loss) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

// Niveaux de l'ordinateur (et du coach quand il joue contre toi).
// rand = part de coups joués au hasard, pour que les premiers niveaux restent battables.
export const NIVEAUX = [
  { elo: 600, skill: 0, depth: 1, ms: 200, rand: 0.35, fr: 'Débutant', en: 'Beginner' },
  { elo: 800, skill: 0, depth: 2, ms: 250, rand: 0.15, fr: 'Novice', en: 'Novice' },
  { elo: 1000, skill: 3, depth: 3, ms: 300, rand: 0.05, fr: 'Amateur', en: 'Amateur' },
  { elo: 1200, skill: 6, depth: 5, ms: 400, rand: 0, fr: 'Joueur de club', en: 'Club player' },
  { elo: 1500, skill: 10, depth: 7, ms: 500, rand: 0, fr: 'Confirmé', en: 'Advanced' },
  { elo: 1800, skill: 14, depth: 9, ms: 700, rand: 0, fr: 'Expert', en: 'Expert' },
  { elo: 2100, skill: 17, depth: 12, ms: 900, rand: 0, fr: 'Maître', en: 'Master' },
  { elo: 2500, skill: 20, depth: 15, ms: 1200, rand: 0, fr: 'Grand maître', en: 'Grandmaster' },
];
const nivNom = (n) => (isEn() ? n.en : n.fr);

let ctx; // fonctions partagées avec main.js
let cg = null;
let G = null; // partie en cours
let online = null; // module en ligne (online.js), branché par initPlay
let clockT = null;

const prefs = Object.assign({ opp: 'coach', niv: 2, couleur: 'h', cad: '0' }, (() => {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
})());
function savePrefs() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} }

// ---------- Répliques du coach ----------
const L = {
  intro: {
    moqueur: ['Bien. Jouons. Je commente chacun de tes coups, même ceux que tu préférerais oublier.', 'Installe-toi. Je joue contre toi ET je te juge. Double peine.', 'Une partie contre moi ? Courageux. Je vais tout commenter, prépare-toi.'],
    gentil: ['On joue ensemble ! Je t\'explique chaque coup, et si tu bloques, demande-moi un indice.', 'Quelle joie de jouer avec toi ! Prends ton temps, je suis là pour t\'aider.', 'Allez, une belle partie ! Je te guide à chaque coup.'],
    serieux: ['Partie commentée. Chaque coup sera évalué.', 'Je joue et j\'évalue chacun de tes coups.'],
    extreme: ['Tu veux jouer contre MOI ? Bon. Je vais commenter. Tu vas souffrir.', 'Assieds-toi. Je vais démolir ta position et ton moral, dans cet ordre.', 'Encore toi ? Allez, qu\'on en finisse.'],
  },
  hint1: {
    moqueur: ['Regarde du côté de {p} en {sq}… Je n\'en dis pas plus. Enfin, si tu insistes…', 'Un indice ? Bon. {P} en {sq} a une idée. Toi, pas encore.', 'Pssst. {P} en {sq}. Ne le répète à personne.'],
    gentil: ['Regarde bien {p} en {sq}, je crois qu\'il y a quelque chose de beau à faire !', 'Petit indice : {p} en {sq} peut jouer un rôle important.', 'Et si tu jouais avec {p} en {sq} ? Cherche un peu, tu vas trouver !'],
    serieux: ['Pièce à jouer : {p} en {sq}.', 'Regarde {p} en {sq}.'],
    extreme: ['{P} en {sq}. Même avec ça, tu vas trouver le moyen de rater.', 'Indice : {p} en {sq}. Tu veux aussi que je joue à ta place ?'],
  },
  hint2: {
    moqueur: ['Bon, joue {san}. Voilà, je t\'ai mâché tout le travail.', '{san}. Tu me dois un thé.', 'Le coup, c\'est {san}. Tu aurais trouvé… dans trois semaines.'],
    gentil: ['Le meilleur coup ici, c\'est {san}. Regarde bien pourquoi, tu le trouveras tout seul la prochaine fois !', 'Essaie {san} : c\'est le coup que je jouerais.'],
    serieux: ['Meilleur coup : {san}.'],
    extreme: ['{san}. Voilà. Je joue à ta place maintenant. Bravo à moi.', 'Joue {san}, et ne me remercie pas, ça me fatigue.'],
  },
  reprise: {
    moqueur: ['On reprend… Comme si de rien n\'était. Je n\'ai rien vu. Enfin, si, tout.', 'Retour en arrière ! Dans la vraie vie, ça ne marche pas, hein.', 'Bon, d\'accord, on efface. Mais je garde le souvenir.'],
    gentil: ['Bien sûr, on reprend ! C\'est comme ça qu\'on apprend.', 'Aucun souci, essaie autre chose. Je suis sûr que tu vas trouver !'],
    serieux: ['Coup repris.'],
    extreme: ['Tu reprends ton coup ? En tournoi, on t\'aurait sorti de la salle.', 'Repris. Je note. Je note tout.'],
  },
  nulleOui: {
    moqueur: ['Nulle ? Bon, d\'accord. La position est équilibrée, je ne vais pas m\'acharner.'],
    gentil: ['Nulle acceptée ! Belle partie, bien équilibrée.'],
    serieux: ['Nulle acceptée : position équilibrée.'],
    extreme: ['Nulle. J\'accepte uniquement parce que je m\'ennuie.'],
  },
  nulleNon: {
    moqueur: ['Nulle ? Non merci. Je sens que tu vas encore gaffer.', 'Pas de nulle. On continue, ça m\'amuse trop.'],
    gentil: ['Je préfère continuer encore un peu, la partie est intéressante !'],
    serieux: ['Nulle refusée : la position n\'est pas équilibrée.'],
    extreme: ['Une nulle ? Tu rêves. Je veux te voir souffrir jusqu\'au bout.'],
  },
};
const L_EN = {
  intro: {
    moqueur: ['Right. Let\'s play. I will comment on every move, even the ones you would rather forget.', 'Sit down. I play against you AND I judge you. Double trouble.', 'A game against me? Brave. I will comment on everything, be ready.'],
    gentil: ['Let\'s play together! I explain every move, and if you get stuck, ask me for a hint.', 'What a joy to play with you! Take your time, I am here to help.', 'Come on, a lovely game! I will guide you on every move.'],
    serieux: ['Commented game. Every move will be assessed.', 'I play and assess each of your moves.'],
    extreme: ['You want to play against ME? Fine. I will comment. You will suffer.', 'Sit down. I will destroy your position and your morale, in that order.', 'You again? Let\'s get it over with.'],
  },
  hint1: {
    moqueur: ['Have a look at {p} on {sq}… I won\'t say more. Well, unless you insist…', 'A hint? Fine. {P} on {sq} has an idea. You don\'t, yet.', 'Psst. {P} on {sq}. Don\'t tell anyone.'],
    gentil: ['Look closely at {p} on {sq}, I think there is something lovely to do!', 'Little hint: {p} on {sq} can play an important role.', 'What about playing with {p} on {sq}? Look a bit, you will find it!'],
    serieux: ['Piece to move: {p} on {sq}.', 'Look at {p} on {sq}.'],
    extreme: ['{P} on {sq}. Even with that, you will find a way to miss it.', 'Hint: {p} on {sq}. Do you want me to play for you too?'],
  },
  hint2: {
    moqueur: ['Fine, play {san}. There, I did all the work for you.', '{san}. You owe me a cup of tea.', 'The move is {san}. You would have found it… in three weeks.'],
    gentil: ['The best move here is {san}. Look at why, and next time you will find it yourself!', 'Try {san}: it is the move I would play.'],
    serieux: ['Best move: {san}.'],
    extreme: ['{san}. There. Now I am playing for you. Well done, me.', 'Play {san}, and don\'t thank me, it tires me.'],
  },
  reprise: {
    moqueur: ['Let\'s take it back… As if nothing happened. I saw nothing. Well, I saw everything.', 'Rewind! That doesn\'t work in real life, you know.', 'Fine, we erase it. But I will remember.'],
    gentil: ['Of course, let\'s take it back! That\'s how we learn.', 'No problem, try something else. I am sure you will find it!'],
    serieux: ['Move taken back.'],
    extreme: ['Taking back your move? In a tournament, they would throw you out.', 'Taken back. I\'m writing it down. I write everything down.'],
  },
  nulleOui: {
    moqueur: ['A draw? Fine. The position is level, I won\'t insist.'],
    gentil: ['Draw accepted! A lovely, balanced game.'],
    serieux: ['Draw accepted: the position is level.'],
    extreme: ['Draw. I only accept because I am bored.'],
  },
  nulleNon: {
    moqueur: ['A draw? No thanks. I can feel another blunder coming.', 'No draw. We continue, this is too much fun.'],
    gentil: ['I would rather play a little longer, the game is interesting!'],
    serieux: ['Draw declined: the position is not level.'],
    extreme: ['A draw? Dream on. I want to watch you suffer until the end.'],
  },
};
const PIECE_FR = { p: 'ton pion', n: 'ton cavalier', b: 'ton fou', r: 'ta tour', q: 'ta dame', k: 'ton roi' };
const PIECE_EN = { p: 'your pawn', n: 'your knight', b: 'your bishop', r: 'your rook', q: 'your queen', k: 'your king' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function line(key, vars = {}) {
  const T = byLang(L, L_EN)[key];
  const tone = ctx.settings.tone;
  return pick(T[tone] || T.moqueur).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

// ---------- Écran de préparation ----------
export function openSetup() {
  ctx.show('playSetup');
  syncSetup();
}
function syncSetup() {
  $$('#psOpp button').forEach((b) => b.classList.toggle('on', b.dataset.o === prefs.opp));
  $('#psNiv').innerHTML = NIVEAUX.map((n, i) => `<button class="chip${i === +prefs.niv ? ' on' : ''}" data-n="${i}">${i + 1}</button>`).join('');
  $$('#psNiv .chip').forEach((b) => b.addEventListener('click', () => { prefs.niv = +b.dataset.n; savePrefs(); syncSetup(); }));
  const n = NIVEAUX[+prefs.niv];
  $('#psNivTxt').textContent = `${nivNom(n)} · ≈ ${n.elo} Elo`;
  $$('#psCol button').forEach((b) => b.classList.toggle('on', b.dataset.c === prefs.couleur));
  $$('#psCad button').forEach((b) => b.classList.toggle('on', b.dataset.k === prefs.cad));
  const ami = prefs.opp === 'ami';
  $('#psLocal').style.display = ami ? 'none' : '';
  $('#psCadBox').style.display = prefs.opp === 'ordi' ? '' : 'none';
  $('#psOnline').style.display = ami ? '' : 'none';
  if (ami && online) online.openPanel();
  else if (ami) $('#psOnline').innerHTML = `<div class="onBox"><p>${tr('Bientôt disponible !', 'Coming soon!')}</p></div>`;
}

// ---------- Variantes ----------
// Données d'une partie de variante : position de départ (960), graine (pièce imposée).
// Personnalisée et handicap : la position vient des choix faits sur l'écran des variantes (variants.js).
let donneur = null;
export function nouvelleDonne(variant, color = 'w') {
  if (variant === '960') return { start: depart960().fen };
  if (variant === 'imposee') return { seed: Math.random().toString(36).slice(2, 10) };
  if ((variant === 'perso' || variant === 'handicap') && donneur) return { start: donneur(variant, color) };
  return {};
}
function etatVariante(variant, data = {}) {
  if (variant === '960') {
    const fen = data.start || depart960().fen;
    return { chess: new VarChess(fen, roquesDe(fen)), startFen: fen };
  }
  if (variant === 'placement') {
    return {
      chess: new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1'), phase: 'place',
      place: { board: {}, reste: { w: { ...RESERVE }, b: { ...RESERVE } }, turn: 'w', sel: 'k', n: 0 },
    };
  }
  if ((variant === 'perso' || variant === 'handicap') && data.start) {
    try { return { chess: new Chess(data.start), startFen: data.start }; } catch {}
  }
  if (variant === 'imposee') return { chess: new Chess(), seed: data.seed || nouvelleDonne('imposee').seed };
  return { chess: new Chess() };
}
const PIECE_SYM = { w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' }, b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' } };
const PIECE_NOM = { k: ['Roi', 'King'], q: ['Dame', 'Queen'], r: ['Tour', 'Rook'], b: ['Fou', 'Bishop'], n: ['Cavalier', 'Knight'], p: ['Pion', 'Pawn'] };
const pNom = (t) => PIECE_NOM[t][isEn() ? 1 : 0];
// Nombre de « coups » joués, poses comprises (sert aussi d'index pour le mode en ligne).
const plies = () => (G.phase === 'place' ? G.place.n : (G.nPlace || 0) + G.chess.history().length);
// Coups permis : tous, ou seulement ceux de la pièce imposée.
function imposee() {
  if (G.variant !== 'imposee' || G.phase === 'place') return null;
  const k = plies();
  if (G.impK !== k) { G.impK = k; G.imp = pieceImposee(G.chess, G.seed, k); }
  return G.imp;
}
function permis() {
  const ms = G.chess.moves({ verbose: true });
  const t = imposee();
  return t ? ms.filter((m) => m.piece === t) : ms;
}

// ---------- Partie ----------
function newGame(o) {
  stopClock();
  const gen = (G ? G.gen : 0) + 1;
  const variant = o.variant || 'std';
  G = {
    gen, color: o.color, mode: o.mode, coach: o.mode === 'coach', niv: o.niv || null,
    clock: o.secs ? { w: o.secs * 1000, b: o.secs * 1000, prev: 0 } : null,
    judged: [], hints: 0, takebacks: 0, over: false, busy: false, last: null,
    orient: o.color === 'w' ? 'white' : 'black', oppName: o.oppName, myName: o.myName || tr('Toi', 'You'), oppTag: o.oppTag || '',
    variant, phase: 'play', c960: variant === '960', restart: o.restart || null, retour: o.retour || null,
    ...etatVariante(variant, o.data || {}),
  };
  ctx.show('playGame');
  setupBoard();
  $('#pgTitle').textContent = o.title;
  $('#pgCoachCard').style.display = G.coach ? '' : 'none';
  $('#pgEval').style.display = G.coach ? '' : 'none';
  $('#pgWhy').style.display = 'none';
  $('#pgHint').style.display = G.coach ? '' : 'none';
  $('#pgUndo').style.display = G.coach ? '' : 'none';
  $('#pgOppSay').classList.remove('on');
  $('#pgImpose').classList.toggle('on', variant === 'imposee');
  $('#pgReserve').style.display = G.phase === 'place' ? '' : 'none';
  setEval(50);
  strips();
  startClock();
  return G;
}
const enLocal = () => G && G.mode === 'local';

function startLocal() {
  const color = prefs.couleur === 'h' ? (Math.random() < 0.5 ? 'w' : 'b') : prefs.couleur;
  const niv = NIVEAUX[+prefs.niv];
  const coach = prefs.opp === 'coach';
  newGame({
    mode: coach ? 'coach' : 'ordi', color, niv, secs: coach ? 0 : +prefs.cad * 60,
    oppName: coach ? tr('🧓 Maître Pionovitch', '🧓 Master Pionovitch') : `🤖 ${tr('Ordinateur', 'Computer')}`,
    oppTag: `${nivNom(niv)} · ${niv.elo}`,
    title: coach ? tr('Contre le coach', 'Against the coach') : tr('Contre l\'ordinateur', 'Against the computer'),
  });
  const col = color === 'w' ? tr('Tu as les Blancs.', 'You have White.') : tr('Tu as les Noirs.', 'You have Black.');
  if (coach) say('neutre', `${line('intro')} ${col}`, 'nod');
  else ctx.toast(`${tr('C\'est parti !', 'Let\'s go!')} ${col}`);
  if (G.color === 'b') enginePlay();
  else myTurn();
}

function setupBoard() {
  if (cg) return;
  cg = Chessground($('#pgBoard'), {
    coordinates: true, animation: { enabled: true, duration: 220 },
    movable: { free: false, showDests: true, rookCastle: false, events: { after: (o, d) => onUserMove(o, d) } },
    premovable: { enabled: false }, draggable: { enabled: true, showGhost: true },
    drawable: { enabled: false, visible: true }, highlight: { lastMove: true, check: true },
    events: { select: (k) => onSelectSquare(k) },
  });
}
function dests() {
  const m = new Map();
  for (const mv of permis()) {
    if (!m.has(mv.from)) m.set(mv.from, []);
    m.get(mv.from).push(mv.to);
  }
  return m;
}
const myTurnNow = () => G && !G.over && !G.busy && G.phase === 'play' && (enLocal() || G.chess.turn() === G.color);
const COUL = (c) => (c === 'w' ? tr('les Blancs', 'White') : tr('les Noirs', 'Black'));
const Coul = (c) => (c === 'w' ? tr('Les Blancs', 'White') : tr('Les Noirs', 'Black'));
function draw(shapes = []) {
  if (G.phase === 'place') return drawPlace();
  const c = G.chess;
  const mine = myTurnNow();
  const tc = c.turn() === 'w' ? 'white' : 'black';
  cg.set({
    fen: c.fen(), orientation: G.orient, turnColor: tc,
    lastMove: G.last || undefined, check: c.inCheck() ? tc : false,
    movable: { color: mine ? (enLocal() ? tc : (G.color === 'w' ? 'white' : 'black')) : undefined, dests: mine ? dests() : new Map() },
    drawable: { autoShapes: shapes }, highlight: { custom: new Map() },
  });
  $('#pgTurn').textContent = G.over ? '' : enLocal() ? tr(`Trait aux ${c.turn() === 'w' ? 'Blancs' : 'Noirs'}`, `${c.turn() === 'w' ? 'White' : 'Black'} to move`)
    : c.turn() === G.color ? tr('À toi de jouer', 'Your move') : G.mode === 'ami' ? tr('Ton ami réfléchit…', 'Your friend is thinking…') : G.coach ? tr('Le maître réfléchit…', 'The master is thinking…') : tr('L\'ordinateur réfléchit…', 'The computer is thinking…');
  if (G.variant === 'imposee') majImpose();
}

// ---------- Pièce imposée : bandeau avec la pièce tirée au sort ----------
function majImpose() {
  const el = $('#pgImpose');
  const t = G.over ? null : imposee();
  const col = G.chess.turn();
  if (!t) { el.innerHTML = ''; return; }
  const qui = enLocal() ? Coul(col) : col === G.color ? tr('Toi', 'You') : G.mode === 'ami' ? tr('Ton ami', 'Your friend') : tr('L\'ordinateur', 'The computer');
  const fin = `<span class="sym">${PIECE_SYM[col][t]}</span><span><small>🎲 ${tr('Pièce imposée', 'Imposed piece')} · ${qui}</small><b>${pNom(t)}</b></span>`;
  if (G.impShown === G.impK) { el.innerHTML = fin; return; }
  // Petit tirage animé quand la pièce change.
  G.impShown = G.impK;
  const k = G.impK;
  let i = 0;
  const roll = () => {
    if (!G || G.impK !== k) return;
    if (i++ < 7) {
      const r = ORDRE_PIECES[Math.floor(Math.random() * 6)];
      el.innerHTML = `<span class="sym roll">${PIECE_SYM[col][r]}</span><span><small>🎲 ${tr('Tirage…', 'Drawing…')}</small><b>…</b></span>`;
      setTimeout(roll, 70);
    } else { el.innerHTML = fin; ctx.sfx.click(); }
  };
  roll();
}

// ---------- Placement libre : chacun pose une pièce à tour de rôle ----------
const PL = () => G.place;
const poseurLocal = () => (enLocal() ? PL().turn : G.color); // couleur que ce téléphone pose
const monTourPose = () => G && !G.over && !G.busy && G.phase === 'place' && (enLocal() || PL().turn === G.color);
function drawPlace() {
  const P = PL();
  const col = P.turn;
  const moi = monTourPose();
  if (moi && P.sel && !P.reste[col][P.sel]) P.sel = null;
  if (moi && P.reste[col].k) P.sel = 'k';
  const ok = moi && P.sel ? casesPosables(P.board, col, P.sel) : [];
  cg.set({
    fen: fenPlacement(P.board).split(' ')[0], orientation: G.orient, turnColor: col === 'w' ? 'white' : 'black',
    lastMove: G.last || undefined, check: false, movable: { color: undefined, dests: new Map() },
    drawable: { autoShapes: [] }, highlight: { custom: new Map(ok.map((s) => [s, 'pose-ok'])) },
  });
  const qui = enLocal() ? tr(`${Coul(col)} posent une pièce`, `${Coul(col)} place a piece`)
    : moi ? tr('À toi de poser une pièce', 'Your turn to place a piece') : G.mode === 'ami' ? tr('Ton ami pose une pièce…', 'Your friend is placing a piece…') : tr('L\'ordinateur pose une pièce…', 'The computer is placing a piece…');
  $('#pgTurn').textContent = `${qui} · ${P.n} / 32`;
  // Réserve : les pièces qui restent à poser.
  const rc = poseurLocal();
  $('#pgReserve').innerHTML = ORDRE_PIECES.map((t) => {
    const n = P.reste[rc][t];
    const dis = !moi || !n || (P.reste[rc].k && t !== 'k');
    return `<button data-t="${t}" class="${P.sel === t && moi ? 'on' : ''}" ${dis ? 'disabled' : ''}><span>${PIECE_SYM[rc][t]}</span><small>×${n}</small></button>`;
  }).join('') + `<p>${P.reste[rc].k ? tr('Commence par poser ton roi.', 'Start by placing your king.') : tr('Choisis une pièce, puis une case en vert.', 'Pick a piece, then a green square.')}</p>`;
  $$('#pgReserve button[data-t]').forEach((b) => b.addEventListener('click', () => { PL().sel = b.dataset.t; drawPlace(); }));
}
function onSelectSquare(k) {
  if (!G || G.phase !== 'place' || !monTourPose()) return;
  const P = PL();
  if (!P.sel || !posable(P.board, P.turn, P.sel, k)) { setTimeout(drawPlace, 0); return; }
  const t = P.sel;
  poser(P.turn, t, k);
  if (G.mode === 'ami') online.sendMove(`${t}@${k}`);
}
function poser(col, type, sq) {
  const P = PL();
  if (P.turn !== col || !P.reste[col][type] || !posable(P.board, col, type, sq)) return false;
  P.board[sq] = { type, color: col };
  P.reste[col][type]--;
  P.n++;
  P.turn = col === 'w' ? 'b' : 'w';
  G.last = [sq];
  ctx.sfx.click();
  if (P.n >= 32) { finPlacement(); return true; }
  if (enLocal()) { G.orient = P.turn === 'w' ? 'white' : 'black'; strips(); }
  setTimeout(drawPlace, 0);
  if (G.mode === 'ordi' && P.turn !== G.color) posePcTour();
  return true;
}
async function posePcTour() {
  const gen = G.gen;
  G.busy = true;
  drawPlace();
  await sleep(380);
  if (!G || gen !== G.gen || G.over) return;
  const P = PL();
  const p = posePc(P.board, P.turn, P.reste[P.turn]);
  G.busy = false;
  if (p) poser(P.turn, p.type, p.sq);
}
function finPlacement() {
  const fen = fenPlacement(PL().board, 'w');
  G.chess = new Chess(fen);
  G.startFen = fen;
  G.nPlace = 32;
  G.phase = 'play';
  $('#pgReserve').style.display = 'none';
  G.last = null;
  if (enLocal()) { G.orient = 'white'; strips(); }
  ctx.toast(tr('Toutes les pièces sont posées : les Blancs commencent !', 'All pieces are placed: White starts!'));
  if (G.mode === 'ordi' && G.color === 'b') enginePlay();
  else myTurn();
}
function strips() {
  // À deux sur le même téléphone, le bandeau du bas est celui du camp qui est en bas de l'échiquier.
  const bas = enLocal() ? (G.orient === 'white' ? 'w' : 'b') : G.color;
  const opp = bas === 'w' ? 'b' : 'w';
  const nom = (col) => (col === G.color ? G.myName : G.oppName);
  const dot = (col) => `<span class="dot" style="background:${col === 'w' ? '#F4F0E6' : '#2A241E'}"></span>`;
  $('#pgOpp').innerHTML = `${dot(opp)}<span class="nm">${esc(nom(opp))}</span>${G.oppTag && opp !== G.color ? `<span class="acc">${esc(G.oppTag)}</span>` : ''}<span class="clk" id="clk-${opp}"></span>`;
  $('#pgMe').innerHTML = `${dot(bas)}<span class="nm">${esc(nom(bas))}</span><span class="clk" id="clk-${bas}"></span>`;
  renderClocks();
}
function setEval(winPlayer) {
  const whiteWin = G.color === 'w' ? winPlayer : 100 - winPlayer;
  $('#pgEval').classList.toggle('flip', G.orient === 'black');
  $('#pgEvalFill').style.height = Math.max(3, Math.min(97, whiteWin)) + '%';
}
function say(expr, text, anim = 'nod', instant = false) {
  if (!G.coach) return;
  ctx.setCoach($('#pgCoach'), expr, anim);
  ctx.say($('#pgBubble'), text, instant);
}

// ---------- Pendule ----------
const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
function renderClocks() {
  for (const col of ['w', 'b']) {
    const el = $('#clk-' + col);
    if (!el) continue;
    if (!G.clock) { el.style.display = 'none'; continue; }
    el.style.display = '';
    el.textContent = fmt(G.clock[col]);
    el.classList.toggle('on', !G.over && G.chess.turn() === col && clockRuns());
    el.classList.toggle('low', G.clock[col] < 20000);
  }
}
// La pendule démarre après le premier coup des Blancs.
const clockRuns = () => G.clock && !G.over && G.chess.history().length >= 1;
function startClock() {
  stopClock();
  if (!G.clock) return;
  G.clock.prev = Date.now();
  clockT = setInterval(tick, 200);
}
function stopClock() { clearInterval(clockT); clockT = null; }
function tick() {
  if (!G || !G.clock) return;
  const now = Date.now();
  const dt = now - G.clock.prev;
  G.clock.prev = now;
  if (clockRuns()) {
    const t = G.chess.turn();
    G.clock[t] -= dt;
    if (G.clock[t] <= 0) {
      G.clock[t] = 0;
      renderClocks();
      if (G.mode === 'ami') online.onFlag(t);
      else endGame(t === G.color ? 0 : 1, 'temps');
      return;
    }
  }
  renderClocks();
}

// ---------- Coups du joueur ----------
function askPromotion(color) {
  return new Promise((res) => {
    const P = color === 'w' ? { q: '♕', r: '♖', b: '♗', n: '♘' } : { q: '♛', r: '♜', b: '♝', n: '♞' };
    $('#promoRow').innerHTML = Object.entries(P).map(([k, s]) => `<button data-p="${k}">${s}</button>`).join('');
    $('#playPromo').classList.add('on');
    const done = (v) => { $('#playPromo').classList.remove('on'); $('#playPromo').onclick = null; res(v); };
    $('#playPromo').onclick = (e) => {
      const b = e.target.closest('[data-p]');
      if (b) done(b.dataset.p);
      else if (e.target.id === 'playPromo') done(null);
    };
    G.cancelPromo = () => done(null);
  });
}

async function onUserMove(orig, dest) {
  if (!G || G.over || G.phase !== 'play' || (!enLocal() && G.chess.turn() !== G.color)) return;
  const col = G.chess.turn();
  const piece = G.chess.get(orig);
  let promotion;
  if (piece && piece.type === 'p' && (dest[1] === '8' || dest[1] === '1')) {
    promotion = await askPromotion(col);
    if (!promotion) { draw(); return; }
  }
  playUserMove({ from: orig, to: dest, promotion });
}

async function playUserMove(mv) {
  const gen = G.gen;
  const fenAvant = G.chess.fen();
  let m;
  try { m = G.chess.move(mv); } catch { draw(); return; }
  G.last = G.c960 && m.castle ? [m.from, G.chess.kingSq(m.color)] : [m.from, m.to];
  G.busy = true;
  G.hintStep = 0;
  draw();
  renderClocks();
  if (enLocal()) {
    ctx.sfx.click();
    G.busy = false;
    if (checkEnd()) return;
    // À deux sur le même téléphone : l'échiquier se tourne vers le joueur qui a le trait.
    await sleep(350);
    if (!G || gen !== G.gen) return;
    G.orient = G.chess.turn() === 'w' ? 'white' : 'black';
    strips();
    draw();
    return;
  }
  if (G.mode === 'ami') {
    ctx.sfx.click();
    online.sendMove(m);
    G.busy = false;
    draw();
    checkEnd();
    return;
  }
  if (G.coach) await judge(fenAvant, m, gen);
  else ctx.sfx.click();
  if (!G || gen !== G.gen) return;
  if (checkEnd()) return;
  await enginePlay();
}

// Coup joué juste avant m (pour reconnaître une reprise de matériel).
function prevOf(m) {
  const h = G.chess.history({ verbose: true });
  const k = h.findIndex((x) => x.after === m.after && x.from === m.from && x.to === m.to);
  return k > 0 ? h[k - 1] : null;
}

// Le coach évalue le coup joué (Stockfish) puis le commente.
async function judge(fen, m, gen) {
  const pre = await G.pre;
  if (!G || gen !== G.gen || !pre || pre.fen !== fen) return;
  const uci = uciOf(m);
  const after = new Chess(m.after);
  let win;
  let pv;
  let mate;
  if (uci === pre.best) ({ win, pv, mate } = pre);
  else if (after.isCheckmate()) { win = 100; pv = [uci]; }
  else if (after.isDraw()) { win = 50; pv = [uci]; }
  else {
    const r = await ctx.getEngine().search(m.after, { depth: 11, movetime: 700, multipv: 1, skill: 20 });
    if (!G || gen !== G.gen) return;
    const l = r.lines[0];
    win = 100 - lineWin(l);
    pv = [uci].concat(l ? l.pv.slice(0, 7) : []);
    if (l && l.mate != null) mate = -l.mate;
  }
  const best = uci === pre.best;
  const loss = best ? 0 : Math.max(0, pre.win - win);
  const sac = isSacrifice(m);
  let cls;
  if (after.isCheckmate()) cls = 'mat';
  else if (G.chess.history().length <= 16 && loss < 3 && !sac) cls = 'livre';
  else if ((best || loss < 1.5) && sac && win >= 40) cls = VAL[m.promotion || m.piece] >= 5 ? 'exceptionnel' : 'brillant';
  else if (best && pre.gap >= 15 && pre.win < 97 && win >= 35 && !isObvious(m, prevOf(m))) cls = 'genial';
  else if (best) cls = 'meilleur';
  else if (loss < 2) cls = 'excellent';
  else if (loss < 5) cls = 'bon';
  else if (loss < 10) cls = 'imprecision';
  else if (loss < 20) cls = 'erreur';
  else if (loss < 45) cls = 'gaffe';
  else cls = 'catastrophe';
  const flags = {};
  // L'ordinateur venait de faire une faute : ne pas en profiter, sans se mettre en danger, n'est qu'une occasion manquée.
  // Une gaffe doit perdre du matériel (qualité ou plus) ou laisser un mat ; sinon c'est au plus une erreur.
  if ((cls === 'gaffe' || cls === 'catastrophe') && !(mate < 0) && materielPerdu(fen, pv) < 2) cls = 'erreur';
  if (G.lastWin != null && pre.win - G.lastWin >= 10 && ['erreur', 'gaffe', 'catastrophe'].includes(cls) && win >= G.lastWin - 10) { cls = 'imprecision'; flags.manque = true; }
  G.lastWin = win;
  if (pre.mate > 0 && pre.mate <= 3 && !(mate > 0) && cls !== 'mat') {
    flags.missedMate = pre.mate;
    if (['livre', 'meilleur', 'excellent', 'bon'].includes(cls)) cls = 'imprecision';
  }
  G.judged.push({ n: G.chess.history().length, loss });
  const cands = [{ uci, san: m.san, win, loss, best, pv, mate }];
  if (!best) cands.push({ uci: pre.best, san: pre.san, win: pre.win, loss: 0, best: true, pv: pre.pv, mate: pre.mate });
  G.why = { fen, color: G.color, chosen: uci, cands };

  const tone = ctx.settings.tone;
  const c = { cls, best: frSan(pre.san), flags, loss };
  const K = classInfo(cls, tone);
  const shapes = [{ orig: m.to, customSvg: { html: ctx.badgeSVG(cls) } }];
  if (!best && loss >= 5 && pre.best.length >= 4) shapes.push({ orig: pre.best.slice(0, 2), dest: pre.best.slice(2, 4), brush: 'green' });
  draw(shapes);
  setEval(win);
  const txt = moveLine(c, true, tone, false).split('|').join(' ');
  ctx.setCoach($('#pgCoach'), tone === 'serieux' ? 'sage' : moveExpr(c, true, tone), tone === 'serieux' ? '' : K.anim);
  ctx.say($('#pgBubble'), `${frSan(m.san)} — ${K.sym} ${K.label}. ${txt}`);
  ctx.effects(c, true, tone, $('#pgBoard'));
  $('#pgWhy').style.display = '';
  G.shapes = shapes;
}

// Analyse de la position avant le coup du joueur (pour juger son coup et donner des indices).
async function analysePre(fen, gen) {
  const r = await ctx.getEngine().search(fen, { depth: 12, movetime: 900, multipv: 2, skill: 20 });
  if (!G || gen !== G.gen) return null;
  const l1 = r.lines[0] || { move: r.best, cp: 0, pv: [r.best] };
  const w1 = lineWin(l1);
  const w2 = r.lines[1] ? lineWin(r.lines[1]) : null;
  const best = l1.move || r.best;
  if (G.chess.fen() === fen) setEval(w1);
  return { fen, best, win: w1, gap: w2 == null ? 0 : w1 - w2, pv: (l1.pv || [best]).slice(0, 8), mate: l1.mate, san: uciToSan(fen, best) };
}

function myTurn() {
  G.busy = false;
  draw(G.shapes || []);
  if (G.coach) {
    const p = analysePre(G.chess.fen(), G.gen);
    p.catch(() => {});
    G.pre = p.catch(() => null);
  }
}

// ---------- Coups de l'ordinateur / du coach ----------
async function enginePlay() {
  const gen = G.gen;
  G.busy = true;
  draw(G.shapes || []);
  const c = G.chess;
  const n = G.niv;
  const t0 = Date.now();
  let u;
  try {
    const legal = permis();
    const sm = G.variant === 'imposee' ? legal.map(uciOf) : null;
    if (legal.length === 1) u = uciOf(legal[0]);
    else if (n.rand && Math.random() < n.rand) u = uciOf(legal[Math.floor(Math.random() * legal.length)]);
    else u = (await ctx.getEngine().search(c.fen(), { depth: n.depth, movetime: n.ms, multipv: 1, skill: n.skill, chess960: G.c960, searchmoves: sm })).best;
    // Sécurité : le coup du moteur doit être permis (pièce imposée).
    if (sm && !sm.includes(u)) u = sm[Math.floor(Math.random() * sm.length)];
  } catch {
    ctx.toast(tr('Le moteur ne répond pas.', 'The engine is not responding.'));
    return;
  }
  if (!G || gen !== G.gen || G.over) return;
  const wait = (G.coach ? 1200 : 450) - (Date.now() - t0);
  if (wait > 0) await sleep(wait);
  if (!G || gen !== G.gen || G.over) return;
  if (!u || u === '(none)') { checkEnd(); return; }
  const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  G.last = G.c960 && m.castle ? [m.from, c.kingSq(m.color)] : [m.from, m.to];
  G.shapes = null;
  ctx.sfx.click();
  if (checkEnd()) return;
  myTurn();
}

// ---------- Indice et reprise (mode coach) ----------
async function hint() {
  if (!G || !G.coach || !myTurnNow()) return;
  const fen = G.chess.fen();
  const pre = await G.pre;
  if (!pre || pre.fen !== G.chess.fen() || fen !== pre.fen) return;
  if (!G.hintStep) G.hints++;
  G.hintStep = (G.hintStep || 0) + 1;
  const from = pre.best.slice(0, 2);
  const type = new Chess(fen).get(from).type;
  const p = (isEn() ? PIECE_EN : PIECE_FR)[type];
  if (G.hintStep === 1) {
    draw([{ orig: from, brush: 'yellow' }]);
    say('pensif', line('hint1', { p, P: cap(p), sq: from }), 'tilt');
  } else {
    draw([{ orig: from, dest: pre.best.slice(2, 4), brush: 'yellow' }]);
    say('sage', line('hint2', { san: frSan(pre.san) }), 'nod');
  }
}

function takeback() {
  if (!G || !G.coach || G.over || !G.chess.history().length) return;
  G.gen++;
  ctx.getEngine().stop();
  const c = G.chess;
  let undone = 0;
  while (c.history().length && (c.turn() !== G.color || undone === 0)) { c.undo(); undone++; }
  const h = c.history({ verbose: true });
  G.last = h.length ? [h[h.length - 1].from, h[h.length - 1].to] : null;
  G.judged = G.judged.filter((j) => j.n <= h.length);
  G.lastWin = null;
  G.takebacks++;
  G.shapes = null;
  G.hintStep = 0;
  $('#pgWhy').style.display = 'none';
  say(ctx.settings.tone === 'extreme' ? 'blase' : 'sage', line('reprise'), 'nod');
  if (c.turn() !== G.color) { enginePlay(); return; }
  myTurn();
}

// ---------- Nulle, abandon, fin de partie ----------
async function offerDraw() {
  if (!G || G.over) return;
  if (G.mode === 'ami') { online.offerDraw(); return; }
  if (enLocal()) { endGame(0.5, 'accord'); return; }
  if (G.phase !== 'play') return;
  if (!myTurnNow()) { ctx.toast(tr('Attends ton tour pour proposer la nulle.', 'Wait for your turn to offer a draw.')); return; }
  const gen = G.gen;
  G.busy = true;
  draw(G.shapes || []);
  let w = 50;
  try {
    const r = await ctx.getEngine().search(G.chess.fen(), { depth: 10, movetime: 600, multipv: 1, skill: 20, chess960: G.c960 });
    w = lineWin(r.lines[0]);
  } catch {}
  if (!G || gen !== G.gen) return;
  const ok = w >= 40 && w <= 60 && G.chess.history().length >= 30;
  if (ok) {
    if (G.coach) say('content', line('nulleOui'), 'nod');
    endGame(0.5, 'accord');
    return;
  }
  if (G.coach) say(ctx.settings.tone === 'gentil' ? 'bienveillant' : 'fier', line('nulleNon'), 'shake');
  else oppSay(tr('Nulle refusée. On continue !', 'Draw declined. Let\'s play on!'));
  G.busy = false;
  draw(G.shapes || []);
}
function oppSay(t) {
  const el = $('#pgOppSay');
  el.textContent = isEn() ? `“${t}”` : `« ${t} »`;
  el.classList.add('on');
  clearTimeout(oppSay.t);
  oppSay.t = setTimeout(() => el.classList.remove('on'), 3500);
}

export function checkEnd() {
  const c = G.chess;
  if (!c.isGameOver()) return false;
  if (c.isCheckmate()) endGame(c.turn() === G.color ? 0 : 1, 'mat');
  else if (c.isStalemate()) endGame(0.5, 'pat');
  else if (c.isInsufficientMaterial()) endGame(0.5, 'materiel');
  else if (c.isThreefoldRepetition()) endGame(0.5, 'repetition');
  else endGame(0.5, 'cinquante');
  return true;
}

const RAISONS = {
  mat: ['Échec et mat !', 'Checkmate!'],
  abandon: ['Partie abandonnée.', 'Game resigned.'],
  temps: ['Temps écoulé.', 'Out of time.'],
  pat: ['Pat : le roi n\'a plus de coup légal.', 'Stalemate: the king has no legal move.'],
  materiel: ['Plus assez de pièces pour mater.', 'Not enough material to mate.'],
  repetition: ['Même position répétée trois fois.', 'Same position repeated three times.'],
  cinquante: ['Règle des 50 coups.', '50-move rule.'],
  accord: ['Nulle d\'un commun accord.', 'Draw by agreement.'],
  depart: ['Ton adversaire a quitté la partie.', 'Your opponent left the game.'],
};
const FIN_ORDI = {
  1: ['Bravo, tu as battu l\'ordinateur !', 'Victoire ! La machine s\'incline.', 'Belle victoire ! Essaie le niveau au-dessus ?'],
  0: ['L\'ordinateur l\'emporte cette fois.', 'Défaite… La revanche ?', 'Perdu. Analyse la partie pour voir où ça a basculé.'],
  0.5: ['Match nul.', 'Partage des points.'],
};
const FIN_ORDI_EN = {
  1: ['Well done, you beat the computer!', 'Victory! The machine bows down.', 'Great win! Try the next level?'],
  0: ['The computer wins this time.', 'Defeat… Rematch?', 'Lost. Analyse the game to see where it turned.'],
  0.5: ['Draw.', 'Points shared.'],
};

const FIN_COACH = {
  1: ['Tu m\'as battu ! Je vais dire que j\'étais fatigué.', 'Victoire ! Le maître s\'incline… pour cette fois.'],
  0: ['Déjà fini ? Rejoue, on aura le temps de parler de tes coups.', 'Partie courte ! La revanche ?'],
  0.5: ['Match nul. On remet ça ?'],
};
const FIN_COACH_EN = {
  1: ['You beat me! I will say I was tired.', 'Victory! The master bows… this time.'],
  0: ['Over already? Play again, we will have time to talk about your moves.', 'Short game! Rematch?'],
  0.5: ['Draw. Shall we go again?'],
};

export function endGame(score, raison, extra) {
  if (!G || G.over) return;
  G.over = true;
  G.gen++;
  G.score = score;
  G.raison = raison;
  if (G.mode === 'ami' && online) online.onEnd(score, raison);
  stopClock();
  renderClocks();
  draw(G.shapes || []);
  $('#pgTurn').textContent = '';
  const tone = ctx.settings.tone;
  // À deux sur le même téléphone, score = point de vue des Blancs.
  const title = enLocal() ? (score === 0.5 ? tr('Match nul', 'Draw') : tr(`Victoire des ${score === 1 ? 'Blancs' : 'Noirs'} !`, `${score === 1 ? 'White' : 'Black'} wins!`))
    : score === 1 ? tr('Victoire !', 'Victory!') : score === 0 ? tr('Défaite', 'Defeat') : tr('Match nul', 'Draw');
  let text = tr(RAISONS[raison][0], RAISONS[raison][1]) + ' ';
  let expr = score === 1 ? 'extase' : score === 0 ? (tone === 'gentil' ? 'bienveillant' : 'pleure') : 'sage';
  if (enLocal()) expr = score === 0.5 ? 'sage' : 'extase';
  if (G.coach) {
    const acc = G.judged.length ? G.judged.reduce((s, j) => s + accuracyOf(j.loss), 0) / G.judged.length : 0;
    G.acc = acc;
    // Pas de verdict sur 2 ou 3 coups : il faut une vraie partie pour juger.
    if (G.judged.length >= 6) text += `${tr('Ta précision : ', 'Your accuracy: ')}${Math.round(acc)}${tr(' %', '%')}. ${verdict(acc, tone)}`;
    else if (tone === 'serieux') text += score === 1 ? tr('Victoire. Essaie le niveau au-dessus.', 'Win. Try the next level.') : score === 0 ? tr('Partie courte. Rejoue pour progresser.', 'Short game. Play again to improve.') : tr('Partie équilibrée.', 'Balanced game.');
    else text += pick(byLang(FIN_COACH, FIN_COACH_EN)[score]);
    if (G.hints || G.takebacks) text += ' ' + tr(`(${G.hints} indice${G.hints > 1 ? 's' : ''}, ${G.takebacks} coup${G.takebacks > 1 ? 's' : ''} repris)`, `(${G.hints} hint${G.hints > 1 ? 's' : ''}, ${G.takebacks} move${G.takebacks > 1 ? 's' : ''} taken back)`);
    if (tone === 'extreme') expr = score === 1 ? 'choque' : 'blase';
  } else if (G.mode === 'ami') text += extra || '';
  else if (enLocal()) text += tr('Belle partie à deux !', 'A fine game for two!');
  else text += pick(byLang(FIN_ORDI, FIN_ORDI_EN)[score]);
  if (enLocal() ? score !== 0.5 && tone !== 'serieux' : score === 1 && tone !== 'serieux') { ctx.confetti(100); ctx.sfx.fanfare(); }
  else if (!enLocal() && score === 0 && tone !== 'serieux' && tone !== 'gentil') ctx.sfx.trombone();
  setTimeout(() => {
    if (!G || !G.over) return;
    ctx.setCoach($('#peCoach'), expr, score === 1 ? 'jump' : 'nod');
    $('#peTitle').textContent = title;
    $('#peTitle').className = 'crTitle ' + (score === 1 ? 'victoire' : score === 0 ? 'defaite' : 'nulle');
    $('#peText').textContent = text;
    // Pas d'analyse en 960 (roques spéciaux) ni pendant le placement.
    $('#peAnalyse').style.display = G.chess.history().length >= 2 && !G.c960 && G.phase === 'play' ? '' : 'none';
    $('#peAgain').textContent = G.mode === 'ami' ? tr('🔁 Revanche', '🔁 Rematch') : tr('🔁 Rejouer', '🔁 Play again');
    $('#playEnd').classList.add('on');
  }, 900);
}

function pgnOf() {
  const c = new Chess(G.startFen || undefined);
  for (const m of G.chess.history()) c.move(m);
  if (G.startFen) { c.setHeader('SetUp', '1'); c.setHeader('FEN', G.startFen); }
  const me = G.myName === tr('Toi', 'You') ? tr('Joueur', 'Player') : G.myName;
  const opp = G.oppName.replace(/^[^\p{L}\p{N}]+/u, '');
  const d = new Date();
  c.setHeader('Event', 'Coach Pionovitch');
  c.setHeader('Date', `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`);
  c.setHeader('White', G.color === 'w' ? me : opp);
  c.setHeader('Black', G.color === 'w' ? opp : me);
  const s = G.score;
  const res = s === 0.5 ? '1/2-1/2' : (s === 1) === (G.color === 'w') ? '1-0' : '0-1';
  c.setHeader('Result', res);
  return c.pgn();
}

function analyseGame() {
  $('#playEnd').classList.remove('on');
  ctx.startAnalysis(pgnOf(), G.color);
}

function again() {
  $('#playEnd').classList.remove('on');
  if (G && G.mode === 'ami') { online.rematch(); return; }
  if (G && G.restart) { G.restart(); return; }
  startLocal();
}

function showWhy() {
  if (!G || !G.why) return;
  $('#pqSheetT').textContent = tr('Pourquoi ?', 'Why?');
  $('#pqSheetB').innerHTML = explain(G.why, 0);
  $('#playSheet').classList.add('on');
}

function quitAsk() {
  if (!G || G.over) { leaveGame(); return; }
  $('#pqTitle').textContent = G.mode === 'ami' || enLocal() ? tr('Quitter la partie ?', 'Leave the game?') : tr('Abandonner la partie ?', 'Resign the game?');
  $('#playQuit').classList.add('on');
}
function resign() {
  $('#playQuit').classList.remove('on');
  if (!G || G.over) return;
  if (enLocal()) { leaveGame(); return; }
  if (G.mode === 'ami') online.resign();
  endGame(0, 'abandon');
}
function leaveGame() {
  stopClock();
  const retour = G && G.retour;
  if (G) { G.gen++; G.over = true; }
  if (G && G.mode === 'ami') online.leave();
  ctx.getEngine().stop();
  if (retour) retour();
  else openSetup();
}

export function playBack() {
  if ($('#playPromo').classList.contains('on')) { if (G && G.cancelPromo) G.cancelPromo(); return true; }
  if ($('#playSheet').classList.contains('on')) { $('#playSheet').classList.remove('on'); return true; }
  if ($('#playQuit').classList.contains('on')) { $('#playQuit').classList.remove('on'); return true; }
  if ($('#playEnd').classList.contains('on')) { $('#playEnd').classList.remove('on'); leaveGame(); return true; }
  const cur = $('.screen.on')?.id;
  if (cur === 'playGame') { quitAsk(); return true; }
  if (cur === 'playSetup') { if (online && online.back()) return true; ctx.show('home'); return true; }
  return false;
}

// Accès pour le mode en ligne.
export const playApi = {
  get G() { return G; },
  newGame, draw: (s) => draw(s), checkEnd, endGame, strips, oppSay, startClock, stopClock, renderClocks, nouvelleDonne,
  plies: () => plies(),
  // Lance une partie de variante créée par newGame (ordinateur ou même téléphone).
  begin() {
    if (G.phase === 'place') { if (G.mode === 'ordi' && G.color === 'b') posePcTour(); else drawPlace(); return; }
    // Position personnalisée : les Noirs peuvent commencer.
    const t = G.chess.turn();
    if (enLocal()) { G.orient = t === 'w' ? 'white' : 'black'; strips(); }
    if (G.mode === 'ordi' && G.color !== t) enginePlay();
    else myTurn();
  },
  setDonneur(f) { donneur = f; },
  applyRemoteMove(mv) {
    // Placement libre : « n@e4 » = cavalier posé en e4.
    if (typeof mv === 'string' && mv.includes('@')) { poser(PL().turn, mv[0], mv.slice(2, 4)); return null; }
    const m = G.chess.move(mv);
    G.last = G.c960 && m.castle ? [m.from, G.chess.kingSq(m.color)] : [m.from, m.to];
    ctx.sfx.click();
    if (!checkEnd()) { G.busy = false; draw(); }
    renderClocks();
    return m;
  },
};

export function initPlay(c, onlineModule) {
  ctx = c;
  online = onlineModule || null;
  $('#btnPlay').addEventListener('click', openSetup);
  $$('#psOpp button').forEach((b) => b.addEventListener('click', () => { prefs.opp = b.dataset.o; savePrefs(); syncSetup(); }));
  $$('#psCol button').forEach((b) => b.addEventListener('click', () => { prefs.couleur = b.dataset.c; savePrefs(); syncSetup(); }));
  $$('#psCad button').forEach((b) => b.addEventListener('click', () => { prefs.cad = b.dataset.k; savePrefs(); syncSetup(); }));
  $('#psGo').addEventListener('click', startLocal);
  $('#pgFlip').addEventListener('click', () => { if (!G) return; G.orient = G.orient === 'white' ? 'black' : 'white'; draw(G.shapes || []); setEval(50); });
  $('#pgHint').addEventListener('click', hint);
  $('#pgUndo').addEventListener('click', takeback);
  $('#pgDraw').addEventListener('click', offerDraw);
  $('#pgResign').addEventListener('click', quitAsk);
  $('#pgWhy').addEventListener('click', showWhy);
  $('#pqStay').addEventListener('click', () => $('#playQuit').classList.remove('on'));
  $('#pqQuit').addEventListener('click', resign);
  $('#pqSheetClose').addEventListener('click', () => $('#playSheet').classList.remove('on'));
  $('#peAnalyse').addEventListener('click', analyseGame);
  $('#peAgain').addEventListener('click', again);
  $('#peHome').addEventListener('click', () => { $('#playEnd').classList.remove('on'); leaveGame(); ctx.show('home'); });
  $$('[data-pback]').forEach((b) => b.addEventListener('click', playBack));
  if (online) online.init({ ...c, play: playApi, prefs, savePrefs, nivNom });
}
