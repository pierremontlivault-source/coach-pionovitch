// Histoire du mode carrière : articles de journaux, conférences de presse, rival, stars.
// Les événements sont mis dans une « boîte de réception » sauvegardée (car.story.inbox),
// puis affichés un par un quand on revient sur l'écran du tournoi ou le tableau de bord.
import * as FR from './storyData.js';
import * as EN from './storyDataEn.js';
import { isEn, tr } from './i18n.js';

// Textes de l'histoire dans la langue actuelle.
const D = () => (isEn() ? EN : FR);
// Rang : nombre en français (les textes ajoutent « ᵉ »), ordinal en anglais (« 3rd »).
const rk = (n) => (isEn() ? n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th') : n);

let S; // dépendances fournies par career.js
const $ = (s) => document.querySelector(s);
const PRESSE_IDS = ['champ-national', 'continental', 'grand-prix', 'candidats', 'mondial'];

export function initStory(deps) { S = deps; }

export function avatarFromName(nom) {
  let h = 7;
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { peau: h % 5, cheveux: (h >>> 3) % 7, coupe: (h >>> 6) % 9, tenue: (h >>> 10) % 6, lunettes: (h >>> 13) % 4 === 0 };
}

export function ensureStory(car) {
  if (!car.story) car.story = { inbox: [], flags: {}, image: { humble: 0, confiant: 0, provoc: 0 }, nbT: 0 };
  if (!car.rival) {
    const reg = S.paysOf(car.pays)[3];
    let j;
    do j = S.genJoueur([car.elo + 60, car.elo + 120], reg, car.pays); while (j.nom === `${car.prenom} ${car.nom}`.trim());
    car.rival = { nom: j.nom, pays: j.pays, elo: j.elo, etat: 'actif', duels: [], avatar: avatarFromName(j.nom) };
  }
  // Le rival est du même pays que le joueur (il joue aussi le championnat national).
  car.rival.pays = car.pays;
}

const tone = () => S.ctx.settings.tone;
const tl = (o) => S.pick(o[tone()] || o.moqueur);

function surnom(car) {
  const im = car.story.image;
  const best = Object.entries(im).sort((a, b) => b[1] - a[1])[0];
  return D().SURNOMS[best && best[1] > 0 ? best[0] : 'neutre'];
}

function vars(car, extra = {}) {
  return {
    joueur: `${car.prenom} ${car.nom}`.trim(), prenom: car.prenom,
    rival: car.rival.nom, rivalPrenom: car.rival.nom.split(' ')[0], elo: car.elo, surnom: surnom(car), ...extra,
  };
}
// Articles français selon le nom du tournoi : « le Championnat », « la Coupe », « l'Open ».
function articles(t) {
  const nom = S.nomT(t);
  if (isEn()) {
    return { LeTournoi: 'The ' + nom, AuTournoi: 'At the ' + nom, tournoi: nom, leTournoi: 'the ' + nom, auTournoi: 'at the ' + nom, duTournoi: 'of the ' + nom };
  }
  const fem = /^Coupe/i.test(nom);
  const voy = /^[AEIOUYÉÈ]/i.test(nom);
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const le = (voy ? "l'" : fem ? 'la ' : 'le ') + nom;
  const au = (voy ? "à l'" : fem ? 'à la ' : 'au ') + nom;
  return {
    LeTournoi: cap(le), AuTournoi: cap(au),
    tournoi: nom,
    leTournoi: (voy ? "l'" : fem ? 'la ' : 'le ') + nom,
    auTournoi: (voy ? "à l'" : fem ? 'à la ' : 'au ') + nom,
    duTournoi: (voy ? "de l'" : fem ? 'de la ' : 'du ') + nom,
  };
}
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));

function news(car, key, extra, portraits = ['me']) {
  const a = S.pick(D().ARTICLES[key]);
  const v = vars(car, extra);
  car.story.inbox.push({
    type: 'news', journal: S.pick(D().JOURNAUX), date: S.dateTxt(),
    titre: fill(a.titre, v).toUpperCase(), sous: fill(a.sous, v), texte: fill(a.texte, v), portraits,
  });
}

