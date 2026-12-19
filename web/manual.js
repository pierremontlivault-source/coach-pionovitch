// Analyse « à la main » :
// - #handGame : on saisit les coups d'une partie sur l'échiquier, puis le coach l'analyse ;
// - #posEdit  : on compose une position (palette de pièces, trait, roques, FEN) ;
// - #posView  : les 3 meilleurs coups de la position ; on peut jouer des coups pour explorer la suite.
import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import { evalText, frSan, winWhite } from './analysis.js';
import { pickFresh } from './coach.js';
import { explain, lineText, playLine } from './explain.js';
import { isEn, tr } from './i18n.js';
import { annulerPromo, askPromotion } from './promo.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const K_PARTIE = 'analyse-echecs-saisie';
const K_POS = 'analyse-echecs-position';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const DEPART = new Chess().fen();
const coulCg = (c) => (c === 'w' ? 'white' : 'black');
let ctx;

function destsDe(c) {
  const m = new Map();
  for (const mv of c.moves({ verbose: true })) {
    if (!m.has(mv.from)) m.set(mv.from, []);
    if (!m.get(mv.from).includes(mv.to)) m.get(mv.from).push(mv.to);
  }
  return m;
}
// Coup joué sur l'échiquier → objet chess.js (avec choix de la promotion), ou null si annulé.
async function coupDe(c, from, to) {
  const p = c.get(from);
  let promotion;
  if (p && p.type === 'p' && (to[1] === '8' || to[1] === '1')) {
    promotion = await askPromotion(p.color);
    if (!promotion) return null;
  }
  try { return new Chess(c.fen()).move({ from, to, promotion }); } catch { return null; }
}
function plateauJeu(el, after) {
  return Chessground(el, {
    coordinates: true, animation: { enabled: true, duration: 180 },
    movable: { free: false, color: 'both', showDests: true, events: { after } },
    premovable: { enabled: false }, draggable: { enabled: true, showGhost: true },
    drawable: { enabled: false, visible: true }, highlight: { lastMove: true, check: true },
  });
}
function poserEtat(cg, c, orient, last, shapes = []) {
  const t = coulCg(c.turn());
  cg.set({
    fen: c.fen(), orientation: orient, turnColor: t, lastMove: last ? [last.from, last.to] : undefined,
    check: c.inCheck() ? t : false, movable: { color: t, dests: destsDe(c) }, drawable: { autoShapes: shapes },
  });
}

// =====================================================================
// Saisie d'une partie
// =====================================================================
// H = { sans: coups en notation anglaise, ply: position affichée, couleur, retour: états précédents (pour ↶) }
let cgH = null;
let H = null;
let orientH = 'white';

