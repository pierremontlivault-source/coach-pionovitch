import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import { CLASSES, classInfo, coachSVG, moveExpr, moveLine, specialLine, verdict } from './coach.js';
import { confetti, darkness, fireworks, setSound, sfx } from './effects.js';
import { Engine } from './engine.js';
import { classify, evalText, evaluate, frSan, playerStats, readPgn } from './analysis.js';
import { careerBack, initCareer } from './career.js';
import { initPlay, playBack } from './play.js';
import { onlineModule } from './online.js';
import { initPuzzles, puzzleBack } from './puzzles.js';
import { initOpenings, openingBack } from './openings.js';
import { initVariants, openFunHub, variantsBack } from './variants.js';
import { gamesBack, initGames } from './games.js';
import { initManual, manualBack, openEditor } from './manual.js';
import { initDevine, devineBack } from './devine.js';
import { applyStatic, getLang, setLang, tr } from './i18n.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const KEY = 'analyse-echecs';
const store = {
  get(k, d) { try { const v = localStorage.getItem(KEY + '-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(KEY + '-' + k, JSON.stringify(v)); } catch {} },
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const settings = Object.assign({ tone: 'serieux', prof: 'normal', son: '1', plateau: 'brun' }, store.get('reglages', {}));
const DEPTH = { rapide: { depth: 10, ms: 700 }, normal: { depth: 13, ms: 1500 }, profond: { depth: 16, ms: 3000 } };
setSound(settings.son === '1');

// ---------- Navigation entre écrans ----------
let current = 'home';
function show(id) {
  $$('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
  current = id;
  window.scrollTo(0, 0);
  if (id === 'home') renderHome();
}
function back() {
  if ($('#settings').classList.contains('on')) return closeSettings();
  if (current.startsWith('career') && careerBack()) return;
  if (current.startsWith('play') && playBack()) return;
  if (current === 'puzzleGame' && puzzleBack()) return;
  if (current.startsWith('open') && openingBack()) return;
  if ((current === 'funHub' || current === 'varSetup') && variantsBack()) return;
  if (['ktGame', 'btList', 'btGame'].includes(current) && gamesBack()) return;
  if (current === 'elGame' && devineBack()) return;
  if (['handGame', 'posEdit', 'posView'].includes(current) && manualBack()) return;
  if (current === 'home') return post({ type: 'exit' });
  if (current === 'progress') return cancelAnalysis();
  if (current === 'summary') return show('review');
  show('home');
}
window.__back = back;
$$('[data-back]').forEach((b) => b.addEventListener('click', back));
function post(m) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); }

let toastT;
function toast(t) {
  const el = $('#toast');
  el.textContent = t;
  el.style.display = 'block';
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.style.display = 'none'), 2600);
}

// ---------- Coach ----------
function setCoach(el, expr, anim) {
  el.innerHTML = coachSVG(expr);
  el.className = 'coach';
  if (anim && settings.son !== 'x') {
    void el.offsetWidth;
    el.classList.add('anim-' + anim);
  }
}
const typing = new WeakMap();
function say(el, text, instant, from = 0) {
  clearInterval(typing.get(el));
  if (instant) { el.textContent = text; return; }
  let i = from;
  el.textContent = text.slice(0, i);
  const t = setInterval(() => {
    i += 2;
    el.textContent = text.slice(0, i);
    if (i >= text.length) clearInterval(t);
  }, 18);
  typing.set(el, t);
}

// ---------- Accueil ----------
function renderHome() {
  setCoach($('#homeCoach'), 'neutre', 'nod');
  say($('#homeBubble'), specialLine('accueil', {}, settings.tone));
  const h = store.get('historique', []);
  $('#historyBox').style.display = h.length ? '' : 'none';
  $('#historyList').innerHTML = h.map((g, i) => {
    const me = g.userColor === 'b' ? g.black : g.white;
    const opp = g.userColor === 'b' ? g.white : g.black;
    return `<button class="gameCard" data-h="${i}"><div class="t"><div class="n">${esc(me)} – ${esc(opp)}</div><div class="d">${esc(g.date)} · ${tr('précision', 'accuracy')} ${Math.round(g.acc)} %</div></div>${resultChip(g.result, g.userColor)}</button>`;
  }).join('');
  $$('#historyList [data-h]').forEach((b) => b.addEventListener('click', () => openHistory(+b.dataset.h)));
}
function resultChip(result, color) {
  let cls = '';
  if (result === '1-0') cls = color === 'b' ? 'loss' : 'win';
  if (result === '0-1') cls = color === 'b' ? 'win' : 'loss';
  return `<span class="res ${cls}">${esc(result === '1/2-1/2' ? '½-½' : result || '*')}</span>`;
}

$('#btnPgn').addEventListener('click', () => openImport('pgn'));
$('#btnLichess').addEventListener('click', () => openImport('lichess'));
$('#btnChesscom').addEventListener('click', () => openImport('chesscom'));
document.addEventListener('pointerdown', () => sfx.unlock(), { once: true });

// ---------- Import ----------
let impMode = 'pgn';
let pgnColor = 'w';
function openImport(mode) {
  impMode = mode;
  $$('#impSeg button').forEach((b) => b.classList.toggle('on', b.dataset.t === mode));
  $('#panelPgn').style.display = mode === 'pgn' ? '' : 'none';
  $('#panelUser').style.display = mode === 'pgn' ? 'none' : '';
  $('#userLbl').textContent = mode === 'lichess' ? tr('Ton pseudo Lichess', 'Your Lichess username') : tr('Ton pseudo Chess.com', 'Your Chess.com username');
  $('#userInput').value = store.get('pseudo-' + mode, '');
  $('#gamesList').innerHTML = '';
  $('#userMsg').textContent = '';
  $('#pgnMsg').textContent = '';
  show('import');
  if (mode !== 'pgn' && $('#userInput').value) searchGames();
}
$$('#impSeg button').forEach((b) => b.addEventListener('click', () => openImport(b.dataset.t)));
$$('#colorSeg button').forEach((b) => b.addEventListener('click', () => {
  pgnColor = b.dataset.c;
  $$('#colorSeg button').forEach((x) => x.classList.toggle('on', x === b));
}));
$('#btnAnalysePgn').addEventListener('click', () => {
  const t = $('#pgnText').value.trim();
  if (!t) { $('#pgnMsg').textContent = tr('Colle d\'abord une partie.', 'Paste a game first.'); return; }
  startAnalysis(t, pgnColor);
});
$('#btnSearch').addEventListener('click', searchGames);
$('#userInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') searchGames(); });