function starsNews(car, niveau) {
  const v = vars(car);
  const stars = car.mondial.slice(0, 3);
  const { STARS, STARS_TITRE, JOURNAUX } = D();
  const lines = [...STARS[niveau]].sort(() => Math.random() - 0.5);
  car.story.inbox.push({
    type: 'news', journal: S.pick(JOURNAUX), date: S.dateTxt(),
    titre: fill(STARS_TITRE[niveau].titre, v).toUpperCase(), sous: fill(STARS_TITRE[niveau].sous, v), texte: '',
    quotes: stars.map((p, i) => ({ nom: p.nom, pays: p.pays, rang: i + 1, txt: fill(lines[i % lines.length], v) })),
    portraits: [],
  });
}

// ---------- Après un tournoi ----------
export function afterTournoi(car, t, info) {
  ensureStory(car);
  const st = car.story;
  const F = st.flags;
  st.nbT++;
  const before = st.inbox.length;
  const r = car.rival;
  if (r.etat === 'actif') r.elo = Math.max(r.elo + S.rint(0, 20), car.elo + S.rint(40, 110));
  else r.elo += S.rint(-10, 15);
  const v = { ...articles(t), rang: rk(info.rang) };

  if (info.champion) news(car, 'champion', v);
  else if (info.rang === 1 && !F.prodige) { F.prodige = true; news(car, 'prodige', v); }
  else if (info.rang === 1) news(car, 'victoire', v);
  else if (info.rang <= 3 && t.tier >= 2) news(car, 'podium', v);
  else if (info.dernier && st.nbT > 1 && Math.random() < 0.6) news(car, 'desastre', v);

  if (info.qualifMondial) news(car, 'mondial', v);
  else if (info.qualifCand) news(car, 'candidats', v);
  if (info.newTitre) news(car, 'titre', { ...v, titre: info.newTitre });

  const rangM = S.rangMondial();
  if (info.n1 && !F.n1) { F.n1 = true; news(car, 'n1', { rang: rk(1) }); }
  else if (rangM && rangM <= 10 && !F.top10) { F.top10 = true; news(car, 'top10', { rang: rk(rangM) }); }
  else if (rangM && !F.classe) { F.classe = true; news(car, 'classement', { rang: rk(rangM) }); }

  if ((info.n1 || info.champion) && !F.stars3) { F.stars3 = true; starsNews(car, 3); }
  else if (rangM && rangM <= 10 && !F.stars2) { F.stars2 = true; starsNews(car, 2); }
  else if (car.elo >= 2350 && !F.stars1) { F.stars1 = true; starsNews(car, 1); }

  if (r.etat === 'actif' && !info.rivalJoue) {
    if (st.nbT === 1) news(car, 'rivalIntro', v, ['rival']);
    else if (F.rivalProvoc) { F.rivalProvoc = false; news(car, 'rivalReponse', v, ['rival', 'me']); }
    else if (st.nbT % 2 === 1) news(car, info.rang <= 3 ? 'rivalClashVictoire' : 'rivalClashDefaite', v, ['rival']);
  }
  // Pas plus de 3 articles d'un coup.
  if (st.inbox.length - before > 3) st.inbox.splice(before + 3);
}

