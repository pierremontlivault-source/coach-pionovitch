// Jeu « Devine le Elo » : on regarde une vraie partie (base Lichess, CC0, sans pseudos)
// et on devine le niveau moyen des deux joueurs. Une série = 5 parties, 100 points chacune.
import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import { frSan } from './analysis.js';
import { pickFresh } from './coach.js';
import { isEn, tr } from './i18n.js';
import PARTIES from './parties.json';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const KEY = 'analyse-echecs-devine';
const SERIE = 5;
const BAS = 500; const HAUT = 2800;
// vus : parties déjà montrées ; serie : partie en cours (on la retrouve en revenant).
const prog = Object.assign({ vus: [], best: 0, serie: null }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch {} };
let ctx;
let cg = null;
let P = null; // partie affichée : { elo, eloB, eloN, cad, res, sans, coups, ply, q }
let auto = null;

// 100 points à 50 près, puis de moins en moins.
export const points = (d) => (d <= 50 ? 100 : Math.max(0, Math.round(100 * Math.exp(-(d - 50) / 260))));

const T = {
  debut: [{
    moqueur: ['Regarde la partie, puis dis-moi leur niveau. Au moins une chose où tu peux avoir raison.', 'Grands maîtres ou débutants ? À toi de voir. Si tu vois.'],
    gentil: ['Regarde la partie tranquillement, puis devine le niveau des deux joueurs. Fais-toi confiance !'],
    serieux: ['Observe la partie, puis estime le Elo moyen des deux joueurs.'],
    extreme: ['Devine leur niveau. Je te préviens : ils jouent sûrement mieux que toi.'],
  }, {
    moqueur: ['Watch the game, then tell me their level. At least one thing you may get right.', 'Grandmasters or beginners? You tell me. If you can tell.'],
    gentil: ['Take your time watching the game, then guess the level of both players. Trust yourself!'],
    serieux: ['Watch the game, then estimate the average Elo of the two players.'],
    extreme: ['Guess their level. Fair warning: they surely play better than you.'],
  }],
  bien: [{
    moqueur: ['Bien vu ! Tu juges mieux que tu ne joues.', 'Presque parfait. Je suis vexé de ne rien avoir à redire.'],
    gentil: ['Bravo, quel œil ! Tu as vraiment bien senti leur niveau.', 'Superbe estimation !'],
    serieux: ['Très bonne estimation.'],
    extreme: ['Juste. Un coup de chance, évidemment.', 'Bon. Même une horloge arrêtée a raison deux fois par jour.'],
  }, {
    moqueur: ['Well spotted! You judge better than you play.', 'Almost perfect. I am annoyed to have nothing to complain about.'],
    gentil: ['Bravo, what an eye! You really felt their level.', 'Superb estimate!'],
    serieux: ['Very good estimate.'],
    extreme: ['Right. Pure luck, obviously.', 'Fine. Even a stopped clock is right twice a day.'],
  }],
  moyen: [{
    moqueur: ['Pas loin. Enfin, pas tout près non plus.', 'Tu brûles… à feu doux.'],
    gentil: ['Pas mal du tout, tu n\'étais pas loin !', 'Bonne idée générale ! Regarde les erreurs, elles donnent beaucoup d\'indices.'],
    serieux: ['Estimation correcte, à affiner.'],
    extreme: ['À côté. Comme d\'habitude, mais un peu moins.'],
  }, {
    moqueur: ['Not far. Well, not that close either.', 'You are getting warm… on low heat.'],
    gentil: ['Not bad at all, you were close!', 'Good general idea! Look at the mistakes, they give many clues.'],
    serieux: ['Fair estimate, to be refined.'],
    extreme: ['Missed. As usual, but slightly less.'],
  }],
  haut: [{ // le joueur a visé trop haut
    moqueur: ['Trop généreux ! Tu n\'as pas vu toutes ces gaffes ?', 'Tu les as pris pour des maîtres ? Ils seraient flattés.'],
    gentil: ['Tu as été généreux avec eux ! Compte les pièces laissées en prise, ça aide beaucoup.'],
    serieux: ['Estimation trop haute. Observe le nombre de pièces laissées en prise.'],
    extreme: ['Tu les as trouvés forts ? Ça en dit long sur toi.'],
  }, {
    moqueur: ['Too generous! Did you miss all those blunders?', 'You took them for masters? They would be flattered.'],
    gentil: ['You were generous with them! Count the pieces left hanging, it helps a lot.'],
    serieux: ['Estimate too high. Watch how many pieces are left hanging.'],
    extreme: ['You thought they were strong? That says a lot about you.'],
  }],
  bas: [{ // trop bas
    moqueur: ['Trop sévère ! Ils jouent mieux que tu ne le crois. Et mieux que toi, peut-être.', 'Tu les as sous-estimés. Ils s\'en souviendront.'],
    gentil: ['Ils étaient plus forts que ça ! Les bons joueurs font des coups discrets, pas faciles à remarquer.'],
    serieux: ['Estimation trop basse. Des coups discrets et peu de gaffes indiquent un bon niveau.'],
    extreme: ['Tu n\'as pas reconnu du bon jeu. Normal, tu n\'en vois jamais.'],
  }, {
    moqueur: ['Too harsh! They play better than you think. Maybe better than you.', 'You underestimated them. They will remember.'],
    gentil: ['They were stronger than that! Good players make quiet moves that are hard to notice.'],
    serieux: ['Estimate too low. Quiet moves and few blunders suggest a good level.'],
    extreme: ['You did not recognise good chess. Of course, you never see any.'],
  }],
  fin: [{
    moqueur: ['{p} sur 500. {v}'], gentil: ['{p} points sur 500, merci d\'avoir joué ! {v}'], serieux: ['Série terminée : {p} / 500.'], extreme: ['{p} sur 500. {v}'],
  }, {
    moqueur: ['{p} out of 500. {v}'], gentil: ['{p} points out of 500, thanks for playing! {v}'], serieux: ['Series finished: {p} / 500.'], extreme: ['{p} out of 500. {v}'],
  }],
};
const VERDICT = {
  moqueur: [['Tu as l\'œil. Dommage que les mains ne suivent pas.', 'You have the eye. Pity the hands do not follow.'], ['Correct. Sans plus.', 'Decent. Nothing more.'], ['Tu choisis au hasard, avoue.', 'You are guessing at random, admit it.']],
  gentil: [['Tu as un œil d\'expert !', 'You have an expert eye!'], ['C\'est un beau score !', 'That is a nice score!'], ['Tu feras mieux à la prochaine série !', 'You will do better next time!']],
  extreme: [['Je cherche où tu as triché.', 'I am looking for how you cheated.'], ['Médiocre, donc un progrès.', 'Mediocre, so it is progress.'], ['Ma canne aurait fait mieux.', 'My walking stick would have done better.']],
};
function dire(expr, cle, vars = {}) {
  const tone = ctx.settings.tone;
  const L = T[cle][isEn() ? 1 : 0];
  ctx.setCoach($('#elCoach'), tone === 'serieux' ? 'sage' : expr, 'nod');
  ctx.say($('#elBubble'), pickFresh(L[tone] || L.serieux).replace(/\{(\w)\}/g, (_, k) => vars[k] ?? '').trim(), true);
}

