// Mode « Apprendre une ouverture » : découvrir une ligne coup par coup avec les explications du coach,
// puis s'entraîner à la rejouer de mémoire (l'adversaire joue les coups de la ligne).
// Progrès : ★ ouverture découverte, ★★ une ligne maîtrisée sans faute, ★★★ toutes les lignes maîtrisées.
import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import { pickFresh } from './coach.js';
import { frSan } from './analysis.js';
import { byLang, isEn, tr } from './i18n.js';
import { OUVERTURES } from './openingsData.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KEY = 'analyse-echecs-ouvertures';
const L2 = (a) => a[isEn() ? 1 : 0];
const sanAff = (s) => (isEn() ? s : frSan(s));

// Explications reprises d'une autre ligne quand un coup est commun (même position, même coup).
const EXPL = new Map();
for (const o of OUVERTURES) for (const l of o.lignes) {
  const c = new Chess();
  for (const [san, fr, en] of l.coups) { if (fr) EXPL.set(c.fen() + '|' + san, [fr, en]); c.move(san); }
}
for (const o of OUVERTURES) for (const l of o.lignes) {
  const c = new Chess();
  l.coups = l.coups.map(([san, fr, en]) => {
    const e = fr ? [fr, en] : EXPL.get(c.fen() + '|' + san) || ['', ''];
    c.move(san);
    return { san, e };
  });
}

let ctx;
let cg = null;
let O = null; // état : { op, li, mode: 'voir'|'jouer', chess, ply, ... }
const prog = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })();
function save() { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch {} }
const pOf = (id) => (prog[id] = prog[id] || { vu: false, m: [] });
function etoiles(o) {
  const p = prog[o.id];
  if (!p) return 0;
  if (p.m.length >= o.lignes.length) return 3;
  return p.m.length ? 2 : p.vu ? 1 : 0;
}
const etoilesTxt = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