const SPEED_FR = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapide', classical: 'Classique', daily: 'Par jour', correspondence: 'Par jour', ultraBullet: 'Ultra' };
const SPEED_EN = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', classical: 'Classical', daily: 'Daily', correspondence: 'Daily', ultraBullet: 'Ultra' };
const speedName = (k) => (getLang() === 'en' ? SPEED_EN : SPEED_FR)[k] || k;
const fmtDate = (ms) => new Date(ms).toLocaleDateString(tr('fr-FR', 'en-GB'), { day: 'numeric', month: 'short', year: 'numeric' });

async function searchGames() {
  const u = $('#userInput').value.trim();
  if (!u) return;
  store.set('pseudo-' + impMode, u);
  const list = $('#gamesList');
  const msg = $('#userMsg');
  list.innerHTML = '';
  msg.textContent = tr('Recherche des parties…', 'Searching for games…');
  try {
    const games = impMode === 'lichess' ? await fetchLichess(u) : await fetchChesscom(u);
    if (!games.length) { msg.textContent = tr('Aucune partie trouvée pour ce pseudo.', 'No games found for this username.'); return; }
    msg.textContent = '';
    list.innerHTML = games.map((g, i) => `<button class="gameCard" data-g="${i}">
      <div style="font-size:20px">${g.userColor === 'b' ? '♚' : '♔'}</div>
      <div class="t"><div class="n">${esc(g.white)} – ${esc(g.black)}</div><div class="d">${esc(g.speed)} · ${esc(g.date)}</div></div>
      ${resultChip(g.result, g.userColor)}</button>`).join('');
    $$('#gamesList [data-g]').forEach((b) => b.addEventListener('click', () => {
      const g = games[+b.dataset.g];
      startAnalysis(g.pgn, g.userColor);
    }));
  } catch (e) {
    msg.textContent = e.message === '404'
      ? tr('Pseudo introuvable. Vérifie l\'orthographe.', 'Username not found. Check the spelling.')
      : tr('Impossible de récupérer les parties (connexion internet ?).', 'Could not fetch the games (internet connection?).');
  }
}

