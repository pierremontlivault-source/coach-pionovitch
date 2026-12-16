// Explications des moments clés du mode carrière : pourquoi tel coup est le bon, pourquoi tel autre est moins bon.
// Tout est déduit de la suite calculée par Stockfish (pv) et de la position : matériel, mats, menaces, roque…
import { Chess } from 'chess.js';
import { VAL, frSan, isSacrifice } from './analysis.js';
import { isEn, tr } from './i18n.js';

const TON_FR = { p: 'ton pion', n: 'ton cavalier', b: 'ton fou', r: 'ta tour', q: 'ta dame', k: 'ton roi' };
const SON_FR = { p: 'son pion', n: 'son cavalier', b: 'son fou', r: 'sa tour', q: 'sa dame', k: 'son roi' };
const TON_EN = { p: 'your pawn', n: 'your knight', b: 'your bishop', r: 'your rook', q: 'your queen', k: 'your king' };
const SON_EN = { p: 'their pawn', n: 'their knight', b: 'their bishop', r: 'their rook', q: 'their queen', k: 'their king' };
// Proxys : TON.n / SON.q donnent le texte dans la langue actuelle.
const TON = new Proxy({}, { get: (_, k) => (isEn() ? TON_EN : TON_FR)[k] });
const SON = new Proxy({}, { get: (_, k) => (isEn() ? SON_EN : SON_FR)[k] });
const pc = (n) => (n > 1 ? 's' : '');
const CENTRE = ['d4', 'e4', 'd5', 'e5'];

const uciMove = (c, u) => { try { return c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return null; } };

function material(c, color) {
  let s = 0;
  for (const row of c.board()) for (const p of row) if (p && p.type !== 'k') s += (p.color === color ? 1 : -1) * VAL[p.type];
  return s;
}

// Joue la suite du moteur ; renvoie les coups (format chess.js) qui sont légaux.
export function playLine(fen, pv, n = 8) {
  const c = new Chess(fen);
  const out = [];
  for (const u of (pv || []).slice(0, n)) {
    const m = uciMove(c, u);
    if (!m) break;
    out.push(m);
  }
  return out;
}

// Suite en notation française avec les numéros de coups : « 12.Cf3 Fg4 13.h3 »
export function lineText(fen, moves) {
  const c = new Chess(fen);
  let no = c.moveNumber();
  let white = c.turn() === 'w';
  return moves.map((m, i) => {
    let s = '';
    if (white) s = no + '.';
    else if (i === 0) s = no + '…';
    s += frSan(m.san);
    if (!white) no++;
    white = !white;
    return s;
  }).join(' ');
}

function matWords(d) {
  const a = Math.abs(d);
  if (a >= 8) return tr('l\'équivalent d\'une dame', 'the equivalent of a queen');
  if (a >= 5) return tr('l\'équivalent d\'une tour', 'the equivalent of a rook');
  if (a >= 3) return tr('une pièce', 'a piece');
  if (a === 2) return tr('deux pions', 'two pawns');
  return tr('un pion', 'a pawn');
}

// Bilan matériel de la suite, du point de vue du joueur, mesuré quand c'est de nouveau à lui de jouer.
function bilan(fen, moves, me) {
  const c = new Chess(fen);
  const start = material(c, me);
  let k = Math.min(moves.length, 6);
  if (k > 1 && k % 2) k--;
  // On ne s'arrête pas au milieu d'un échange : si on reprend juste après, on continue.
  while (k + 1 < moves.length && moves[k].captured && k < 10) k += 2;
  for (let i = 0; i < k; i++) c.move(moves[i].san);
  return material(c, me) - start;
}