// ---------- Répliques du coach ----------
const L = {
  hub: {
    moqueur: ['Une ouverture, ça s\'apprend. Pas en jouant n\'importe quoi au 3e coup comme toi.', 'Choisis une ouverture. Et apprends-la vraiment, cette fois.'],
    gentil: ['Apprendre une ouverture, c\'est partir avec un temps d\'avance. Choisis celle qui te plaît !', 'On va apprendre ensemble, coup par coup. Laquelle te fait envie ?'],
    serieux: ['Choisis une ouverture. Découvre la ligne, puis entraîne-toi à la rejouer.'],
    extreme: ['Tes ouvertures sont une catastrophe. Choisis-en une et tâche de ne pas la massacrer.', 'Une ouverture. Toi. On va bien rire.'],
  },
  voir: {
    moqueur: ['Regarde et retiens. Je ne répéterai pas… enfin si, autant de fois qu\'il faudra.', 'Suis bien chaque coup. Il y a une raison à tout.'],
    gentil: ['On regarde la ligne ensemble, tranquillement. Avance coup par coup avec ▶.', 'Prends ton temps : chaque coup a son explication.'],
    serieux: ['Avance coup par coup et lis l\'idée de chaque coup.'],
    extreme: ['Lis. Retiens. Et ne viens pas pleurer à l\'entraînement.', 'Concentre-toi, pour une fois.'],
  },
  jouer: {
    moqueur: ['À toi de rejouer la ligne de mémoire. Je surveille.', 'Montre-moi ce que tu as retenu. Si tu as retenu quelque chose.'],
    gentil: ['À toi de jouer la ligne ! Pas de stress, je suis là pour t\'aider.', 'On s\'entraîne : joue les coups que tu as appris.'],
    serieux: ['Rejoue la ligne de mémoire.'],
    extreme: ['Rejoue la ligne. Une erreur et je pars.', 'Vas-y. Déçois-moi.'],
  },
  bon: {
    moqueur: ['Oui.', 'Correct.', 'Bien.', 'Hmm, pas mal.'],
    gentil: ['Bravo !', 'Exactement !', 'Parfait !', 'Super !'],
    serieux: ['Correct.'],
    extreme: ['Bon. Coup de chance.', 'Mouais.', 'Même ça, tu le savais ?'],
  },
  rate: {
    moqueur: ['Non. Ce n\'est pas le coup de la ligne.', 'Raté. Tu as révisé, au moins ?', 'Hmm, non. Réessaie.'],
    gentil: ['Pas tout à fait ! Repense à l\'idée de l\'ouverture.', 'Presque ! Essaie encore, tu vas le retrouver.'],
    serieux: ['Ce n\'est pas le coup de la ligne. Réessaie.'],
    extreme: ['Alerte, coup pourri. Recommence.', 'C\'est une blague ??? Tu viens de le voir, ce coup !', 'Non. NON. Tu le fais exprès ?'],
  },
  variante: {
    moqueur: ['Bon coup, mais c\'est la ligne « {v} ». Ici, on travaille « {l} ».'],
    gentil: ['Bien vu, c\'est un coup de la ligne « {v} » ! Ici, on travaille « {l} ».'],
    serieux: ['Coup de la ligne « {v} ». Ici : « {l} ».'],
    extreme: ['Tu mélanges tout. Ça, c\'est « {v} ». On travaille « {l} ».'],
  },
  parfait: {
    moqueur: ['Sans faute ! Ligne maîtrisée. Je suis presque fier.', 'Parfait. Tu vois, quand tu travailles…'],
    gentil: ['Sans aucune faute, bravo ! Cette ligne est à toi !', 'Magnifique, tu la connais par cœur !'],
    serieux: ['Ligne maîtrisée.'],
    extreme: ['Sans faute. Bon. Ne t\'habitue pas aux compliments.', 'Parfait. Ça doit être une erreur.'],
  },
  fini: {
    moqueur: ['Fini, avec {n} faute(s). Recommence pour la maîtriser.', 'Arrivé au bout… en boitant. Encore une fois ?'],
    gentil: ['Bravo d\'être allé au bout ! Encore un essai sans faute et elle est maîtrisée.', 'Tu progresses ! Recommence pour la graver dans ta mémoire.'],
    serieux: ['Ligne terminée avec {n} faute(s). Recommence pour la maîtriser.'],
    extreme: ['{n} faute(s). Sur une ligne que tu venais de voir. Recommence.', 'Fini. Lamentablement. Encore.'],
  },
};
const L_EN = {
  hub: {
    moqueur: ['An opening is something you learn. Not by playing any old thing on move 3 like you do.', 'Pick an opening. And actually learn it this time.'],
    gentil: ['Learning an opening means starting a step ahead. Pick the one you like!', 'We will learn together, move by move. Which one appeals to you?'],
    serieux: ['Pick an opening. Discover the line, then practise replaying it.'],
    extreme: ['Your openings are a disaster. Pick one and try not to butcher it.', 'An opening. You. This will be funny.'],
  },
  voir: {
    moqueur: ['Watch and remember. I will not repeat myself… well, I will, as often as needed.', 'Follow each move. There is a reason for everything.'],
    gentil: ['Let\'s look at the line together, calmly. Step through it with ▶.', 'Take your time: every move has its explanation.'],
    serieux: ['Step through the line and read the idea behind each move.'],
    extreme: ['Read. Remember. And don\'t come crying at practice.', 'Concentrate, for once.'],
  },
  jouer: {
    moqueur: ['Your turn to replay the line from memory. I am watching.', 'Show me what you remember. If anything.'],
    gentil: ['Your turn to play the line! No stress, I am here to help.', 'Practice time: play the moves you learned.'],
    serieux: ['Replay the line from memory.'],
    extreme: ['Replay the line. One mistake and I leave.', 'Go on. Disappoint me.'],
  },
  bon: {
    moqueur: ['Yes.', 'Correct.', 'Good.', 'Hmm, not bad.'],
    gentil: ['Bravo!', 'Exactly!', 'Perfect!', 'Great!'],
    serieux: ['Correct.'],
    extreme: ['Fine. Lucky.', 'Meh.', 'You even knew that one?'],
  },
  rate: {
    moqueur: ['No. That is not the move of the line.', 'Missed. Did you revise at all?', 'Hmm, no. Try again.'],
    gentil: ['Not quite! Think back to the idea of the opening.', 'Nearly! Try again, you will find it.'],
    serieux: ['That is not the move of the line. Try again.'],
    extreme: ['Alert, rotten move. Start again.', 'Is this a joke??? You just saw that move!', 'No. NO. Are you doing this on purpose?'],
  },
  variante: {
    moqueur: ['Good move, but that is the "{v}" line. Here we are working on "{l}".'],
    gentil: ['Well spotted, that move belongs to the "{v}" line! Here we are working on "{l}".'],
    serieux: ['Move from the "{v}" line. Here: "{l}".'],
    extreme: ['You are mixing everything up. That is "{v}". We are working on "{l}".'],
  },
  parfait: {
    moqueur: ['No mistakes! Line mastered. I am almost proud.', 'Perfect. See, when you work…'],
    gentil: ['Not a single mistake, bravo! This line is yours!', 'Wonderful, you know it by heart!'],
    serieux: ['Line mastered.'],
    extreme: ['No mistakes. Fine. Don\'t get used to compliments.', 'Perfect. Must be a mistake.'],
  },
  fini: {
    moqueur: ['Done, with {n} mistake(s). Again, to master it.', 'You reached the end… limping. Once more?'],
    gentil: ['Well done for getting to the end! One more try without mistakes and it is mastered.', 'You are improving! Go again to lock it into memory.'],
    serieux: ['Line finished with {n} mistake(s). Go again to master it.'],
    extreme: ['{n} mistake(s). On a line you had just seen. Again.', 'Done. Pathetically. Again.'],
  },
};
function line(key, vars = {}) {
  const T = byLang(L, L_EN)[key];
  return pickFresh(T[ctx.settings.tone] || T.moqueur).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
function say(expr, text, anim = 'nod', instant = false) {
  ctx.setCoach($('#opCoach'), ctx.settings.tone === 'serieux' ? 'sage' : expr, anim);
  ctx.say($('#opBubble'), text, instant);
}

// ---------- Accueil ----------
export function openHub() {
  O = null;
  ctx.show('openHub');
  const carte = (o) => {
    const l0 = o.lignes[0].coups.slice(0, o.cote === 'w' ? 5 : 4);
    const seq = l0.map((m, i) => (i % 2 ? '' : (i / 2 + 1) + '.') + sanAff(m.san)).join(' ');
    const n = etoiles(o);
    return `<button data-op="${o.id}"><span class="i">${o.icone}</span><span class="t"><b>${L2(o.nom)}</b><small>${seq}</small></span><span class="st${n === 3 ? ' max' : ''}">${etoilesTxt(n)}</span></button>`;
  };
  $('#opListW').innerHTML = OUVERTURES.filter((o) => o.cote === 'w').map(carte).join('');
  $('#opListB').innerHTML = OUVERTURES.filter((o) => o.cote === 'b').map(carte).join('');
  $$('#openHub [data-op]').forEach((b) => b.addEventListener('click', () => voir(OUVERTURES.find((o) => o.id === b.dataset.op), 0)));
  const maitrisees = OUVERTURES.filter((o) => etoiles(o) === 3).length;
  $('#opCount').textContent = tr(`Ouvertures maîtrisées : ${maitrisees} / ${OUVERTURES.length}`, `Openings mastered: ${maitrisees} / ${OUVERTURES.length}`);
  ctx.setCoach($('#opHubCoach'), maitrisees ? 'fier' : 'neutre', 'nod');
  ctx.say($('#opHubBubble'), line('hub'));
}

// ---------- Échiquier ----------
function setupBoard() {
  if (cg) return;
  cg = Chessground($('#opBoard'), {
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
const coupsLigne = () => O.op.lignes[O.li].coups;
function draw(shapes = []) {
  const c = O.chess;
  const moi = O.mode === 'jouer' && !O.done && !O.busy && c.turn() === O.op.cote;
  const col = O.op.cote === 'w' ? 'white' : 'black';
  cg.set({
    fen: c.fen(), orientation: col, turnColor: c.turn() === 'w' ? 'white' : 'black',
    lastMove: O.last || undefined, check: c.inCheck() ? (c.turn() === 'w' ? 'white' : 'black') : false,
    movable: { color: moi ? col : undefined, dests: moi ? dests(c) : new Map() },
    drawable: { autoShapes: shapes },
  });
  // Liste des coups : ceux joués, le coup courant en surbrillance ; à l'entraînement, la suite reste cachée.
  const C = coupsLigne();
  $('#opMoves').innerHTML = C.map((m, i) => {
    const num = i % 2 ? '' : `<i>${i / 2 + 1}.</i>`;
    const cache = O.mode === 'jouer' && i >= O.ply;
    return `${num}<span class="${i === O.ply - 1 ? 'cur' : i >= O.ply ? 'fut' : ''}">${cache ? '…' : sanAff(m.san)}</span>`;
  }).join(' ');
  const cur = $('#opMoves .cur');
  if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function jouerSan(san) {
  const m = O.chess.move(san);
  O.last = [m.from, m.to];
  O.ply++;
  return m;
}
function rejouer(n) {
  O.chess = new Chess();
  O.ply = 0;
  O.last = null;
  for (const m of coupsLigne().slice(0, n)) jouerSan(m.san);
}
const prefixe = (i) => `${Math.floor(i / 2) + 1}.${i % 2 ? '..' : ''} ${sanAff(coupsLigne()[i].san)}`;

function chipsLignes() {
  const p = pOf(O.op.id);
  $('#opLines').innerHTML = O.op.lignes.map((l, i) => `<button class="chip${i === O.li ? ' on' : ''}" data-li="${i}">${p.m.includes(i) ? '✓ ' : ''}${L2(l.nom)}</button>`).join('');
  $$('#opLines [data-li]').forEach((b) => b.addEventListener('click', () => (O.mode === 'jouer' ? jouer : voir)(O.op, +b.dataset.li)));
}
function entete() {
  $('#opTitle').textContent = L2(O.op.nom);
  $('#opInfo').textContent = (O.mode === 'jouer' ? '🎯 ' + tr('Entraînement', 'Practice') : '📖 ' + tr('Découverte', 'Discover'))
    + ' · ' + (O.op.cote === 'w' ? tr('tu joues les Blancs', 'you play White') : tr('tu joues les Noirs', 'you play Black'));
}

// ---------- Découvrir ----------
function voir(op, li) {
  const gen = (O ? O.gen : 0) + 1;
  O = { gen, op, li, mode: 'voir', chess: new Chess(), ply: 0, last: null, busy: false, done: false };
  ctx.show('openGame');
  setupBoard();
  entete();
  chipsLignes();
  $('#opActs').innerHTML = `<button class="btn dark" id="opPrev">◀</button><button class="btn" id="opNext">▶</button><button class="btn play wide" id="opTrain">🎯 ${tr('S\'entraîner sur cette ligne', 'Practise this line')}</button>`;
  $('#opPrev').addEventListener('click', () => pas(-1));
  $('#opNext').addEventListener('click', () => pas(1));
  $('#opTrain').addEventListener('click', () => jouer(O.op, O.li));
  draw();
  majVoir();
}
function majVoir() {
  const C = coupsLigne();
  $('#opPrev').disabled = O.ply === 0;
  $('#opNext').disabled = O.ply >= C.length;
  if (O.ply === 0) {
    say('sage', `${L2(O.op.idee)}\n\n${line('voir')}`, 'nod');
    draw();
    return;
  }
  const m = C[O.ply - 1];
  let txt = `${prefixe(O.ply - 1)} — ${L2(m.e)}`;
  if (O.ply >= C.length) {
    txt += '\n\n' + tr('Fin de la ligne ! Entraîne-toi maintenant à la rejouer de mémoire.', 'End of the line! Now practise replaying it from memory.');
    const p = pOf(O.op.id);
    if (!p.vu) { p.vu = true; save(); }
  }
  // Flèche vers le coup suivant, pour anticiper.
  const s = O.ply < C.length ? new Chess(O.chess.fen()).move(C[O.ply].san) : null;
  draw(s ? [{ orig: s.from, dest: s.to, brush: 'paleBlue' }] : []);
  say(O.ply >= C.length ? 'content' : 'pensif', txt, 'nod', true);
}
function pas(d) {
  if (!O || O.mode !== 'voir') return;
  const n = Math.max(0, Math.min(coupsLigne().length, O.ply + d));
  if (n === O.ply) return;
  if (d > 0) { jouerSan(coupsLigne()[O.ply].san); ctx.sfx.click(); } else rejouer(n);
  majVoir();
}

// ---------- S'entraîner ----------
async function jouer(op, li) {
  const gen = (O ? O.gen : 0) + 1;
  O = { gen, op, li, mode: 'jouer', chess: new Chess(), ply: 0, last: null, busy: true, done: false, fautes: 0, aide: false, essais: 0, hint: 0 };
  ctx.show('openGame');
  setupBoard();
  entete();
  chipsLignes();
  actsJouer();
  draw();
  say(ctx.settings.tone === 'extreme' ? 'blase' : 'neutre', line('jouer'), 'tilt');
  await sleep(700);
  if (!O || O.gen !== gen) return;
  await adversaire(gen);
}
function actsJouer() {
  $('#opActs').innerHTML = `<button class="btn alt" id="opHint">💡 ${tr('Indice', 'Hint')}</button><button class="btn dark" id="opSee">📖 ${tr('Revoir la ligne', 'Review the line')}</button>`;
  $('#opHint').addEventListener('click', indice);
  $('#opSee').addEventListener('click', () => voir(O.op, O.li));
}
// L'adversaire joue tant que ce n'est pas au joueur (ou jusqu'à la fin de la ligne).
async function adversaire(gen, apres = '') {
  const C = coupsLigne();
  let txt = '';
  while (O && O.gen === gen && O.ply < C.length && O.chess.turn() !== O.op.cote) {
    const m = C[O.ply];
    jouerSan(m.san);
    ctx.sfx.click();
    O.busy = O.ply < C.length && O.chess.turn() !== O.op.cote;
    draw();
    txt = `${prefixe(O.ply - 1)} — ${L2(m.e)}`;
    say('pensif', apres + txt, 'nod', true);
    apres = '';
    if (O.busy) await sleep(900);
  }
  if (!O || O.gen !== gen) return;
  O.busy = false;
  O.essais = 0;
  O.hint = 0;
  if (O.ply >= C.length) return fin(txt);
  draw();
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
  if (!O || O.mode !== 'jouer' || O.done || O.busy) return;
  const gen = O.gen;
  const pc = O.chess.get(orig);
  let promotion;
  if (pc && pc.type === 'p' && (dest[1] === '8' || dest[1] === '1')) {
    promotion = await askPromotion(O.op.cote);
    if (!promotion) { draw(); return; }
  }
  if (!O || O.gen !== gen) return;
  const test = new Chess(O.chess.fen());
  let m;
  try { m = test.move({ from: orig, to: dest, promotion }); } catch { draw(); return; }
  const C = coupsLigne();
  if (m.san === C[O.ply].san) {
    jouerSan(m.san);
    ctx.sfx.ding();
    const expl = `✓ ${prefixe(O.ply - 1)} — ${L2(C[O.ply - 1].e)}`;
    if (O.ply >= C.length) return fin(expl);
    O.busy = true;
    draw();
    say(ctx.settings.tone === 'extreme' ? 'blase' : 'content', `${line('bon')} ${expl}`, 'nod', true);
    await sleep(1500);
    if (!O || O.gen !== gen) return;
    return adversaire(gen, `${line('bon')} ${expl}\n\n`);
  }
  // Coup d'une autre ligne de la même ouverture : pas une faute, on le signale.
  const hist = C.slice(0, O.ply).map((x) => x.san).join(' ');
  const autre = O.op.lignes.find((l, i) => i !== O.li && l.coups.length > O.ply
    && l.coups.slice(0, O.ply).map((x) => x.san).join(' ') === hist && l.coups[O.ply].san === m.san);
  O.busy = true;
  cg.set({ fen: test.fen(), lastMove: [orig, dest], movable: { dests: new Map() } });
  if (autre) {
    say('pensif', line('variante', { v: L2(autre.nom), l: L2(O.op.lignes[O.li].nom) }), 'tilt', true);
  } else {
    O.fautes++;
    O.essais++;
    ctx.sfx.hmm();
    const tone = ctx.settings.tone;
    say(tone === 'extreme' ? 'furieux' : tone === 'gentil' ? 'bienveillant' : 'doute', line('rate'), tone === 'extreme' ? 'shake' : 'nod', true);
  }
  await sleep(900);
  if (!O || O.gen !== gen) return;
  O.busy = false;
  // Au 2e essai raté sur le même coup, le coach montre la flèche.
  if (O.essais >= 2) { O.hint = 1; return indice(); }
  draw();
}

function indice() {
  if (!O || O.mode !== 'jouer' || O.done || O.busy) return;
  const C = coupsLigne();
  const s = new Chess(O.chess.fen()).move(C[O.ply].san);
  O.aide = true;
  O.hint++;
  if (O.hint === 1) {
    const P = isEn() ? { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' } : { p: 'ton pion', n: 'ton cavalier', b: 'ton fou', r: 'ta tour', q: 'ta dame', k: 'ton roi' };
    say('pensif', tr(`Indice : c'est ${P[s.piece]} en ${s.from}.`, `Hint: it is your ${P[s.piece]} on ${s.from}.`), 'tilt', true);
    draw([{ orig: s.from, brush: 'green' }]);
  } else {
    say('pensif', `${prefixe(O.ply)} — ${L2(C[O.ply].e)}`, 'tilt', true);
    draw([{ orig: s.from, dest: s.to, brush: 'green' }]);
  }
}

function fin(expl = '') {
  O.done = true;
  O.busy = false;
  const parfait = !O.fautes && !O.aide;
  const p = pOf(O.op.id);
  p.vu = true;
  if (parfait && !p.m.includes(O.li)) p.m.push(O.li);
  save();
  draw();
  chipsLignes();
  const tout = p.m.length >= O.op.lignes.length;
  if (parfait) { ctx.confetti(); ctx.sfx.fanfare(); } else ctx.sfx.ding();
  const msg = line(parfait ? 'parfait' : 'fini', { n: O.fautes });
  const bonus = parfait && tout ? '\n\n🏆 ' + tr(`Toutes les lignes de « ${L2(O.op.nom)} » sont maîtrisées : ★★★ !`, `Every line of "${L2(O.op.nom)}" is mastered: ★★★!`) : '';
  say(parfait ? (ctx.settings.tone === 'extreme' ? 'blase' : 'extase') : ctx.settings.tone === 'gentil' ? 'bienveillant' : 'doute',
    `${expl ? expl + '\n\n' : ''}${msg}${bonus}`, parfait ? 'jump' : 'nod', true);
  $('#opInfo').textContent = parfait ? '✅ ' + tr('Ligne maîtrisée', 'Line mastered') + ' · ' + etoilesTxt(etoiles(O.op))
    : tr(`Terminé · ${O.fautes} faute(s)${O.aide ? ', avec indice' : ''}`, `Finished · ${O.fautes} mistake(s)${O.aide ? ', with hints' : ''}`);
  // Ligne suivante : la prochaine non maîtrisée de cette ouverture.
  const n = O.op.lignes.length;
  let suiv = -1;
  for (let k = 1; k < n; k++) { const i = (O.li + k) % n; if (!p.m.includes(i)) { suiv = i; break; } }
  $('#opActs').innerHTML = `<button class="btn" id="opAgain">🔁 ${tr('Recommencer', 'Again')}</button>`
    + (suiv >= 0 ? `<button class="btn play" id="opNextL">▶ ${tr('Ligne suivante', 'Next line')}</button>` : `<button class="btn dark" id="opMenu">♟ ${tr('Ouvertures', 'Openings')}</button>`);
  $('#opAgain').addEventListener('click', () => jouer(O.op, O.li));
  if (suiv >= 0) $('#opNextL').addEventListener('click', () => voir(O.op, suiv));
  else $('#opMenu').addEventListener('click', openHub);
}

export function openingBack() {
  if (ctx.current() === 'openGame') { openHub(); return true; }
  O = null;
  ctx.show('home');
  return true;
}

export function initOpenings(c) {
  ctx = c;
  $('#btnOpenings').addEventListener('click', openHub);
  $$('[data-oback]').forEach((b) => b.addEventListener('click', openingBack));
}