// ---------- Série ----------
const moyenne = (g) => Math.round((g[0] + g[1]) / 2);
// Tire 5 parties de niveaux variés, en évitant celles déjà vues.
function tirer() {
  let vus = new Set(prog.vus);
  if (PARTIES.length - vus.size < SERIE * 3) { vus = new Set(prog.vus.slice(-60)); prog.vus = [...vus]; }
  const ids = [];
  const niveaux = [];
  for (let k = 0; k < 400 && ids.length < SERIE; k++) {
    const i = Math.floor(Math.random() * PARTIES.length);
    const e = moyenne(PARTIES[i]);
    if (vus.has(i) || ids.includes(i) || (k < 300 && niveaux.some((x) => Math.abs(x - e) < 150))) continue;
    ids.push(i);
    niveaux.push(e);
  }
  return ids;
}
function nouvelleSerie() {
  prog.serie = { ids: tirer(), k: 0, pts: [], rep: null, val: 1500, aide: false };
  save();
  ouvrirPartie();
}
export function openDevine() {
  ctx.show('elGame');
  if (!cg) {
    cg = Chessground($('#elBoard'), { viewOnly: true, coordinates: true, animation: { enabled: true, duration: 200 }, drawable: { enabled: false, visible: false }, highlight: { lastMove: true, check: true } });
  }
  const s = prog.serie;
  if (!s || !Array.isArray(s.ids) || s.k >= s.ids.length || !PARTIES[s.ids[s.k]]) nouvelleSerie();
  else ouvrirPartie();
}
function ouvrirPartie() {
  stopAuto();
  const s = prog.serie;
  const id = s.ids[s.k];
  const g = PARTIES[id];
  const c = new Chess();
  P = { id, elo: moyenne(g), eloB: g[0], eloN: g[1], cad: g[2], res: g[3], sans: g[4].split(' '), q: g.slice(5), ply: 0 };
  P.coups = P.sans.map((x) => c.move(x));
  P.mat = c.isCheckmate();
  $('#elMoves').innerHTML = P.coups.map((m, i) => `<button class="mv" data-p="${i + 1}">${i % 2 ? '' : `<span class="no">${i / 2 + 1}.</span>`}${frSan(m.san)}</button>`).join('');
  $$('#elMoves .mv').forEach((b) => b.addEventListener('click', () => { stopAuto(); aller(+b.dataset.p); }));
  aller(s.rep == null ? 0 : P.coups.length);
  if (s.rep == null) { dire('pensif', 'debut'); zoneReponse(); }
  else montrerReponse(false);
}