// Ce que fait le coup lui-même.
function features(fen, m, me, loss = 0) {
  const out = [];
  const before = new Chess(fen);
  const after = new Chess(m.after);
  const opp = me === 'w' ? 'b' : 'w';
  if (m.san.includes('#')) return [tr('fait échec et mat', 'is checkmate')];
  if (m.flags.includes('k') || m.flags.includes('q')) out.push(tr('met ton roi à l\'abri en roquant', 'tucks your king away by castling'));
  if (m.promotion) out.push(isEn() ? 'promotes your pawn to a ' + { q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[m.promotion] : 'transforme ton pion en ' + { q: 'dame', r: 'tour', b: 'fou', n: 'cavalier' }[m.promotion]);
  if (isSacrifice(m)) out.push(loss >= 10 ? tr(`laisse ${TON[m.promotion || m.piece]} en prise en ${m.to}`, `leaves ${TON[m.promotion || m.piece]} hanging on ${m.to}`) : tr(`sacrifie ${TON[m.promotion || m.piece]} en ${m.to}`, `sacrifices ${TON[m.promotion || m.piece]} on ${m.to}`));
  else if (m.captured) {
    const defended = after.attackers(m.to, opp).length > 0;
    const free = defended || VAL[m.captured] < VAL[m.piece] ? '' : tr(' gratuitement', ' for free');
    out.push(tr(`prend ${SON[m.captured]} en ${m.to}${free}`, `takes ${SON[m.captured]} on ${m.to}${free}`));
  }
  if (m.san.includes('+')) out.push(tr('donne échec', 'gives check'));
  // Pièce mise à l'abri : elle était attaquée et non défendue (ou attaquée par moins fort qu'elle).
  if (!m.captured || !isSacrifice(m)) {
    const wasHanging = (sq, type) => {
      const att = before.attackers(sq, opp);
      if (!att.length) return false;
      const minAtt = Math.min(...att.map((s) => VAL[before.get(s).type] || 99));
      return !before.attackers(sq, me).length || minAtt < VAL[type];
    };
    if (m.piece !== 'p' && m.piece !== 'k' && wasHanging(m.from, m.piece)) out.push(tr(`met ${TON[m.piece]} à l'abri`, `moves ${TON[m.piece]} to safety`));
  }
  const nMoves = before.moveNumber();
  const backRank = me === 'w' ? '1' : '8';
  if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === backRank && nMoves <= 15 && !m.captured) out.push(tr(`développe ${TON[m.piece]}`, `develops ${TON[m.piece]}`));
  if (m.piece === 'p' && CENTRE.includes(m.to) && !m.captured) out.push(tr('prend de l\'espace au centre', 'gains space in the centre'));
  // Menaces : la pièce jouée attaque une pièce adverse plus forte ou non défendue.
  const threats = [];
  for (const row of after.board()) {
    for (const p of row) {
      if (!p || p.color !== opp || p.type === 'k') continue;
      if (!after.attackers(p.square, me).includes(m.to)) continue;
      const defended = after.attackers(p.square, opp).length > 0;
      if (VAL[p.type] > VAL[m.piece] || !defended) threats.push(p);
    }
  }
  threats.sort((a, b) => VAL[b.type] - VAL[a.type]);
  if (threats.length >= 2) out.push(tr(`attaque à la fois ${SON[threats[0].type]} et ${SON[threats[1].type]} (fourchette)`, `attacks both ${SON[threats[0].type]} and ${SON[threats[1].type]} (a fork)`));
  else if (threats.length === 1 && !m.san.includes('+')) out.push(tr(`menace ${SON[threats[0].type]} en ${threats[0].square}`, `threatens ${SON[threats[0].type]} on ${threats[0].square}`));
  return out;
}

const joinFr = (l) => (l.length <= 1 ? l.join('') : l.slice(0, -1).join(', ') + tr(' et ', ' and ') + l[l.length - 1]);

