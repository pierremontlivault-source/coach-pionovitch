// Mode carrière : créer son joueur, enchaîner les tournois (club → mondial),
// jouer soi-même les coups importants de parties accélérées, viser la place de n°1 mondial.
import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import { classInfo, coachSVG, moveExpr, moveLine, pickFresh } from './coach.js';
import { afterTournoi, avatarFromName, closeNews, ensureStory, initStory, newsOpen, playInbox, pressOpen, pressePour, rivalApres, rivalAvant, rivalHubLine, rivalJoue, runPress } from './story.js';
import { VAL, frSan, isObvious, isSacrifice, materielPerdu, winWhite } from './analysis.js';
import { explain, playLine } from './explain.js';
import { MOIS, NIVEAUX, NOMS, OUVERTURES, PAYS, STARS, TITRES, TOURNOIS, YEV, continentNom, niveauNom, ouvNom, paysNom, resultats, titreAbr, titreNom, tournoiNomBrut, typeNom } from './careerData.js';
import { COACH_STAR, COACH_STAR_EN, DRAW_ADV, DRAW_ADV_EN, DRAW_COACH, DRAW_COACH_EN, TEMPS, TEMPS_EN, YEV_TXT, YEV_TXT_EN } from './careerTexts.js';
import { byLang, isEn, tr } from './i18n.js';
import { analyserPosition, avancer, coupSolide, evaluerCoup, tolerance } from './moments.js';
import { annulerPromo, askPromotion } from './promo.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (l) => pickFresh(l);
const shuffle = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = rint(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KEY = 'analyse-echecs-carriere';

let ctx; // fonctions partagées avec main.js
let car = null; // la carrière
let cg = null;
let G = null; // partie en cours
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- Outils ----------
const paysOf = (code) => PAYS.find((p) => p[0] === code) || PAYS[0];
const drapeau = (code) => paysOf(code)[2];
const lineWin = (l) => (!l ? 50 : l.mate != null ? (l.mate > 0 ? 100 : 0) : winWhite({ cp: l.cp }));
const niveauElo = (elo) => NIVEAUX.filter((n) => elo >= n.elo).length - 1;
const titreOf = (elo) => TITRES.find((t) => elo >= t[0]) || null;
const dateTxt = (mois = car.mois) => MOIS()[mois % 12] + ' ' + (2026 + Math.floor(mois / 12));
// Rang : « 3ᵉ » en français, « 3rd » en anglais.
const ord = (n) => (isEn() ? n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th') : n + 'ᵉ');
// Nom d'un tournoi dans la langue actuelle (les noms enregistrés peuvent être dans l'autre langue).
const nomT = (t) => { const def = t && TOURNOIS.find((d) => d.id === t.id); return def ? tNom(def) : t.nom; };

function save() { try { localStorage.setItem(KEY, JSON.stringify(car)); } catch {} }
function load() {
  let c;
  try { c = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
  // v1 → v2 : les championnats juniors ont été retirés, les niveaux ont été renumérotés.
  if (c && c.tournoi) {
    const def = TOURNOIS.find((d) => d.id === c.tournoi.id);
    c.tournoi.tier = def ? def.tier : Math.min(c.tournoi.tier, NIVEAUX.length - 1);
  }
  if (c) c.v = 2;
  // v3 : les 20 stars du classement mondial, le classement blitz.
  if (c && !c.v3) {
    c.mondial = genMondial();
    c.v3 = true;
  }
  if (c) {
    if (c.blitz == null) c.blitz = c.elo;
    if (c.blitzMax == null) c.blitzMax = c.blitz;
    if (!c.vue) c.vue = 'classique';
    if (!c.paliers) c.paliers = {};
  }
  return c;
}

// ---------- Classique ou blitz ----------
const isBlitz = (t) => !!(t && t.blitz);
// Elo du joueur dans le classement du tournoi (classique ou blitz).
const monElo = (t) => (isBlitz(t) ? car.blitz : car.elo);
const eloDe = (p, blitz) => (blitz ? p.blitz ?? p.elo : p.elo);
const starOf = (nom) => STARS.find((s) => s.nom === nom) || null;
const L = (a) => (isEn() ? a[1] : a[0]);
const guil = (s) => (isEn() ? '“' + esc(s) + '”' : '« ' + esc(s) + ' »');
const fmtN = (n) => n.toLocaleString(isEn() ? 'en-US' : 'fr-FR');
const ordG = (n) => (isEn() ? fmtN(n) + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th') : fmtN(n) + 'ᵉ');

// Place au classement mondial pour un Elo donné : la liste des 50 meilleurs, puis une estimation
// (environ 10 600ᵉ à 1800, 3 500ᵉ à 2000, 600ᵉ à 2300).
function rangGlobal(elo, blitz = false) {
  const vals = car.mondial.map((p) => eloDe(p, blitz)).sort((a, b) => b - a);
  const last = vals[vals.length - 1];
  if (elo >= last) return 1 + vals.filter((v) => v > elo).length;
  const pts = [[last, vals.length], [2300, 600], [2000, 3500], [1800, 10600], [1500, 48000], [1200, 210000], [800, 850000], [100, 1600000]].filter((p, i) => i === 0 || p[0] < last);
  for (let k = 0; k < pts.length - 1; k++) {
    const [e1, r1] = pts[k];
    const [e2, r2] = pts[k + 1];
    if (elo <= e1 && elo >= e2) return Math.round(Math.exp(Math.log(r1) + ((e1 - elo) / (e1 - e2)) * (Math.log(r2) - Math.log(r1))));
  }
  return 1600000;
}

function genJoueur(range, region, pays) {
  const reg = region || pick(['eu', 'am', 'af', 'as']);
  const p = pays || pick(PAYS.filter((x) => x[3] === reg))[0];
  const N = NOMS[paysOf(p)[3]];
  return { nom: pick(N.p) + ' ' + pick(N.n), pays: p, elo: Math.round(rnd(range[0], range[1])) };
}

// Classement mondial : les 20 stars, puis 30 joueurs tirés au hasard.
function genMondial() {
  const list = STARS.map((s) => ({ nom: s.nom, pays: s.pays, elo: s.elo, blitz: s.blitz, star: true }));
  let e = 2678;
  const used = new Set(list.map((p) => p.nom));
  while (list.length < 50) {
    const j = genJoueur([e, e]);
    if (used.has(j.nom)) continue;
    used.add(j.nom);
    j.blitz = Math.min(2680, e + rint(-60, 40));
    list.push(j);
    e -= rint(2, 8);
  }
  return list;
}

// Rang parmi les 50 meilleurs (null si le joueur n'y est pas).
function rangMondial(blitz = false) {
  const l = car.mondial.map((p) => eloDe(p, blitz));
  const moi = blitz ? car.blitz : car.elo;
  if (moi < Math.min(...l)) return null;
  return 1 + l.filter((v) => v > moi).length;
}

// ---------- Avatar ----------
const PEAUX = ['#F5D0B0', '#E8B48C', '#C68B5E', '#8D5A3B', '#5C3A24'];
const CHEVEUX = ['#2B2B2B', '#5A3A22', '#A0652E', '#E1B95C', '#F1E3B8', '#C0502E', '#BDBDBD'];
const TENUES = ['#B23A3A', '#2F6DB5', '#3E8E5A', '#6A4BA8', '#E0A526', '#3A3A3A'];
// L'ordre des 4 premières coupes ne change pas (compatibilité avec les carrières déjà créées).
const COUPES = ['courts', 'longs', 'boucles', 'rase', 'meche', 'queue', 'chignon', 'afro', 'herisses'];
const COUPES_NOM = ['Courts', 'Longs', 'Bouclés', 'Rasés', 'Mèche', 'Queue', 'Chignon', 'Afro', 'Hérissés'];
const COUPES_EN = ['Short', 'Long', 'Curly', 'Shaved', 'Fringe', 'Ponytail', 'Bun', 'Afro', 'Spiky'];

function shade(hex, p) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(p < 0 ? c * (1 + p) : c + (255 - c) * p)));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('');
}

// Calotte de base (cheveux tirés en arrière), sur laquelle on ajoute frange, volume, etc.
const CALOTTE = 'M33 47 C31 33 38 23.5 50 23.5 C62 23.5 69 33 67 47 C65.5 41 64 37 62 35 C56 32.5 44 32.5 38 35 C36 37 34.5 41 33 47Z';

function hairSVG(coupe, h) {
  const d = shade(h, -0.3);
  const hl = shade(h, 0.35);
  const P = (path, extra = '') => `<path d="${path}" fill="${h}" stroke="${d}" stroke-width=".9" stroke-linejoin="round" ${extra}/>`;
  const L = (path, w = 1, c = d) => `<path d="${path}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const reflet = L('M40 28 Q45 25 51 25.5', 1.6, hl);
  let back = '';
  let front = '';
  switch (coupe) {
    case 'courts':
      front = P('M33 46 C31 32 38 23 50 23 C62 23 69 32 67 46 C66 41 65 38 63.5 36.5 C61 35 58 34.5 55 35.5 C52 33 46 33.5 42 35.5 C39 35 37 36.5 35.5 38.5 C34.5 40.5 33.7 43 33 46Z') + L('M44 24.5 Q42.5 29 42.5 34.5') + reflet;
      break;
    case 'longs':
      back = P('M33 40 C30 26 40 21 50 21 C60 21 70 26 67 40 C69 52 70 66 73 80 C68 83 62 82 59 78 L59 63 L41 63 L41 78 C38 82 32 83 27 80 C30 66 31 52 33 40Z');
      front = P('M33 52 C30 32 38 22.5 50 22.5 C62 22.5 70 32 67 52 C66 42 63 35 57 32 C54 31 51.5 30 50 27 C48.5 30 46 31 43 32 C37 35 34 42 33 52Z') + L('M50 23 L50 27.5') + L('M30 60 Q31 70 29 78', .8) + L('M70 60 Q69 70 71 78', .8) + reflet;
      break;
    case 'boucles': {
      front = P(CALOTTE);
      const pts = [[33, 45, 5], [32.5, 38, 6], [35.5, 31, 6.5], [41, 26, 6.5], [48, 23.5, 6.5], [55, 24, 6.5], [61.5, 27, 6.5], [66, 32.5, 6], [67.5, 39, 6], [67, 45.5, 5], [44, 31, 5], [51.5, 30, 5], [58, 31.5, 5], [38.5, 36, 4.5], [62.5, 37, 4.5]];
      front += pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${h}" stroke="${d}" stroke-width=".9"/>`).join('');
      front += pts.slice(0, 10).map(([x, y]) => `<circle cx="${x - 1.2}" cy="${y - 1.4}" r="1.3" fill="${hl}" opacity=".55"/>`).join('');
      break;
    }
    case 'rase':
      front = `<path d="M33.5 44 C32.5 30 40 25.5 50 25.5 C60 25.5 67.5 30 66.5 44 C64.5 38 62 35.5 59 34.5 C53 33 47 33 41 34.5 C38 35.5 35.5 38 33.5 44Z" fill="${h}" opacity=".55"/>`;
      break;
    case 'meche':
      front = P('M33 45 C30.5 29 40 21.5 52 21.5 C64 21.5 71 30 67.5 46 C67 43 66 41.5 64.5 41 C64 44 62.5 46 61 47 C60.5 42 57 38 51 36.5 C45 35.5 39.5 37 36 40.5 C34.7 42 33.7 43.5 33 45Z') + L('M40 25.5 Q54 27 62 44', .9) + L('M47 23 Q60 26 65 38', .9) + L('M36 33 Q44 30 52 31', .8) + reflet;
      break;
    case 'queue':
      back = P('M60 31 C73 29 80 41 78 56 C77 63 73 68 69.5 66.5 C72.5 57 70.5 45 62 38Z') + L('M66 38 Q74 48 72 62', .8);
      front = P(CALOTTE) + L('M42 34.5 Q46 28 52 24.5', .8) + L('M50 33.5 Q55 28 60 26', .8) + `<circle cx="63.5" cy="34" r="2.6" fill="#E04F7A"/>` + reflet;
      break;
    case 'chignon':
      back = `<circle cx="50" cy="19.5" r="8.5" fill="${h}" stroke="${d}" stroke-width=".9"/>` + L('M44.5 18 Q50 13 55.5 18', .8) + L('M45 22 Q50 25 55 21', .8);
      front = P(CALOTTE) + L('M42 34.5 Q45 28 50 24.5', .8) + L('M58 34.5 Q55 28 50 24.5', .8) + `<rect x="44" y="25.5" width="12" height="2.6" rx="1.3" fill="#E0A526"/>` + reflet;
      break;
    case 'afro': {
      const ring = [];
      for (let k = 0; k < 20; k++) {
        const ang = Math.PI * (0.78 + (k / 19) * 1.44);
        ring.push([50 + Math.cos(ang) * 25, 40 + Math.sin(ang) * 23]);
      }
      back = `<ellipse cx="50" cy="40" rx="26" ry="24" fill="${h}"/>` + ring.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="${h}" stroke="${d}" stroke-width=".8"/>`).join('') + ring.filter((_, k) => k % 2).map(([x, y]) => `<circle cx="${(x - 1.5).toFixed(1)}" cy="${(y - 1.5).toFixed(1)}" r="1.4" fill="${hl}" opacity=".5"/>`).join('');
      front = `<path d="M33.5 46 C32 34 39 27 50 27 C61 27 68 34 66.5 46 C65 40 63 37 60 35.5 C54 34 46 34 40 35.5 C37 37 35 40 33.5 46Z" fill="${h}"/>`;
      break;
    }
    case 'herisses':
      front = P('M33 45 L30.5 31 L36.5 33.5 L36 22.5 L42.5 29 L46 17.5 L51 27.5 L57 18.5 L59 28.5 L65.5 22.5 L64.5 32.5 L70 31.5 L67 45 C65 39 62 36 58.5 34.8 C53 33.4 47 33.4 41.5 34.8 C38 36 35 39 33 45Z');
      break;
  }
  return { back, front };
}

export function avatarSVG(a) {
  const skin = PEAUX[a.peau] || PEAUX[0];
  const skinD = shade(skin, -0.18);
  const hair = CHEVEUX[a.cheveux] || CHEVEUX[0];
  const tenue = TENUES[a.tenue || 0] || TENUES[0];
  const { back, front } = hairSVG(COUPES[a.coupe] || 'courts', hair);
  const browC = shade(hair, -0.2);
  const lunettes = a.lunettes
    ? '<g fill="rgba(255,255,255,.18)" stroke="#1E1E1E" stroke-width="1.6"><rect x="37.5" y="44.5" width="11" height="8.5" rx="3.5"/><rect x="51.5" y="44.5" width="11" height="8.5" rx="3.5"/></g><path d="M48.5 48 Q50 46.8 51.5 48" fill="none" stroke="#1E1E1E" stroke-width="1.4"/>'
    : '';
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="50" fill="#3E5B46"/>
    <path d="M15 100 C17 85 31 76.5 44 74.5 L56 74.5 C69 76.5 83 85 85 100Z" fill="${tenue}"/>
    <path d="M44 74.5 L50 82 L56 74.5Z" fill="${skinD}"/><path d="M43 74 L50 83 L57 74" fill="none" stroke="${shade(tenue, -0.3)}" stroke-width="2.2" stroke-linejoin="round"/>
    <g transform="translate(63 87) scale(.55)" fill="#F4F0E6"><circle cx="0" cy="-5" r="3.2"/><path d="M-3 -2 L3 -2 L4.5 6 L-4.5 6Z"/></g>
    ${back}
    <rect x="44.5" y="60" width="11" height="16" rx="4" fill="${skin}"/><path d="M44.5 66 Q50 69 55.5 66" fill="none" stroke="${skinD}" stroke-width="1.2"/>
    <ellipse cx="33.6" cy="50" rx="3.6" ry="4.6" fill="${skin}"/><ellipse cx="66.4" cy="50" rx="3.6" ry="4.6" fill="${skin}"/>
    <ellipse cx="50" cy="48" rx="16.5" ry="19.5" fill="${skin}"/>
    <circle cx="40" cy="55" r="3" fill="#E36B6B" opacity=".22"/><circle cx="60" cy="55" r="3" fill="#E36B6B" opacity=".22"/>
    ${front}
    <path d="M39.5 43.6 Q43.5 41.4 47 43" fill="none" stroke="${browC}" stroke-width="1.8" stroke-linecap="round"/><path d="M53 43 Q56.5 41.4 60.5 43.6" fill="none" stroke="${browC}" stroke-width="1.8" stroke-linecap="round"/>
    <ellipse cx="43.5" cy="48.8" rx="2.2" ry="2.7" fill="#2A2220"/><ellipse cx="56.5" cy="48.8" rx="2.2" ry="2.7" fill="#2A2220"/>
    <circle cx="44.3" cy="47.8" r=".8" fill="#fff"/><circle cx="57.3" cy="47.8" r=".8" fill="#fff"/>
    <path d="M50.3 50.5 Q48.6 54.6 50.8 55.2" fill="none" stroke="${skinD}" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M45.5 59.2 Q50 62.6 54.5 59.2" fill="none" stroke="#8A3B34" stroke-width="1.8" stroke-linecap="round"/>${lunettes}</svg>`;
}
// ---------- Création du joueur ----------
let draft = null;
function openNew() {
  draft = { prenom: '', nom: '', pays: 'FR', avatar: { peau: 0, cheveux: 1, coupe: 0, tenue: 0, lunettes: false } };
  $('#cnPays').innerHTML = PAYS.map((p) => [p, paysNom(p)]).sort((a, b) => a[1].localeCompare(b[1])).map(([p, n]) => `<option value="${p[0]}">${p[2]} ${n}</option>`).join('');
  $('#cnPrenom').value = '';
  $('#cnNom').value = '';
  $('#cnPays').value = 'FR';
  renderAvatarPicker();
  $('#cnMsg').textContent = '';
  ctx.show('careerNew');
}
function renderAvatarPicker() {
  $('#cnAvatar').innerHTML = avatarSVG(draft.avatar);
  const row = (key, vals, render) => vals.map((v, i) => `<button class="chip ${draft.avatar[key] === (key === 'lunettes' ? !!i : i) ? 'on' : ''}" data-k="${key}" data-i="${i}">${render(v, i)}</button>`).join('');
  $('#cnPeau').innerHTML = row('peau', PEAUX, (c) => `<i style="background:${c}"></i>`);
  $('#cnCheveux').innerHTML = row('cheveux', CHEVEUX, (c) => `<i style="background:${c}"></i>`);
  $('#cnCoupe').innerHTML = row('coupe', byLang(COUPES_NOM, COUPES_EN), (n, i) => `<span class="mini">${avatarSVG({ ...draft.avatar, coupe: i, lunettes: false })}</span><small>${n}</small>`);
  $('#cnTenue').innerHTML = row('tenue', TENUES, (c) => `<i style="background:${c}"></i>`);
  $('#cnLunettes').innerHTML = row('lunettes', [tr('Sans', 'No glasses'), tr('Lunettes', 'Glasses')], (t) => t);
  $$('#careerNew .chip').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.k;
    draft.avatar[k] = k === 'lunettes' ? b.dataset.i === '1' : +b.dataset.i;
    renderAvatarPicker();
  }));
}
function createCareer() {
  const prenom = $('#cnPrenom').value.trim();
  const nom = $('#cnNom').value.trim();
  if (!prenom) { $('#cnMsg').textContent = tr('Donne au moins un prénom à ton joueur.', 'Give your player at least a first name.'); return; }
  car = {
    v: 1, prenom, nom, pays: $('#cnPays').value, avatar: draft.avatar,
    elo: 800, eloMax: 800, mois: 0, bilan: { v: 0, n: 0, d: 0 }, trophees: [], qualif: {}, champion: false, n1: false,
    mondial: genMondial(), tournoi: null, v3: true, blitz: 800, blitzMax: 800, vue: 'classique', paliers: {},
  };
  ensureStory(car);
  save();
  openHub(true);
}