// ---------- Lecture de la partie ----------
function aller(p) {
  P.ply = Math.max(0, Math.min(P.coups.length, p));
  const m = P.ply ? P.coups[P.ply - 1] : null;
  const fen = m ? m.after : P.coups[0].before;
  const t = fen.split(' ')[1] === 'w' ? 'white' : 'black';
  cg.set({ fen, lastMove: m ? [m.from, m.to] : undefined, turnColor: t, check: !!m && /[+#]$/.test(m.san) });
  const strip = $('#elMoves');
  $$('#elMoves .mv').forEach((b) => b.classList.toggle('cur', +b.dataset.p === P.ply));
  const cur = strip.querySelector('.cur');
  strip.scrollTo({ left: cur ? cur.offsetLeft - strip.clientWidth / 2 + cur.offsetWidth / 2 : 0 });
  $('#elPrev').disabled = !P.ply;
  $('#elNext').disabled = $('#elFin').disabled = P.ply >= P.coups.length;
  entete();
}
function entete() {
  const s = prog.serie;
  const fin = P.ply < P.coups.length ? '' : ` · ${P.mat ? tr('mat', 'mate') : P.res === '1/2-1/2' ? tr('nulle', 'draw') : P.res === '1-0' ? tr('les Noirs abandonnent', 'Black resigns') : tr('les Blancs abandonnent', 'White resigns')}`;
  $('#elInfo').textContent = `${tr('Partie', 'Game')} ${s.k + 1} / ${SERIE} · ⏱ ${P.cad} · ${s.pts.reduce((a, b) => a + b, 0)} pts${fin}`;
}
function stopAuto() { clearInterval(auto); auto = null; const b = $('#elPlay'); if (b) { b.textContent = '▶'; b.setAttribute('aria-label', tr('Lecture automatique', 'Autoplay')); } }
function lecture() {
  if (auto) return stopAuto();
  if (P.ply >= P.coups.length) aller(0);
  $('#elPlay').textContent = '⏸';
  $('#elPlay').setAttribute('aria-label', 'Pause');
  auto = setInterval(() => {
    if (ctx.current() !== 'elGame') return stopAuto();
    aller(P.ply + 1);
    if (P.ply >= P.coups.length) stopAuto();
  }, 900);
}

// ---------- Réponse ----------
function zoneReponse() {
  const s = prog.serie;
  $('#elZone').innerHTML = `<div class="elVal" id="elVal">${s.val}</div>
    <div class="elRow"><button id="elMoins" aria-label="−50">−</button><input type="range" id="elRange" min="${BAS}" max="${HAUT}" step="50" value="${s.val}" aria-label="Elo"><button id="elPlus" aria-label="+50">+</button></div>`;
  const poser = (v) => { s.val = Math.max(BAS, Math.min(HAUT, v)); $('#elVal').textContent = s.val; $('#elRange').value = s.val; save(); };
  $('#elRange').addEventListener('input', (e) => poser(+e.target.value));
  $('#elMoins').addEventListener('click', () => poser(s.val - 50));
  $('#elPlus').addEventListener('click', () => poser(s.val + 50));
  $('#elActs').innerHTML = `<button class="btn alt" id="elAide">💡 ${tr('Indice (−20)', 'Hint (−20)')}</button><button class="btn" id="elOk">✅ ${tr('Valider', 'Confirm')}</button>`;
  $('#elAide').addEventListener('click', indice);
  $('#elOk').addEventListener('click', repondre);
  if (s.aide) indice();
}
const bilan = () => tr(`Précision : Blancs ${P.q[0]} %, Noirs ${P.q[1]} %. Grosses erreurs : Blancs ${P.q[2]}, Noirs ${P.q[3]}.`, `Accuracy: White ${P.q[0]}%, Black ${P.q[1]}%. Big mistakes: White ${P.q[2]}, Black ${P.q[3]}.`);
function indice() {
  prog.serie.aide = true;
  save();
  $('#elAide').disabled = true;
  ctx.setCoach($('#elCoach'), 'sage', 'nod');
  ctx.say($('#elBubble'), bilan(), true);
}
function repondre() {
  const s = prog.serie;
  if (s.rep != null) return;
  stopAuto();
  s.rep = s.val;
  s.pts.push(Math.max(0, points(Math.abs(s.rep - P.elo)) - (s.aide ? 20 : 0)));
  prog.vus.push(P.id);
  if (s.k === SERIE - 1) { s.record = s.pts.reduce((a, b) => a + b, 0) > prog.best; prog.best = Math.max(prog.best, s.pts.reduce((a, b) => a + b, 0)); }
  save();
  montrerReponse(true);
}
function montrerReponse(neuf) {
  const s = prog.serie;
  const d = s.rep - P.elo;
  const pts = s.pts[s.k];
  entete();
  $('#elZone').innerHTML = `<div class="elRes"><div class="g">${P.elo} Elo</div>${tr('Blancs', 'White')} ${P.eloB} · ${tr('Noirs', 'Black')} ${P.eloN}<br>${tr('Ta réponse', 'Your guess')} : <b>${s.rep}</b> (${d > 0 ? '+' : ''}${d}) · <b>${pts} pts</b>${s.aide ? ` <small>(${tr('indice', 'hint')} −20)</small>` : ''}<br><small>${bilan()}</small></div>`;
  const a = Math.abs(d);
  dire(a <= 100 ? 'content' : a <= 250 ? 'pensif' : 'doute', a <= 100 ? 'bien' : a <= 250 ? 'moyen' : d > 0 ? 'haut' : 'bas');
  if (neuf) {
    if (a <= 100) { ctx.sfx.ding(); if (a <= 50 && ctx.settings.tone !== 'serieux') ctx.confetti(); } else ctx.sfx.click();
  }
  const dernier = s.k === SERIE - 1;
  $('#elActs').innerHTML = `<button class="btn alt" id="elAnalyse">🔍 ${tr('Analyser', 'Analyse')}</button><button class="btn" id="elSuite">${dernier ? `🏁 ${tr('Mon score', 'My score')}` : `${tr('Partie suivante', 'Next game')} ▶`}</button>`;
  $('#elAnalyse').addEventListener('click', analyser);
  $('#elSuite').addEventListener('click', () => {
    if (dernier) return finSerie();
    Object.assign(s, { k: s.k + 1, rep: null, aide: false, val: 1500 });
    save();
    ouvrirPartie();
    window.scrollTo(0, 0);
  });
}
function finSerie() {
  const s = prog.serie;
  const tot = s.pts.reduce((a, b) => a + b, 0);
  const n = tot >= 380 ? 0 : tot >= 230 ? 1 : 2;
  const tone = ctx.settings.tone;
  const v = VERDICT[tone] ? VERDICT[tone][n][isEn() ? 1 : 0] : '';
  $('#elZone').innerHTML = `<div class="elRes"><div class="g">${tot} / ${SERIE * 100}</div>${s.pts.map((p) => `<b>${p}</b>`).join(' + ')}<br>${s.record ? `🏆 ${tr('Nouveau record !', 'New best score!')}` : `${tr('Record', 'Best score')} : ${prog.best}`}</div>`;
  dire(n === 0 ? 'extase' : n === 1 ? 'content' : tone === 'gentil' ? 'bienveillant' : 'doute', 'fin', { p: tot, v });
  if (n === 0 && tone !== 'serieux') { ctx.confetti(); ctx.sfx.fanfare(); }
  $('#elActs').innerHTML = `<button class="btn alt" id="elMenu">🎯 ${tr('Autres jeux', 'Other games')}</button><button class="btn" id="elEncore">🔁 ${tr('Nouvelle série', 'New series')}</button>`;
  prog.serie = { ...s, ids: [], k: 0 }; // série finie : la prochaine ouverture en tire une nouvelle
  save();
  prog.serie = s;
  $('#elMenu').addEventListener('click', devineBack);
  $('#elEncore').addEventListener('click', () => { nouvelleSerie(); window.scrollTo(0, 0); });
  P.fini = true;
}
function analyser() {
  const c = new Chess();
  for (const x of P.sans) c.move(x);
  c.setHeader('Event', 'Lichess');
  c.setHeader('White', `${tr('Blancs', 'White')} (${P.eloB})`);
  c.setHeader('Black', `${tr('Noirs', 'Black')} (${P.eloN})`);
  c.setHeader('Result', P.res);
  ctx.startAnalysis(c.pgn(), 'w');
}

export function devineBack() {
  stopAuto();
  if (P && P.fini) { prog.serie = null; P = null; save(); }
  ctx.openFunHub();
  return true;
}
export function initDevine(c) {
  ctx = c;
  $('#fhElo').addEventListener('click', openDevine);
  $('#elPrev').addEventListener('click', () => { stopAuto(); aller(P.ply - 1); });
  $('#elNext').addEventListener('click', () => { stopAuto(); aller(P.ply + 1); });
  $('#elFin').addEventListener('click', () => { stopAuto(); aller(P.coups.length); });
  $('#elPlay').addEventListener('click', lecture);
  $$('[data-dback]').forEach((b) => b.addEventListener('click', devineBack));
}