export function openHandGame() {
  if (!H) {
    const s = load(K_PARTIE, {});
    H = { sans: [], ply: 0, couleur: s.couleur === 'b' ? 'b' : 'w', retour: [] };
    const c = new Chess();
    for (const san of Array.isArray(s.sans) ? s.sans : []) { try { c.move(san); H.sans.push(san); } catch { break; } }
    H.ply = H.sans.length;
    orientH = coulCg(H.couleur);
  }
  ctx.show('handGame');
  if (!cgH) cgH = plateauJeu($('#hgBoard'), jouerH);
  drawH();
}
function positionH(n = H.ply) {
  const c = new Chess();
  let last = null;
  for (const san of H.sans.slice(0, n)) last = c.move(san);
  return { c, last };
}
function changerH(sans, ply) {
  H.retour.push({ sans: H.sans, ply: H.ply });
  if (H.retour.length > 300) H.retour.shift();
  H.sans = sans;
  H.ply = ply;
  save(K_PARTIE, { sans: H.sans, couleur: H.couleur });
}
async function jouerH(from, to) {
  const { c } = positionH();
  const m = await coupDe(c, from, to);
  if (m) {
    ctx.sfx.click();
    if (H.sans[H.ply] === m.san) H.ply++; // même coup que celui déjà saisi : on avance simplement
    else {
      if (H.ply < H.sans.length) ctx.toast(tr('Coup remplacé, la suite est effacée (↶ pour revenir).', 'Move replaced, the rest is cleared (↶ to go back).'));
      changerH([...H.sans.slice(0, H.ply), m.san], H.ply + 1);
    }
  }
  drawH();
}
function drawH() {
  const { c, last } = positionH();
  poserEtat(cgH, c, orientH, last);
  $('#hgMoves').innerHTML = H.sans.map((s, i) => `<button class="mv${i + 1 === H.ply ? ' cur' : ''}" data-p="${i + 1}">${i % 2 ? '' : `<span class="no">${i / 2 + 1}.</span>`}${frSan(s)}</button>`).join('')
    || `<span class="muted">${tr('Les coups s\'affichent ici.', 'The moves appear here.')}</span>`;
  $$('#hgMoves .mv').forEach((b) => b.addEventListener('click', () => { H.ply = +b.dataset.p; drawH(); }));
  const strip = $('#hgMoves');
  const cur = strip.querySelector('.cur');
  strip.scrollTo({ left: cur ? cur.offsetLeft - strip.clientWidth / 2 + cur.offsetWidth / 2 : 0 });
  $$('#hgCol button').forEach((b) => b.classList.toggle('on', b.dataset.c === H.couleur));
  const coul = c.turn() === 'w' ? tr('Blancs', 'White') : tr('Noirs', 'Black');
  $('#hgTurn').textContent = c.isCheckmate() ? tr('Échec et mat !', 'Checkmate!')
    : c.isStalemate() ? tr('Pat : match nul.', 'Stalemate: draw.')
      : tr(`Joue le coup des ${coul}`, `Play ${coul}'s move`);
  $('#hgPrev').disabled = !H.ply;
  $('#hgNext').disabled = H.ply >= H.sans.length;
  $('#hgUndo').disabled = !H.retour.length && !H.sans.length;
  $('#hgClear').disabled = !H.sans.length;
  $('#hgGo').disabled = !H.sans.length;
}
function undoH() {
  const r = H.retour.pop();
  if (r) { H.sans = r.sans; H.ply = r.ply; }
  else if (H.sans.length) { H.sans = H.sans.slice(0, -1); H.ply = H.sans.length; } // partie reprise après fermeture de l'appli
  save(K_PARTIE, { sans: H.sans, couleur: H.couleur });
  drawH();
}
function analyserH() {
  const { c } = positionH(H.sans.length);
  const moi = tr('Joueur', 'Player');
  const adv = tr('Adversaire', 'Opponent');
  const d = new Date();
  c.setHeader('Event', 'Coach Pionovitch');
  c.setHeader('Date', `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`);
  c.setHeader('White', H.couleur === 'w' ? moi : adv);
  c.setHeader('Black', H.couleur === 'w' ? adv : moi);
  c.setHeader('Result', c.isCheckmate() ? (c.turn() === 'w' ? '0-1' : '1-0') : c.isStalemate() || c.isInsufficientMaterial() ? '1/2-1/2' : '*');
  ctx.startAnalysis(c.pgn(), H.couleur);
}

// =====================================================================
// Éditeur de position
// =====================================================================
const ROLES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const LETTRE = Object.fromEntries(Object.entries(ROLES).map(([k, v]) => [v, k]));
const ROQUES = { K: ['w', 'e1', 'h1'], Q: ['w', 'e1', 'a1'], k: ['b', 'e8', 'h8'], q: ['b', 'e8', 'a8'] };
let cgE = null;
let E = null; // { outil: 'main' | 'gomme' | 'wq'…, trait, roques: Set, ep }
let orientE = 'white';