// ---------- Tableau de bord ----------
function tournoisDispo() {
  const blitz = car.vue === 'blitz';
  return TOURNOIS.filter((t) => !!t.blitz === blitz).map((t) => {
    let lock = '';
    if (t.besoin && !car.qualif[t.besoin]) lock = t.besoin === 'candidats' ? tr('Qualification : top 3 au continental ou au Grand Prix', 'Qualification: top 3 at the continental or the Grand Prix') : tr('Qualification : gagner le tournoi des Candidats', 'Qualification: win the Candidates Tournament');
    if (t.minBlitz && car.blitz < t.minBlitz) lock = tr(`Accès : ${fmtN(t.minBlitz)} Elo en blitz`, `Entry: ${fmtN(t.minBlitz)} blitz Elo`);
    return { ...t, nom: tNom(t), lock };
  });
}
const tNom = (t) => tournoiNomBrut(t).replace('{continent}', continentNom(paysOf(car.pays)[3]));

function openHub(fresh) {
  if (!car) car = load();
  if (!car) return openNew();
  ensureStory(car);
  const titre = titreOf(car.eloMax);
  const rang = rangMondial();
  const dispo = tournoisDispo();
  const tier = niveauElo(car.elo);
  const next = NIVEAUX[tier + 1];
  const eloVue = car.vue === 'blitz' ? car.blitz : car.elo;
  // Tournoi conseillé : celui dont la moyenne est la plus proche du joueur (un peu au-dessus).
  const conseil = dispo.filter((t) => !t.lock && !t.match).sort((a, b) => Math.abs((a.elo[0] + a.elo[1]) / 2 - eloVue - 60) - Math.abs((b.elo[0] + b.elo[1]) / 2 - eloVue - 60))[0];
  const placeTxt = (r) => (r === 1 ? tr('👑 N°1 mondial', '👑 World No. 1') : tr(`${ordG(r)} mondial`, `world ${ordG(r)}`));
  $('#hubCard').innerHTML = `
    <div class="hubAv">${avatarSVG(car.avatar)}</div>
    <div class="hubInfo">
      <div class="hubName">${titre ? `<span class="titre">${titreAbr(titre)}</span>` : ''}${esc(car.prenom)} ${esc(car.nom)}</div>
      <div class="hubSub">${drapeau(car.pays)} ${esc(paysNom(paysOf(car.pays)))} · ${dateTxt()}</div>
      <div class="hubElo"><b>${car.elo}</b> Elo <span>· ${placeTxt(rangGlobal(car.elo))}</span></div>
      <div class="hubSub hubBlitz">⚡ ${tr('Blitz :', 'Blitz:')} <b>${car.blitz}</b> · ${placeTxt(rangGlobal(car.blitz, true))}</div>
      <div class="hubSub">${car.bilan.v} ${tr('V', 'W')} · ${car.bilan.n} ${tr('N', 'D')} · ${car.bilan.d} ${tr('D', 'L')}${car.champion ? tr(' · 🌟 Champion du monde', ' · 🌟 World Champion') : ''}${car.championBlitz ? tr(' · ⚡ Champion du monde de blitz', ' · ⚡ World Blitz Champion') : ''}</div>
    </div>`;
  $('#hubLevel').innerHTML = `${tr('Niveau :', 'Level:')} <b>${niveauNom(tier)}</b>${next ? ` · ${tr('prochain palier :', 'next step:')} ${niveauNom(tier + 1)} (${next.elo} Elo)` : ''}`;
  let html = `<div class="hubTabs"><button class="chip ${car.vue !== 'blitz' ? 'on' : ''}" data-vue="classique">♟ ${tr('Classique', 'Classical')}</button><button class="chip ${car.vue === 'blitz' ? 'on' : ''}" data-vue="blitz">⚡ ${tr('Blitz · 15 s par coup', 'Blitz · 15 s per move')}</button></div>`;
  if (car.tournoi && !car.tournoi.fini) {
    const t = car.tournoi;
    html += `<button class="tCard cur" data-resume="1"><span class="em">${t.emoji}</span><div class="t"><div class="n">${tr('Reprendre :', 'Resume:')} ${esc(nomT(t))}</div><div class="d">${tr(`Ronde ${t.ronde + 1} sur ${t.rondes}`, `Round ${t.ronde + 1} of ${t.rondes}`)} · ${fmtPts(me(t).pts)} pt</div></div><span class="go">▶</span></button>`;
  }
  html += dispo.map((t) => `<button class="tCard ${t.lock ? 'lock' : ''}" data-t="${t.id}" ${t.lock || (car.tournoi && !car.tournoi.fini) ? 'disabled' : ''}>
      <span class="em">${t.lock ? '🔒' : t.emoji}</span>
      <div class="t"><div class="n">${esc(t.nom)}</div>
      <div class="d">${t.lock ? esc(t.lock) : `${t.match ? tr('Match en ' + t.rondes + ' parties', t.rondes + '-game match') : t.rondes + tr(' rondes', ' rounds')} · ${tr('adversaires', 'opponents')} ${t.match ? car.mondial[0].elo : t.elo[0] + '–' + t.elo[1]} · ${NIVEAUX[t.tier].moments} ${tr('coups à jouer', 'moves to play')}${t.blitz ? tr(' · ⏱ 15 s', ' · ⏱ 15 s') : ''}`}</div>${t.lock ? '' : defi(t, conseil && t.id === conseil.id)}</div>
      <span class="typ ${t.type === 'Majeur' || t.type === 'Mondial' || t.type === 'Continental' ? 'maj' : ''}">${typeNom(t.type)}</span></button>`).join('');
  $('#hubList').innerHTML = html;
  $$('#hubList [data-vue]').forEach((b) => b.addEventListener('click', () => { car.vue = b.dataset.vue; save(); openHub(); }));
  $$('#hubList [data-t]').forEach((b) => b.addEventListener('click', () => startTournoi(b.dataset.t)));
  const r = $('#hubList [data-resume]');
  if (r) r.addEventListener('click', openTour);
  ctx.show('careerHub');
  if (fresh) {
    ctx.setCoach($('#hubCoach'), 'content', 'jump');
    ctx.say($('#hubBubble'), tr(`Bienvenue, ${car.prenom} ! Je serai ton entraîneur. Commence par ton club, ou vise plus haut tout de suite : battre plus fort que toi rapporte beaucoup d'Elo. Dernier objectif : numéro 1 mondial.`, `Welcome, ${car.prenom}! I will be your coach. Start at your club, or aim higher right away: beating stronger players earns a lot of Elo. Final goal: world number 1.`));
  } else {
    ctx.setCoach($('#hubCoach'), 'sage', 'nod');
    ctx.say($('#hubBubble'), hubLine(rang), true);
  }
  playInbox(car);
}
// Petite étiquette : tournoi conseillé, ou tournoi ambitieux (plus risqué, mais qui rapporte plus).
function defi(t, conseille) {
  if (conseille) return `<div class="d defi ok">👍 ${tr('Conseillé pour toi', 'Recommended for you')}</div>`;
  const ecart = (t.match ? car.mondial[0].elo : (t.elo[0] + t.elo[1]) / 2) - (t.blitz ? car.blitz : car.elo);
  if (ecart > 700) return `<div class="d defi dur">🔥 ${tr('Très difficile · énorme gain d\'Elo', 'Very hard · huge Elo gain')}</div>`;
  if (ecart > 250) return `<div class="d defi dur">🚀 ${tr('Ambitieux · gros gain d\'Elo', 'Ambitious · big Elo gain')}</div>`;
  return '';
}
function hubLine(rang) {
  if (car.n1) return tr('Tu es numéro 1 mondial. Reste au sommet !', 'You are world number 1. Stay at the top!');
  const rl = rivalHubLine(car);
  if (rl) return rl;
  if (rang && rang <= 10) return tr(`${ord(rang)} mondial… Le trône n'est plus très loin.`, `World ${ord(rang)}… The throne is not far now.`);
  if (car.qualif.mondial) return tr('Tu es qualifié pour le Championnat du monde. C\'est le moment !', 'You are qualified for the World Championship. This is the moment!');
  if (car.qualif.candidats) return tr('Tu es qualifié pour le tournoi des Candidats. Le titre mondial se joue là.', 'You are qualified for the Candidates Tournament. The world title is decided there.');
  const t = titreOf(car.eloMax);
  return t ? tr(`${titreNom(t)}… Pas mal. Continue de grimper.`, `${titreNom(t)}… Not bad. Keep climbing.`) : tr('Choisis ton prochain tournoi. Plus tes adversaires sont forts, plus une victoire rapporte d\'Elo.', 'Pick your next tournament. The stronger your opponents, the more Elo a win earns.');
}
const fmtPts = (p) => (p % 1 ? Math.floor(p) + '½' : String(p)).replace(/^0½/, '½');
const me = (t) => t.joueurs.find((j) => j.moi);

