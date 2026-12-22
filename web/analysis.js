import { isEn } from './i18n.js';
// Analyse d'une partie : évaluation de chaque position par Stockfish, puis classement des coups.
import { Chess } from 'chess.js';

export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// Notation française : Cavalier, Fou, Tour, Dame, Roi (chess.js écrit N, B, R, Q, K).
export const frSan = (san) => (isEn() ? san || '' : (san || '').replace(/[NBRQK]/g, (c) => ({ N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' })[c]));

// Pourcentage de chances de gain des Blancs (formule utilisée par Lichess).
export function winWhite(s) {
  if (s.mated) return s.mated === 'w' ? 0 : 100;
  if (s.mate != null) return s.mate > 0 ? 100 : 0;
  const cp = Math.max(-1500, Math.min(1500, s.cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

// Texte de l'évaluation, du point de vue des Blancs.
export function evalText(s) {
  if (s.mated) return s.mated === 'w' ? '0-1' : '1-0';
  if (s.draw) return '½-½';
  if (s.mate != null) return (s.mate > 0 ? '#' : '-#') + Math.abs(s.mate);
  const v = s.cp / 100;
  return (v > 0 ? '+' : '') + v.toFixed(1);
}

function toWhite(line, stm) {
  if (!line) return null;
  const sign = stm === 'w' ? 1 : -1;
  return line.mate != null ? { mate: line.mate * sign } : { cp: line.cp * sign };
}

export function uciToSan(fen, uci) {
  if (!uci || uci === '(none)') return '';
  try {
    const c = new Chess(fen);
    const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return m ? m.san : uci;
  } catch {
    return uci;
  }
}

// Partie écrite en notation française (Cf3, Fb5, Txd7, Dh5, Rg1, e8=D) → notation anglaise.
// Seuls les coups sont convertis, pas les en-têtes [Event "…"].
function frToEn(pgn) {
  const map = { C: 'N', F: 'B', T: 'R', D: 'Q', R: 'K' };
  return pgn.split('\n').map((l) => (l.trim().startsWith('[') ? l : l
    .replace(/(^|[\s.(])([CFTDR])(?=[a-h1-8x])/g, (_, p, ch) => p + map[ch])
    .replace(/=([CFTD])/g, (_, ch) => '=' + map[ch]))).join('\n');
}

// Lit un PGN : renvoie les coups (format verbeux de chess.js) et les positions.
export function readPgn(pgn) {
  const c = new Chess();
  const clean = pgn.replace(/\r/g, '').trim();
  const tries = [clean, frToEn(clean)];
  let ok = false;
  for (const txt of tries) {
    for (const strict of [true, false]) {
      try {
        c.loadPgn(txt, { strict });
        ok = true;
        break;
      } catch {}
    }
    if (ok) break;
  }
  if (!ok) throw new Error('PGN illisible');
  const headers = c.getHeaders();
  const moves = c.history({ verbose: true });
  if (!moves.length) throw new Error('Aucun coup trouvé dans cette partie.');
  const fens = [moves[0].before, ...moves.map((m) => m.after)];
  return { headers, moves, fens };
}

// Évalue toutes les positions. onProgress(i, total) ; isCancelled() pour interrompre.
export async function evaluate(engine, fens, { depth, movetime, onProgress, isCancelled }) {
  await engine.ready;
  engine.newGame();
  const evals = [];
  for (let i = 0; i < fens.length; i++) {
    if (isCancelled && isCancelled()) return null;
    const c = new Chess(fens[i]);
    const stm = c.turn();
    let e;
    if (c.isCheckmate()) e = { score: { mated: stm } };
    else if (c.isDraw() || c.isStalemate()) e = { score: { cp: 0, draw: true } };
    else {
      const r = await engine.analyse(fens[i], depth, movetime);
      const l1 = r.lines[0] || { move: r.best, cp: 0, pv: [r.best] };
      e = {
        score: toWhite(l1, stm),
        score2: toWhite(r.lines[1], stm),
        best: l1.move || r.best,
        pv: l1.pv || [],
      };
      e.bestSan = uciToSan(fens[i], e.best);
    }
    e.win = winWhite(e.score);
    if (e.score2) e.win2 = winWhite(e.score2);
    evals.push(e);
    if (onProgress) onProgress(i + 1, fens.length);
  }
  return evals;
}

export function isSacrifice(mv) {
  const piece = mv.promotion || mv.piece;
  const val = VAL[piece];
  if (val < 3) return false;
  const capVal = mv.captured ? VAL[mv.captured] : 0;
  if (capVal >= val) return false;
  const c = new Chess(mv.after);
  const opp = mv.color === 'w' ? 'b' : 'w';
  const att = c.attackers(mv.to, opp);
  if (!att.length) return false;
  const defended = c.attackers(mv.to, mv.color).length > 0;
  const vals = att.map((s) => c.get(s).type).map((t) => (t === 'k' ? (defended ? 99 : 0) : VAL[t]));
  const minAtt = Math.min(...vals);
  if (minAtt >= 99) return false;
  const net = capVal - val + (defended ? minAtt : 0);
  return net <= -2;
}

// Coup « évident » : il peut être le seul bon coup, mais n'a rien de génial.
// - reprise de matériel (on reprend sur la case où l'adversaire vient de prendre) ;
// - prise d'une pièce au moins aussi forte que celle qui prend, ou d'une pièce non défendue ;
// - sortie d'échec, ou position avec 3 coups légaux au plus (coup quasi forcé).
export function isObvious(mv, prev) {
  if (prev && prev.captured && mv.captured && prev.to === mv.to) return true;
  if (mv.captured) {
    const capVal = VAL[mv.captured];
    if (capVal >= VAL[mv.piece]) return true;
    const b = new Chess(mv.before);
    const opp = mv.color === 'w' ? 'b' : 'w';
    if (!b.attackers(mv.to, opp).length) return true;
  }
  const b = new Chess(mv.before);
  if (b.inCheck()) return true;
  if (b.moves().length <= 3) return true;
  return false;
}

// Matériel (en points) perdu par le camp qui joue dans fen si l'on suit la ligne pv (coups UCI, le nôtre
// en premier), mesuré après notre dernier coup de la ligne, donc une fois les reprises faites.
// Infinity si la ligne ne peut pas être jouée (on ne sait pas : on garde alors la note d'origine).
export function materielPerdu(fen, pv, plies = 7) {
  let c;
  try { c = new Chess(fen); } catch { return Infinity; }
  const moi = c.turn();
  const bilan = () => c.board().flat().reduce((s, p) => s + (p ? (p.color === moi ? 1 : -1) * VAL[p.type] : 0), 0);
  const depart = bilan();
  let perte = Infinity;
  for (let k = 0; k < Math.min(plies, pv.length); k++) {
    try { c.move({ from: pv[k].slice(0, 2), to: pv[k].slice(2, 4), promotion: pv[k][4] }); } catch { break; }
    // On ne mesure qu'après une réponse de l'adversaire et notre reprise (k ≥ 2).
    if (k >= 2 && k % 2 === 0) perte = depart - bilan();
  }
  return perte;
}

function accuracyOf(loss) {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
}

// Classe chaque coup. Renvoie [{ cls, loss, acc, flags }] (un élément par coup).
export function classify(moves, evals) {
  const out = [];
  for (let i = 0; i < moves.length; i++) {
    const mv = moves[i];
    const pos = evals[i];
    const nxt = evals[i + 1];
    const w = mv.color === 'w';
    const before = w ? pos.win : 100 - pos.win;
    const after = w ? nxt.win : 100 - nxt.win;
    const uci = mv.from + mv.to + (mv.promotion || '');
    const isBest = uci === pos.best;
    let loss = isBest ? 0 : Math.max(0, before - after);
    const second = pos.win2 == null ? null : w ? pos.win2 : 100 - pos.win2;
    const gap = second == null ? 0 : before - second;
    const sac = isSacrifice(mv);
    const flags = {};
    const mateFor = pos.score.mate != null ? (w ? pos.score.mate : -pos.score.mate) : null;
    const mateAfter = nxt.score.mate != null ? (w ? nxt.score.mate : -nxt.score.mate) : null;
    // Un sacrifice qui garde un mat forcé est brillant même si la position était déjà gagnante.
    const sacMate = mateFor > 0 && mateAfter > 0;
    let cls;
    if (nxt.score.mated) cls = 'mat';
    else if (i < 12 && loss < 3 && !sac) cls = 'livre';
    else if ((isBest || loss < 1.5) && sac && (before < 97 || sacMate) && after >= 40) {
      // Exceptionnel : sacrifice d'une tour ou de la dame qui est le seul bon coup ou mène au mat.
      const big = VAL[mv.promotion || mv.piece] >= 5;
      cls = big && (sacMate || (second != null && gap >= 15)) ? 'exceptionnel' : 'brillant';
    }
    else if (isBest && second != null && gap >= 15 && before < 97 && after >= 35 && !isObvious(mv, moves[i - 1])) cls = 'genial';
    else if (isBest) cls = 'meilleur';
    else if (loss < 2) cls = 'excellent';
    else if (loss < 5) cls = 'bon';
    else if (loss < 10) cls = 'imprecision';
    else if (loss < 20) cls = 'erreur';
    else cls = 'gaffe';
    // Catastrophique : on passe d'une position correcte à perdue, ou on laisse un mat en 1 ou 2.
    const allowsMate = mateAfter != null && mateAfter < 0 && mateAfter >= -2 && !(mateFor < 0);
    if (cls === 'gaffe' && (loss >= 45 || (allowsMate && before >= 25))) cls = 'catastrophe';

    if (mateFor != null && mateFor > 0 && mateFor <= 3 && !(mateAfter > 0) && cls !== 'mat') {
      flags.missedMate = mateFor;
      if (['livre', 'meilleur', 'excellent', 'bon'].includes(cls)) cls = 'imprecision';
    }
    // Une gaffe, c'est un coup qui perd du matériel (au moins la qualité ou une pièce contre un pion)
    // ou qui laisse un mat. Sinon, même si les chances baissent beaucoup, c'est au plus une erreur.
    if ((cls === 'gaffe' || cls === 'catastrophe') && !(mateAfter != null && mateAfter < 0)
      && materielPerdu(mv.before, [uci, ...(nxt.pv || [])]) < 2) cls = 'erreur';
    const prev = out[i - 1];
    if (prev && prev.loss >= 10 && loss >= 8) {
      // L'adversaire venait de faire une faute. Si on ne l'a pas punie mais sans se mettre en danger
      // (pas nettement plus mal qu'avant son cadeau), c'est une occasion manquée, pas une erreur ni une gaffe.
      const avantCadeau = w ? evals[i - 1].win : 100 - evals[i - 1].win;
      if (['erreur', 'gaffe', 'catastrophe'].includes(cls) && after >= avantCadeau - 10) { cls = 'imprecision'; flags.manque = true; }
      else flags.cadeauRate = true;
    }
    out.push({ cls, loss, acc: accuracyOf(loss), flags, best: frSan(pos.bestSan), bestUci: pos.best });
  }
  return out;
}

export function playerStats(moves, cls, color) {
  const counts = {};
  let sum = 0;
  let n = 0;
  moves.forEach((m, i) => {
    if (m.color !== color) return;
    counts[cls[i].cls] = (counts[cls[i].cls] || 0) + 1;
    sum += cls[i].acc;
    n++;
  });
  return { counts, accuracy: n ? sum / n : 0, n };
}