export function openEditor() {
  ctx.show('posEdit');
  if (!cgE) {
    E = { outil: 'main', trait: 'w', roques: new Set('KQkq'), ep: '-' };
    cgE = Chessground($('#peBoard'), {
      fen: DEPART, coordinates: true, animation: { enabled: true, duration: 120 },
      movable: { free: true, color: 'both', showDests: false },
      premovable: { enabled: false }, draggable: { enabled: true, showGhost: true, deleteOnDropOff: true },
      drawable: { enabled: false, visible: true }, highlight: { lastMove: false, check: false },
      events: { select: toucherE, change: () => { E.ep = '-'; setTimeout(drawE, 0); } },
    });
    const pal = (col) => [...'kqrbnp'].map((t) => `<button data-o="${col}${t}" aria-label="${t}"><piece class="${coulCg(col)} ${ROLES[t]}"></piece></button>`).join('');
    $('#palB').innerHTML = pal('b');
    $('#palW').innerHTML = pal('w');
    $$('#posEdit [data-o]').forEach((b) => b.addEventListener('click', () => { E.outil = E.outil === b.dataset.o ? 'main' : b.dataset.o; drawE(); }));
    if (!chargerFen(load(K_POS, DEPART))) chargerFen(DEPART);
  }
  drawE();
}
// Outil « pièce » ou « gomme » : chaque case touchée est modifiée. Outil « main » : chessground gère le déplacement.
function toucherE(key) {
  if (E.outil === 'main') return;
  setTimeout(() => {
    const ici = cgE.state.pieces.get(key);
    const ch = new Map();
    if (E.outil === 'gomme') ch.set(key, undefined);
    else {
      const color = coulCg(E.outil[0]);
      const role = ROLES[E.outil[1]];
      if (ici && ici.color === color && ici.role === role) ch.set(key, undefined); // même pièce : on la retire
      else {
        if (role === 'king') for (const [k, p] of cgE.state.pieces) if (p.role === 'king' && p.color === color) ch.set(k, undefined);
        ch.set(key, { role, color });
      }
    }
    cgE.setPieces(ch);
    cgE.selectSquare(null);
    E.ep = '-';
    ctx.sfx.click();
    drawE();
  }, 0);
}
const roquePossible = (r) => {
  const [c, roi, tour] = ROQUES[r];
  const est = (sq, role) => { const p = cgE.state.pieces.get(sq); return p && p.color === coulCg(c) && p.role === role; };
  return !!(est(roi, 'king') && est(tour, 'rook'));
};
function fenE() {
  const roques = [...'KQkq'].filter((r) => E.roques.has(r) && roquePossible(r)).join('') || '-';
  return `${cgE.getFen()} ${E.trait} ${roques} ${E.ep} 0 1`;
}
// Charge une FEN (même incomplète : seule la disposition des pièces est obligatoire).
function chargerFen(txt) {
  const f = String(txt || '').trim().split(/\s+/);
  const rangs = (f[0] || '').split('/');
  const ok = rangs.length === 8 && rangs.every((r) => /^[1-8kqrbnpKQRBNP]+$/.test(r) && [...r].reduce((s, x) => s + (+x || 1), 0) === 8);
  if (!ok) return false;
  cgE.set({ fen: f[0] });
  E.trait = f[1] === 'b' ? 'b' : 'w';
  E.roques = new Set(f[2] ? [...f[2]].filter((x) => 'KQkq'.includes(x)) : 'KQkq');
  E.ep = /^[a-h][36]$/.test(f[3] || '') ? f[3] : '-';
  return true;
}
// Renvoie un message si la position ne peut pas être analysée, sinon ''.
function erreurE() {
  const n = { w: {}, b: {} };
  for (const [k, p] of cgE.state.pieces) {
    const c = p.color === 'white' ? 'w' : 'b';
    const t = LETTRE[p.role];
    n[c][t] = (n[c][t] || 0) + 1;
    n[c].total = (n[c].total || 0) + 1;
    if (t === 'p' && (k[1] === '1' || k[1] === '8')) return tr(`Un pion ne peut pas être en ${k}.`, `A pawn cannot be on ${k}.`);
  }
  for (const c of ['w', 'b']) {
    const nom = c === 'w' ? tr('blanc', 'white') : tr('noir', 'black');
    const noms = c === 'w' ? tr('blanches', 'white') : tr('noires', 'black');
    if (n[c].k !== 1) return n[c].k ? tr(`Il faut un seul roi ${nom}.`, `There must be only one ${nom} king.`) : tr(`Il manque le roi ${nom}.`, `The ${nom} king is missing.`);
    if (n[c].p > 8) return tr(`Pas plus de 8 pions ${nom}s.`, `No more than 8 ${nom} pawns.`);
    if (n[c].total > 16) return tr(`Pas plus de 16 pièces ${noms}.`, `No more than 16 ${noms} pieces.`);
  }
  let c;
  try { c = new Chess(fenE()); } catch { E.ep = '-'; try { c = new Chess(fenE()); } catch { return tr('Cette position n\'est pas valable.', 'This position is not valid.'); } }
  const autre = E.trait === 'w' ? 'b' : 'w';
  if (c.isAttacked(c.findPiece({ type: 'k', color: autre })[0], E.trait)) {
    return autre === 'w' ? tr('Le roi blanc est en échec : c\'est donc aux Blancs de jouer.', 'The white king is in check, so it must be White to move.')
      : tr('Le roi noir est en échec : c\'est donc aux Noirs de jouer.', 'The black king is in check, so it must be Black to move.');
  }
  if (c.isCheckmate()) return tr('C\'est déjà échec et mat !', 'It is already checkmate!');
  if (c.isStalemate()) return tr('C\'est déjà pat : plus aucun coup possible.', 'It is already stalemate: no move left.');
  if (c.isInsufficientMaterial()) return tr('Pas assez de pièces pour gagner : c\'est nul.', 'Not enough pieces to win: it is a draw.');
  return '';
}
function drawE() {
  const main = E.outil === 'main';
  cgE.set({ orientation: orientE, movable: { color: main ? 'both' : undefined }, draggable: { enabled: main }, selectable: { enabled: true } });
  $$('#posEdit [data-o]').forEach((b) => b.classList.toggle('on', b.dataset.o === E.outil));
  $$('#peTrait button').forEach((b) => b.classList.toggle('on', b.dataset.c === E.trait));
  $('#peRoques').innerHTML = Object.entries({ K: '♔ O-O', Q: '♔ O-O-O', k: '♚ O-O', q: '♚ O-O-O' }).filter(([r]) => roquePossible(r))
    .map(([r, t]) => `<button class="chip${E.roques.has(r) ? ' on' : ''}" data-r="${r}">${t}</button>`).join('');
  $('#peRoqBox').style.display = $('#peRoques').innerHTML ? '' : 'none';
  $$('#peRoques [data-r]').forEach((b) => b.addEventListener('click', () => { E.roques.has(b.dataset.r) ? E.roques.delete(b.dataset.r) : E.roques.add(b.dataset.r); drawE(); }));
  const err = erreurE();
  $('#peMsg').textContent = err;
  $('#peGo').disabled = !!err;
  if (document.activeElement !== $('#peFen')) $('#peFen').value = fenE();
  $('#peHelp').textContent = main ? tr('Déplace les pièces, ou fais-les glisser hors de l\'échiquier pour les enlever.', 'Move the pieces, or drag them off the board to remove them.')
    : E.outil === 'gomme' ? tr('Touche une pièce pour l\'enlever.', 'Tap a piece to remove it.') : tr('Touche les cases où poser cette pièce.', 'Tap the squares where this piece should go.');
  save(K_POS, fenE());
}

