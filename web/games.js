// Jeux : le tour du cavalier (5×5 à 8×8) et les battles (échecs sans roi, niveaux de plus en plus durs).
import { Chessground } from 'chessground';
import { pickFresh } from './coach.js';
import { isEn, tr } from './i18n.js';
import { NIVEAUX_B, plateau, genMoves, make, etat, meilleurCoup, fenDe, sqName, sqIdx, mFrom, mTo } from './battle.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KEY = 'analyse-echecs-jeux';
let ctx;
const prog = Object.assign({ kt: {}, bt: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })());
function save() { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch {} }
const tone = () => ctx.settings.tone;
function dire(el, coachEl, expr, T, vars = {}) {
  const L = T[isEn() ? 1 : 0];
  const txt = pickFresh(L[tone()] || L.moqueur).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  ctx.setCoach(coachEl, tone() === 'serieux' ? 'sage' : expr, 'nod');
  ctx.say(el, txt, true);
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// =====================================================================
// Le tour du cavalier
// =====================================================================
const KT = {
  debut: [{
    moqueur: ['Le cavalier doit passer sur toutes les cases, une seule fois chacune. Choisis sa case de départ. Bonne chance, tu vas en avoir besoin.'],
    gentil: ['Fais passer le cavalier sur toutes les cases, une seule fois chacune. Touche une case pour commencer. Tu vas y arriver !'],
    serieux: ['Visite chaque case une seule fois avec le cavalier. Choisis la case de départ.'],
    extreme: ['Toutes les cases, une seule fois. Même un cheval de bois y arrive. Toi, j\'ai un doute. Choisis une case.'],
  }, {
    moqueur: ['The knight must visit every square, each only once. Pick its starting square. Good luck, you will need it.'],
    gentil: ['Take the knight to every square, each only once. Tap a square to start. You can do it!'],
    serieux: ['Visit every square exactly once with the knight. Choose the starting square.'],
    extreme: ['Every square, once. Even a rocking horse can do it. You, I doubt it. Pick a square.'],
  }],
  bloque: [{
    moqueur: ['Bloqué ! {n} cases sur {t}. Le cavalier est coincé, et toi aussi. Reviens en arrière.', 'Impasse ! Il reste {r} cases que tu ne verras jamais. Annule quelques coups.'],
    gentil: ['Oh, le cavalier est bloqué après {n} cases sur {t}. Pas grave : reviens en arrière et essaie un autre chemin !'],
    serieux: ['Plus de coup possible : {n} / {t}. Reviens en arrière.'],
    extreme: ['Bloqué à {n} sur {t}. Lamentable. Le cavalier démissionne.', 'Bravo, tu as enfermé ton propre cheval. Annule.'],
  }, {
    moqueur: ['Stuck! {n} squares out of {t}. The knight is trapped, and so are you. Go back.', 'Dead end! {r} squares you will never see. Undo a few moves.'],
    gentil: ['Oh, the knight is stuck after {n} squares out of {t}. Never mind: go back and try another path!'],
    serieux: ['No move left: {n} / {t}. Go back.'],
    extreme: ['Stuck at {n} out of {t}. Pathetic. The knight resigns.', 'Well done, you locked up your own horse. Undo.'],
  }],
  gagne: [{
    moqueur: ['Toutes les cases ! Je suis… presque impressionné.', 'Réussi ! Le cavalier te remercie, il a vu du pays.'],
    gentil: ['Bravo, toutes les cases sont visitées ! Quelle belle balade !', 'Magnifique, tu as réussi le tour du cavalier !'],
    serieux: ['Tour complet.'],
    extreme: ['Réussi. Bon. Il fallait bien que ça arrive un jour.', 'Toutes les cases. Ne te crois pas champion pour autant.'],
  }, {
    moqueur: ['Every square! I am… almost impressed.', 'Done! The knight thanks you, it has seen the world.'],
    gentil: ['Bravo, every square visited! What a lovely ride!', 'Wonderful, you completed the knight\'s tour!'],
    serieux: ['Tour complete.'],
    extreme: ['Done. Fine. It had to happen one day.', 'Every square. Don\'t think you are a champion though.'],
  }],
  impossible: [{
    moqueur: ['Hmm… d\'ici, je ne trouve plus de chemin. Reviens en arrière.'],
    gentil: ['D\'ici, il n\'y a plus de chemin qui passe partout. Reviens un peu en arrière !'],
    serieux: ['Aucune solution depuis cette position. Annule des coups.'],
    extreme: ['Plus aucune solution. Tu as tout gâché il y a plusieurs coups déjà.'],
  }, {
    moqueur: ['Hmm… from here I cannot find a path any more. Go back.'],
    gentil: ['From here there is no path through every square. Go back a little!'],
    serieux: ['No solution from this position. Undo some moves.'],
    extreme: ['No solution left. You ruined it several moves ago.'],
  }],
};
let K = null;
const kSauts = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
function voisins(n, i) {
  const f = i % n; const r = Math.floor(i / n);
  const out = [];
  for (const [a, b] of kSauts) { const x = f + a; const y = r + b; if (x >= 0 && x < n && y >= 0 && y < n) out.push(y * n + x); }
  return out;
}
// Recherche d'une suite (Warnsdorff + retour arrière, limitée). Renvoie le chemin complet, null (impossible) ou 'inconnu'.
function resoudre(n, path) {
  const vu = new Uint8Array(n * n);
  for (const i of path) vu[i] = 1;
  const p = path.slice();
  // Parité : le cavalier change de couleur à chaque saut, donc les cases restantes doivent alterner.
  const coul = (i) => (i % n + Math.floor(i / n)) % 2;
  const c = coul(p[p.length - 1]);
  let autre = 0; let meme = 0;
  for (let i = 0; i < n * n; i++) if (!vu[i]) (coul(i) === c ? meme++ : autre++);
  if (autre !== Math.ceil((autre + meme) / 2) || meme !== Math.floor((autre + meme) / 2)) return null;
  let budget = 400000;
  const libres = (i) => voisins(n, i).filter((j) => !vu[j]).length;
  function dfs() {
    if (p.length === n * n) return true;
    if (--budget < 0) return false;
    const cand = voisins(n, p[p.length - 1]).filter((j) => !vu[j]).sort((a, b) => libres(a) - libres(b));
    for (const j of cand) {
      vu[j] = 1; p.push(j);
      if (dfs()) return true;
      vu[j] = 0; p.pop();
      if (budget < 0) return false;
    }
    return false;
  }
  if (dfs()) return p;
  return budget < 0 ? 'inconnu' : null;
}

export function openKnight(n = prog.ktN || 5) {
  ctx.show('ktGame');
  prog.ktN = n; save();
  K = { n, path: [], aides: 0, t0: 0, fini: false };
  $('#ktSizes').innerHTML = [5, 6, 7, 8].map((s) => {
    const p = prog.kt[s];
    return `<button class="chip${s === n ? ' on' : ''}" data-s="${s}">${s}×${s}${p ? (p.ferme ? ' ★' : ' ✓') : ''}</button>`;
  }).join('');
  $$('#ktSizes [data-s]').forEach((b) => b.addEventListener('click', () => openKnight(+b.dataset.s)));
  dire($('#ktBubble'), $('#ktCoach'), 'pensif', KT.debut);
  ktDraw();
}
function ktDraw() {
  const { n, path } = K;
  const cur = path[path.length - 1];
  const next = cur == null ? null : new Set(voisins(n, cur).filter((j) => !path.includes(j)));
  const el = $('#ktBoard');
  el.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
  el.style.gridTemplateRows = `repeat(${n}, 1fr)`;
  let h = '';
  for (let r = n - 1; r >= 0; r--) for (let f = 0; f < n; f++) {
    const i = r * n + f;
    const k = path.indexOf(i);
    const cls = ['ktSq', (f + r) % 2 ? 'cl' : 'fo'];
    if (i === cur) cls.push('cur');
    else if (k >= 0) cls.push('vu');
    if (next && next.has(i) && !K.fini) cls.push('ok');
    if (K.aide === i) cls.push('aide');
    h += `<button class="${cls.join(' ')}" data-i="${i}">${i === cur ? '♞' : k >= 0 ? k + 1 : ''}</button>`;
  }
  el.innerHTML = h;
  $$('#ktBoard [data-i]').forEach((b) => b.addEventListener('click', () => ktTap(+b.dataset.i)));
  const p = prog.kt[n];
  $('#ktInfo').textContent = `${path.length} / ${n * n} ${tr('cases', 'squares')}` + (p && p.best ? ` · ${tr('record', 'best')} ${fmt(p.best)}` : '');
  $('#ktUndo').disabled = !path.length || K.fini;
  $('#ktHint').disabled = !path.length || K.fini;
}
function ktTap(i) {
  if (K.fini) return;
  const { n, path } = K;
  const cur = path[path.length - 1];
  if (cur != null && (!voisins(n, cur).includes(i) || path.includes(i))) return;
  if (!path.length) K.t0 = Date.now();
  path.push(i);
  K.aide = null;
  ctx.sfx.click();
  if (path.length === n * n) return ktFini();
  ktDraw();
  if (!voisins(n, i).some((j) => !path.includes(j))) {
    ctx.sfx.hmm();
    dire($('#ktBubble'), $('#ktCoach'), tone() === 'gentil' ? 'bienveillant' : 'doute', KT.bloque, { n: path.length, t: n * n, r: n * n - path.length });
  }
}
function ktFini() {
  K.fini = true;
  const { n, path } = K;
  const s = Math.round((Date.now() - K.t0) / 1000);
  const ferme = voisins(n, path[path.length - 1]).includes(path[0]);
  const p = prog.kt[n] || {};
  p.ok = true;
  if (ferme) p.ferme = true;
  if (!K.aides && (!p.best || s < p.best)) p.best = s;
  prog.kt[n] = p;
  save();
  ktDraw();
  ctx.confetti(); ctx.sfx.fanfare();
  dire($('#ktBubble'), $('#ktCoach'), tone() === 'extreme' ? 'blase' : 'extase', KT.gagne);
  $('#ktInfo').textContent = `✅ ${n}×${n} ${tr('en', 'in')} ${fmt(s)}` + (ferme ? ` · ★ ${tr('tour fermé !', 'closed tour!')}` : '') + (K.aides ? ` · ${K.aides} ${tr('indice(s)', 'hint(s)')}` : '');
  $$('#ktSizes [data-s]').forEach((b) => { const q = prog.kt[b.dataset.s]; if (q) b.textContent = `${b.dataset.s}×${b.dataset.s}${q.ferme ? ' ★' : ' ✓'}`; });
}
function ktUndo() {
  if (!K.path.length || K.fini) return;
  K.path.pop();
  K.aide = null;
  ktDraw();
}
function ktHint() {
  if (!K.path.length || K.fini) return;
  const r = resoudre(K.n, K.path);
  if (Array.isArray(r)) {
    K.aides++;
    K.aide = r[K.path.length];
    ktDraw();
    ctx.say($('#ktBubble'), tr('Essaie la case qui clignote.', 'Try the flashing square.'), true);
  } else if (r === null) {
    dire($('#ktBubble'), $('#ktCoach'), 'doute', KT.impossible);
  } else ctx.say($('#ktBubble'), tr('Hmm, je cherche encore… Annule un coup ou deux et redemande.', 'Hmm, still searching… Undo a move or two and ask again.'), true);
}

// =====================================================================
// Les battles
// =====================================================================
const NOMS = { P: ['pion', 'pions', 'pawn', 'pawns'], N: ['cavalier', 'cavaliers', 'knight', 'knights'], B: ['fou', 'fous', 'bishop', 'bishops'], R: ['tour', 'tours', 'rook', 'rooks'], Q: ['dame', 'dames', 'queen', 'queens'] };
function compo(s) {
  const c = {};
  for (const x of s.split(' ')) if (x) c[x[0]] = (c[x[0]] || 0) + 1;
  return ['Q', 'R', 'B', 'N', 'P'].filter((t) => c[t]).map((t) => `${c[t]} ${NOMS[t][(isEn() ? 2 : 0) + (c[t] > 1 ? 1 : 0)]}`).join(isEn() ? ' and ' : ' et ').replace(/ et (?=.* et )/g, ', ').replace(/ and (?=.* and )/g, ', ');
}
export const titreNiveau = (niv) => tr(`${compo(niv.w)} contre ${compo(niv.b)}`, `${compo(niv.w)} against ${compo(niv.b)}`);
const BT = {
  debut: [{
    moqueur: ['Pas de roi ici : prends toutes leurs pièces. Si un pion noir arrive au bout, c\'est perdu. Simple, non ?', 'Tout prendre, ne rien laisser passer. Même toi, tu devrais comprendre.'],
    gentil: ['Prends toutes les pièces noires ! Attention : si un pion noir atteint ta première rangée, c\'est perdu. Je crois en toi !'],
    serieux: ['Objectif : prendre toutes les pièces noires. Un pion noir sur la 1re rangée = défaite.'],
    extreme: ['Prends tout. Ne laisse rien passer. Et essaie de ne pas te ridiculiser, pour changer.'],
  }, {
    moqueur: ['No king here: capture all their pieces. If a black pawn reaches the end, you lose. Simple, right?', 'Take everything, let nothing through. Even you should understand.'],
    gentil: ['Capture all the black pieces! Careful: if a black pawn reaches your first rank, you lose. I believe in you!'],
    serieux: ['Goal: capture every black piece. A black pawn on the 1st rank = defeat.'],
    extreme: ['Take everything. Let nothing through. And try not to embarrass yourself, for a change.'],
  }],
  gagne: [{
    moqueur: ['Battle gagnée ! Il ne reste plus rien. Pas mal, pour toi.', 'Tout pris ! Je n\'aurais pas parié dessus.'],
    gentil: ['Victoire ! Tu as tout pris, bravo !', 'Superbe battle, quelle maîtrise !'],
    serieux: ['Niveau réussi.'],
    extreme: ['Gagné. Le niveau était trop facile, évidemment.', 'Tout pris. Bon. Le suivant te remettra à ta place.'],
  }, {
    moqueur: ['Battle won! Nothing left. Not bad, for you.', 'All taken! I would not have bet on it.'],
    gentil: ['Victory! You took everything, bravo!', 'Superb battle, what control!'],
    serieux: ['Level cleared.'],
    extreme: ['Won. The level was too easy, obviously.', 'All taken. Fine. The next one will put you in your place.'],
  }],
  perdu: [{
    moqueur: ['Perdu ! {r} Recommence, et cette fois, regarde les pions.', 'Défaite. {r} Ça arrive… souvent, chez toi.'],
    gentil: ['Perdu de peu ! {r} Recommence, tu vas trouver la bonne méthode.'],
    serieux: ['Défaite. {r}'],
    extreme: ['Perdu. {r} Contre des pions. Des PIONS.', 'Défaite. {r} Range l\'échiquier, va.'],
  }, {
    moqueur: ['Lost! {r} Try again, and this time, watch the pawns.', 'Defeat. {r} It happens… often, with you.'],
    gentil: ['So close! {r} Try again, you will find the right method.'],
    serieux: ['Defeat. {r}'],
    extreme: ['Lost. {r} Against pawns. PAWNS.', 'Defeat. {r} Put the board away.'],
  }],
};
let cgB = null;
let BTL = null;
const debloque = (id) => id === 1 || !!prog.bt[id - 1];

export function openBattles() {
  ctx.show('btList');
  const tot = Object.values(prog.bt).reduce((s, x) => s + x, 0);
  $('#btStars').textContent = `★ ${tot} / ${NIVEAUX_B.length * 3}`;
  $('#btLevels').innerHTML = NIVEAUX_B.map((n) => {
    const ok = debloque(n.id);
    const st = prog.bt[n.id] || 0;
    return `<button data-l="${n.id}" ${ok ? '' : 'disabled'}><span class="n">${ok ? n.id : '🔒'}</span><span class="t">${titreNiveau(n)}</span><span class="st">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span></button>`;
  }).join('');
  $$('#btLevels [data-l]').forEach((b) => b.addEventListener('click', () => startBattle(+b.dataset.l)));
}
function startBattle(id) {
  const niv = NIVEAUX_B.find((n) => n.id === id);
  const gen = (BTL ? BTL.gen : 0) + 1;
  BTL = { gen, niv, bd: plateau(niv), coups: 0, last: null, busy: false, fini: false, depart: niv.w.split(' ').length };
  ctx.show('btGame');
  if (!cgB) {
    cgB = Chessground($('#btBoard'), {
      coordinates: true, animation: { enabled: true, duration: 220 },
      movable: { free: false, showDests: true, events: { after: (o, d) => btUser(o, d) } },
      premovable: { enabled: false }, draggable: { enabled: true, showGhost: true },
      drawable: { enabled: false, visible: true }, highlight: { lastMove: true, check: false },
    });
  }
  $('#btTitle').textContent = `${tr('Niveau', 'Level')} ${id}`;
  $('#btDesc').textContent = titreNiveau(niv);
  $('#btActs').innerHTML = `<button class="btn alt" id="btAgain">🔁 ${tr('Recommencer', 'Restart')}</button><button class="btn dark" id="btMenu">⚔️ ${tr('Niveaux', 'Levels')}</button>`;
  $('#btAgain').addEventListener('click', () => startBattle(id));
  $('#btMenu').addEventListener('click', openBattles);
  dire($('#btBubble'), $('#btCoach'), tone() === 'extreme' ? 'blase' : 'pensif', BT.debut);
  btDraw();
}
function btDests() {
  const m = new Map();
  for (const mv of genMoves(BTL.bd, 'w')) {
    const f = sqName(mFrom(mv)); const t = sqName(mTo(mv));
    if (!m.has(f)) m.set(f, []);
    m.get(f).push(t);
  }
  return m;
}
function btDraw() {
  const moi = !BTL.busy && !BTL.fini;
  cgB.set({
    fen: fenDe(BTL.bd), orientation: 'white', turnColor: moi ? 'white' : 'black', lastMove: BTL.last || undefined,
    movable: { color: moi ? 'white' : undefined, dests: moi ? btDests() : new Map() },
  });
  const nb = [...BTL.bd].filter((v) => v < 0).length;
  $('#btInfo').textContent = `${tr('Coups', 'Moves')} ${BTL.coups} / ${BTL.niv.max} · ${tr('pièces noires restantes', 'black pieces left')} : ${nb}`;
}
async function btUser(o, d) {
  if (!BTL || BTL.busy || BTL.fini) return;
  const mv = genMoves(BTL.bd, 'w').find((m) => sqName(mFrom(m)) === o && sqName(mTo(m)) === d);
  if (mv == null) { btDraw(); return; }
  const gen = BTL.gen;
  const cap = make(BTL.bd, mv);
  BTL.coups++;
  BTL.last = [o, d];
  cap ? ctx.sfx.ding() : ctx.sfx.click();
  if (btFin()) return;
  BTL.busy = true;
  btDraw();
  await sleep(250);
  if (!BTL || gen !== BTL.gen) return;
  await btNoirs(gen);
}
async function btNoirs(gen) {
  // Calcul après un court délai, pour que l'écran ait le temps de se mettre à jour.
  await sleep(30);
  const t0 = Date.now();
  const m = meilleurCoup(BTL.bd, 'b', BTL.niv.prof, BTL.niv.bruit);
  const wait = 450 - (Date.now() - t0);
  if (wait > 0) await sleep(wait);
  if (!BTL || gen !== BTL.gen) return;
  if (m != null) {
    const cap = make(BTL.bd, m);
    BTL.last = [sqName(mFrom(m)), sqName(mTo(m))];
    cap ? ctx.sfx.hmm() : ctx.sfx.click();
  } else ctx.toast(tr('Les Noirs ne peuvent pas bouger : ils passent leur tour.', 'Black cannot move: they pass.'));
  BTL.busy = false;
  if (btFin()) return;
  if (!genMoves(BTL.bd, 'w').length) {
    ctx.toast(tr('Tu ne peux pas bouger : tu passes ton tour.', 'You cannot move: you pass.'));
    BTL.busy = true;
    btDraw();
    await sleep(600);
    return btNoirs(gen);
  }
  btDraw();
}
function btFin() {
  let e = etat(BTL.bd);
  let raison = '';
  if (!e && BTL.coups >= BTL.niv.max) { e = 'lose'; raison = tr('Tu as dépassé le nombre de coups permis.', 'You ran out of moves.'); }
  if (!e) return false;
  BTL.fini = true;
  btDraw();
  const id = BTL.niv.id;
  if (e === 'win') {
    const reste = [...BTL.bd].filter((v) => v > 0).length;
    const perdues = BTL.depart - reste;
    const st = perdues === 0 ? 3 : perdues === 1 ? 2 : 1;
    prog.bt[id] = Math.max(prog.bt[id] || 0, st);
    save();
    ctx.confetti(); ctx.sfx.fanfare();
    dire($('#btBubble'), $('#btCoach'), tone() === 'extreme' ? 'blase' : 'extase', BT.gagne);
    $('#btInfo').textContent = `✅ ${'★'.repeat(st)}${'☆'.repeat(3 - st)} · ${BTL.coups} ${tr('coups', 'moves')} · ${perdues} ${tr('pièce(s) perdue(s)', 'piece(s) lost')}`;
    const next = NIVEAUX_B.find((n) => n.id === id + 1);
    if (next) {
      $('#btActs').innerHTML = `<button class="btn play" id="btNext">▶ ${tr('Niveau suivant', 'Next level')}</button><button class="btn alt" id="btAgain">🔁 ${tr('Rejouer', 'Replay')}</button>`;
      $('#btNext').addEventListener('click', () => startBattle(id + 1));
      $('#btAgain').addEventListener('click', () => startBattle(id));
    }
  } else {
    if (!raison) {
      const promo = [...BTL.bd].some((v, i) => v === -1 && i < 8);
      raison = promo ? tr('Un pion noir est arrivé au bout.', 'A black pawn reached the end.') : tr('Tu n\'as plus de pièces.', 'You have no pieces left.');
    }
    if (tone() !== 'gentil' && tone() !== 'serieux') ctx.sfx.trombone();
    dire($('#btBubble'), $('#btCoach'), tone() === 'gentil' ? 'bienveillant' : tone() === 'extreme' ? 'furieux' : 'doute', BT.perdu, { r: raison });
    $('#btInfo').textContent = `❌ ${raison}`;
  }
  return true;
}

export function gamesBack() {
  const c = ctx.current();
  if (c === 'btGame') { if (BTL) BTL.gen++; openBattles(); return true; }
  if (c === 'btList' || c === 'ktGame') { ctx.openFunHub(); return true; }
  return false;
}

export function initGames(c) {
  ctx = c;
  $('#fhKnight').addEventListener('click', () => openKnight());
  $('#fhBattles').addEventListener('click', openBattles);
  $('#ktUndo').addEventListener('click', ktUndo);
  $('#ktHint').addEventListener('click', ktHint);
  $('#ktAgain').addEventListener('click', () => openKnight(K ? K.n : 5));
  $$('[data-gback]').forEach((b) => b.addEventListener('click', gamesBack));
}
