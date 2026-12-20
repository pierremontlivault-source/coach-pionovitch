// Mode en ligne : une partie entre deux téléphones, par Firebase (Realtime Database, connexion anonyme).
// Un joueur crée la partie et reçoit un code de 4 lettres ; son ami le saisit pour la rejoindre.
// Données : games/{CODE} = { host, guest, hostName, guestName, hostColor, secs, status, round, created,
//   moves: { 0: 'e2e4', … }, clock: { w, b }, result: { winner, reason }, draw, rematch, presence }.
// Rien n'est gardé après la partie : l'hôte efface la partie en partant (et une partie de plus de 12 h peut être écrasée).
import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, inMemoryPersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import {
  get, getDatabase, goOffline, goOnline, onChildAdded, onDisconnect, onValue, ref, remove, runTransaction, set, update,
} from 'firebase/database';
import { FIREBASE_CONFIG } from './firebaseConfig.js';
import { isEn, tr } from './i18n.js';
import { VAR_NOMS } from './varchess.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const SESSION = 'analyse-echecs-enligne';
const NAME = 'analyse-echecs-pseudo-ligne';
const OPTS = 'analyse-echecs-enligne-options';
const STORE_URL = 'https://play.google.com/store/apps/details?id=com.pierre50.AnalyseEchecs';
const uciOf = (m) => m.from + m.to + (m.promotion || '');

let C; // contexte (main.js + play.js)
let fb = null; // { app, auth, db }
let S = null; // partie en cours : { code, role, uid, name, color, round }
let subs = []; // écouteurs à couper
let view = 'menu';
// Où s'affiche le panneau et quelle variante on crée (Jouer = échecs classiques ; écran Variantes = 960, etc.).
let cfg = { target: '#psOnline', variant: 'std', retour: null };
const panel = () => $(cfg.target);
const varNom = (v) => (VAR_NOMS[v] || VAR_NOMS.std)[isEn() ? 1 : 0];
const opt = Object.assign({ cad: '10', col: 'h' }, (() => { try { return JSON.parse(localStorage.getItem(OPTS) || '{}'); } catch { return {}; } })());

const G = () => C.play.G;
const gref = (p = '') => ref(fb.db, `games/${S.code}${p ? '/' + p : ''}`);
const other = (col) => (col === 'w' ? 'b' : 'w');
function post(m) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
function saveSession() { try { localStorage.setItem(SESSION, JSON.stringify({ code: S.code, role: S.role })); } catch {} }
function clearSession() { try { localStorage.removeItem(SESSION); } catch {} }
function readSession() { try { return JSON.parse(localStorage.getItem(SESSION) || 'null'); } catch { return null; } }

// ---------- Connexion ----------
async function connect() {
  if (!FIREBASE_CONFIG) throw new Error('config');
  if (!fb) {
    const app = initializeApp(FIREBASE_CONFIG);
    // Dans l'appli, la connexion anonyme est gardée (pour revenir dans une partie après une coupure).
    // Dans un navigateur (tests), chaque onglet est un joueur différent.
    const persistence = window.ReactNativeWebView ? [browserLocalPersistence, inMemoryPersistence] : [inMemoryPersistence];
    fb = { app, auth: initializeAuth(app, { persistence }), db: getDatabase(app) };
  } else goOnline(fb.db);
  await fb.auth.authStateReady();
  if (!fb.auth.currentUser) await signInAnonymously(fb.auth);
  return fb.auth.currentUser.uid;
}
let busy = 0; // création ou connexion à une partie en cours : ne pas couper la connexion
function disconnect() { if (fb && !busy && !S) goOffline(fb.db); }
function unlisten() { subs.forEach((u) => { try { u(); } catch {} }); subs = []; }

// ---------- Écran « Un ami en ligne » ----------
function readName() {
  const v = ($('#onName')?.value || '').trim().slice(0, 16);
  if (!v) { msg(tr('Choisis d\'abord un pseudo.', 'Choose a nickname first.')); $('#onName').focus(); return null; }
  try { localStorage.setItem(NAME, JSON.stringify(v)); } catch {}
  return v;
}
const savedName = () => { try { return JSON.parse(localStorage.getItem(NAME) || '""'); } catch { return ''; } };
function msg(t) { const el = $('#onMsg'); if (el) el.textContent = t; }