// ---------- Tournois ----------
function startTournoi(id) {
  const def = TOURNOIS.find((t) => t.id === id);
  const blitz = !!def.blitz;
  const t = { id, nom: tNom(def), emoji: def.emoji, tier: def.tier, K: def.K, rondes: def.rondes, match: !!def.match, blitz, ronde: 0, resultats: [], fini: false };
  const moiElo = blitz ? car.blitz : car.elo;
  t.rangAvant = rangGlobal(moiElo, blitz);
  const moi = { nom: `${car.prenom} ${car.nom}`.trim(), pays: car.pays, elo: moiElo, pts: 0, moi: true };
  if (def.match) {
    t.joueurs = [moi, { ...car.mondial[0], pts: 0 }];
    t.ordre = Array(def.rondes).fill(1);
  } else {
    const local = def.tier === 0 || ['open-mineur', 'champ-national', 'blitz-open', 'blitz-national'].includes(id);
    const reg = id === 'continental' ? paysOf(car.pays)[3] : null;
    // Aux plus hauts niveaux, on affronte les joueurs du classement mondial (classique ou blitz).
    const pool = def.tier >= 3 ? shuffle(car.mondial.filter((p) => eloDe(p, blitz) >= def.elo[0] - 30 && eloDe(p, blitz) <= def.elo[1] + 30)) : [];
    const joueurs = [moi];
    const noms = new Set([moi.nom]);
    while (joueurs.length < def.rondes + 1) {
      let j = pool.length ? { ...pool.pop() } : genJoueur(def.elo, reg, local ? car.pays : null);
      if (reg && paysOf(j.pays)[3] !== reg) j = genJoueur(def.elo, reg);
      if (noms.has(j.nom) || starOf(j.nom) && !j.star) continue;
      noms.add(j.nom);
      joueurs.push({ ...j, elo: eloDe(j, blitz), pts: 0 });
    }
    t.joueurs = joueurs;
    t.ordre = shuffle(joueurs.map((_, i) => i).slice(1));
    // Le rival est inscrit : c'est l'adversaire de la dernière ronde.
    if (!blitz && rivalJoue(car, def)) {
      const r = car.rival;
      const k = joueurs.length - 1;
      joueurs[k] = { nom: r.nom, pays: r.pays, elo: r.elo, pts: 0, rival: true };
      t.ordre = t.ordre.filter((i) => i !== k).concat(k);
      t.rivalFinale = true;
    }
    // Le fils du coach : à partir de 2200 Elo, il peut être inscrit (toujours la première fois).
    if (moiElo >= 2200 && def.elo[1] >= 2150) {
      if (!car.yev) car.yev = { elo: 2250 + rint(0, 40), vu: 0, duels: [] };
      if (!car.yev.vu || Math.random() < 0.4) {
        const libres = joueurs.map((_, i) => i).filter((i) => i > 0 && !joueurs[i].rival);
        const k = libres[rint(0, libres.length - 1)];
        joueurs[k] = { nom: YEV.nom, pays: YEV.pays, elo: car.yev.elo + (blitz ? 20 : 0), pts: 0, yev: true };
      }
    }
  }
  if (pressePour(def)) t.press = 'pending';
  car.tournoi = t;
  save();
  openTour();
}

function standings(t) {
  return [...t.joueurs].sort((a, b) => b.pts - a.pts || (b.moi ? 1 : 0) - (a.moi ? 1 : 0) || b.elo - a.elo);
}

function openTour() {
  const t = car.tournoi;
  if (!t) return openHub();
  $('#tourTitle').textContent = nomT(t);
  const m = me(t);
  const opp = t.fini ? null : t.joueurs[t.ordre[t.ronde]];
  let head = `<div class="tourHead"><span class="em">${t.emoji}</span><div><div class="n">${esc(nomT(t))}</div><div class="d">${t.match ? tr('Partie', 'Game') : tr('Ronde', 'Round')} ${Math.min(t.ronde + 1, t.rondes)} ${tr('sur', 'of')} ${t.rondes} · ${NIVEAUX[t.tier].moments} ${tr('coups à jouer par partie', 'moves to play per game')}${t.blitz ? tr(' · ⏱ 15 secondes par coup', ' · ⏱ 15 seconds per move') : ''}</div></div></div>`;
  if (t.fini) {
    head += `<div class="tourEnd">${t.finTxt}</div>`;
  } else {
    const st = starOf(opp.nom);
    const tag = opp.rival ? `<span class="rivalTag">⚔️ ${tr('TON RIVAL', 'YOUR RIVAL')}</span><div class="oppAv">${avatarSVG(car.rival.avatar)}</div>`
      : opp.yev ? `<span class="rivalTag yevTag">👨‍👦 ${tr('LE FILS DU COACH', 'THE COACH\'S SON')}</span><div class="oppAv">${avatarSVG(avatarFromName(YEV.nom))}</div>`
        : st ? `<span class="rivalTag starTag">⭐ ${tr('TOP 20 MONDIAL', 'WORLD TOP 20')}</span><div class="oppAv">${avatarSVG(avatarFromName(st.nom))}</div>` : '';
    const sur = opp.yev ? `<div class="oppSur">${guil(L(YEV.surnom))}</div><div class="oppTxt">${esc(L(YEV.phrase))}</div>`
      : st ? `<div class="oppSur">${guil(L(st.surnom))}</div><div class="oppTxt">${esc(L(st.phrase))}</div>` : '';
    head += `<div class="oppCard">${tag}<div class="d">${opp.rival && t.ronde === t.rondes - 1 ? tr('Dernière ronde : le duel tant attendu', 'Final round: the long-awaited duel') : tr('Prochain adversaire', 'Next opponent')}</div><div class="n">${drapeau(opp.pays)} ${esc(opp.nom)}</div>${sur}<div class="e">${opp.elo} Elo · ${eloHint(opp.elo)}</div>
      <button class="btn" id="btnPlayRound">${t.blitz ? '⚡' : '♟'} ${t.match ? tr('Jouer la partie', 'Play game') : tr('Jouer la ronde', 'Play round')} ${t.ronde + 1}</button></div>`;
  }
  const rows = standings(t).map((j, i) => `<tr class="${j.moi ? 'me' : ''}"><td>${i + 1}</td><td>${drapeau(j.pays)} ${esc(j.nom)}${j.rival ? ' ⚔️' : j.yev ? ' 👨‍👦' : starOf(j.nom) ? ' ⭐' : ''}</td><td>${j.elo}</td><td class="c">${fmtPts(j.pts)}</td></tr>`).join('');
  const res = t.resultats.map((r, i) => `<div class="resRow ${r.moments && r.moments.length ? 'rvOk' : ''}" data-rv="${i}"><span>R${i + 1}</span><span class="nm">${drapeau(r.pays)} ${esc(r.adv)}</span><span class="sc ${r.score === 1 ? 'w' : r.score === 0 ? 'l' : ''}">${r.score === 1 ? '1' : r.score === 0 ? '0' : '½'}</span><span class="dl">${r.delta >= 0 ? '+' : ''}${r.delta}</span>${r.moments && r.moments.length ? '<span class="rvIc">🔍</span>' : ''}</div>`).join('');
  $('#tourBody').innerHTML = head +
    `<h3 class="section-t">${tr('Classement', 'Standings')}</h3><table class="sum tourTable"><tr><th>#</th><th style="text-align:left">${tr('Joueur', 'Player')}</th><th>Elo</th><th>Pts</th></tr>${rows}</table>` +
    (res ? `<h3 class="section-t">${tr('Mes parties', 'My games')}</h3><div class="list">${res}</div>` : '') +
    (t.fini ? `<button class="btn" id="btnTourDone" style="margin-top:12px">${tr('Retour au tableau de bord', 'Back to the dashboard')}</button>` : '');
  const b = $('#btnPlayRound');
  if (b) b.addEventListener('click', () => startGame());
  $$('#tourBody .resRow.rvOk').forEach((row) => row.addEventListener('click', () => openReview(t.resultats[+row.dataset.rv].moments, 'tour')));
  const d = $('#btnTourDone');
  if (d) d.addEventListener('click', () => { car.tournoi = null; save(); openHub(); });
  ctx.show('careerTour');
  void m;
  if (t.press === 'pending' && !t.fini) {
    runPress(car, t).then(() => { t.press = 'done'; save(); playInbox(car); });
  } else playInbox(car);
}
function eloHint(e) {
  const d = e - monElo(car.tournoi);
  if (d > 150) return tr('favori', 'favourite');
  if (d > 50) return tr('un peu plus fort que toi', 'a bit stronger than you');
  if (d < -150) return tr('tu es favori', 'you are the favourite');
  if (d < -50) return tr('un peu moins fort que toi', 'a bit weaker than you');
  return tr('de ton niveau', 'your level');
}

function simulateOthers(t, oppIdx) {
  if (t.match) return;
  const autres = shuffle(t.joueurs.map((_, i) => i).filter((i) => !t.joueurs[i].moi && i !== oppIdx));
  for (let k = 0; k + 1 < autres.length; k += 2) {
    const a = t.joueurs[autres[k]];
    const b = t.joueurs[autres[k + 1]];
    const ea = 1 / (1 + 10 ** ((b.elo - a.elo) / 400));
    const r = Math.random();
    if (r < 0.3) { a.pts += 0.5; b.pts += 0.5; } else if (Math.random() < ea) a.pts += 1; else b.pts += 1;
  }
}