// ---------- Rival ----------
export function rivalJoue(car, def) {
  ensureStory(car);
  return car.rival.etat === 'actif' && car.story.nbT >= 2 && !def.match && car.rival.elo >= def.elo[0] - 250 && ['Majeur', 'Continental', 'Mondial'].includes(def.type);
}
export function rivalAvant() {
  return { adv: S.pick(D().RIVAL_PARTIE.avant), coach: tl(D().COACH_RIVAL.avant) };
}
export function rivalApres(car, score, t) {
  const r = car.rival;
  r.duels.push(score);
  r.elo = Math.max(r.elo, 0);
  const v = articles(t);
  const { RIVAL_PARTIE, COACH_RIVAL } = D();
  if (score === 1) {
    r.etat = 'battu';
    news(car, 'rivalVictoire', v, ['me', 'rival']);
    return { adv: S.pick(RIVAL_PARTIE.reconnait), coach: tl(COACH_RIVAL.victoire) };
  }
  news(car, score === 0 ? 'rivalDefaite' : 'rivalNulle', v, ['rival', 'me']);
  return { adv: S.pick(score === 0 ? RIVAL_PARTIE.gagne : RIVAL_PARTIE.nulle), coach: null };
}
export function rivalHubLine(car) {
  if (!car.rival || !car.story || car.story.nbT < 1) return null;
  const n = car.rival.nom;
  if (car.rival.etat === 'battu') return Math.random() < 0.3 ? tr(`Depuis que tu as battu ${n}, il te salue poliment. Ça fait plaisir.`, `Ever since you beat ${n}, you get a polite nod. Nice, isn't it?`) : null;
  if (Math.random() < 0.45) {
    return isEn()
      ? S.pick([`${n} keeps talking about you in the press. Silence that over the board.`, `Your rival, ${n}, is rated ${car.rival.elo}. You will meet in a major tournament.`, `I hear ${n} is still mocking you. I mock you too, but I am allowed to.`])
      : S.pick([`${n} continue de parler de toi dans la presse. Fais-le taire sur l'échiquier.`, `Ton rival, ${n}, a ${car.rival.elo} Elo. Tu le croiseras dans un tournoi majeur.`, `On m'a dit que ${n} se moque encore de toi. Moi aussi je me moque de toi, mais moi, j'ai le droit.`]);
  }
  return null;
}

// ---------- Affichage : journal ----------
let playing = false;
export async function playInbox(car) {
  if (playing || !car || !car.story || !car.story.inbox.length) return;
  playing = true;
  try {
    while (car.story.inbox.length) {
      const it = car.story.inbox[0];
      await showNews(car, it);
      car.story.inbox.shift();
      S.save();
    }
  } finally { playing = false; }
}

function portrait(car, who) {
  const av = who === 'rival' ? car.rival.avatar : car.avatar;
  const nom = who === 'rival' ? car.rival.nom : `${car.prenom} ${car.nom}`.trim();
  return `<figure class="pPhoto"><div class="pImg">${S.avatarSVG(av)}</div><figcaption>${S.esc(nom)}</figcaption></figure>`;
}

function showNews(car, it) {
  return new Promise((res) => {
    const ov = $('#newsOv');
    const quotes = (it.quotes || []).map((q) => `<div class="pQuote"><div class="pImg sm">${S.avatarSVG(avatarFromName(q.nom))}</div><div><b>${S.drapeau(q.pays)} ${S.esc(q.nom)}</b> <span>${tr(`n°${q.rang} mondial`, `world No. ${q.rang}`)}</span><p>${S.esc(q.txt)}</p></div></div>`).join('');
    $('#newsPaper').innerHTML = `
      <div class="pMast">${S.esc(it.journal)}</div>
      <div class="pDate"><span>${S.esc(it.date)}</span><span>${tr('Édition spéciale', 'Special edition')}</span><span>${tr('1,50 €', '£1.50')}</span></div>
      <h1 class="pTitre">${S.esc(it.titre)}</h1>
      <div class="pSous">${S.esc(it.sous)}</div>
      ${it.portraits && it.portraits.length ? `<div class="pPhotos">${it.portraits.map((p) => portrait(car, p)).join('')}</div>` : ''}
      ${it.texte ? `<p class="pTexte">${S.esc(it.texte)}</p>` : ''}
      ${quotes ? `<div class="pQuotes">${quotes}</div>` : ''}
      <button class="btn" id="newsNext">${tr('Continuer ▶', 'Continue ▶')}</button>`;
    ov.classList.remove('on');
    void ov.offsetWidth;
    ov.classList.add('on');
    S.ctx.sfx.pop && S.ctx.sfx.pop();
    $('#newsNext').addEventListener('click', () => { ov.classList.remove('on'); setTimeout(res, 150); }, { once: true });
  });
}
export function newsOpen() { return $('#newsOv').classList.contains('on'); }
export function closeNews() { const b = $('#newsNext'); if (b) b.click(); }

// ---------- Conférence de presse ----------
export const pressePour = (def) => PRESSE_IDS.includes(def.id);