function openPanel(target = '#psOnline', variant = 'std', retour = null) {
  if (view !== 'wait' || !S) cfg = { target, variant, retour };
  if (!FIREBASE_CONFIG) {
    panel().innerHTML = `<div class="onBox"><p>${tr('Bientôt disponible !', 'Coming soon!')}</p></div>`;
    return;
  }
  if (view === 'wait' && S) return renderWait();
  view = 'menu';
  const seg = (id, items, cur) => `<div class="seg" id="${id}">${items.map(([v, t]) => `<button data-v="${v}" class="${v === cur ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  panel().innerHTML = `
    <div id="onResume"></div>
    <label class="lbl" for="onName">${tr('Ton pseudo', 'Your nickname')}</label>
    <input type="text" id="onName" maxlength="16" autocomplete="off" value="${esc(savedName())}" placeholder="${tr('Pseudo', 'Nickname')}">
    <label class="lbl">${tr('Tes pièces', 'Your pieces')}</label>
    ${seg('onCol', [['w', tr('♔ Blancs', '♔ White')], ['h', tr('🎲 Au hasard', '🎲 Random')], ['b', tr('♚ Noirs', '♚ Black')]], opt.col)}
    <label class="lbl">${tr('Pendule', 'Clock')}</label>
    ${seg('onCad', [['0', tr('Sans', 'None')], ['10', '10 min'], ['5', '5 min'], ['3', '3 min']], opt.cad)}
    <button class="btn" id="onCreate">➕ ${tr('Créer une partie', 'Create a game')}</button>
    <div class="onBox">
      <p>${tr('Ton ami a déjà créé une partie ? Entre son code :', 'Your friend already created a game? Enter the code:')}</p>
      <input type="text" id="onJoinCode" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD">
      <button class="btn alt" id="onJoin">${tr('Rejoindre la partie', 'Join the game')}</button>
    </div>
    <div class="msg" id="onMsg"></div>
    <p class="muted" style="font-size:12.5px;margin:0">${tr('Seuls ton pseudo et tes coups passent par le serveur, le temps de la partie. Ils sont effacés à la fin.', 'Only your nickname and your moves go through the server, for the duration of the game. They are deleted at the end.')}</p>`;
  $$('#onCol button, #onCad button').forEach((b) => b.addEventListener('click', () => {
    opt[b.parentElement.id === 'onCol' ? 'col' : 'cad'] = b.dataset.v;
    try { localStorage.setItem(OPTS, JSON.stringify(opt)); } catch {}
    $$(`#${b.parentElement.id} button`).forEach((x) => x.classList.toggle('on', x === b));
  }));
  $('#onCreate').addEventListener('click', create);
  $('#onJoin').addEventListener('click', () => join($('#onJoinCode').value));
  $('#onJoinCode').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('#onJoinCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') join(e.target.value); });
  checkResume();
}

// Une partie en cours (l'appli a été fermée ou la connexion coupée) : on propose d'y revenir.
async function checkResume() {
  const s = readSession();
  if (!s) return;
  try {
    const uid = await connect();
    const snap = await get(ref(fb.db, 'games/' + s.code));
    const g = snap.val();
    if (!g || g.result || g.status !== 'play' || (g.host !== uid && g.guest !== uid)) { clearSession(); disconnect(); return; }
    const box = $('#onResume');
    if (!box || view !== 'menu') return;
    box.innerHTML = `<div class="onBox"><p>${tr('Tu as une partie en cours contre', 'You have a game in progress against')} <b>${esc(g.host === uid ? g.guestName : g.hostName)}</b>.</p><button class="btn" id="onResumeBtn">↩ ${tr('Reprendre la partie', 'Resume the game')} ${esc(s.code)}</button></div>`;
    $('#onResumeBtn').addEventListener('click', () => {
      S = { code: s.code, role: g.host === uid ? 'host' : 'guest', uid, name: g.host === uid ? g.hostName : g.guestName, round: g.round };
      start(g, true);
    });
  } catch {}
}

async function create() {
  const name = readName();
  if (!name) return;
  msg(tr('Connexion…', 'Connecting…'));
  $('#onCreate').disabled = true;
  busy++;
  try {
    const uid = await connect();
    const hostColor = opt.col === 'h' ? (Math.random() < 0.5 ? 'w' : 'b') : opt.col;
    const donne = C.play.nouvelleDonne(cfg.variant, hostColor);
    let code = null;
    for (let i = 0; i < 10 && !code; i++) {
      const c = Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
      const r = await runTransaction(ref(fb.db, 'games/' + c), (cur) => {
        if (cur && cur.created > Date.now() - 12 * 3600e3) return undefined;
        return { host: uid, hostName: name, hostColor, secs: +opt.cad * 60, status: 'wait', round: 1, created: Date.now(), variant: cfg.variant, ...donne };
      });
      if (r.committed) code = c;
    }
    if (!code) throw new Error('code');
    S = { code, role: 'host', uid, name, round: 1 };
    saveSession();
    view = 'wait';
    renderWait();
    // On attend que l'ami rejoigne.
    subs.push(onValue(gref(), (snap) => {
      const g = snap.val();
      if (g && g.status === 'play' && g.guest && view === 'wait') start(g);
    }));
  } catch (e) {
    msg(tr('Impossible de créer la partie. Vérifie ta connexion internet.', 'Could not create the game. Check your internet connection.'));
  } finally {
    busy--;
    const b = $('#onCreate');
    if (b) b.disabled = false;
  }
}