function endRound(score) {
  const t = car.tournoi;
  const oppIdx = t.ordre[t.ronde];
  const opp = t.joueurs[oppIdx];
  const m = me(t);
  const avant = monElo(t);
  const exp = 1 / (1 + 10 ** ((opp.elo - avant) / 400));
  // Bon résultat contre plus fort que soi : progression accélérée (jusqu'à 4 fois plus d'Elo).
  const bonus = score > exp ? Math.min(4, Math.max(1, 1 + (opp.elo - avant) / 250)) : 1;
  const delta = Math.round(t.K * bonus * (score - exp));
  if (isBlitz(t)) {
    car.blitz = Math.max(100, car.blitz + delta);
    car.blitzMax = Math.max(car.blitzMax, car.blitz);
  } else {
    car.elo = Math.max(100, car.elo + delta);
    car.eloMax = Math.max(car.eloMax, car.elo);
  }
  m.elo = monElo(t);
  if (opp.yev && car.yev) car.yev.duels.push(score);
  m.pts += score;
  opp.pts += 1 - score;
  car.bilan[score === 1 ? 'v' : score === 0 ? 'd' : 'n']++;
  simulateOthers(t, oppIdx);
  t.resultats.push({ adv: opp.nom, pays: opp.pays, score, delta, ouv: G ? G.ouv : '', moments: G ? G.log.filter((l) => l.fen) : [] });
  t.ronde++;
  if (t.ronde >= t.rondes) finishTournoi(t);
  save();
  return delta;
}

function finishTournoi(t) {
  t.fini = true;
  car.mois += 2;
  for (const p of car.mondial) { p.elo += rint(-6, 6); p.blitz = (p.blitz ?? p.elo) + rint(-8, 8); }
  car.mondial.sort((a, b) => b.elo - a.elo);
  if (car.yev) car.yev.elo = Math.min(2790, car.yev.elo + rint(0, 10));
  const m = me(t);
  const total = t.resultats.reduce((s, r) => s + r.delta, 0);
  let txt;
  const info = { rang: 1, champion: false, qualifCand: false, qualifMondial: false, newTitre: null, n1: false, dernier: false };
  if (t.match) {
    const gagne = m.pts > t.rondes / 2;
    if (gagne) {
      car.champion = true;
      info.champion = true;
      car.trophees.push({ id: 'mondial', nom: tNom(TOURNOIS.find((d) => d.id === 'mondial')), emoji: '🌟', rang: 1, date: dateTxt(), mois: car.mois });
      car.qualif.mondial = false;
      txt = tr(`🌟 <b>CHAMPION DU MONDE !</b> Tu bats ${esc(t.joueurs[1].nom)} ${fmtPts(m.pts)} à ${fmtPts(t.joueurs[1].pts)}.`, `🌟 <b>WORLD CHAMPION!</b> You beat ${esc(t.joueurs[1].nom)} ${fmtPts(m.pts)} to ${fmtPts(t.joueurs[1].pts)}.`);
    } else {
      car.qualif.mondial = false;
      txt = tr(`Le champion conserve son titre (${fmtPts(t.joueurs[1].pts)} à ${fmtPts(m.pts)}). Il faudra repasser par les Candidats.`, `The champion keeps the title (${fmtPts(t.joueurs[1].pts)} to ${fmtPts(m.pts)}). You will have to go through the Candidates again.`);
    }
  } else {
    const rang = standings(t).indexOf(m) + 1;
    info.rang = rang;
    info.dernier = rang === t.joueurs.length;
    const def = TOURNOIS.find((d) => d.id === t.id) || {};
    if (rang <= 3) car.trophees.push({ id: t.id, nom: nomT(t), emoji: rang === 1 ? '🏆' : rang === 2 ? '🥈' : '🥉', rang, date: dateTxt(), mois: car.mois });
    txt = rang === 1 ? tr('🏆 <b>Tu remportes le tournoi !</b>', '🏆 <b>You win the tournament!</b>') : rang <= 3 ? `${rang === 2 ? '🥈' : '🥉'} ${tr(`<b>${ord(rang)} place</b>, sur le podium !`, `<b>${ord(rang)} place</b>, on the podium!`)}` : tr(`${ord(rang)} place sur ${t.joueurs.length}.`, `${ord(rang)} place out of ${t.joueurs.length}.`);
    if (t.id === 'blitz-mondial' && rang === 1) { car.championBlitz = true; txt += tr('<br>⚡🌟 <b>CHAMPION DU MONDE DE BLITZ !</b>', '<br>⚡🌟 <b>WORLD BLITZ CHAMPION!</b>'); }
    if (def.qualif === 'candidats' && rang <= 3 && !car.qualif.candidats) { car.qualif.candidats = true; info.qualifCand = true; txt += tr('<br>🎟️ <b>Qualifié pour le tournoi des Candidats !</b>', '<br>🎟️ <b>Qualified for the Candidates Tournament!</b>'); }
    if (def.qualif === 'mondial') {
      car.qualif.candidats = false;
      if (rang === 1) { car.qualif.mondial = true; info.qualifMondial = true; txt += tr('<br>🎟️ <b>Tu affronteras le champion du monde !</b>', '<br>🎟️ <b>You will face the world champion!</b>'); } else txt += tr('<br>Seul le vainqueur des Candidats défie le champion du monde.', '<br>Only the winner of the Candidates challenges the world champion.');
    }
  }
  const blitz = isBlitz(t);
  txt += `<br>${blitz ? tr('Bilan Elo blitz :', 'Blitz Elo change:') : tr('Bilan Elo :', 'Elo change:')} <b>${total >= 0 ? '+' : ''}${total}</b> → ${monElo(t)} Elo`;
  // Place mondiale : avant → après, et les grands paliers (top 10 000, 1 000, 100, 10).
  const rangApres = rangGlobal(monElo(t), blitz);
  if (t.rangAvant && rangApres !== t.rangAvant) txt += `<br>🌍 ${blitz ? tr('Classement blitz', 'Blitz ranking') : tr('Classement mondial', 'World ranking')} : ${ordG(t.rangAvant)} → <b>${ordG(rangApres)}</b>`;
  for (const p of [10, 100, 1000, 10000]) {
    const k = (blitz ? 'b' : 'c') + p;
    if (rangApres <= p && !car.paliers[k]) {
      for (const q of [10, 100, 1000, 10000]) if (q >= p) car.paliers[(blitz ? 'b' : 'c') + q] = true;
      txt += `<br>🎉 ${blitz ? tr(`<b>Tu entres dans le top ${fmtN(p)} mondial du blitz !</b>`, `<b>You enter the world blitz top ${fmtN(p)}!</b>`) : tr(`<b>Tu entres dans le top ${fmtN(p)} mondial !</b>`, `<b>You enter the world top ${fmtN(p)}!</b>`)}`;
      break;
    }
  }
  const titre = titreOf(car.eloMax);
  if (!blitz && titre && t.titreAvant !== titre[1] && !car['titre_' + titre[1]]) { car['titre_' + titre[1]] = true; info.newTitre = titreNom(titre); txt += `<br>🎖️ ${tr('Nouveau titre :', 'New title:')} <b>${titreNom(titre)}</b>${tr(' !', '!')}`; }
  const rangM = rangMondial();
  if (!blitz && rangM === 1 && !car.n1) { car.n1 = true; info.n1 = true; txt += tr('<br>👑 <b>TU ES NUMÉRO 1 MONDIAL !</b>', '<br>👑 <b>YOU ARE WORLD NUMBER 1!</b>'); t.n1 = true; }
  if (blitz && rangMondial(true) === 1 && !car.n1Blitz) { car.n1Blitz = true; txt += tr('<br>⚡👑 <b>TU ES NUMÉRO 1 MONDIAL DU BLITZ !</b>', '<br>⚡👑 <b>YOU ARE WORLD BLITZ NUMBER 1!</b>'); t.n1 = true; }
  if (car.n1 && car.n1Blitz && !car.grandChelem) { car.grandChelem = true; txt += tr('<br>🏅 <b>GRAND CHELEM : numéro 1 en classique ET en blitz !</b>', '<br>🏅 <b>GRAND SLAM: number 1 in classical AND blitz!</b>'); }
  t.finTxt = txt;
  info.rivalJoue = !!t.rivalFinale;
  afterTournoi(car, t, info);
}

// ---------- Partie : moments clés ----------
async function startGame() {
  const t = car.tournoi;
  const opp = t.joueurs[t.ordre[t.ronde]];
  const niv = NIVEAUX[t.tier];
  const [ouv, seq] = pick(OUVERTURES);
  const chess = new Chess();
  for (const m of seq.split(' ')) chess.move(m);
  G = { chess, color: (t.ronde + (t.match ? 0 : rint(0, 1))) % 2 ? 'b' : 'w', opp, tier: t.tier, total: niv.moments, idx: 0, log: [], ouv, busy: true, blitz: isBlitz(t) };
  ctx.show('careerGame');
  setupBoard();
  $('#gTitle').textContent = `${G.blitz ? '⚡ ' : ''}${t.match ? tr('Partie', 'Game') : tr('Ronde', 'Round')} ${t.ronde + 1} · ${ouvNom(ouv)}`;
  $('#gOpp').innerHTML = stripHTML(opp.nom, opp.pays, opp.elo, G.color === 'w' ? 'b' : 'w');
  $('#gMe').innerHTML = stripHTML(`${car.prenom} ${car.nom}`.trim(), car.pays, monElo(t), G.color);
  $('#gChoices').innerHTML = '';
  $('#gActions').innerHTML = '';
  $('#gStep').textContent = tr('La partie commence…', 'The game begins…');
  $('#gOppSay').classList.remove('on');
  const tone = ctx.settings.tone;
  const st = starOf(opp.nom);
  const blitzTxt = G.blitz ? ' ' + tr('Blitz : 15 secondes pour chaque coup !', 'Blitz: 15 seconds for each move!') : '';
  G.t0 = Date.now();
  if (opp.rival) {
    G.rival = true;
    G.intro = true;
    $('#gTitle').textContent = `⚔️ ${tr('Duel contre ton rival', 'Duel with your rival')} · ${ouvNom(ouv)}`;
    const ra = rivalAvant();
    oppSay(ra.adv);
    coach('fier', ra.coach + ' ' + couleurTxt() + blitzTxt, 'nod');
  } else if (opp.yev) {
    // Le fils du coach : première rencontre, puis les suivantes.
    G.yev = true;
    G.intro = true;
    const Y = byLang(YEV_TXT, YEV_TXT_EN);
    const premiere = !car.yev.vu;
    car.yev.vu++;
    save();
    $('#gTitle').textContent = `👨‍👦 ${tr('Contre Yevgueni', 'Against Yevgueni')} · ${ouvNom(ouv)}`;
    oppSay(premiere ? Y.dit1 : pick(Y.dit));
    const c = premiere ? Y.coach1 : Y.coach;
    coach(tone === 'extreme' ? 'fier' : tone === 'gentil' ? 'content' : 'pensif', pick(c[tone] || c.moqueur) + ' ' + couleurTxt() + blitzTxt, 'nod');
  } else if (st) {
    // Une star du top 20 : sa phrase, et le coach qui la présente.
    G.intro = true;
    oppSay(L(st.dit));
    const C = byLang(COACH_STAR, COACH_STAR_EN);
    const v = { nom: st.nom, surnom: L(st.surnom), style: L(st.style) };
    coach('pensif', pick(C[tone] || C.moqueur).replace(/\{(\w+)\}/g, (_, k) => v[k]) + ' ' + couleurTxt() + blitzTxt, 'nod');
  } else coach('pensif', `${ouvNom(ouv)}. ${couleurTxt()} ${tr('La partie commence, tu joueras les coups importants.', 'The game begins, you will play the important moves.')}${blitzTxt}`);
  updateBoard();
  try {
    const eng = ctx.getEngine();
    await eng.ready;
    // Laisser le temps de lire la provocation du rival (ou la présentation de l'adversaire).
    const g = G;
    if (G.intro) await sleep(Math.max(0, 4500 - (Date.now() - G.t0)));
    if (partie(g)) return;
    planMoments();
    await playGap();
    if (partie(g)) return;
    await nextMoment();
  } catch (e) {
    ctx.toast(tr('Le moteur ne répond pas : ', 'The engine is not responding: ') + (e.message || e));
    openTour();
  }
}
const couleurTxt = () => (G.color === 'w' ? tr('Tu as les Blancs.', 'You have White.') : tr('Tu as les Noirs.', 'You have Black.'));

function stripHTML(nom, pays, elo, col) {
  return `<span class="dot" style="background:${col === 'w' ? '#F4F0E6' : '#2A241E'}"></span><span class="nm">${drapeau(pays)} ${esc(nom)}</span><span class="acc">${elo}</span>`;
}

