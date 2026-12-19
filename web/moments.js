// Mode carrière : trouver, dans la partie en cours, des moments qui ressemblent à des problèmes d'échecs.
// - entre deux moments, les deux camps jouent des coups solides (personne ne donne de pièce) ;
// - au bon moment, l'adversaire choisit un coup plausible dont la réponse est difficile à trouver.
//   La difficulté visée dépend de son Elo. Les cadeaux évidents sont écartés à tous les niveaux.
// Ce fichier ne touche pas à l'écran : il sert aussi à scripts/sim-carriere.mjs.
import { Chess } from 'chess.js';
import { VAL, isObvious, isSacrifice, winWhite } from './analysis.js';

const borne = (x, a, b) => Math.max(a, Math.min(b, x));
export const gain = (l) => (!l ? 50 : l.mate != null ? (l.mate > 0 ? 100 : 0) : winWhite({ cp: l.cp }));
export const jouerUci = (c, u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

// Difficulté visée (0 = évident, 10 = très dur) selon l'Elo de l'adversaire.
export const cible = (elo) => borne(1.5 + ((elo - 800) / 1900) * 4.3, 1.5, 5.8);
// Faute maximale de l'adversaire (en % de chances de gain) : un fort joueur ne donne presque rien.
const fauteMax = (elo) => borne(42 - (elo - 800) * 0.0115, 20, 42);
// Précision des coups joués automatiquement et des réponses de l'adversaire.
export const tolerance = (elo) => (elo < 1300 ? 6 : elo < 1900 ? 4 : 2.5);

// Coup solide : un des meilleurs coups, au hasard parmi ceux qui se valent.
// vues = positions déjà apparues, pour ne pas tourner en rond (nulle par répétition).
const cle = (fen) => fen.split(' ').slice(0, 4).join(' ');
export async function coupSolide(search, fen, tol, depth = 9, movetime = 300, vues = null) {
  const r = await search(fen, { depth, movetime, multipv: 4, skill: 20 });
  const top = r.lines[0];
  if (!top) return { uci: r.best, win: 50 };
  let ok = r.lines.filter((l) => gain(top) - gain(l) <= tol);
  if (vues) {
    const neuf = (l) => { const c = new Chess(fen); jouerUci(c, l.move); return !vues.has(cle(c.fen())); };
    const frais = ok.filter(neuf);
    ok = frais.length ? frais : r.lines.filter((l) => gain(top) - gain(l) <= tol + 8 && neuf(l));
    if (!ok.length) ok = [top];
  }
  const l = top.mate != null ? top : ok[Math.floor(Math.random() ** 1.5 * ok.length)];
  return { uci: l.move, win: gain(top), mate: top.mate };
}

// Difficulté d'une position pour le camp au trait : { D, ecart, win, uci }.
export async function juger(search, fen, prev) {
  const c = new Chess(fen);
  if (c.isGameOver()) return null;
  const r = await search(fen, { depth: 12, movetime: 450, multipv: 3, skill: 20 });
  const top = r.lines[0];
  if (!top || r.lines.length < 2) return null;
  const win = gain(top);
  const ecart = win - gain(r.lines[1]);
  const bons = new Set(r.lines.filter((l) => win - gain(l) < 4).map((l) => l.move));
  const mv = jouerUci(new Chess(fen), top.move);
  // Profondeur à partir de laquelle le moteur voit le bon coup et n'en change plus.
  let vu = 1;
  (r.trace || []).forEach((m, d) => { if (m && !bons.has(m)) vu = d + 1; });
  let D = 1.8 + Math.min(5, (vu - 1) * 0.8);
  if (isSacrifice(mv)) D += 2.5;
  else if (!mv.captured && !/[+#]/.test(mv.san)) D += 1.7; // coup calme
  else if (mv.captured) D -= 0.5;
  // Coup qui recule : l'œil humain l'oublie souvent.
  if (mv.piece !== 'p' && (mv.color === 'w' ? mv.to[1] < mv.from[1] : mv.to[1] > mv.from[1])) D += 0.8;
  // Pièce attaquée qu'il suffit de bouger : on y pense tout de suite.
  const opp = mv.color === 'w' ? 'b' : 'w';
  const att = c.attackers(mv.from, opp);
  if (mv.piece !== 'p' && mv.piece !== 'k' && att.length && (!c.attackers(mv.from, mv.color).length || Math.min(...att.map((s) => VAL[c.get(s).type] || 99)) < VAL[mv.piece])) D -= 1.5;
  if (isObvious(mv, prev) && !isSacrifice(mv)) D = Math.min(D - 2, 1);
  if (mv.promotion === 'q' || top.mate === 1) D = Math.min(D, 1);
  return { D: borne(D, 0, 10), ecart, win, uci: top.move, vu, mv };
}

// L'adversaire est au trait : cherche un coup plausible qui pose un vrai problème au joueur.
// 1) tri rapide de tous ses coups : après lequel n'y a-t-il qu'une seule bonne réponse ?
// 2) vérification approfondie des meilleurs candidats, jusqu'à trouver la difficulté voulue.
export async function occasion(search, fen, elo, stop = () => false, force = false) {
  const r = await search(fen, { depth: 7, movetime: 500, multipv: 30, skill: 20 });
  if (!r.lines.length) return null;
  const top = gain(r.lines[0]);
  // Quand le joueur a déjà l'avantage, l'adversaire s'accroche : il faut trouver le coup qui le garde.
  const max = 100 - top >= 60 ? (elo < 1200 ? 20 : 7) : fauteMax(elo);
  const C = cible(elo);
  const L = [];
  // Les fautes cachées d'abord, puis les bons coups après lesquels il n'y a qu'une seule défense.
  const tri = r.lines.map((l) => ({ l, perte: top - gain(l) })).filter((x) => x.perte <= max && (x.perte >= 6 || x.perte <= 3));
  tri.sort((x, y) => (y.perte >= 6) - (x.perte >= 6) || Math.random() - 0.5);
  for (const { l, perte } of tri.slice(0, 18)) {
    if (stop()) return null;
    const c = new Chess(fen);
    const prev = jouerUci(c, l.move);
    if (c.isGameOver()) continue;
    const q = await search(c.fen(), { depth: 7, movetime: 40, multipv: 2, skill: 20 });
    if (q.lines.length < 2) continue;
    const mv = jouerUci(new Chess(c.fen()), q.lines[0].move);
    const evident = (isObvious(mv, prev) && !isSacrifice(mv)) || mv.promotion === 'q' || q.lines[0].mate === 1;
    const ec = gain(q.lines[0]) - gain(q.lines[1]);
    // Coup que le moteur ne voit pas du premier coup d'œil : recherché aux hauts niveaux.
    let vu = 0;
    (q.trace || []).forEach((m, d) => { if (m && m !== q.lines[0].move) vu = d; });
    L.push({ coup: l.move, fen: c.fen(), prev, perte, ec: evident ? 0 : ec, note: Math.min(22, ec) - (evident ? 40 : 0) + vu * (C - 2) + Math.random() * 6 });
  }
  L.sort((x, y) => y.note - x.note);
  // Rien d'intéressant dans cette position : on passe au coup suivant sans perdre de temps.
  if (!force && !L.slice(0, 4).some((x) => x.ec >= 8)) return null;
  let best = null;
  for (const { coup, fen: f, prev, perte } of L.slice(0, 4)) {
    if (stop()) return null;
    const j = await juger(search, f, prev);
    if (!j) continue;
    // Ce que le joueur gagnerait sans trouver le bon coup : la faute ne doit profiter qu'à celui qui trouve.
    const cadeau = Math.max(0, j.win - j.ecart - (100 - top) - 3);
    const loin = (j.D > C ? j.D - C : (C - j.D) * 0.8) + Math.max(0, 12 - j.ecart) * 0.4 + cadeau * 0.4 + (j.D <= 1 ? 5 : 0);
    const o = { coup, perte, ...j, loin, ok: loin <= 1.3 };
    if (!best || o.loin < best.loin) best = o;
    if (o.ok) break;
  }
  return best;
}

// Fait avancer la partie jusqu'au prochain moment du joueur.
// jouer(uci) joue et affiche le coup ; stop() = vrai si la partie a été quittée.
// Résultat : { mate } mat à trouver, { decide } position déjà gagnée ou perdue, ou l'occasion trouvée.
// abandon = faux tant que le joueur n'a pas joué assez de coups : la partie continue, sauf si tout est fini.
export async function avancer({ chess, color, elo, ply, search, jouer, stop, abandon = true }) {
  const tol = tolerance(elo);
  // Un fort joueur abandonne plus tôt une position perdue.
  const fini = !abandon ? 99.5 : elo >= 1800 ? 92 : 97;
  const vues = new Set(chess.history({ verbose: true }).map((m) => cle(m.after)));
  let essais = 0;
  while (!stop() && !chess.isGameOver()) {
    const moi = chess.turn() === color;
    if (!moi && chess.history().length >= ply - 5) {
      const o = await occasion(search, chess.fen(), elo, stop, essais >= 12);
      if (stop()) return null;
      essais++;
      if (o && (o.ok || essais >= 13 || (o.ecart >= 9 && o.D > 1 && ((essais >= 3 && o.loin < 2.2) || (essais >= 6 && o.loin < 4))))) { await jouer(o.coup); return o; }
    }
    const s = await coupSolide(search, chess.fen(), tol, 9, 300, vues);
    if (stop()) return null;
    if (moi && s.mate > 0 && s.mate <= 3) return { mate: s.mate };
    if (s.win >= fini || s.win <= 100 - fini) return { decide: true };
    await jouer(s.uci);
    vues.add(cle(chess.fen()));
  }
  return null;
}

// Évalue librement le coup du joueur. pool = lignes de l'analyse de la position (la meilleure en premier).
export async function analyserPosition(search, fen) {
  const r = await search(fen, { depth: 14, movetime: 1500, multipv: 4, skill: 20 });
  const pool = r.lines.map((l) => ({ uci: l.move, win: gain(l), pv: l.pv.slice(0, 8), mate: l.mate }));
  if (!pool.length) pool.push({ uci: r.best, win: 50, pv: [r.best] });
  return pool;
}
export async function evaluerCoup(search, fen, uci) {
  const c = new Chess(fen);
  jouerUci(c, uci);
  if (c.isCheckmate()) return { uci, win: 100, pv: [uci], mate: 1 };
  if (c.isDraw()) return { uci, win: 50, pv: [uci] };
  const r = await search(c.fen(), { depth: 13, movetime: 900, multipv: 1, skill: 20 });
  const l = r.lines[0];
  return { uci, win: 100 - gain(l), pv: [uci, ...(l ? l.pv.slice(0, 7) : [])], mate: l && l.mate != null ? (l.mate > 0 ? -l.mate : 1 - l.mate) : undefined };
}