// =====================================================================
// Meilleurs coups de la position
// =====================================================================
const COMMENT = {
  egal: [{
    moqueur: ['Position équilibrée. Même toi, tu ne l\'as pas encore abîmée.', 'C\'est égal. Le suspense est insoutenable… enfin, pour toi.'],
    gentil: ['La position est équilibrée, tout est encore possible !', 'C\'est égal : le prochain bon coup peut faire la différence.'],
    serieux: ['Position équilibrée.'],
    extreme: ['Égalité. Donne-la-moi deux coups et elle est gagnée. Toi, deux coups et elle est perdue.'],
  }, {
    moqueur: ['Balanced position. Even you have not ruined it yet.', 'It is equal. The suspense is unbearable… well, for you.'],
    gentil: ['The position is balanced, everything is still possible!', 'It is equal: the next good move can make the difference.'],
    serieux: ['Balanced position.'],
    extreme: ['Equal. Give me two moves and it is won. Give you two moves and it is lost.'],
  }],
  mieux: [{
    moqueur: ['{c} sont mieux. Encore faut-il savoir quoi en faire.', 'Avantage : {c2}. Ne gâche pas tout.'],
    gentil: ['{c} ont un avantage. Regarde les idées ci-dessous, elles sont instructives !'],
    serieux: ['{c} ont l\'avantage.'],
    extreme: ['{c} sont mieux. Un enfant de six ans le verrait. Tu l\'avais vu, toi ?'],
  }, {
    moqueur: ['{c} is better. Now one has to know what to do with it.', 'Advantage: {c2}. Do not waste it.'],
    gentil: ['{c} has an advantage. Look at the ideas below, they are instructive!'],
    serieux: ['{c} has the advantage.'],
    extreme: ['{c} is better. A six-year-old would see it. Did you?'],
  }],
  gagne: [{
    moqueur: ['{c} gagnent. Ma grand-mère conclurait les yeux fermés.', 'C\'est gagné pour {c2}. En théorie. Avec toi, sait-on jamais.'],
    gentil: ['{c} ont une position gagnante. Il reste à conclure calmement !'],
    serieux: ['{c} ont une position gagnante.'],
    extreme: ['{c} gagnent. Même toi tu pourrais… non, rien.'],
  }, {
    moqueur: ['{c} is winning. My grandmother would finish it with her eyes closed.', 'It is won for {c2}. In theory. With you, who knows.'],
    gentil: ['{c} has a winning position. Now just finish calmly!'],
    serieux: ['{c} has a winning position.'],
    extreme: ['{c} is winning. Even you could… no, never mind.'],
  }],
};
const NIV_RECH = [[10, 500], [16, 2500], [22, 7000]]; // réponse rapide, puis de plus en plus précise
const BRUSH = ['green', 'blue', 'yellow'];
let cgV = null;
let V = null; // { base: FEN de départ, coups: [san], gen, lignes, fen }