async function fetchLichess(u) {
  const r = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(u)}?max=20&pgnInJson=true&clocks=false&evals=false&opening=false`, { headers: { Accept: 'application/x-ndjson' } });
  if (r.status === 404) throw new Error('404');
  if (!r.ok) throw new Error('http');
  const txt = await r.text();
  return txt.split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((g) => g.variant === 'standard' && g.pgn).map((g) => {
    const w = g.players.white.user?.name || tr('Anonyme', 'Anonymous');
    const b = g.players.black.user?.name || (g.players.black.aiLevel ? tr('Ordinateur niv. ', 'Computer level ') + g.players.black.aiLevel : tr('Anonyme', 'Anonymous'));
    const res = g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : g.status === 'started' ? '*' : '1/2-1/2';
    return { pgn: g.pgn, white: w, black: b, result: res, speed: speedName(g.speed), date: fmtDate(g.createdAt), userColor: b.toLowerCase() === u.toLowerCase() ? 'b' : 'w' };
  });
}

async function fetchChesscom(u) {
  const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(u.toLowerCase())}/games/archives`);
  if (r.status === 404) throw new Error('404');
  if (!r.ok) throw new Error('http');
  const arch = (await r.json()).archives || [];
  let games = [];
  for (const url of arch.slice(-2).reverse()) {
    const m = await fetch(url);
    if (m.ok) games = games.concat(((await m.json()).games || []).reverse());
    if (games.length >= 20) break;
  }
  const RES = (g) => (g.white.result === 'win' ? '1-0' : g.black.result === 'win' ? '0-1' : '1/2-1/2');
  return games.filter((g) => g.rules === 'chess' && g.pgn).slice(0, 20).map((g) => ({
    pgn: g.pgn, white: g.white.username, black: g.black.username, result: RES(g),
    speed: speedName(g.time_class), date: fmtDate(g.end_time * 1000),
    userColor: g.black.username.toLowerCase() === u.toLowerCase() ? 'b' : 'w',
  }));
}

// ---------- Analyse ----------
let engine = null;
let cancelled = false;
let progTimer;
let G = null; // partie en cours de revue

async function startAnalysis(pgn, userColor) {
  let parsed;
  try {
    parsed = readPgn(pgn);
  } catch (e) {
    toast(tr('Je n\'arrive pas à lire cette partie. Vérifie le PGN.', 'I can\'t read this game. Check the PGN.'));
    if (current === 'import') $('#pgnMsg').textContent = tr('PGN illisible : vérifie le texte collé.', 'Unreadable PGN: check the pasted text.');
    return;
  }
  cancelled = false;
  show('progress');
  setCoach($('#progCoach'), 'pensif', 'tilt');
  say($('#progBubble'), specialLine('reflexion', {}, settings.tone));
  $('#progBar').style.width = '0%';
  $('#progText').textContent = tr('Le maître chausse ses lunettes…', 'The master puts on his glasses…');
  clearInterval(progTimer);
  let k = 0;
  progTimer = setInterval(() => {
    say($('#progBubble'), specialLine('reflexion', {}, settings.tone));
    setCoach($('#progCoach'), ++k % 2 ? 'sage' : 'pensif', 'nod');
  }, 3200);
  try {
    if (!engine) engine = new Engine();
    const d = DEPTH[settings.prof] || DEPTH.normal;
    const evals = await evaluate(engine, parsed.fens, {
      depth: d.depth,
      movetime: d.ms,
      isCancelled: () => cancelled,
      onProgress: (i, n) => {
        $('#progBar').style.width = Math.round((i / n) * 100) + '%';
        $('#progText').textContent = tr(`Position ${i} sur ${n}`, `Position ${i} of ${n}`);
      },
    });
    clearInterval(progTimer);
    if (!evals) return;
    const h = parsed.headers;
    const nm = (v, d) => (v && v !== '?' ? v : d);
    const game = {
      pgn, userColor, white: nm(h.White, tr('Blancs', 'White')), black: nm(h.Black, tr('Noirs', 'Black')), result: h.Result || '*',
      date: h.Date && !h.Date.startsWith('?') ? h.Date.replace(/\.\?\?/g, '').split('.').reverse().join('/') : fmtDate(Date.now()),
      // On garde le début de la ligne du moteur : il sert à voir si un coup perd du matériel (gaffe).
      evals: evals.map(({ pv, ...rest }) => (pv && pv.length ? { ...rest, pv: pv.slice(0, 6) } : rest)),
    };
    openGame(game, parsed);
    saveHistory(game);
  } catch (e) {
    clearInterval(progTimer);
    engine = null;
    show('home');
    toast(tr('Le moteur n\'a pas pu démarrer : ', 'The engine could not start: ') + (e.message || e));
  }
}