function outcome(cand, d) {
  if (isEn()) {
    if (cand.mate != null && cand.mate > 0) return `you have mate in ${cand.mate}`;
    if (cand.mate != null && cand.mate < 0) return `you get mated in ${-cand.mate} move${pc(-cand.mate)}`;
    if (d >= 1 && cand.win <= 40) return `you win ${matWords(d)}, but your position stays difficult`;
    if (d >= 1 && cand.win <= 55) return `you win ${matWords(d)}, but your opponent has compensation`;
    if (d <= -1 && cand.win >= 60) return `you give back ${matWords(d)}, but your position stays excellent`;
    if (d <= -1 && cand.win >= 42) return `you give back ${matWords(d)}, but you have compensation (activity, initiative)`;
    if (d >= 1) return `you win ${matWords(d)}`;
    if (d <= -1) return `you lose ${matWords(d)}`;
    return 'material stays level';
  }
  if (cand.mate != null && cand.mate > 0) return `tu as un mat en ${cand.mate} coup${cand.mate > 1 ? 's' : ''}`;
  if (cand.mate != null && cand.mate < 0) return `tu te fais mater en ${-cand.mate} coup${cand.mate < -1 ? 's' : ''}`;
  if (d >= 1 && cand.win <= 40) return `tu gagnes ${matWords(d)}, mais ta position reste difficile`;
  if (d >= 1 && cand.win <= 55) return `tu gagnes ${matWords(d)}, mais ton adversaire a de la compensation`;
  if (d <= -1 && cand.win >= 60) return `tu rends ${matWords(d)}, mais ta position reste excellente`;
  if (d <= -1 && cand.win >= 42) return `tu rends ${matWords(d)}, mais tu as de la compensation (activité, initiative)`;
  if (d >= 1) return `tu gagnes ${matWords(d)}`;
  if (d <= -1) return `tu perds ${matWords(d)}`;
  return 'le matériel reste équilibré';
}

// Réponse de l'adversaire juste après le coup.
function replyText(m2) {
  if (!m2) return '';
  let s = tr(`Ton adversaire répond <b>${frSan(m2.san)}</b>`, `Your opponent replies <b>${frSan(m2.san)}</b>`);
  if (m2.san.includes('#')) return s + tr(' : échec et mat.', ': checkmate.');
  const bits = [];
  if (m2.captured) bits.push(tr(`il prend ${TON[m2.captured]}`, `taking ${TON[m2.captured]}`));
  if (m2.san.includes('+')) bits.push(tr('avec échec', 'with check'));
  if (isEn()) return s + (bits.length ? ', ' + bits.join(', ') + '.' : '.');
  return s + (bits.length ? ' : ' + bits.join(', ') + '.' : '.');
}

function describe(mo, cand) {
  const me = mo.color;
  const moves = playLine(mo.fen, cand.pv);
  const m = moves[0] || new Chess(mo.fen).move(cand.san);
  const feats = features(mo.fen, m, me, cand.loss);
  const d = bilan(mo.fen, moves.length ? moves : [m], me);
  return { m, moves, feats, d, out: outcome(cand, d), reply: replyText(moves[1]) };
}

