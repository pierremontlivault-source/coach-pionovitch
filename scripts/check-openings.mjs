// Vérifie toutes les lignes d'ouvertures : coups légaux, SAN exacte, explications présentes (FR + EN).
import { Chess } from 'chess.js';
import { OUVERTURES } from '../web/openingsData.js';

let erreurs = 0;
const dico = new Map();
for (const o of OUVERTURES) for (const l of o.lignes) {
  const c = new Chess();
  for (const [san, fr, en] of l.coups) {
    const k = c.fen() + '|' + san;
    if (fr) dico.set(k, 1);
    try { const m = c.move(san); if (m.san !== san) { console.log(`SAN ${o.id}/${l.nom[0]}: ${san} -> ${m.san}`); erreurs++; } } catch { console.log(`ILLÉGAL ${o.id}/${l.nom[0]}: ${san} (${c.fen()})`); erreurs++; break; }
    if (fr && !en) { console.log(`EN manquant ${o.id}: ${san}`); erreurs++; }
  }
}
let n = 0;
for (const o of OUVERTURES) for (const l of o.lignes) {
  const c = new Chess();
  for (const [san, fr] of l.coups) {
    n++;
    if (!fr && !dico.has(c.fen() + '|' + san)) { console.log(`Sans explication ${o.id}/${l.nom[0]}: ${san}`); erreurs++; }
    try { c.move(san); } catch { break; }
  }
}
console.log(`${OUVERTURES.length} ouvertures, ${OUVERTURES.reduce((s, o) => s + o.lignes.length, 0)} lignes, ${n} coups, ${erreurs} erreur(s)`);
process.exit(erreurs ? 1 : 0);