function cancelAnalysis() {
  cancelled = true;
  clearInterval(progTimer);
  if (engine) engine.stop();
  show('home');
}
$('#btnCancel').addEventListener('click', cancelAnalysis);

function saveHistory(game) {
  const h = store.get('historique', []).filter((g) => g.pgn !== game.pgn);
  h.unshift({ ...game, acc: G.stats[game.userColor].accuracy });
  store.set('historique', h.slice(0, 15));
}
function openHistory(i) {
  const g = store.get('historique', [])[i];
  if (!g) return;
  try { openGame(g, readPgn(g.pgn)); } catch { toast(tr('Partie illisible.', 'Unreadable game.')); }
}

// ---------- Revue ----------
let cg = null;
let fakeT;
let ply = 0;
let orient = 'white';
let showArrow = true;

function openGame(game, parsed) {
  const cls = classify(parsed.moves, game.evals);
  G = {
    ...game, moves: parsed.moves, fens: parsed.fens, cls,
    stats: { w: playerStats(parsed.moves, cls, 'w'), b: playerStats(parsed.moves, cls, 'b') },
  };
  orient = game.userColor === 'b' ? 'black' : 'white';
  $('#revTitle').textContent = `${G.white} – ${G.black}`;
  show('review');
  if (!cg) {
    cg = Chessground($('#board'), {
      viewOnly: true, coordinates: true, animation: { enabled: true, duration: 200 },
      drawable: { enabled: false, visible: true }, highlight: { lastMove: true, check: true },
    });
  }
  buildMoves();
  buildGraph();
  ply = 0;
  render(false);
}

function own(i) { return G.moves[i].color === G.userColor; }

// Pastille de couleur ; les classes très sombres (catastrophe) reçoivent un liseré clair.
function dotCss(K, ring) {
  return `background:${K.color}` + (K.ring ? `;box-shadow:0 0 0 ${ring}px ${K.ring}` : '');
}

function badgeSVG(c) {
  const K = classInfo(c, settings.tone);
  // Badge dans le coin haut-droit de la case, environ la moitié de la case (comme sur les grands sites).
  return `<g transform="translate(51 1)"><circle cx="24" cy="24" r="23" fill="${K.color}" stroke="#fff" stroke-width="3.5"/><text x="24" y="${K.sym.length > 2 ? 31 : 33}" text-anchor="middle" font-size="${K.sym.length > 2 ? 19 : K.sym.length > 1 ? 23 : 27}" font-weight="900" fill="#fff" font-family="Arial,sans-serif">${K.sym}</text></g>`;
}