// Explication complète d'un coup proposé (HTML).
export function explain(mo, idx, label) {
  const cand = mo.cands[idx];
  const best = mo.cands.find((q) => q.best) || mo.cands[0];
  const isChosen = cand.uci === mo.chosen;
  const X = describe(mo, cand);
  const san = `<b>${frSan(cand.san)}</b>`;
  const html = [];
  const who = isChosen ? tr('Ton coup ', 'Your move ') : tr('Le coup ', 'The move ');
  html.push(`<p>${who}${san}${X.feats.length ? ' ' + joinFr(X.feats) : tr(' est un coup calme, sans prise ni menace directe', ' is a quiet move, with no capture or direct threat')}.</p>`);
  if (X.moves.length > 1) html.push(`<p>${X.reply}</p><p class="rvLine">${tr('Suite probable :', 'Likely continuation:')} ${lineText(mo.fen, X.moves)}</p>`);
  const pct = (v) => Math.round(v) + tr(' %', '%');
  if (cand.best) {
    html.push(`<p>➜ ${tr('Au bout de la suite', 'At the end of the line')}, ${X.out}. ${cand.win >= 60 ? tr('Tes chances de gain : ', 'Your winning chances: ') + pct(cand.win) + '.' : tr('Tes chances de gain : ', 'Your winning chances: ') + pct(cand.win) + tr(', le maximum possible ici.', ', the best possible here.')}</p>`);
    const autres = mo.cands.filter((q) => !q.best).sort((a, b) => a.loss - b.loss);
    if (autres.length) {
      const pire = autres[autres.length - 1];
      const second = autres[0];
      html.push(`<p class="rvWhy">✔ <b>${tr('Pourquoi c\'est le meilleur :', 'Why it is the best:')}</b> ${second.loss < 3
        ? tr(`${frSan(second.san)} était presque aussi bon (−${Math.round(second.loss)} %), mais ${frSan(cand.san)} reste le plus précis.`, `${frSan(second.san)} was almost as good (−${Math.round(second.loss)}%), but ${frSan(cand.san)} is still the most accurate.`)
        : tr(`le deuxième meilleur choix, ${frSan(second.san)}, coûtait déjà ${Math.round(second.loss)} % de chances de gain.`, `the second-best choice, ${frSan(second.san)}, already cost ${Math.round(second.loss)}% of your winning chances.`)}
        ${pire !== second ? tr(`Le pire, ${frSan(pire.san)}, faisait perdre ${Math.round(pire.loss)} %.`, `The worst, ${frSan(pire.san)}, lost ${Math.round(pire.loss)}%.`) : ''}</p>`);
    }
    return html.join('');
  }
  html.push(`<p>➜ ${tr('Au bout de la suite', 'At the end of the line')}, ${X.out}. ${tr('Tes chances de gain :', 'Your winning chances:')} <b>${pct(cand.win)}</b> ${tr('au lieu de', 'instead of')} <b>${pct(best.win)}</b> ${tr('avec le meilleur coup', 'with the best move')}.</p>`);
  const B = describe(mo, best);
  let why;
  if (isEn()) {
    if (cand.mate != null && cand.mate < 0) why = `${frSan(cand.san)} allows your opponent a forced mate.`;
    else if (best.mate != null && best.mate > 0) why = `${frSan(best.san)} led to a ${cand.mate > 0 ? 'faster ' : ''}forced mate: you should not have let it slip.`;
    else if (B.d - X.d >= 1) why = X.d < 0 && B.d >= 0 ? `your move loses ${matWords(X.d)} whereas ${frSan(best.san)} ${B.d > 0 ? 'would have won ' + matWords(B.d) : 'kept material level'}.` : `${frSan(best.san)} was worth ${matWords(B.d - X.d)} more.`;
    else if (cand.loss < 5) why = 'the difference is small and not about material: the best move keeps slightly more active pieces or a better structure.';
    else why = 'the difference doesn\'t show in material right away: the best move gives a much more active position (better-placed pieces, safer king, initiative).';
  } else if (cand.mate != null && cand.mate < 0) why = `${frSan(cand.san)} laisse un mat forcé à ton adversaire.`;
  else if (best.mate != null && best.mate > 0) why = `${frSan(best.san)} menait à un mat forcé${cand.mate > 0 ? ' plus rapide' : ''} : il ne fallait pas le laisser passer.`;
  else if (B.d - X.d >= 1) why = X.d < 0 && B.d >= 0 ? `ton coup perd ${matWords(X.d)} alors que ${frSan(best.san)} ${B.d > 0 ? 'gagnait ' + matWords(B.d) : 'gardait l\'équilibre matériel'}.` : `${frSan(best.san)} rapportait ${matWords(B.d - X.d)} de plus.`;
  else if (cand.loss < 5) why = 'la différence est petite et ne tient pas au matériel : le meilleur coup garde des pièces un peu plus actives ou une meilleure structure.';
  else why = 'la différence ne se voit pas tout de suite en matériel : le meilleur coup donne une position nettement plus active (pièces mieux placées, roi plus sûr, initiative).';
  html.push(`<p class="rvWhy">✘ <b>${tr('Pourquoi ce n\'est pas le meilleur :', 'Why it is not the best:')}</b> ${why}</p>`);
  html.push(`<p class="rvBest">★ <b>${tr('Le meilleur coup :', 'The best move:')} ${frSan(best.san)}</b>, ${tr('qui', 'which')} ${B.feats.length ? joinFr(B.feats) : tr('améliore calmement la position', 'quietly improves the position')}.${B.moves.length > 1 ? ` ${tr('Suite :', 'Line:')} ${lineText(mo.fen, B.moves)} — ${B.out}.` : ''}</p>`);
  void label;
  return html.join('');
}