function setupBoard() {
  if (!cg) {
    cg = Chessground($('#gBoard'), {
      movable: { free: false, color: undefined, showDests: true, events: { after: (a, b) => coupJoue(a, b) } },
      premovable: { enabled: false }, draggable: { enabled: true, showGhost: true }, coordinates: true, animation: { enabled: true, duration: 250 },
      drawable: { enabled: false, visible: true }, highlight: { lastMove: true, check: true },
    });
  }
}
function updateBoard(fen, lastMove, shapes = []) {
  const c = new Chess(fen || G.chess.fen());
  cg.set({
    fen: c.fen(), orientation: G.color === 'w' ? 'white' : 'black',
    lastMove: lastMove || G.last, turnColor: c.turn() === 'w' ? 'white' : 'black',
    check: c.inCheck() ? (c.turn() === 'w' ? 'white' : 'black') : false,
    movable: { color: undefined, dests: new Map() }, drawable: { autoShapes: shapes },
  });
}
function setEval(winPlayer) {
  const whiteWin = G.color === 'w' ? winPlayer : 100 - winPlayer;
  $('#gEvalBar').classList.toggle('flip', G.color === 'b');
  $('#gEvalFill').style.height = Math.max(3, Math.min(97, whiteWin)) + '%';
}
const over = () => G.chess.isGameOver();

async function enginePly(delay, depth, movetime, tol = 0) {
  const g = G;
  const s = await coupSolide(search, G.chess.fen(), tol, depth, movetime);
  if (partie(g)) return;
  playUci(s.uci);
  if (delay) { updateBoard(); await sleep(delay); }
}
function playUci(u) {
  if (!u || u === '(none)') return null;
  const m = G.chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  G.last = [m.from, m.to];
  return m;
}
const plyNo = () => G.chess.history().length;

// Demi-coup où tombe chaque moment clé : le premier en milieu de partie, le dernier vers la finale.
function planMoments() {
  const T = G.total;
  const first = rint(18, 24);
  const last = rint(48, 58);
  G.plan = Array.from({ length: T }, (_, k) => Math.round(first + (T === 1 ? 0 : (k * (last - first)) / (T - 1))));
}
const search = (fen, o) => ctx.getEngine().search(fen, o);
// Vrai si la partie g n'est plus à l'écran (quittée ou terminée).
const partie = (g) => G !== g || g.quitte;

const SUITE = {
  fr: ['La partie continue…', 'Les coups s\'enchaînent…', 'Je regarde la suite de la partie…', 'Ça manœuvre de chaque côté…'],
  en: ['The game goes on…', 'The moves keep coming…', 'Watching the rest of the game…', 'Both sides are manoeuvring…'],
};

// Joue la partie (visible, en accéléré) jusqu'au prochain moment clé.
// Les deux camps jouent des coups solides ; l'adversaire finit par jouer un coup plausible
// dont la réponse est difficile à trouver (voir moments.js).
async function playGap() {
  const g = G;
  const ply = Math.max((G.plan || [])[G.idx] || plyNo() + rint(6, 10), plyNo() + 3);
  $('#gStep').textContent = tr('La partie continue…', 'The game goes on…');
  $('#gChoices').innerHTML = '';
  if (G.idx > 0 || !G.intro) coach('pensif', pick(isEn() ? SUITE.en : SUITE.fr), 'tilt', true);
  const o = await avancer({
    chess: G.chess, color: G.color, elo: G.opp.elo, ply, search, stop: () => partie(g), abandon: G.idx >= Math.ceil(G.total / 2),
    jouer: async (u) => { if (partie(g)) return; playUci(u); updateBoard(); await sleep(170); },
  });
  if (partie(g) || !o) return;
  if (o.mate) G.mateNext = true;
  if (o.decide) G.decide = true;
}

function coach(expr, text, anim = 'nod', instant = false) {
  ctx.setCoach($('#gCoach'), expr, anim);
  ctx.say($('#gBubble'), text, instant);
}

const INVITES = {
  moqueur: {
    normal: [
      'À toi ! Quel coup joues-tu ?', 'Moment important. Prends ton temps.', 'Regarde bien toute la position avant de jouer.', 'Il y a un coup bien meilleur que les autres. Je ne dirai pas lequel.',
      'Attention, il y a un piège là-dedans. Je dis ça, je dis rien.', 'Réfléchis. Je sais, c\'est fatigant.', 'Allez, surprends-moi. En bien, si possible.',
      'Je retiens mon souffle. À mon âge, ce n\'est pas prudent.', 'Méfie-toi du premier coup qui te vient. Surtout venant de toi.', 'Son dernier coup a l\'air normal. L\'air, seulement…',
    ],
    dernier: ['Dernier moment clé. Tout se joue maintenant !', 'C\'est le moment décisif. Pas de gaffe, je t\'en supplie.', 'Dernière décision. Ne gâche pas tout, hein.'],
  },
  gentil: {
    normal: [
      'À toi ! Prends ton temps, tu vas trouver.', 'Regarde bien tout l\'échiquier, je crois en toi.', 'Respire, observe, puis joue. Tu en es capable !',
      'Un beau coup se cache peut-être ici. À toi de le trouver !', 'Fais confiance à ton intuition.', 'Pas de stress, on avance ensemble.',
    ],
    dernier: ['Dernier moment clé ! Tu as très bien joué jusqu\'ici.', 'C\'est le moment décisif. Je suis sûr que tu vas trouver !'],
  },
  serieux: {
    normal: ['À toi de jouer.', 'Analyse la position.', 'Un seul coup est vraiment bon ici.', 'Vérifie les menaces adverses avant de jouer.', 'Cherche le coup le plus précis.'],
    dernier: ['Dernier moment clé.', 'Position décisive.'],
  },
  extreme: {
    normal: [
      'Vas-y, joue le mauvais coup. Je sais que tu en meurs d\'envie.', 'Il y a un bon coup. Un seul. Statistiquement, tu vas rater.', 'Je ferme les yeux. Préviens-moi quand c\'est fini.',
      'Allez, montre-moi comment tu vas tout gâcher cette fois.', 'Prends ton temps. Ça ne t\'aidera pas, mais prends ton temps.', 'Cette fois, personne ne te souffle les coups. Ça va être beau.',
    ],
    dernier: ['Dernier moment clé. Tu vas réussir à tout rater ? J\'ai parié que oui.', 'Moment décisif. Je prépare déjà mes reproches.'],
  },
};
const INVITES_EN = {
  moqueur: {
    normal: [
      'Your turn! What do you play?', 'Important moment. Take your time.', 'Look at the whole position before you play.', 'One move is much better than the others. I will not say which.',
      'Careful, there is a trap in there. Just saying.', 'Think. I know, it is tiring.', 'Come on, surprise me. Pleasantly, if possible.',
      'I am holding my breath. At my age, that is not wise.', 'Beware of the first move that comes to mind. Especially to yours.', 'That last move looks normal. Looks, that is…',
    ],
    dernier: ['Last key moment. Everything is decided now!', 'This is the decisive moment. No blunder, I beg you.', 'Final decision. Don\'t ruin everything, eh.'],
  },
  gentil: {
    normal: [
      'Your turn! Take your time, you will find it.', 'Look at the whole board, I believe in you.', 'Breathe, look, then play. You can do it!',
      'A beautiful move may be hiding here. Go and find it!', 'Trust your intuition.', 'No stress, we are in this together.',
    ],
    dernier: ['Last key moment! You have played very well so far.', 'This is the decisive moment. I am sure you will find it!'],
  },
  serieux: {
    normal: ['Your move.', 'Analyse the position.', 'Only one move is really good here.', 'Check your opponent\'s threats before you play.', 'Look for the most accurate move.'],
    dernier: ['Last key moment.', 'Decisive position.'],
  },
  extreme: {
    normal: [
      'Go on, play the wrong move. I know you are dying to.', 'There is a good move. Just one. Statistically, you will miss it.', 'I am closing my eyes. Tell me when it is over.',
      'Come on, show me how you will ruin it this time.', 'Take your time. It won\'t help, but take your time.', 'Nobody is whispering the moves this time. This will be good.',
    ],
    dernier: ['Last key moment. Will you manage to blow it all? I bet you will.', 'Decisive moment. I am already preparing my reproaches.'],
  },
};

const MAT_INVITE = {
  fr: ['Il y a un mat. Je le sens. Trouve-le !', 'Finis le travail : son roi est à toi.', 'Plus qu\'un pas… Où est le coup qui tue ?'],
  en: ['There is a mate. I can smell it. Find it!', 'Finish the job: his king is yours.', 'One more step… Where is the killer move?'],
};

async function nextMoment() {
  if (over() || G.decide) return finishGame();
  $('#gStep').innerHTML = stepTxt();
  $('#gChoices').innerHTML = `<div class="muted gLibre">${G.color === 'w' ? tr('Tu as les Blancs : joue le coup que tu veux.', 'You are White: play any move you like.') : tr('Tu as les Noirs : joue le coup que tu veux.', 'You are Black: play any move you like.')}</div>`;
  $('#gActions').innerHTML = '';
  $('#gOppSay').classList.remove('on');
  const IV = byLang(INVITES, INVITES_EN);
  const P = IV[ctx.settings.tone] || IV.moqueur;
  // Aux petits niveaux, le coach prévient qu'il y a un mat.
  if (G.mateNext && G.opp.elo < 1800) coach('fier', ctx.settings.tone === 'serieux' ? tr('Il y a un mat dans cette position. Cherche-le.', 'There is a mate in this position. Find it.') : pick(isEn() ? MAT_INVITE.en : MAT_INVITE.fr), 'tilt', true);
  else coach('pensif', pick(G.idx === G.total - 1 ? P.dernier : P.normal), 'tilt', true);
  G.mateNext = false;
  // Le moteur étudie la position pendant que le joueur réfléchit.
  G.fenM = G.chess.fen();
  G.pool = analyserPosition(search, G.fenM);
  G.pool.catch(() => {});
  G.busy = false;
  updateBoard();
  libre();
  boutonNulle();
  if (G.blitz) startClock(15);
}

// ---------- Pendule du blitz : 15 secondes par coup ----------
function stepTxt() {
  const base = `${tr('À toi de jouer', 'Your move')} · ${tr('coup', 'move')} ${G.idx + 1} / ${G.total}`;
  if (!G.clock) return base;
  const r = Math.max(0, Math.ceil(G.clock.reste / 1000));
  return `<span class="clk ${r <= 5 ? 'urg' : ''}">⏱ ${r} s</span> · ${base}`;
}
function startClock(sec) {
  stopClock();
  G.clock = { reste: sec * 1000, t: Date.now(), on: true };
  const g = G;
  $('#gStep').innerHTML = stepTxt();
  G.clock.id = setInterval(() => {
    if (partie(g) || !g.clock) return clearInterval(g.clock && g.clock.id);
    if (!g.clock.on) return;
    const now = Date.now();
    g.clock.reste -= now - g.clock.t;
    g.clock.t = now;
    $('#gStep').innerHTML = stepTxt();
    if (g.clock.reste <= 0) { stopClock(); tempsEcoule(g); }
  }, 200);
}
function pauseClock(on) { if (G && G.clock) { G.clock.on = on; G.clock.t = Date.now(); } }
function stopClock() { if (G && G.clock) { clearInterval(G.clock.id); G.clock = null; } }
// Le drapeau tombe : la partie est perdue au temps.
async function tempsEcoule(g) {
  if (partie(g) || G.fini) return;
  G.busy = true;
  G.temps = true;
  annulerPromo();
  cg.set({ movable: { color: undefined, dests: new Map() } });
  $('#gActions').innerHTML = '';
  $('#gStep').innerHTML = `<span class="clk urg">⏱ 0 s</span> · ${tr('Temps écoulé !', 'Time is up!')}`;
  updateBoard();
  await conclure(0, 0, false, false);
}

// ---------- Proposer la nulle ----------
function boutonNulle() {
  if (G.offre) return;
  $('#gActions').innerHTML = `<div class="btnRow"><button class="btn dark small" id="gOffre">🤝 ${tr('Proposer la nulle', 'Offer a draw')}</button></div>`;
  $('#gOffre').addEventListener('click', proposerNulle);
}
async function proposerNulle() {
  if (!G || G.busy || G.offre) return;
  const g = G;
  G.offre = true;
  G.busy = true;
  pauseClock(false);
  cg.set({ movable: { color: undefined, dests: new Map() } });
  const tone = ctx.settings.tone;
  const A = byLang(DRAW_ADV, DRAW_ADV_EN);
  const C = byLang(DRAW_COACH, DRAW_COACH_EN);
  $('#gActions').innerHTML = `<div class="muted" style="padding:8px;text-align:center">${tr('Ton adversaire réfléchit à ta proposition…', 'Your opponent is thinking about your offer…')}</div>`;
  let winP = 50;
  try { winP = (await G.pool)[0].win; } catch {}
  if (partie(g)) return;
  // Ses chances à lui : un joueur mieux placé, ou plus fort que toi dans une position égale, refuse.
  const ecartElo = G.opp.elo - monElo(car.tournoi);
  const accepte = winP >= 58 || (winP >= 42 && ecartElo <= 100);
  await sleep(1200);
  if (partie(g)) return;
  if (accepte) {
    oppSay(pick(winP >= 58 ? A.ouf : A.ok));
    G.accepte = true;
    await sleep(1400);
    if (partie(g)) return;
    return conclure(0.5, winP, false, false);
  }
  oppSay(pick(winP < 42 ? A.mieux : A.non));
  coach(tone === 'extreme' ? 'doute' : tone === 'gentil' ? 'content' : 'pensif', pick(C[tone] || C.moqueur), 'nod', true);
  $('#gActions').innerHTML = '';
  G.busy = false;
  libre();
  pauseClock(true);
}
// Rend l'échiquier jouable : tous les coups légaux sont permis.
function libre() {
  const dests = new Map();
  for (const m of G.chess.moves({ verbose: true })) {
    if (!dests.has(m.from)) dests.set(m.from, []);
    if (!dests.get(m.from).includes(m.to)) dests.get(m.from).push(m.to);
  }
  cg.set({ movable: { color: G.color === 'w' ? 'white' : 'black', dests } });
}
async function coupJoue(from, to) {
  const g = G;
  if (!G || G.busy) return;
  let promotion;
  const p = G.chess.get(from);
  if (p && p.type === 'p' && (to[1] === '8' || to[1] === '1')) {
    G.busy = true;
    promotion = await askPromotion(p.color);
    if (partie(g) || G.temps || G.fini) return;
    G.busy = false;
    if (!promotion) { updateBoard(); libre(); return; }
  }
  preview(from + to + (promotion || ''));
}

