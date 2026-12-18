// Écran « Variantes et jeux » : les variantes (960, placement libre, pièce imposée) se jouent
// contre l'ordinateur, à deux sur le même téléphone ou en ligne ; les jeux (cavalier, battles) sont dans games.js.
import { NIVEAUX, playApi } from './play.js';
import { pickFresh } from './coach.js';
import { isEn, tr } from './i18n.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const KEY = 'analyse-echecs-variantes';
const L2 = (a) => a[isEn() ? 1 : 0];

export const VARIANTES = {
  960: {
    icone: '🔀', nom: ['Échecs 960', 'Chess960'],
    court: ['Les pièces du fond mélangées au hasard', 'Back-rank pieces shuffled at random'],
    regles: [
      'Les pièces de la dernière rangée sont mélangées au hasard (960 positions possibles) ; les pions restent à leur place. Les fous sont sur des cases de couleurs différentes et le roi est toujours entre ses deux tours.\n\nPour roquer, pose ton roi sur ta tour : le roi arrive en g1 (ou c1) et la tour juste à côté, comme d\'habitude.\n\nFini la théorie des ouvertures : il faut réfléchir dès le premier coup !',
      'The back-rank pieces are shuffled at random (960 possible positions); pawns stay where they are. Bishops are on opposite colours and the king is always between its two rooks.\n\nTo castle, put your king on your rook: the king lands on g1 (or c1) and the rook right next to it, as usual.\n\nNo more opening theory: you have to think from move one!',
    ],
  },
  placement: {
    icone: '🏗️', nom: ['Placement libre', 'Free placement'],
    court: ['Chacun pose ses pièces où il veut', 'Each player places their pieces anywhere'],
    regles: [
      'L\'échiquier est vide. Chacun pose ses 16 pièces à tour de rôle sur sa moitié (rangées 1 à 4 pour les Blancs, 5 à 8 pour les Noirs), en commençant par le roi.\n\nLes pions ne vont pas sur la première rangée, et il est interdit de poser une pièce qui met le roi adverse en échec.\n\nUne fois les 32 pièces posées, les Blancs jouent et la partie commence (sans roque).',
      'The board is empty. Players take turns placing their 16 pieces on their own half (ranks 1 to 4 for White, 5 to 8 for Black), starting with the king.\n\nPawns cannot go on the first rank, and you may not place a piece that gives check to the enemy king.\n\nOnce all 32 pieces are placed, White moves and the game begins (no castling).',
    ],
  },
  imposee: {
    icone: '🎲', nom: ['La pièce imposée', 'The imposed piece'],
    court: ['Le hasard choisit la pièce à jouer', 'Chance picks the piece you must move'],
    regles: [
      'À chaque coup, le hasard tire une de tes pièces qui peuvent bouger et annonce son type. « Cavalier ! » : tu dois jouer un cavalier, n\'importe lequel.\n\nPlus tu as de pièces d\'un type, plus il a de chances de sortir.\n\nOn gagne par mat, comme d\'habitude… encore faut-il tomber sur la bonne pièce !',
      'On every move, chance draws one of your pieces that can move and announces its type. "Knight!": you must move a knight, any knight.\n\nThe more pieces of a type you have, the more likely it is to come up.\n\nYou win by checkmate, as usual… if you get the right piece!',
    ],
  },
};

let ctx;
let online;
let cur = '960';
const prefs = Object.assign({ opp: 'ordi', niv: 2, couleur: 'h' }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })());
function savePrefs() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} }

const HUB = {
  moqueur: ['Les échecs normaux t\'ennuient ? Ou c\'est toi qui les ennuies ? Essaie donc autre chose.', 'Des variantes, des jeux… De quoi perdre de nouvelles façons !'],
  gentil: ['Envie de changer un peu ? Ici, on s\'amuse avec les échecs autrement !', 'Des variantes et des jeux pour progresser en s\'amusant !'],
  serieux: ['Variantes et jeux d\'entraînement.'],
  extreme: ['Tu n\'arrives pas aux échecs normaux, alors tu changes les règles. Classique.', 'Variantes. Pour perdre de façon originale.'],
};
const HUB_EN = {
  moqueur: ['Normal chess bores you? Or do you bore it? Try something else then.', 'Variants, games… New ways to lose!'],
  gentil: ['Fancy a change? Here we have fun with chess in other ways!', 'Variants and games to improve while having fun!'],
  serieux: ['Variants and training games.'],
  extreme: ['You can\'t manage normal chess, so you change the rules. Classic.', 'Variants. To lose in original ways.'],
};