function render(react) {
  const fen = G.fens[ply];
  const pos = new Chess(fen);
  const m = ply > 0 ? G.moves[ply - 1] : null;
  const c = ply > 0 ? G.cls[ply - 1] : null;
  const shapes = [];
  if (m && c) {
    shapes.push({ orig: m.to, customSvg: { html: badgeSVG(c.cls) } });
    if (showArrow && c.bestUci && !['meilleur', 'livre', 'brillant', 'genial', 'mat', 'exceptionnel'].includes(c.cls) && c.bestUci.length >= 4) {
      shapes.push({ orig: c.bestUci.slice(0, 2), dest: c.bestUci.slice(2, 4), brush: 'green' });
    }
  }
  cg.set({
    fen, orientation: orient, lastMove: m ? [m.from, m.to] : undefined,
    turnColor: pos.turn() === 'w' ? 'white' : 'black',
    check: pos.inCheck() ? (pos.turn() === 'w' ? 'white' : 'black') : false,
    drawable: { autoShapes: shapes },
  });

  // Barre d'évaluation
  const ev = G.evals[ply];
  const whiteBottom = orient === 'white';
  $('#evalBar').classList.toggle('flip', !whiteBottom);
  $('#evalFill').style.height = Math.max(3, Math.min(97, ev.win)) + '%';
  const num = $('#evalNum');
  num.textContent = evalText(ev.score).replace(/^\+/, '');
  const whiteAhead = ev.win >= 50;
  num.className = whiteAhead === whiteBottom ? '' : 'top';
  num.style.color = whiteAhead ? '#2A1E16' : '#F4F0E6';

  // Joueurs
  const pl = (col) => {
    const name = col === 'w' ? G.white : G.black;
    const me = col === G.userColor ? tr(' (toi)', ' (you)') : '';
    return `<span class="dot" style="background:${col === 'w' ? '#F4F0E6' : '#2A241E'}"></span><span class="nm">${esc(name)}${me}</span><span class="acc">${Math.round(G.stats[col].accuracy)} %</span>`;
  };
  $('#playerTop').innerHTML = pl(whiteBottom ? 'b' : 'w');
  $('#playerBot').innerHTML = pl(whiteBottom ? 'w' : 'b');

  // Coach
  const bubble = $('#revBubble');
  clearTimeout(fakeT);
  if (!c) {
    setCoach($('#revCoach'), 'neutre', react ? 'nod' : '');
    $('#badge').innerHTML = '';
    $('#revBest').textContent = '';
    say(bubble, specialLine('debut', {}, settings.tone), !react);
  } else {
    const mine = own(ply - 1);
    const K = classInfo(c.cls, settings.tone);
    const tone = settings.tone;
    const expr = tone === 'serieux' ? 'sage' : moveExpr(c, mine, tone);
    const showBest = c.best && !['meilleur', 'livre', 'brillant', 'genial', 'mat', 'exceptionnel'].includes(c.cls);
    const badge = `<span class="badge" style="color:${K.text || K.color}"><span class="s" style="${dotCss(K, 2)}">${K.sym}</span>${K.label}</span>`;
    const bestTxt = showBest ? tr('Mieux : ', 'Better: ') + c.best : evalText(ev.score);
    const [part1, part2] = moveLine(c, mine, tone, false).split('|');
    if (part2 && react) {
      // Faux compliment : le coach s'emballe… puis se ravise.
      setCoach($('#revCoach'), 'extase', 'jump');
      $('#badge').innerHTML = '';
      $('#revBest').textContent = '';
      say(bubble, `${frSan(m.san)} — ${part1}`);
      if (settings.son === '1') { sfx.fanfare(); confetti(50); }
      fakeT = setTimeout(() => {
        setCoach($('#revCoach'), expr === 'extase' ? 'blase' : expr, K.anim || 'shake');
        $('#badge').innerHTML = badge;
        $('#revBest').textContent = bestTxt;
        say(bubble, `${frSan(m.san)} — ${part1} ${part2}`, false, `${frSan(m.san)} — ${part1} `.length);
        effects(c, mine, tone);
      }, 1700);
    } else {
      const anim = tone === 'gentil' && ['imprecision', 'erreur', 'gaffe', 'catastrophe'].includes(c.cls) ? 'nod' : K.anim;
      setCoach($('#revCoach'), expr, react && tone !== 'serieux' ? anim : '');
      $('#badge').innerHTML = badge;
      $('#revBest').textContent = bestTxt;
      say(bubble, `${frSan(m.san)} — ${part1}${part2 ? ' ' + part2 : ''}`, !react);
      if (react) effects(c, mine, tone);
    }
  }

  // Liste des coups et graphique
  $$('#movesStrip .mv').forEach((el) => el.classList.toggle('cur', +el.dataset.p === ply));
  const cur = $(`#movesStrip .mv[data-p="${ply}"]`);
  const strip = $('#movesStrip');
  if (cur) strip.scrollTo({ left: cur.offsetLeft - strip.clientWidth / 2 + cur.offsetWidth / 2, behavior: react ? 'smooth' : 'auto' });
  else strip.scrollTo({ left: 0 });
  $('#graph .cur').style.left = (ply / (G.fens.length - 1)) * 100 + '%';
  $('#nNext').disabled = ply >= G.moves.length;
}

// Coup exceptionnel : grand feu d'artifice violet, confettis et double fanfare.
function celebrate() {
  fireworks(12, true);
  confetti(120);
  sfx.fanfare();
  setTimeout(() => sfx.fanfare(), 900);
}