function renderWait() {
  panel().innerHTML = `<div class="onBox">
    <p>${tr('Code de la partie', 'Game code')}</p>
    <div class="onCode">${esc(S.code)}</div>
    <button class="btn" id="onShare">📤 ${tr('Envoyer le code à mon ami', 'Send the code to my friend')}</button>
    <p>⏳ ${tr('En attente de ton ami… Il doit choisir « Un ami en ligne » et entrer ce code.', 'Waiting for your friend… They must choose “A friend online” and enter this code.')}</p>
    <button class="btn dark" id="onCancel">${tr('Annuler', 'Cancel')}</button></div>`;
  $('#onShare').addEventListener('click', share);
  $('#onCancel').addEventListener('click', cancelWait);
}

function share() {
  const v = cfg.variant !== 'std' ? ` (${varNom(cfg.variant)})` : '';
  const text = tr(
    `Viens jouer aux échecs${v} avec moi sur Coach Pionovitch ! Code de la partie : ${S.code}\n${STORE_URL}`,
    `Come and play chess${v} with me on Coach Pionovitch! Game code: ${S.code}\n${STORE_URL}`,
  );
  if (window.ReactNativeWebView) { post({ type: 'share', text }); return; }
  if (navigator.share) { navigator.share({ text }).catch(() => {}); return; }
  navigator.clipboard?.writeText(text).then(() => C.toast(tr('Code copié !', 'Code copied!')), () => {});
}

async function cancelWait() {
  unlisten();
  if (S && S.role === 'host') { try { await remove(gref()); } catch {} }
  S = null;
  clearSession();
  disconnect();
  view = 'menu';
  openPanel(cfg.target, cfg.variant, cfg.retour);
}

async function join(raw) {
  const code = String(raw || '').toUpperCase().trim();
  const name = readName();
  if (!name) return;
  if (!/^[A-Z]{4}$/.test(code)) { msg(tr('Le code fait 4 lettres.', 'The code has 4 letters.')); return; }
  msg(tr('Connexion…', 'Connecting…'));
  busy++;
  try {
    const uid = await connect();
    const snap = await get(ref(fb.db, 'games/' + code));
    const g = snap.val();
    if (!g || g.created < Date.now() - 12 * 3600e3) { msg(tr('Aucune partie avec ce code. Vérifie les lettres.', 'No game with this code. Check the letters.')); return; }
    if (g.host === uid || g.guest === uid) {
      S = { code, role: g.host === uid ? 'host' : 'guest', uid, name, round: g.round };
      saveSession();
      if (g.status === 'play') start(g, true);
      return;
    }
    if (g.guest) { msg(tr('Cette partie est déjà complète.', 'This game is already full.')); return; }
    await update(ref(fb.db, 'games/' + code), { guest: uid, guestName: name, status: 'play' });
    S = { code, role: 'guest', uid, name, round: g.round };
    saveSession();
    start({ ...g, guest: uid, guestName: name, status: 'play' });
  } catch (e) {
    msg(tr('Impossible de rejoindre la partie. Vérifie ta connexion internet.', 'Could not join the game. Check your internet connection.'));
  } finally {
    busy--;
    disconnect(); // sans effet si une partie a commencé (S) ou si une autre connexion est en cours
  }
}