function classe(p, mv, after, gap = 0, prev = null) {
  if (after.isCheckmate()) return 'mat';
  if (p.best && isSacrifice(mv)) return VAL[mv.promotion || mv.piece] >= 5 ? 'exceptionnel' : 'brillant';
  // Sous-promotion gagnante (cavalier, fou, tour) : spectaculaire.
  if (p.best && mv.promotion && mv.promotion !== 'q') return 'brillant';
  if (p.best && gap >= 15 && !isObvious(mv, prev)) return 'genial';
  if (p.best) return 'meilleur';
  // En blitz, on a moins de temps pour réfléchir : les coups moyens sont jugés moins sévèrement.
  const l = G && G.blitz ? p.loss / 1.5 : p.loss;
  if (l < 2) return 'excellent';
  if (l < 5) return 'bon';
  if (l < 10) return 'imprecision';
  if (l < 20) return 'erreur';
  if (l < 45) return 'gaffe';
  return 'catastrophe';
}

function preview(uci) {
  if (G.busy) return;
  const c = new Chess(G.chess.fen());
  const mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  G.sel = uci;
  ctx.sfx.click();
  updateBoard(c.fen(), [mv.from, mv.to], [{ orig: mv.from, dest: mv.to, brush: 'blue' }]);
  $('#gActions').innerHTML = `<div class="confirm"><span>${tr('Jouer', 'Play')} <b>${esc(frSan(mv.san))}</b>${tr(' ?', '?')}</span><button class="btn" id="gOk">✓ ${tr('Valider', 'Confirm')}</button><button class="btn dark" id="gNo">✕</button></div>`;
  $('#gOk').addEventListener('click', validate);
  $('#gNo').addEventListener('click', () => {
    if (G.busy) return;
    G.sel = null;
    $('#gActions').innerHTML = '';
    updateBoard();
    libre();
    boutonNulle();
  });
}

// Juge le coup choisi par rapport à l'analyse de la position.
async function jugerCoup(fen, uci) {
  const pool = (await G.pool).map((p) => ({ ...p }));
  let p = pool.find((q) => q.uci === uci);
  if (!p) { p = await evaluerCoup(search, fen, uci); pool.push(p); }
  const bestWin = pool[0].win;
  pool.forEach((q, i) => { q.best = i === 0; q.loss = i === 0 ? 0 : Math.max(0, bestWin - q.win); });
  const gap = pool.length > 1 ? Math.min(...pool.slice(1).map((q) => q.loss)) : 0;
  const prev = G.chess.history({ verbose: true }).slice(-1)[0] || null;
  for (const q of pool) {
    const c = new Chess(fen);
    const mv = c.move({ from: q.uci.slice(0, 2), to: q.uci.slice(2, 4), promotion: q.uci[4] });
    q.san = mv.san;
    q.cls = classe(q, mv, c, gap, prev);
    // Une gaffe doit perdre du matériel ou laisser un mat ; sinon c'est au plus une erreur.
    if ((q.cls === 'gaffe' || q.cls === 'catastrophe') && !(q.mate < 0) && materielPerdu(fen, q.pv || [q.uci]) < 2) q.cls = 'erreur';
  }
  // Pour la revue : les 3 meilleurs coups, et celui du joueur.
  return { p, best: pool[0], cands: pool.filter((q, i) => i < 3 || q === p) };
}

async function validate() {
  if (G.busy || !G.sel) return;
  G.busy = true;
  stopClock();
  const g = G;
  const uci = G.sel;
  $('#gActions').innerHTML = `<div class="muted" style="padding:8px;text-align:center">${tr('Le maître juge ton coup…', 'The master is judging your move…')}</div>`;
  const fenAvant = G.chess.fen();
  let J;
  try { J = await jugerCoup(fenAvant, uci); } catch {
    if (partie(g)) return;
    ctx.toast(tr('Le moteur ne répond pas.', 'The engine is not responding.'));
    G.pool = analyserPosition(search, fenAvant);
    G.pool.catch(() => {});
    G.busy = false;
    return preview(uci);
  }
  if (partie(g)) return;
  const { p, best, cands } = J;
  const m = G.chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  G.last = [m.from, m.to];
  G.sel = null;
  G.log.push({
    cls: p.cls, san: p.san, loss: p.loss, fen: fenAvant, color: G.color, chosen: p.uci,
    cands: cands.map((q) => ({ uci: q.uci, san: q.san, win: Math.round(q.win * 10) / 10, loss: Math.round(q.loss * 10) / 10, cls: q.cls, best: q.best, pv: q.pv || [q.uci], mate: q.mate })),
  });
  const tone = ctx.settings.tone;
  const c = { cls: p.cls, best: frSan(best.san), flags: {}, loss: p.loss };
  const K = classInfo(p.cls, tone);
  updateBoard(undefined, G.last, [{ orig: m.to, customSvg: { html: ctx.badgeSVG(p.cls) } }]);
  setEval(p.win);
  // Le coup joué et, s'il est différent, le meilleur coup.
  $('#gChoices').innerHTML = (p === best ? [p] : [p, best]).map((q) => {
    const Q = classInfo(q.cls, tone);
    return `<button class="cand ${q.best ? 'bestC' : ''}" disabled>${esc(frSan(q.san))} <span class="s" style="background:${Q.color}">${Q.sym}</span>${q === p ? `<em class="toi">${tr('toi', 'you')}</em>` : ''}</button>`;
  }).join('');
  const line = moveLine(c, true, tone, false).split('|').join(' ');
  ctx.setCoach($('#gCoach'), tone === 'serieux' ? 'sage' : moveExpr(c, true, tone), tone === 'serieux' ? '' : K.anim);
  ctx.say($('#gBubble'), `${K.sym} ${K.label} — ${line}`);
  ctx.effects(c, true, tone, $('#gBoard'));
  G.idx++;
  // Coup qui mène à un mat rapide : un coup de plus, tout de suite, pour porter le coup final.
  G.mateNext = !over() && p.mate > 0 && p.mate <= 3;
  if (G.mateNext) G.total = Math.max(G.total, G.idx + 1);
  const last = G.idx >= G.total || over();
  $('#gActions').innerHTML = `<button class="btn" id="gNext">${last ? tr('Voir le résultat ▶', 'See the result ▶') : tr('Continuer ▶', 'Continue ▶')}</button>`;
  $('#gNext').addEventListener('click', advance);
}

async function advance() {
  $('#gActions').innerHTML = '';
  $('#gChoices').innerHTML = '';
  const g = G;
  try {
    if (G.mateNext) {
      // Mat en vue : l'adversaire se défend au mieux, puis on enchaîne sans attendre.
      if (!over()) await enginePly(500, 12, 500);
      if (partie(g)) return;
      return over() ? finishGame() : nextMoment();
    }
    // L'adversaire répond sérieusement : une erreur se paie (en blitz, lui aussi manque de temps).
    if (!over()) await enginePly(420, 12, 600, tolerance(G.opp.elo) + (G.blitz ? 3 : 0));
    if (partie(g)) return;
    if (G.idx >= G.total || over()) return finishGame();
    await playGap();
    if (partie(g)) return;
    await nextMoment();
  } catch (e) {
    ctx.toast(tr('Le moteur ne répond pas.', 'The engine is not responding.'));
  }
}

async function finishGame() {
  G.busy = true;
  let winP;
  const c = G.chess;
  if (c.isCheckmate()) winP = c.turn() === G.color ? 0 : 100;
  else if (c.isDraw()) winP = 50;
  else {
    $('#gStep').textContent = tr('Fin de la partie', 'End of the game');
    coach('pensif', tr('Je calcule le résultat final…', 'Working out the final result…'), 'tilt', true);
    const g = G;
    const r = await search(c.fen(), { depth: 13, movetime: 1500, multipv: 1, skill: 20 });
    if (partie(g)) return;
    const l = r.lines[0];
    // Mat en vue : on joue la partie jusqu'à l'échec et mat (aux petits niveaux, on n'abandonne pas, on se fait mater).
    const matIn = l && l.mate != null ? Math.abs(l.mate) : 99;
    if (!G.playout && (matIn <= 3 || (matIn <= 8 && Math.min(G.opp.elo, car.elo) < 1800))) {
      G.playout = true;
      $('#gStep').textContent = tr('Vers l\'échec et mat…', 'Heading for checkmate…');
      for (let i = 0; i < 24 && G === g && !c.isGameOver(); i++) await enginePly(650, 14, 700);
      if (partie(g)) return;
      return finishGame();
    }
    const w = lineWin(l);
    winP = c.turn() === G.color ? w : 100 - w;
  }
  setEval(winP);
  const score = winP >= 62 ? 1 : winP <= 38 ? 0 : 0.5;
  // Nulle proposée par l'adversaire : on peut refuser une fois, la partie continue alors.
  // Un adversaire nettement plus fort ne propose pas la nulle : il veut gagner.
  if (score === 0.5 && !c.isGameOver() && !G.refus) {
    const g0 = G;
    const fort = G.opp.elo - monElo(car.tournoi) > 200;
    if (fort) {
      $('#gChoices').innerHTML = '';
      oppSay(pick(byLang(PAS_NULLE, PAS_NULLE_EN)));
      coach('doute', tr('La position est égale, mais il est mieux classé que toi : il veut gagner. Tiens bon !', 'The position is equal, but he is rated higher than you: he wants to win. Hold on!'), 'tilt', true);
    }
    const ok = fort ? false : await drawOffer(winP);
    if (partie(g0)) return;
    if (!ok) {
      G.refus = true;
      G.total += rint(1, 2);
      if (!fort) $('#gOppSay').classList.remove('on');
      await sleep(2200);
      if (partie(g0)) return;
      if (!fort) $('#gOppSay').classList.remove('on');
      await playGap();
      if (partie(g0)) return;
      return nextMoment();
    }
    G.accepte = true;
  }
  await conclure(score, winP, c.isCheckmate(), c.isDraw());
}

// Fin de la partie : Elo, scène de fin, bouton du résultat.
async function conclure(score, winP, mat, nulle) {
  stopClock();
  G.busy = true;
  setEval(winP);
  const before = monElo(car.tournoi);
  if (G.rival) G.rivalRes = rivalApres(car, score, car.tournoi);
  const delta = endRound(score);
  G.fini = true;
  G.showRes = () => { G.showRes = null; showResult(score, delta, before, winP); };
  await endScene(score, mat, nulle);
  if (G && G.showRes) $('#gActions').innerHTML = `<button class="btn" id="gRes">${tr('Voir le résultat ▶', 'See the result ▶')}</button>`, $('#gRes').addEventListener('click', () => G.showRes && G.showRes());
}