function openView(fen) {
  V = { base: fen, coups: [], gen: V ? V.gen + 1 : 1, lignes: [] };
  ctx.show('posView');
  if (!cgV) cgV = plateauJeu($('#pvBoard'), async (a, b) => {
    const { c } = positionV();
    const m = await coupDe(c, a, b);
    if (ctx.current() !== 'posView') return; // écran quitté entre-temps
    if (m) jouerV(m.san);
    else drawV();
  });
  chercherV();
}
function positionV() {
  const c = new Chess(V.base);
  let last = null;
  for (const s of V.coups) last = c.move(s);
  return { c, last };
}
function jouerV(san) { ctx.sfx.click(); V.coups.push(san); chercherV(); }
function arreterV() { if (V) V.gen++; ctx.getEngine().stop(); }

async function chercherV() {
  const gen = ++V.gen;
  const { c } = positionV();
  V.fen = c.fen();
  V.lignes = [];
  V.encours = !c.isGameOver();
  drawV();
  commenter(c);
  if (c.isGameOver()) return;
  const eng = ctx.getEngine();
  eng.stop();
  try {
    for (const [i, [depth, movetime]] of NIV_RECH.entries()) {
      const r = await eng.search(V.fen, { depth, movetime, multipv: 3, skill: 20 });
      if (gen !== V.gen) return;
      const s = c.turn() === 'w' ? 1 : -1;
      const lignes = r.lines.map((l) => {
        const score = l.mate != null ? { mate: l.mate * s } : { cp: l.cp * s };
        const coups = playLine(V.fen, l.pv, 8);
        const w = winWhite(score);
        return { uci: l.move, pv: l.pv, mate: l.mate, score, coups, win: s > 0 ? w : 100 - w, winBlancs: w };
      }).filter((l) => l.coups.length);
      if (lignes.length) V.lignes = lignes;
      V.encours = i < NIV_RECH.length - 1;
      drawV();
      if (i === 0 || i === NIV_RECH.length - 1) commenter(c);
    }
  } catch {
    if (gen !== V.gen) return;
    V.encours = false;
    drawV();
    ctx.toast(tr('Le moteur n\'a pas répondu. Réessaie.', 'The engine did not answer. Try again.'));
  }
}
function commenter(c) {
  const b = $('#pvBubble');
  if (c.isGameOver()) {
    const mat = c.isCheckmate();
    ctx.setCoach($('#pvCoach'), mat ? 'content' : 'sage', 'nod');
    ctx.say(b, mat ? tr('Échec et mat !', 'Checkmate!') : tr('Match nul : la partie est finie ici.', 'Draw: the game ends here.'), true);
    V.com = null;
    return;
  }
  const l = V.lignes[0];
  if (!l) { ctx.setCoach($('#pvCoach'), 'pensif', ''); ctx.say(b, tr('Laisse-moi regarder…', 'Let me look…'), true); V.com = null; return; }
  const ecart = Math.abs(l.winBlancs - 50);
  const cle = ecart < 8 ? 'egal' : ecart < 30 ? 'mieux' : 'gagne';
  const blancs = l.winBlancs >= 50;
  // On garde la même phrase tant que le jugement ne change pas (la recherche s'affine).
  if (!V.com || V.com.id !== cle + blancs) {
    const L = COMMENT[cle][isEn() ? 1 : 0];
    const C = blancs ? tr('Les Blancs', 'White') : tr('Les Noirs', 'Black');
    const c2 = blancs ? tr('les Blancs', 'White') : tr('les Noirs', 'Black');
    V.com = { id: cle + blancs, txt: pickFresh(L[ctx.settings.tone] || L.moqueur).replace('{c2}', c2).replace('{c}', C) };
    ctx.setCoach($('#pvCoach'), ctx.settings.tone === 'serieux' ? 'sage' : cle === 'egal' ? 'neutre' : 'fier', 'nod');
  }
  ctx.say(b, `${V.com.txt} ${tr('Le meilleur coup :', 'Best move:')} ${frSan(l.coups[0].san)}.`, true);
}
function drawV() {
  const { c, last } = positionV();
  const shapes = V.lignes.map((l, i) => ({ orig: l.coups[0].from, dest: l.coups[0].to, brush: BRUSH[i], modifiers: { lineWidth: 11 - i * 3 } })).reverse();
  poserEtat(cgV, c, orientE, last, shapes);
  const l0 = V.lignes[0];
  if (c.isCheckmate()) V.win = c.turn() === 'w' ? 0 : 100;
  else if (c.isGameOver()) V.win = 50;
  else if (l0) V.win = l0.winBlancs;
  $('#pvEval').classList.toggle('flip', orientE === 'black');
  $('#pvEvalFill').style.height = Math.max(3, Math.min(97, V.win ?? 50)) + '%';
  $('#pvTurn').textContent = c.isGameOver() ? '' : (c.turn() === 'w' ? tr('Trait aux Blancs', 'White to move') : tr('Trait aux Noirs', 'Black to move')) + (V.encours ? tr(' · le maître réfléchit…', ' · the master is thinking…') : '');
  $('#pvLines').innerHTML = V.lignes.map((l, i) => `<div class="pvL"><button class="go" data-i="${i}"><span class="ev b${i}">${evalText(l.score)}</span><span class="tx"><b>${frSan(l.coups[0].san)}</b><small>${lineText(V.fen, l.coups)}</small></span></button><button class="why" data-w="${i}" aria-label="${tr('Pourquoi ?', 'Why?')}">🔍</button></div>`).join('');
  $$('#pvLines [data-i]').forEach((b) => b.addEventListener('click', () => jouerV(V.lignes[+b.dataset.i].coups[0].san)));
  $$('#pvLines [data-w]').forEach((b) => b.addEventListener('click', () => pourquoi(+b.dataset.w)));
  $('#pvPath').textContent = V.coups.length ? lineText(V.base, cheminV()) : '';
  $('#pvUndo').disabled = !V.coups.length;
  $('#pvStart').disabled = !V.coups.length;
}
function cheminV() {
  const c = new Chess(V.base);
  return V.coups.map((s) => c.move(s));
}
function pourquoi(i) {
  const best = V.lignes[0].win;
  const cands = V.lignes.map((l, k) => ({ uci: l.uci, san: l.coups[0].san, pv: l.pv, mate: l.mate, win: l.win, loss: Math.max(0, best - l.win), best: k === 0 }));
  $('#pqSheetT').textContent = tr('Pourquoi ?', 'Why?');
  $('#pqSheetB').innerHTML = explain({ fen: V.fen, color: new Chess(V.fen).turn(), chosen: null, cands }, i);
  $('#playSheet').classList.add('on');
}