// ---------- Accueil ----------
export function openFunHub() {
  ctx.show('funHub');
  $('#fhVar').innerHTML = Object.entries(VARIANTES).map(([k, v]) => `<button data-v="${k}"><span class="i">${v.icone}</span><span><b>${L2(v.nom)}</b><small>${L2(v.court)}</small></span></button>`).join('');
  $$('#fhVar [data-v]').forEach((b) => b.addEventListener('click', () => openVar(b.dataset.v)));
  ctx.setCoach($('#fhCoach'), 'content', 'nod');
  const T = isEn() ? HUB_EN : HUB;
  ctx.say($('#fhBubble'), pickFresh(T[ctx.settings.tone] || T.moqueur));
}

// ---------- Préparation d'une variante ----------
export function openVar(v) {
  cur = v;
  const V = VARIANTES[v];
  ctx.show('varSetup');
  $('#vsTitle').textContent = L2(V.nom);
  $('#vsRules').textContent = L2(V.regles);
  sync();
}
function sync() {
  $$('#vsOpp button').forEach((b) => b.classList.toggle('on', b.dataset.o === prefs.opp));
  $('#vsNiv').innerHTML = NIVEAUX.map((n, i) => `<button class="chip${i === +prefs.niv ? ' on' : ''}" data-n="${i}">${i + 1}</button>`).join('');
  $$('#vsNiv .chip').forEach((b) => b.addEventListener('click', () => { prefs.niv = +b.dataset.n; savePrefs(); sync(); }));
  const n = NIVEAUX[+prefs.niv];
  $('#vsNivTxt').textContent = `${isEn() ? n.en : n.fr} · ≈ ${n.elo} Elo`;
  $$('#vsCol button').forEach((b) => b.classList.toggle('on', b.dataset.c === prefs.couleur));
  $('#vsOrdi').style.display = prefs.opp === 'ordi' ? '' : 'none';
  $('#vsGo').style.display = prefs.opp === 'ami' ? 'none' : '';
  $('#vsOnline').style.display = prefs.opp === 'ami' ? '' : 'none';
  if (prefs.opp === 'ami' && online) online.openPanel('#vsOnline', cur, () => openVar(cur));
}

function startVar(v = cur) {
  const V = VARIANTES[v];
  const opts = { variant: v, title: L2(V.nom), restart: () => startVar(v), retour: () => openVar(v) };
  if (prefs.opp === 'local') {
    playApi.newGame({ ...opts, mode: 'local', color: 'w', myName: tr('♔ Blancs', '♔ White'), oppName: tr('♚ Noirs', '♚ Black') });
  } else {
    const color = prefs.couleur === 'h' ? (Math.random() < 0.5 ? 'w' : 'b') : prefs.couleur;
    const niv = NIVEAUX[+prefs.niv];
    playApi.newGame({ ...opts, mode: 'ordi', color, niv, oppName: `🤖 ${tr('Ordinateur', 'Computer')}`, oppTag: `${isEn() ? niv.en : niv.fr} · ${niv.elo}` });
    ctx.toast(color === 'w' ? tr('Tu as les Blancs.', 'You have White.') : tr('Tu as les Noirs.', 'You have Black.'));
  }
  if (v === '960') playApi.oppSay(tr('Pour roquer, pose ton roi sur ta tour.', 'To castle, put your king on your rook.'));
  playApi.begin();
}

export function variantsBack() {
  const c = ctx.current();
  if (c === 'varSetup') { if (online && online.back()) return true; openFunHub(); return true; }
  if (c === 'funHub') { ctx.show('home'); return true; }
  return false;
}

export function initVariants(c, onlineModule) {
  ctx = c;
  online = onlineModule || null;
  $('#btnFun').addEventListener('click', openFunHub);
  $$('#vsOpp button').forEach((b) => b.addEventListener('click', () => { prefs.opp = b.dataset.o; savePrefs(); sync(); }));
  $$('#vsCol button').forEach((b) => b.addEventListener('click', () => { prefs.couleur = b.dataset.c; savePrefs(); sync(); }));
  $('#vsGo').addEventListener('click', () => startVar());
  $$('[data-vback]').forEach((b) => b.addEventListener('click', variantsBack));
}