// ---------- Partie ----------
function start(g, resume = false) {
  unlisten();
  view = 'game';
  const host = S.role === 'host';
  S.color = host ? g.hostColor : other(g.hostColor);
  S.round = g.round || 1;
  S.oppRole = host ? 'guest' : 'host';
  S.drawSent = false;
  S.rematchShown = false;
  $('#peAgain').disabled = false;
  const oppName = host ? g.guestName : g.hostName;
  S.name = host ? g.hostName : g.guestName;
  const variant = g.variant || 'std';
  C.play.newGame({
    mode: 'ami', color: S.color, secs: g.secs || 0, oppName: '👤 ' + (oppName || tr('Ton ami', 'Your friend')), myName: S.name,
    title: `${variant !== 'std' ? varNom(variant) + ' · ' : tr('En ligne', 'Online') + ' · '}${S.code}`,
    variant, data: { start: g.start, seed: g.seed }, retour: cfg.variant === variant ? cfg.retour : null,
  });
  if (!resume && variant !== 'std') {
    const R = { 960: ['Pour roquer, pose ton roi sur ta tour.', 'To castle, put your king on your rook.'], placement: ['Posez vos pièces à tour de rôle, les Blancs commencent.', 'Place your pieces in turn, White starts.'], imposee: ['Joue la pièce tirée au sort à chaque coup.', 'Move the piece drawn at random each turn.'] }[variant];
    if (R) setTimeout(() => C.play.oppSay(tr(R[0], R[1])), 1200);
  }
  const st = G();
  if (resume && g.clock && st.clock) { st.clock.w = g.clock.w ?? st.clock.w; st.clock.b = g.clock.b ?? st.clock.b; }
  C.play.draw();
  if (!resume) C.toast(`${tr('C\'est parti !', 'Let\'s go!')} ${S.color === 'w' ? tr('Tu as les Blancs.', 'You have White.') : tr('Tu as les Noirs.', 'You have Black.')}`);

  // Présence : l'autre joueur voit si on se déconnecte.
  const me = gref('presence/' + S.role);
  set(me, true).catch(() => {});
  onDisconnect(me).set(false).catch(() => {});

  subs.push(onChildAdded(gref('moves'), (snap) => onMove(+snap.key, snap.val())));
  subs.push(onValue(gref('clock'), (snap) => {
    const v = snap.val();
    const s = G();
    if (!v || !s || !s.clock || s.over) return;
    const opp = other(S.color);
    if (v[opp] != null) s.clock[opp] = v[opp];
    C.play.renderClocks();
  }));
  subs.push(onValue(gref('result'), (snap) => {
    const r = snap.val();
    const s = G();
    if (!r || !s || s.over) return;
    const score = r.winner === 'd' ? 0.5 : r.winner === S.color ? 1 : 0;
    C.play.endGame(score, r.reason || 'abandon');
  }));
  subs.push(onValue(gref('draw'), (snap) => onDraw(snap.val())));
  let away = false;
  subs.push(onValue(gref('presence/' + S.oppRole), (snap) => {
    const s = G();
    if (!s) return;
    if (s.over) {
      if (snap.val() === false && !$('#peAgain').disabled) {
        $('#peAgain').disabled = true;
        $('#peAgain').textContent = tr('🔁 Revanche', '🔁 Rematch');
        C.toast(tr('Ton ami a quitté la partie.', 'Your friend left the game.'));
      }
      return;
    }
    if (snap.val() === false) { away = true; C.play.oppSay(tr('Ton ami s\'est déconnecté… Il peut revenir dans la partie.', 'Your friend disconnected… They can come back to the game.')); }
    else if (snap.val() === true && away) { away = false; C.play.oppSay(tr('Ton ami est de retour !', 'Your friend is back!')); }
  }));
  subs.push(onValue(gref('rematch'), (snap) => onRematch(snap.val() || {})));
  subs.push(onValue(gref('round'), (snap) => {
    const r = snap.val();
    if (r && r > S.round) get(gref()).then((s2) => { const g2 = s2.val(); if (g2) { $('#playEnd').classList.remove('on'); start(g2); } });
  }));
  subs.push(onValue(gref(), (snap) => {
    // L'hôte a effacé la partie (il est parti) : la partie s'arrête.
    if (snap.exists() || view !== 'game' || !G()) return;
    if (!G().over) C.play.endGame(1, 'depart');
    else {
      // Partie déjà finie : plus de revanche possible.
      $('#peAgain').disabled = true;
      $('#peAgain').textContent = tr('🔁 Revanche', '🔁 Rematch');
      C.toast(tr('Ton ami a quitté la partie.', 'Your friend left the game.'));
    }
  }));
}