// =====================================================================
export function manualBack() {
  if (annulerPromo()) return true;
  if ($('#playSheet').classList.contains('on')) { $('#playSheet').classList.remove('on'); return true; }
  if (ctx.current() === 'posView') { arreterV(); openEditor(); return true; }
  ctx.show('home');
  return true;
}

export function initManual(c) {
  ctx = c;
  $('#btnHand').addEventListener('click', openHandGame);
  $('#btnPos').addEventListener('click', openEditor);
  $$('[data-mback]').forEach((b) => b.addEventListener('click', manualBack));

  $('#hgFlip').addEventListener('click', () => { orientH = orientH === 'white' ? 'black' : 'white'; drawH(); });
  $$('#hgCol button').forEach((b) => b.addEventListener('click', () => {
    H.couleur = b.dataset.c;
    orientH = coulCg(H.couleur);
    save(K_PARTIE, { sans: H.sans, couleur: H.couleur });
    drawH();
  }));
  $('#hgPrev').addEventListener('click', () => { if (H.ply) H.ply--; drawH(); });
  $('#hgNext').addEventListener('click', () => { if (H.ply < H.sans.length) H.ply++; drawH(); });
  $('#hgUndo').addEventListener('click', undoH);
  $('#hgClear').addEventListener('click', () => { changerH([], 0); drawH(); ctx.toast(tr('Partie effacée (↶ pour la récupérer).', 'Game cleared (↶ to get it back).')); });
  $('#hgGo').addEventListener('click', analyserH);

  $('#peFlip').addEventListener('click', () => { orientE = orientE === 'white' ? 'black' : 'white'; drawE(); });
  $$('#peTrait button').forEach((b) => b.addEventListener('click', () => { E.trait = b.dataset.c; E.ep = '-'; drawE(); }));
  $('#peInit').addEventListener('click', () => { chargerFen(DEPART); drawE(); });
  $('#peVide').addEventListener('click', () => { chargerFen('8/8/8/8/8/8/8/8'); drawE(); });
  $('#peFen').addEventListener('change', () => {
    const ok = chargerFen($('#peFen').value);
    $('#peFen').blur();
    drawE();
    if (!ok) ctx.toast(tr('FEN illisible.', 'Unreadable FEN.'));
  });
  $('#peGo').addEventListener('click', () => { if (!erreurE()) openView(new Chess(fenE()).fen()); });

  $('#pvFlip').addEventListener('click', () => { orientE = orientE === 'white' ? 'black' : 'white'; drawV(); });
  $('#pvUndo').addEventListener('click', () => { V.coups.pop(); chercherV(); });
  $('#pvStart').addEventListener('click', () => { V.coups = []; chercherV(); });
  $('#pvEdit').addEventListener('click', () => { const { c } = positionV(); arreterV(); chargerFen(c.fen()); openEditor(); });
}
