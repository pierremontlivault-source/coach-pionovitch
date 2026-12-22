// Chessground garde en mémoire la position de l'échiquier à l'écran. Si un texte
// ou une bulle au-dessus change de taille, l'échiquier bouge sans que cette mémoire
// soit remise à jour : un clic tombe alors sur la case d'à côté. On l'efface donc
// juste avant chaque toucher / clic sur l'échiquier.
import { Chessground as CG } from 'chessground';

const courant = new WeakMap();

export function Chessground(el, config) {
  const api = CG(el, config);
  if (!courant.has(el)) {
    const vider = () => { try { courant.get(el)?.state.dom.bounds.clear(); } catch {} };
    el.addEventListener('touchstart', vider, { capture: true, passive: true });
    el.addEventListener('mousedown', vider, { capture: true, passive: true });
  }
  courant.set(el, api);
  return api;
}