function effects(c, mine, tone, board = $('#board')) {
  if (tone === 'serieux') { sfx.click(); return; }
  const cl = c.cls;
  if (tone === 'gentil') {
    // Jamais de bruit moqueur : on fête les bons coups, on rassure sur les mauvais.
    if (mine && cl === 'exceptionnel') { celebrate(); }
    else if (mine && (cl === 'brillant' || cl === 'mat')) { fireworks(cl === 'mat' ? 8 : 6); sfx.fanfare(); }
    else if (mine && cl === 'genial') { confetti(); sfx.fanfare(); }
    else if (mine && ['meilleur', 'excellent', 'bon'].includes(cl)) sfx.ding();
    else sfx.click();
    return;
  }
  if (mine) {
    if (cl === 'exceptionnel') celebrate();
    else if (cl === 'brillant' || cl === 'mat') { fireworks(cl === 'mat' ? 8 : 6); sfx.fanfare(); }
    else if (cl === 'genial') { confetti(); sfx.fanfare(); }
    else if (cl === 'meilleur' || cl === 'excellent') sfx.ding();
    else if (cl === 'imprecision') sfx.hmm();
    else if (cl === 'erreur') sfx.oups();
    else if (cl === 'catastrophe') {
      darkness();
      sfx.catastrophe();
      const b = board;
      b.classList.remove('shakeB'); void b.offsetWidth; b.classList.add('shakeB');
    } else if (cl === 'gaffe') {
      sfx.trombone();
      const b = board;
      b.classList.remove('shakeB'); void b.offsetWidth; b.classList.add('shakeB');
    } else sfx.click();
  } else {
    if (cl === 'gaffe' || cl === 'catastrophe') { sfx.ding(); confetti(cl === 'catastrophe' ? 120 : 60); }
    else if (cl === 'mat') sfx.trombone();
    else if (cl === 'brillant' || cl === 'genial' || cl === 'exceptionnel') sfx.oups();
    else sfx.click();
  }
}

function go(p, react) {
  p = Math.max(0, Math.min(G.moves.length, p));
  if (p === ply && !react) return;
  const step = p === ply + 1;
  ply = p;
  render(react ?? step);
}
$('#nFirst').addEventListener('click', () => go(0));
$('#nPrev').addEventListener('click', () => go(ply - 1, false));
$('#nNext').addEventListener('click', () => go(ply + 1));
$('#nLast').addEventListener('click', () => go(G.moves.length, false));
$('#btnFlip').addEventListener('click', () => { orient = orient === 'white' ? 'black' : 'white'; render(false); });
$('#btnArrow').addEventListener('click', (e) => { showArrow = !showArrow; e.currentTarget.classList.toggle('on', showArrow); render(false); });
$('#btnSummary').addEventListener('click', openSummary);
document.addEventListener('keydown', (e) => {
  if (current !== 'review') return;
  if (e.key === 'ArrowRight') go(ply + 1);
  if (e.key === 'ArrowLeft') go(ply - 1, false);
});
// Glisser sur l'échiquier pour avancer / reculer
let sx = null;
$('#boardBox').addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
$('#boardBox').addEventListener('touchend', (e) => {
  if (sx == null) return;
  const dx = e.changedTouches[0].clientX - sx;
  sx = null;
  if (Math.abs(dx) > 40) dx < 0 ? go(ply + 1) : go(ply - 1, false);
});

function buildMoves() {
  $('#movesStrip').innerHTML = G.moves.map((m, i) => {
    const K = CLASSES[G.cls[i].cls];
    const no = m.color === 'w' ? `<span class="no">${Math.floor(i / 2) + 1}.</span>` : '';
    return `<button class="mv" data-p="${i + 1}">${no}${esc(frSan(m.san))}<i style="${dotCss(K, 1.5)}"></i></button>`;
  }).join('');
  $$('#movesStrip .mv').forEach((b) => b.addEventListener('click', () => go(+b.dataset.p, true)));
}

