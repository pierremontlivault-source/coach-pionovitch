// Choix de la pièce quand un pion arrive au bout (feuille #playPromo), partagé par la carrière et l'analyse à la main.
const $ = (s) => document.querySelector(s);
let fin = null;

export function askPromotion(color) {
  return new Promise((res) => {
    const S = color === 'w' ? { q: '♕', r: '♖', b: '♗', n: '♘' } : { q: '♛', r: '♜', b: '♝', n: '♞' };
    const ov = $('#playPromo');
    $('#promoRow').innerHTML = Object.entries(S).map(([k, s]) => `<button data-p="${k}">${s}</button>`).join('');
    ov.classList.add('on');
    fin = (v) => { ov.classList.remove('on'); ov.onclick = null; fin = null; res(v); };
    ov.onclick = (e) => {
      const b = e.target.closest('[data-p]');
      if (b) fin(b.dataset.p);
      else if (e.target === ov) fin(null);
    };
  });
}
// Bouton retour : ferme la feuille si elle est ouverte (renvoie vrai dans ce cas).
export function annulerPromo() {
  if (!fin) return false;
  fin(null);
  return true;
}