// Petite scène de fin : qui abandonne, qui propose la nulle, ou l'échec et mat.
const FIN = {
  advAbandon: [
    'J\'abandonne. Bien joué !',
    'C\'est fini pour moi… J\'abandonne. Bravo, belle partie.',
    'Je n\'ai plus rien à espérer. J\'abandonne, félicitations !',
    'Bon… J\'abandonne. Tu m\'as bien eu sur ce coup-là.',
  ],
  advMat: ['Mat… Bien joué, je n\'avais rien vu venir.', 'Échec et mat. Chapeau !'],
  advGagne: ['Merci pour la partie !', 'Bonne partie. Ce sera pour la prochaine fois !'],
  advNulle: ['Je te propose la nulle ?', 'On signe la nulle ? La position est équilibrée.', 'Nulle ? Je crois qu\'aucun de nous ne peut gagner ça.'],
  coachPerd: {
    moqueur: ['Ton adversaire a trop d\'avance. Abandonne, on rentre à la maison.', 'Inutile d\'insister : ton adversaire a trop d\'avance. Couche ton roi, dignement si possible.'],
    gentil: ['Ton adversaire a pris trop d\'avance… Abandonner, c\'est la décision la plus sage. On apprendra de cette partie !', 'La position est perdue, ce n\'est pas grave. Serre-lui la main, tu reviendras plus fort.'],
    serieux: ['Position perdue : ton adversaire a trop d\'avance. L\'abandon s\'impose.'],
    extreme: ['C\'est fini. Abandonne avant que je fasse une crise cardiaque.', 'Ton adversaire a trop d\'avance. Abandonne, et ne me regarde pas dans les yeux.'],
  },
  coachMat: {
    moqueur: ['Échec et mat… Ton roi a fini au tapis.'], gentil: ['Échec et mat… Ça arrive aux meilleurs. On repart !'],
    serieux: ['Échec et mat.'], extreme: ['MAT. Tu t\'es fait mater. Je n\'ai rien d\'autre à dire.'],
  },
  coachMatGagne: {
    moqueur: ['ÉCHEC ET MAT ! Son roi est au tapis. Évite quand même de danser sur l\'échiquier.', 'Mat ! Joli. Je ne pensais pas vivre assez vieux pour voir ça.'],
    gentil: ['Échec et mat ! Magnifique, je suis tellement fier de toi !', 'Quel mat ! Tu as conclu la partie comme un grand !'],
    serieux: ['Échec et mat. Conclusion propre.'],
    extreme: ['Mat. Bon. Même une pendule arrêtée donne l\'heure juste deux fois par jour.', 'Échec et mat. Ne prends pas la grosse tête, il jouait comme une chaussette.'],
  },
  coachGagne: {
    moqueur: ['Il jette l\'éponge ! Serre-lui la main, et évite de trop frimer.'], gentil: ['Bravo ! Quelle belle victoire, je suis fier de toi !'],
    serieux: ['Abandon de l\'adversaire. Victoire méritée.'], extreme: ['Il abandonne. Normal, il jouait encore plus mal que toi.'],
  },
  coachNulle: {
    moqueur: ['Nulle. Partager le point vaut mieux que tout perdre.'], gentil: ['Une nulle, c\'est un bon résultat ! Tu l\'as bien méritée.'],
    serieux: ['Position équilibrée. La nulle est logique.'], extreme: ['Nulle. Franchement, tu ne la méritais même pas.'],
  },
  nulleFin: ['Nulle. Bonne partie !'], nulleOk: ['Merci, bonne partie !', 'Bonne partie, à la prochaine !'], nulleAuto: ['La position ne donne rien de plus… Nulle. Bonne partie !'],
};
const FIN_EN = {
  advAbandon: [
    'I resign. Well played!',
    'It is over for me… I resign. Bravo, great game.',
    'Nothing left to hope for. I resign, congratulations!',
    'Well… I resign. You got me there.',
  ],
  advMat: ['Mate… Well played, I didn\'t see it coming.', 'Checkmate. Hats off!'],
  advGagne: ['Thanks for the game!', 'Good game. Better luck next time!'],
  advNulle: ['Shall we call it a draw?', 'Draw? The position is balanced.', 'Draw? I don\'t think either of us can win this.'],
  coachPerd: {
    moqueur: ['Your opponent is too far ahead. Resign, let\'s go home.', 'No point insisting: your opponent is too far ahead. Tip over your king, with dignity if possible.'],
    gentil: ['Your opponent has pulled too far ahead… Resigning is the wise choice. We will learn from this game!', 'The position is lost, it doesn\'t matter. Shake hands, you will come back stronger.'],
    serieux: ['Lost position: your opponent is too far ahead. Resignation is the right call.'],
    extreme: ['It is over. Resign before I have a heart attack.', 'Your opponent is too far ahead. Resign, and don\'t look me in the eye.'],
  },
  coachMat: {
    moqueur: ['Checkmate… Your king hit the canvas.'], gentil: ['Checkmate… It happens to the best. Let\'s go again!'],
    serieux: ['Checkmate.'], extreme: ['MATE. You got mated. I have nothing else to say.'],
  },
  coachMatGagne: {
    moqueur: ['CHECKMATE! His king is on the canvas. Try not to dance on the board.', 'Mate! Nice. I didn\'t think I would live long enough to see that.'],
    gentil: ['Checkmate! Magnificent, I am so proud of you!', 'What a mate! You finished the game like a champion!'],
    serieux: ['Checkmate. Clean finish.'],
    extreme: ['Mate. Fine. Even a stopped clock is right twice a day.', 'Checkmate. Don\'t get a big head, he played like an old sock.'],
  },
  coachGagne: {
    moqueur: ['He throws in the towel! Shake his hand, and try not to show off too much.'], gentil: ['Bravo! What a lovely win, I am proud of you!'],
    serieux: ['Opponent resigned. Deserved win.'], extreme: ['He resigns. Of course, he played even worse than you.'],
  },
  coachNulle: {
    moqueur: ['A draw. Sharing the point beats losing it all.'], gentil: ['A draw is a good result! You earned it.'],
    serieux: ['Balanced position. The draw is logical.'], extreme: ['A draw. Frankly, you didn\'t even deserve it.'],
  },
  nulleFin: ['Draw. Good game!'], nulleOk: ['Thanks, good game!', 'Good game, see you next time!'], nulleAuto: ['Nothing more to get from this position… Draw. Good game!'],
};
const fin = () => byLang(FIN, FIN_EN);
function oppSay(txt) { const el = $('#gOppSay'); el.textContent = tr('« ' + txt + ' »', '“' + txt + '”'); el.classList.add('on'); }
const PAS_NULLE = ['La nulle ? Pas question. Je joue pour gagner.', 'C\'est égal… mais pas pour longtemps.', 'On continue. Je vais te montrer la différence entre nous.'];
const PAS_NULLE_EN = ['A draw? No way. I play to win.', 'It is equal… but not for long.', 'Let\'s play on. I will show you the difference between us.'];
const OFFRE = {
  moqueur: ['Il te propose la nulle. Position équilibrée : à toi de voir si tu te sens plus fort que lui…'],
  gentil: ['Il te propose la nulle. La position est équilibrée : accepter, c\'est un bon résultat, refuser, c\'est tenter ta chance. Les deux se défendent !'],
  serieux: ['Proposition de nulle. Position équilibrée : refuser n\'a de sens que si tu crois pouvoir faire mieux.'],
  extreme: ['Nulle proposée. Vu ton jeu, je serais toi, je signerais tout de suite. Mais bon, fais comme tu veux.'],
};
const REFUS = {
  moqueur: ['Ambitieux… Espérons que ce ne soit pas de l\'orgueil.', 'Tu refuses ? On va voir si tu as raison.'],
  gentil: ['Tu as confiance, j\'aime ça ! Allez, on continue !'],
  serieux: ['Refus noté. La partie continue : reste concentré.'],
  extreme: ['Tu refuses la nulle ? Avec ton niveau ? Courageux. Ou idiot.'],
};
const ADV_REFUS = ['Très bien, on continue.', 'Comme tu veux. On joue !', 'D\'accord… Tu vas le regretter !'];
const OFFRE_EN = {
  moqueur: ['He offers a draw. Balanced position: up to you whether you feel stronger than him…'],
  gentil: ['He offers a draw. The position is balanced: accepting is a good result, refusing is trying your luck. Both are fine choices!'],
  serieux: ['Draw offer. Balanced position: refusing only makes sense if you think you can do better.'],
  extreme: ['Draw offered. Given how you play, I would sign right now. But do as you like.'],
};
const REFUS_EN = {
  moqueur: ['Ambitious… Let\'s hope it is not pride.', 'You refuse? We\'ll see if you are right.'],
  gentil: ['You are confident, I like that! Come on, let\'s continue!'],
  serieux: ['Refusal noted. The game goes on: stay focused.'],
  extreme: ['You refuse the draw? At your level? Brave. Or stupid.'],
};
const ADV_REFUS_EN = ['Very well, let\'s continue.', 'As you wish. Let\'s play!', 'Fine… You will regret it!'];
function drawOffer(winP) {
  return new Promise((res) => {
    const tone = ctx.settings.tone;
    const OF = byLang(OFFRE, OFFRE_EN);
    const RF = byLang(REFUS, REFUS_EN);
    $('#gStep').textContent = tr('Proposition de nulle', 'Draw offer');
    $('#gChoices').innerHTML = '';
    oppSay(pick(fin().advNulle));
    coach('pensif', pick(OF[tone] || OF.moqueur) + tr(` (tes chances : ${Math.round(winP)} %)`, ` (your chances: ${Math.round(winP)}%)`), 'tilt');
    $('#gActions').innerHTML = `<div class="btnRow"><button class="btn" id="gDrawOk">🤝 ${tr('Accepter', 'Accept')}</button><button class="btn dark" id="gDrawNo">⚔️ ${tr('Refuser', 'Decline')}</button></div>`;
    $('#gDrawOk').addEventListener('click', () => { $('#gActions').innerHTML = ''; res(true); });
    $('#gDrawNo').addEventListener('click', () => {
      $('#gActions').innerHTML = '';
      oppSay(pick(byLang(ADV_REFUS, ADV_REFUS_EN)));
      coach(tone === 'extreme' ? 'doute' : tone === 'gentil' ? 'content' : 'pensif', pick(RF[tone] || RF.moqueur), 'nod');
      res(false);
    });
  });
}
async function endScene(score, mat, nulle) {
  const tone = ctx.settings.tone;
  const tl = (o) => pick(o[tone] || o.moqueur);
  const FIN = fin();
  $('#gStep').textContent = tr('Fin de la partie', 'End of the game');
  $('#gChoices').innerHTML = '';
  $('#gActions').innerHTML = '';
  const flag = (sel) => { $(sel).insertAdjacentHTML('beforeend', '<span class="flag">🏳️</span>'); };
  // Blitz : le drapeau est tombé.
  if (G.temps) {
    const T = byLang(TEMPS, TEMPS_EN);
    $('#gStep').textContent = tr('Perdu au temps', 'Lost on time');
    oppSay(pick(T.adv));
    coach(tone === 'gentil' ? 'bienveillant' : tone === 'extreme' ? 'furieux' : 'choque', tl(T.coach), 'shake');
    if (G.rivalRes) { await sleep(2200); if (!G) return; oppSay(G.rivalRes.adv); }
    if (G.yev) { await sleep(2400); if (!G) return; coach(tone === 'gentil' ? 'bienveillant' : 'fier', tl(byLang(YEV_TXT, YEV_TXT_EN).perd), 'nod'); }
    await sleep(1400);
    return;
  }
  if (G.rivalRes) {
    const rr = G.rivalRes;
    if (score === 1) { if (!mat) flag('#gOpp'); oppSay(rr.adv); coach('pensif', '…', 'tilt', true); await sleep(2200); if (!G) return; coach(tone === 'extreme' ? 'blase' : 'extase', rr.coach, 'jump'); }
    else if (score === 0) { coach(tone === 'gentil' ? 'bienveillant' : tone === 'extreme' ? 'furieux' : 'triste', tl(mat ? FIN.coachMat : FIN.coachPerd), 'nod'); await sleep(2000); if (!G) return; if (!mat) flag('#gMe'); oppSay(rr.adv); }
    else { oppSay(rr.adv); coach('sage', tl(FIN.coachNulle), 'nod'); }
    await sleep(800);
    return;
  }
  if (score === 0) {
    if (mat) coach(tone === 'gentil' ? 'bienveillant' : tone === 'extreme' ? 'furieux' : 'choque', tl(FIN.coachMat), 'shake');
    else coach(tone === 'gentil' ? 'bienveillant' : tone === 'extreme' ? 'furieux' : 'triste', tl(FIN.coachPerd), 'nod');
    await sleep(2200);
    if (!G) return;
    if (!mat) flag('#gMe');
    oppSay(pick(FIN.advGagne));
  } else if (score === 1) {
    if (!mat) flag('#gOpp');
    oppSay(pick(mat ? FIN.advMat : FIN.advAbandon));
    coach('pensif', '…', 'tilt', true);
    await sleep(1600);
    if (!G) return;
    coach(tone === 'extreme' ? 'blase' : tone === 'serieux' ? 'sage' : 'extase', tl(mat ? FIN.coachMatGagne : FIN.coachGagne), 'jump');
  } else {
    oppSay(pick(nulle ? FIN.nulleFin : G.accepte ? FIN.nulleOk : FIN.nulleAuto));
    coach('pensif', '…', 'tilt', true);
    await sleep(1600);
    if (!G) return;
    coach('sage', tl(FIN.coachNulle), 'nod');
  }
  // Contre son fils, le coach a forcément son mot à dire.
  if (G.yev) {
    await sleep(2000);
    if (!G) return;
    const Y = byLang(YEV_TXT, YEV_TXT_EN);
    const k = score === 1 ? 'gagne' : score === 0 ? 'perd' : 'nulle';
    coach(score === 1 ? (tone === 'extreme' ? 'furieux' : 'content') : score === 0 ? (tone === 'gentil' ? 'bienveillant' : 'fier') : 'sage', tl(Y[k]), 'nod');
  }
  await sleep(600);
}