export function runPress(car, t) {
  ensureStory(car);
  return new Promise((res) => {
    const ov = $('#pressOv');
    const box = $('#pressBox');
    const v = vars(car);
    const { PRESSE, PRESSE_REACT, COACH_PRESSE, JOURNALISTES } = D();
    const head = `🎤 ${tr('Conférence de presse', 'Press conference')}`;
    const qt = (s) => tr('« ' + s + ' »', '“' + s + '”');
    const coachRow = (expr, txt) => `<div class="prCoach"><div class="coach sm">${S.coachSVG(expr)}</div><div class="bubble">${S.esc(txt)}</div></div>`;
    const close = () => { ov.classList.remove('on'); res(); };
    // Questions : rival (si actif), événement, puis générales.
    const qs = [];
    if (car.rival.etat === 'actif' && car.story.nbT >= 1) qs.push(S.pick(PRESSE.rival));
    if (t.id === 'mondial') qs.push(PRESSE.mondial[0]);
    else if (t.tier >= 3) qs.push(PRESSE.favori[0]);
    const gen = [...PRESSE.general].sort(() => Math.random() - 0.5);
    while (qs.length < 3) qs.push(gen.pop());
    let k = 0;
    ov.classList.add('on');
    box.innerHTML = `<div class="prHead">${head}</div><div class="prEv">${S.esc(S.nomT(t))}</div>
      <p class="prTxt">${tr('Les journalistes t\'attendent avant le début du tournoi. Tu veux leur répondre ?', 'The journalists are waiting for you before the tournament starts. Will you answer them?')}</p>
      <div class="btnRow"><button class="btn" id="prGo">🎤 ${tr('J\'y vais', 'Go')}</button><button class="btn dark" id="prNo">🚫 ${tr('Refuser', 'Decline')}</button></div>`;
    $('#prNo').addEventListener('click', () => {
      box.innerHTML = `<div class="prHead">${head}</div><p class="prTxt"><i>${qt(tr('Pas de commentaire.', 'No comment.'))}</i> ${tr('Tu quittes la salle sous les flashs.', 'You leave the room under the camera flashes.')}</p>
        ${coachRow(tone() === 'extreme' ? 'blase' : 'sage', tl(COACH_PRESSE.refus))}<button class="btn" id="prEnd">${tr('Continuer', 'Continue')}</button>`;
      $('#prEnd').addEventListener('click', close);
    });
    const ask = () => {
      const q = qs[k];
      const [jn, media] = JOURNALISTES[(k + car.story.nbT) % JOURNALISTES.length];
      box.innerHTML = `<div class="prHead">🎤 Question ${k + 1} / ${qs.length}</div>
        <div class="prJourn">${S.esc(jn)} · <i>${S.esc(media)}</i></div>
        <div class="prQ">${S.esc(qt(fill(q.q, v)))}</div>
        <div class="prAns">${q.r.map((r, i) => `<button class="prA ${r.s}" data-i="${i}">${S.esc(fill(r.t, v))}</button>`).join('')}</div>`;
      box.querySelectorAll('.prA').forEach((b) => b.addEventListener('click', () => {
        const r = q.r[+b.dataset.i];
        car.story.image[r.s]++;
        if (r.rival) car.story.flags.rivalProvoc = true;
        S.save();
        const expr = r.s === 'humble' ? 'content' : r.s === 'confiant' ? 'fier' : tone() === 'extreme' ? 'extase' : 'inquiet';
        k++;
        box.innerHTML = `<div class="prHead">🎤 Question ${k} / ${qs.length}</div><div class="prMine">${S.esc(qt(fill(r.t, v)))}</div>
          <p class="prReact">${S.esc(S.pick(PRESSE_REACT[r.s]))}</p>${coachRow(expr, tl(COACH_PRESSE[r.s]))}
          <button class="btn" id="prNext">${k < qs.length ? tr('Question suivante ▶', 'Next question ▶') : tr('Fin de la conférence', 'End of the conference')}</button>`;
        $('#prNext').addEventListener('click', () => (k < qs.length ? ask() : close()));
      }));
    };
    $('#prGo').addEventListener('click', ask);
  });
}
export function pressOpen() { return $('#pressOv').classList.contains('on'); }