function onMove(i, uci) {
  const s = G();
  if (!s || s.mode !== 'ami' || typeof uci !== 'string') return;
  const n = C.play.plies();
  if (i !== n) return; // coup déjà joué (le mien) ou hors d'ordre
  try {
    if (uci.includes('@')) C.play.applyRemoteMove(uci); // pièce posée (placement libre)
    else C.play.applyRemoteMove({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {}
}

function sendMove(m) {
  const s = G();
  const i = C.play.plies() - 1;
  const upd = { [`moves/${i}`]: typeof m === 'string' ? m : uciOf(m), draw: null };
  if (s.clock) upd[`clock/${S.color}`] = Math.round(s.clock[S.color]);
  update(gref(), upd).catch(() => C.toast(tr('Coup non envoyé : vérifie ta connexion.', 'Move not sent: check your connection.')));
  S.drawSent = false;
}

// Fin de partie (mat, pat, temps, abandon, nulle…) : on l'écrit une seule fois pour les deux joueurs.
function onEnd(score, reason) {
  if (!S || !fb) return;
  const winner = score === 0.5 ? 'd' : score === 1 ? S.color : other(S.color);
  runTransaction(gref('result'), (cur) => (cur ? undefined : { winner, reason })).catch(() => {});
}
function resign() { onEnd(0, 'abandon'); }
function onFlag(t) { C.play.endGame(t === S.color ? 0 : 1, 'temps'); }

function offerDraw() {
  const s = G();
  if (!s || s.over) return;
  if (S.drawFrom && S.drawFrom !== S.uid) { C.play.endGame(0.5, 'accord'); return; }
  if (S.drawSent) { C.toast(tr('Proposition déjà envoyée.', 'Offer already sent.')); return; }
  S.drawSent = true;
  set(gref('draw'), S.uid).catch(() => {});
  C.toast(tr('Proposition de nulle envoyée.', 'Draw offer sent.'));
}
function onDraw(v) {
  const s = G();
  S.drawFrom = v && v !== 'refus' ? v : null;
  if (!s || s.over) return;
  if (v === 'refus' && S.drawSent) { S.drawSent = false; C.toast(tr('Ton ami refuse la nulle.', 'Your friend declines the draw.')); return; }
  if (!v || v === S.uid || v === 'refus') { $('#playSheet').classList.remove('on'); return; }
  $('#pqSheetT').textContent = tr('Proposition de nulle', 'Draw offer');
  $('#pqSheetB').innerHTML = `<p>${tr('Ton ami propose la nulle.', 'Your friend offers a draw.')}</p><div class="btnRow"><button class="btn" id="onDrawYes">½ ${tr('Accepter', 'Accept')}</button><button class="btn dark" id="onDrawNo">${tr('Refuser', 'Decline')}</button></div>`;
  $('#playSheet').classList.add('on');
  $('#onDrawYes').onclick = () => { $('#playSheet').classList.remove('on'); C.play.endGame(0.5, 'accord'); };
  $('#onDrawNo').onclick = () => { $('#playSheet').classList.remove('on'); set(gref('draw'), 'refus').catch(() => {}); };
}

// Revanche : chacun appuie sur « Revanche » ; l'hôte relance alors la partie avec les couleurs inversées.
function rematch() {
  if (!S) return;
  set(gref('rematch/' + S.role), true).catch(() => {});
  C.toast(tr('Demande de revanche envoyée…', 'Rematch request sent…'));
  $('#playEnd').classList.add('on');
  $('#peAgain').disabled = true;
}
function onRematch(r) {
  if (!S) return;
  if (r[S.oppRole] && !r[S.role] && G() && G().over) {
    $('#peAgain').textContent = tr('🔁 Accepter la revanche', '🔁 Accept the rematch');
    if (!S.rematchShown) { S.rematchShown = true; C.toast(tr('Ton ami veut une revanche !', 'Your friend wants a rematch!')); }
  }
  if (r.host && r.guest && S.role === 'host') {
    get(gref()).then((snap) => {
      const g = snap.val();
      if (!g) return;
      update(gref(), {
        hostColor: other(g.hostColor), moves: null, result: null, draw: null, rematch: null, clock: null,
        round: (g.round || 1) + 1, status: 'play', ...C.play.nouvelleDonne(g.variant || 'std', other(g.hostColor)),
      }).catch(() => {});
    });
  }
}

// On quitte l'écran de la partie (après la fin, ou après un abandon).
async function leave() {
  unlisten();
  view = 'menu';
  $('#peAgain').disabled = false;
  if (!S || !fb) return;
  const s = S;
  S = null;
  clearSession();
  try {
    const me = ref(fb.db, `games/${s.code}/presence/${s.role}`);
    await onDisconnect(me).cancel();
    if (s.role === 'host') await remove(ref(fb.db, 'games/' + s.code));
    else await set(me, false);
  } catch {}
  disconnect();
}

function back() {
  if (view === 'wait') { cancelWait(); return true; }
  return false;
}

function init(c) { C = c; }

export const onlineModule = { init, openPanel, sendMove, onFlag, onEnd, resign, offerDraw, rematch, leave, back, get enabled() { return !!FIREBASE_CONFIG; }, isEn };
