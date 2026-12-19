// Simule chaque niveau de battle : un « joueur » automatique (Blancs) contre l'ordinateur du niveau.
// Sert à vérifier que chaque niveau est gagnable et que la difficulté monte.
// Usage : node scripts/sim-battles.mjs [parties par niveau] [profondeur du joueur]
import { NIVEAUX_B, plateau, genMoves, make, etat, meilleurCoup } from '../web/battle.js';

const parties = +(process.argv[2] || 6);
const profJ = +(process.argv[3] || 3);
const seuls = process.argv[4] ? process.argv[4].split(',').map(Number) : null;
const bruitJ = +(process.argv[5] ?? 0.4);
for (const niv of NIVEAUX_B.filter((n) => !seuls || seuls.includes(n.id))) {
  let gagnes = 0; let coups = 0; let pertes = 0; let trop = 0; let promo = 0; let lent = 0; const t0 = Date.now();
  for (let k = 0; k < parties; k++) {
    const bd = plateau(niv);
    const depart = [...bd].filter((v) => v > 0).length;
    let fin = null; let n = 0;
    while (!fin) {
      if (n >= niv.max) { fin = 'lose'; trop++; break; }
      const mw = meilleurCoup(bd, 'w', profJ, bruitJ);
      if (mw != null) make(bd, mw);
      n++;
      fin = etat(bd);
      if (fin) break;
      const tb = Date.now();
      const mb = meilleurCoup(bd, 'b', niv.prof, niv.bruit);
      lent = Math.max(lent, Date.now() - tb);
      if (mb != null) make(bd, mb);
      fin = etat(bd);
      if (!genMoves(bd, 'w').length && !genMoves(bd, 'b').length) fin = 'lose';
    }
    if (fin === 'lose' && bd.slice(0, 8).includes(-1)) promo++;
    if (fin === 'win') { gagnes++; coups += n; pertes += depart - [...bd].filter((v) => v > 0).length; }
  }
  const ms = Math.round((Date.now() - t0) / parties);
  console.log(`Niveau ${niv.id} : ${gagnes}/${parties} gagnées` + (gagnes ? `, ${Math.round(coups / gagnes)} coups, ${(pertes / gagnes).toFixed(1)} pièce(s) perdue(s)` : '') + ` (défaites : ${promo} promotion, ${trop} trop de coups ; coup noir le plus lent ${lent} ms)`);
}