function showResult(score, delta, before, winP) {
  const key = score === 1 ? 'victoire' : score === 0 ? 'defaite' : 'nulle';
  const tone = ctx.settings.tone;
  const expr = score === 1 ? (tone === 'extreme' ? 'blase' : 'extase') : score === 0 ? (tone === 'gentil' ? 'bienveillant' : tone === 'extreme' ? 'furieux' : 'pleure') : 'sage';
  $('#crTitle').textContent = score === 1 ? tr('Victoire !', 'Victory!') : score === 0 ? tr('Défaite', 'Defeat') : tr('Match nul', 'Draw');
  $('#crTitle').className = 'crTitle ' + key;
  ctx.setCoach($('#crCoach'), expr, score === 1 ? 'jump' : 'nod');
  const RS = resultats();
  $('#crText').textContent = pick(RS[key][tone] || RS[key].moqueur);
  const counts = G.log.map((l) => { const K = classInfo(l.cls, tone); return `<span class="s" style="background:${K.color}" title="${esc(K.label)}">${K.sym}</span>`; }).join('');
  $('#crElo').innerHTML = `<div>${before} → <b>${monElo(car.tournoi)}</b> ${G.blitz ? tr('Elo blitz', 'blitz Elo') : 'Elo'} <span class="${delta >= 0 ? 'up' : 'down'}">(${delta >= 0 ? '+' : ''}${delta})</span></div><div class="crMoves">${tr('Tes coups :', 'Your moves:')} ${counts}</div><div class="muted" style="font-size:12.5px">${tr(`Chances de gain finales : ${Math.round(winP)} %`, `Final winning chances: ${Math.round(winP)}%`)}</div>`;
  $('#crReview').style.display = G.log.some((l) => l.fen) ? '' : 'none';
  $('#careerResult').classList.add('on');
  if (score === 1 && tone !== 'serieux') { ctx.confetti(); ctx.sfx.fanfare(); }
  const t = car.tournoi;
  if (t && t.n1) { setTimeout(() => { ctx.fireworks(12, true); ctx.sfx.fanfare(); }, 600); t.n1 = false; }
}
function closeResult() {
  $('#careerResult').classList.remove('on');
  G = null;
  openTour();
}

// ---------- Revue des moments clés ----------
let R = null;
let cgR = null;
function openReview(moments, from) {
  if (!moments || !moments.length) return;
  R = { moments, from, i: 0, sel: 0, anim: null };
  ctx.show('careerReview');
  if (!cgR) {
    cgR = Chessground($('#rvBoard'), {
      viewOnly: true, coordinates: true, animation: { enabled: true, duration: 250 },
      drawable: { enabled: false, visible: true }, highlight: { lastMove: true, check: true },
    });
  }
  rvGo(0);
}
function closeReview() {
  rvStop();
  const from = R && R.from;
  R = null;
  if (from === 'result' && G) { ctx.show('careerGame'); $('#careerResult').classList.add('on'); } else openTour();
}
function rvStop() { if (R) R.done = false; if (R && R.anim) { clearInterval(R.anim); R.anim = null; } $('#rvPlay').textContent = tr('▶ Voir la suite', '▶ Play the line'); }
function rvGo(i) {
  if (!R || i < 0 || i >= R.moments.length) return;
  rvStop();
  R.i = i;
  const mo = R.moments[i];
  R.sel = Math.max(0, mo.cands.findIndex((q) => q.uci === mo.chosen));
  $('#rvStep').textContent = `${tr('Coup', 'Move')} ${i + 1} / ${R.moments.length}`;
  $('#rvPrev').disabled = i === 0;
  $('#rvNext').disabled = i === R.moments.length - 1;
  rvRender();
}
function rvBoard(fen, last, shapes) {
  const c = new Chess(fen);
  cgR.set({
    fen: c.fen(), orientation: R.moments[R.i].color === 'w' ? 'white' : 'black', lastMove: last,
    check: c.inCheck() ? (c.turn() === 'w' ? 'white' : 'black') : false, drawable: { autoShapes: shapes },
  });
}
function rvRender() {
  const mo = R.moments[R.i];
  const tone = ctx.settings.tone;
  const cand = mo.cands[R.sel];
  const best = mo.cands.find((q) => q.best);
  $('#rvCands').innerHTML = mo.cands.map((q, k) => {
    const Q = classInfo(q.cls, tone);
    return `<button class="cand ${k === R.sel ? 'sel' : ''} ${q.best ? 'bestC' : ''}" data-k="${k}">${esc(frSan(q.san))} <span class="s" style="background:${Q.color}">${Q.sym}</span>${q.uci === mo.chosen ? `<em class="toi">${tr('toi', 'you')}</em>` : ''}</button>`;
  }).join('');
  $$('#rvCands .cand').forEach((b) => b.addEventListener('click', () => { rvStop(); R.sel = +b.dataset.k; rvRender(); }));
  const shapes = [];
  if (best && best !== cand) shapes.push({ orig: best.uci.slice(0, 2), dest: best.uci.slice(2, 4), brush: 'green' });
  shapes.push({ orig: cand.uci.slice(0, 2), dest: cand.uci.slice(2, 4), brush: cand.best ? 'green' : 'blue' });
  rvBoard(mo.fen, undefined, shapes);
  const K = classInfo(cand.cls, tone);
  $('#rvText').innerHTML = `<div class="rvHead"><span class="s" style="background:${K.color}">${K.sym}</span> ${esc(K.label)}${cand.uci === mo.chosen ? tr(' — ton choix', ' — your choice') : ''}</div>` + explain(mo, R.sel);
}
function rvPlay() {
  if (!R) return;
  if (R.anim) { rvStop(); rvRender(); return; }
  const mo = R.moments[R.i];
  const moves = playLine(mo.fen, mo.cands[R.sel].pv);
  if (!moves.length) return;
  let k = 0;
  $('#rvPlay').textContent = tr('■ Arrêter', '■ Stop');
  const step = () => {
    const m = moves[k];
    rvBoard(m.after, [m.from, m.to], []);
    k++;
    if (k >= moves.length) { clearInterval(R.anim); R.anim = null; $('#rvPlay').textContent = tr('↺ Revoir la position', '↺ Back to the position'); R.done = true; }
  };
  if (R.done) { R.done = false; rvRender(); $('#rvPlay').textContent = tr('▶ Voir la suite', '▶ Play the line'); return; }
  step();
  R.anim = setInterval(step, 900);
}

// ---------- Trophées, classement, abandon ----------
function openSheet(title, html) {
  $('#cSheetTitle').textContent = title;
  $('#cSheetBody').innerHTML = html;
  $('#careerSheet').classList.add('on');
}
function showTrophees() {
  const l = car.trophees.slice().reverse();
  openSheet(tr('Mes trophées', 'My trophies'), l.length
    ? l.map((t) => `<div class="resRow"><span style="font-size:20px">${t.emoji}</span><span class="nm">${esc(t.id ? nomT(t) : t.nom)}</span><span class="dl">${esc(t.mois != null ? dateTxt(t.mois) : t.date)}</span></div>`).join('')
    : `<p class="muted">${tr('Pas encore de trophée. Finis sur le podium d\'un tournoi pour en gagner un !', 'No trophies yet. Finish on the podium of a tournament to win one!')}</p>`);
}
function showClassement(blitz = car.vue === 'blitz') {
  const moiElo = blitz ? car.blitz : car.elo;
  const all = [...car.mondial.map((p) => ({ ...p, e: eloDe(p, blitz) })), { nom: `${car.prenom} ${car.nom}`.trim(), pays: car.pays, e: moiElo, moi: true }].sort((a, b) => b.e - a.e || (b.moi ? 1 : 0) - (a.moi ? 1 : 0));
  const top = all.slice(0, 20);
  const myRank = rangGlobal(moiElo, blitz);
  const rows = top.map((p, i) => {
    const st = starOf(p.nom);
    return `<tr class="${p.moi ? 'me' : ''}"><td>${i + 1}</td><td>${drapeau(p.pays)} ${esc(p.nom)}${st ? `<div class="rkSur">${guil(L(st.surnom))}</div>` : ''}</td><td>${p.e}</td></tr>`;
  }).join('');
  const mine = top.some((p) => p.moi) ? '' : `<tr><td colspan="3" style="text-align:center">…</td></tr><tr class="me"><td>${fmtN(myRank)}</td><td>${drapeau(car.pays)} ${esc(car.prenom)} ${esc(car.nom)}</td><td>${moiElo}</td></tr>`;
  const tabs = `<div class="hubTabs"><button class="chip ${blitz ? '' : 'on'}" id="rkClassique">♟ ${tr('Classique', 'Classical')}</button><button class="chip ${blitz ? 'on' : ''}" id="rkBlitz">⚡ Blitz</button></div>`;
  openSheet(blitz ? tr('Classement mondial du blitz', 'World blitz ranking') : tr('Classement mondial', 'World ranking'), `${tabs}<table class="sum tourTable"><tr><th>#</th><th style="text-align:left">${tr('Joueur', 'Player')}</th><th>Elo</th></tr>${rows}${mine}</table>`);
  $('#rkClassique').addEventListener('click', () => showClassement(false));
  $('#rkBlitz').addEventListener('click', () => showClassement(true));
}

export function careerBack() {
  if (annulerPromo()) return true;
  if (newsOpen()) { closeNews(); return true; }
  if (pressOpen()) return true;
  if ($('#careerSheet').classList.contains('on')) { $('#careerSheet').classList.remove('on'); return true; }
  if ($('#careerResult').classList.contains('on')) { closeResult(); return true; }
  if ($('#careerQuit').classList.contains('on')) { $('#careerQuit').classList.remove('on'); return true; }
  const cur = $('.screen.on')?.id;
  if (cur === 'careerReview') { closeReview(); return true; }
  if (cur === 'careerGame' && G && G.fini) { if (G.showRes) G.showRes(); else openTour(); return true; }
  if (cur === 'careerGame') { $('#careerQuit').classList.add('on'); return true; }
  if (cur === 'careerTour') { openHub(); return true; }
  if (cur === 'careerHub' || cur === 'careerNew') { ctx.show('home'); return true; }
  return false;
}

export function initCareer(c) {
  ctx = c;
  initStory({ ctx, nomT, save: () => save(), avatarSVG, drapeau, paysOf, dateTxt: () => dateTxt(), rangMondial: () => rangMondial(), genJoueur, pick, rint, esc, coachSVG });
  $('#btnCareer').addEventListener('click', () => { car = load(); car ? openHub() : openNew(); });
  $('#cnCreate').addEventListener('click', createCareer);
  $('#hubTrophees').addEventListener('click', showTrophees);
  $('#hubClassement').addEventListener('click', () => showClassement());
  $('#hubReset').addEventListener('click', () => openSheet(tr('Nouvelle carrière ?', 'New career?'), `<p>${tr('Ta carrière actuelle sera effacée définitivement.', 'Your current career will be permanently deleted.')}</p><button class="btn" id="cResetOk" style="background:#C8453A;color:#fff;box-shadow:0 4px 0 #8E2C2C">${tr('Effacer et recommencer', 'Delete and start over')}</button>`));
  document.addEventListener('click', (e) => {
    if (e.target.id === 'cResetOk') { localStorage.removeItem(KEY); car = null; $('#careerSheet').classList.remove('on'); openNew(); }
  });
  $('#cSheetClose').addEventListener('click', () => $('#careerSheet').classList.remove('on'));
  $('#crNext').addEventListener('click', closeResult);
  $('#crReview').addEventListener('click', () => { $('#careerResult').classList.remove('on'); openReview(G.log.filter((l) => l.fen), 'result'); });
  $('#rvPrev').addEventListener('click', () => rvGo(R.i - 1));
  $('#rvNext').addEventListener('click', () => rvGo(R.i + 1));
  $('#rvPlay').addEventListener('click', rvPlay);
  $('#cqStay').addEventListener('click', () => $('#careerQuit').classList.remove('on'));
  $('#cqQuit').addEventListener('click', () => {
    $('#careerQuit').classList.remove('on');
    if (G && G.fini) return G.showRes ? G.showRes() : openTour();
    if (!G || !car.tournoi) return openHub();
    const before = monElo(car.tournoi);
    G.busy = true;
    G.quitte = true;
    // Abandon contre le rival : le duel compte comme perdu (article et pique du rival).
    if (G.rival) G.rivalRes = rivalApres(car, 0, car.tournoi);
    const delta = endRound(0);
    G.log.length || G.log.push({ cls: 'gaffe', san: '', loss: 0 });
    showResult(0, delta, before, 0);
  });
  $$('[data-cback]').forEach((b) => b.addEventListener('click', careerBack));
}