function buildGraph() {
  const n = G.fens.length - 1;
  const pts = G.evals.map((e, i) => `${((i / n) * 1000).toFixed(1)},${(100 - e.win).toFixed(1)}`);
  let html = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="M0,100 L${pts.join(' L')} L1000,100 Z" fill="#F4F0E6"/><line x1="0" y1="50" x2="1000" y2="50" stroke="#8A7B66" stroke-width="1" stroke-dasharray="6 6" vector-effect="non-scaling-stroke"/></svg>`;
  G.cls.forEach((c, i) => {
    if (!['exceptionnel', 'brillant', 'genial', 'gaffe', 'erreur', 'mat', 'catastrophe'].includes(c.cls)) return;
    const e = G.evals[i + 1];
    html += `<span class="mk" style="left:${((i + 1) / n) * 100}%;top:${100 - e.win}%;${dotCss(CLASSES[c.cls], 1.5)}"></span>`;
  });
  html += '<span class="cur"></span>';
  const g = $('#graph');
  g.innerHTML = html;
  g.onclick = (e) => {
    const r = g.getBoundingClientRect();
    go(Math.round(((e.clientX - r.left) / r.width) * n), true);
  };
}

// ---------- Bilan ----------
function openSummary() {
  const me = G.userColor;
  const opp = me === 'w' ? 'b' : 'w';
  const sm = G.stats[me];
  const so = G.stats[opp];
  const name = (c) => (c === 'w' ? G.white : G.black);
  const acc = sm.accuracy;
  const gentil = settings.tone === 'gentil';
  const expr = settings.tone === 'extreme'
    ? (acc >= 55 ? 'blase' : 'furieux')
    : gentil ? (acc >= 80 ? 'extase' : acc >= 60 ? 'content' : 'bienveillant')
    : acc >= 80 ? 'extase' : acc >= 65 ? 'content' : acc >= 50 ? 'doute' : 'pleure';
  show('summary');
  setCoach($('#sumCoach'), expr, acc >= 80 ? 'jump' : acc < 50 && !gentil ? 'shake' : 'nod');
  say($('#sumBubble'), verdict(acc, settings.tone));
  if (acc >= 85 && settings.tone !== 'serieux') { confetti(); sfx.fanfare(); }
  $('#accRow').innerHTML = `<div class="accBox"><div class="v">${Math.round(acc)} %</div><div class="l">${tr('Ta précision', 'Your accuracy')}</div></div><div class="accBox"><div class="v" style="color:#CDBFA6">${Math.round(so.accuracy)} %</div><div class="l">${esc(name(opp))}</div></div>`;
  const order = ['exceptionnel', 'brillant', 'genial', 'meilleur', 'excellent', 'bon', 'livre', 'imprecision', 'erreur', 'gaffe', 'catastrophe'];
  $('#sumTable').innerHTML = `<tr><th></th><th>${tr('Toi', 'You')}</th><th>${tr('Adv.', 'Opp.')}</th></tr>` + order.map((k) => {
    const K = classInfo(k, settings.tone);
    return `<tr><td><span class="badge" style="color:${K.text || K.color};animation:none"><span class="s" style="${dotCss(K, 2)}">${K.sym}</span>${K.label}</span></td><td class="c">${sm.counts[k] || 0}</td><td class="c" style="color:#B5A68D">${so.counts[k] || 0}</td></tr>`;
  }).join('');
  const mine = G.cls.map((c, i) => ({ c, i })).filter((x) => G.moves[x.i].color === me);
  const GRAVITE = ['imprecision', 'erreur', 'gaffe', 'catastrophe'];
  const worst = mine.filter((x) => ['catastrophe', 'gaffe', 'erreur', 'imprecision'].includes(x.c.cls)).sort((a, b) => GRAVITE.indexOf(b.c.cls) - GRAVITE.indexOf(a.c.cls) || b.c.loss - a.c.loss)[0];
  const rank = { exceptionnel: 4, brillant: 3, mat: 3, genial: 2, meilleur: 1 };
  const best = mine.filter((x) => rank[x.c.cls]).sort((a, b) => rank[b.c.cls] - rank[a.c.cls])[0];
  $('#btnWorst').style.display = worst ? '' : 'none';
  if (worst) $('#btnWorst').textContent = gentil ? tr('📚 Revoir le coup à retenir', '📚 Replay the move to remember') : worst.c.cls === 'catastrophe' ? tr('💀 Revoir ma catastrophe', '💀 Replay my disaster') : worst.c.cls === 'gaffe' ? tr('😱 Revoir ma pire gaffe', '😱 Replay my worst blunder') : worst.c.cls === 'erreur' ? tr('😬 Revoir ma pire erreur', '😬 Replay my worst mistake') : tr('🤨 Revoir mon coup le moins précis', '🤨 Replay my least accurate move');
  $('#btnBest').style.display = best ? '' : 'none';
  $('#btnWorst').onclick = () => { show('review'); ply = worst.i; go(worst.i + 1, true); };
  $('#btnBest').onclick = () => { show('review'); ply = best.i; go(best.i + 1, true); };
}
$('#btnHome').addEventListener('click', () => show('home'));

// ---------- Réglages ----------
const TONE_HELP_EN = {
  moqueur: 'The master does not pull his punches. Not for the faint-hearted.',
  gentil: 'A very caring coach who always encourages you, even after a blunder, and shows you the right move.',
  serieux: 'Just the analysis, no jokes or effects.',
  extreme: '⚠️ Not for the faint-hearted! The master is obnoxious, in bad faith, and will never pay you a sincere compliment.',
};
const TONE_HELP = {
  moqueur: 'Le maître ne retient pas ses coups. Âmes sensibles s\'abstenir.',
  gentil: 'Un coach très bienveillant qui t\'encourage toujours, même après une gaffe, et te montre le bon coup.',
  serieux: 'Juste l\'analyse, sans blagues ni effets.',
  extreme: '⚠️ Déconseillé aux âmes sensibles ! Le maître est odieux, de mauvaise foi, et ne te fera aucun compliment sincère.',
};
function applyBoard() { document.body.classList.remove('bd-vert', 'bd-bleu', 'bd-gris'); if (settings.plateau !== 'brun') document.body.classList.add('bd-' + settings.plateau); }
applyBoard();
function syncSettings() {
  applyBoard();
  $$('[data-set]').forEach((seg) => seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', settings[seg.dataset.set] === b.dataset.v)));
  $('#toneHelp').textContent = (getLang() === 'en' ? TONE_HELP_EN : TONE_HELP)[settings.tone];
  $$('#langSeg button').forEach((b) => b.classList.toggle('on', b.dataset.l === getLang()));
  $('#toneHelp').classList.toggle('warn', settings.tone === 'extreme');
}
$$('[data-set] button').forEach((b) => b.addEventListener('click', () => {
  const set = b.parentElement.dataset.set;
  if (set === 'tone' && b.dataset.v === 'extreme' && settings.tone !== 'extreme') {
    setCoach($('#homeCoach'), 'furieux', 'shake');
    say($('#homeBubble'), specialLine('accueil', {}, 'extreme'));
  }
  settings[set] = b.dataset.v;
  store.set('reglages', settings);
  setSound(settings.son === '1');
  syncSettings();
}));
$$('#langSeg button').forEach((b) => b.addEventListener('click', () => {
  setLang(b.dataset.l);
  syncSettings();
  renderHome();
}));
$('#btnReglages').addEventListener('click', () => { syncSettings(); $('#settings').classList.add('on'); });
function closeSettings() {
  $('#settings').classList.remove('on');
  if (current === 'review' && G) render(false);
}
$('#btnCloseSettings').addEventListener('click', closeSettings);
$('#settings').addEventListener('click', (e) => { if (e.target.id === 'settings') closeSettings(); });

applyStatic();
renderHome();
initCareer({
  show, setCoach, say, settings, toast, effects, badgeSVG, confetti, fireworks, sfx,
  getEngine: () => { if (!engine) engine = new Engine(); return engine; },
});
initPlay({
  show, setCoach, say, settings, toast, effects, badgeSVG, confetti, fireworks, sfx, startAnalysis,
  getEngine: () => { if (!engine) engine = new Engine(); return engine; },
}, onlineModule);
initPuzzles({ show, setCoach, say, settings, toast, confetti, sfx, current: () => current });
initOpenings({ show, setCoach, say, settings, toast, confetti, sfx, current: () => current });
initVariants({ show, setCoach, say, settings, toast, confetti, sfx, current: () => current, openEditor }, onlineModule);
initDevine({ show, setCoach, say, settings, toast, confetti, sfx, current: () => current, openFunHub, startAnalysis });
initGames({ show, setCoach, say, settings, toast, confetti, sfx, current: () => current, openFunHub });
initManual({
  show, setCoach, say, settings, toast, sfx, startAnalysis, current: () => current,
  getEngine: () => { if (!engine) engine = new Engine(); return engine; },
});
// Démarre le moteur tout de suite, pour que la première analyse soit rapide.
setTimeout(() => { if (!engine) engine = new Engine(); engine.ready.catch(() => { engine = null; }); }, 400);
