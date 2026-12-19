// Stockfish (WebAssembly, version « lite » mono-thread) lancé dans un Web Worker.
// Le moteur et son fichier .wasm sont intégrés à la page (aucun réseau nécessaire) :
// on remplace fetch() dans le worker pour lui donner directement les octets du .wasm.
import { SF_JS, SF_WASM } from './_sf.js';
import { tr } from './i18n.js';

function workerSource() {
  const pre =
    'var __b=atob("' + SF_WASM + '"),__u=new Uint8Array(__b.length);' +
    'for(var __i=0;__i<__b.length;__i++)__u[__i]=__b.charCodeAt(__i);__b=null;' +
    'self.fetch=function(){return Promise.resolve(new Response(__u,{status:200,headers:{"Content-Type":"application/wasm"}}))};\n';
  return pre + SF_JS;
}

function utf8ToB64(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export class Engine {
  constructor() {
    this.handler = null;
    this.ready = this._start();
  }

  _spawn(useData) {
    const src = workerSource();
    const url = useData
      ? 'data:text/javascript;base64,' + utf8ToB64(src)
      : URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    const w = new Worker(url);
    w.onmessage = (e) => {
      const line = typeof e.data === 'string' ? e.data : '';
      if (line && this.handler) this.handler(line);
    };
    return w;
  }

  async _start() {
    for (const useData of [false, true]) {
      try {
        this.w = this._spawn(useData);
        const failed = new Promise((_, rej) => { this.w.onerror = (e) => rej(e); });
        this.send('uci');
        await Promise.race([this._wait((l) => l === 'uciok', 30000), failed]);
        this.w.onerror = null;
        this.send('setoption name MultiPV value 2');
        this.mpv = 2;
        this.skill = 20;
        this.send('isready');
        await this._wait((l) => l === 'readyok', 30000);
        return true;
      } catch (e) {
        try { this.w && this.w.terminate(); } catch {}
        this.handler = null;
      }
    }
    throw new Error(tr('Le moteur Stockfish n\'a pas pu démarrer.', 'The Stockfish engine could not start.'));
  }

  send(cmd) { this.w.postMessage(cmd); }

  _wait(pred, timeout) {
    return new Promise((res, rej) => {
      const t = setTimeout(() => { this.handler = null; rej(new Error('timeout')); }, timeout);
      this.handler = (l) => { if (pred(l)) { clearTimeout(t); this.handler = null; res(l); } };
    });
  }

  newGame() {
    this.send('ucinewgame');
  }

  // Analyse pour la revue des parties : 2 meilleures lignes, pleine force.
  analyse(fen, depth, movetime) {
    return this.search(fen, { depth, movetime, multipv: 2, skill: 20 });
  }

  // Recherche générique, mise en file d'attente (une seule à la fois).
  // multipv = nombre de lignes ; skill = niveau de jeu Stockfish (0 à 20).
  // Résultat : { best, lines: [{ move, pv, cp | mate }] } du point de vue du camp qui a le trait.
  // chess960 = mode 960 (roque « roi prend tour ») ; searchmoves = coups autorisés (pièce imposée).
  search(fen, { depth = 12, movetime = 1500, multipv = 1, skill = 20, chess960 = false, searchmoves = null } = {}) {
    const run = () => new Promise((res) => {
      if (this.mpv !== multipv) { this.send('setoption name MultiPV value ' + multipv); this.mpv = multipv; }
      if (this.skill !== skill) { this.send('setoption name Skill Level value ' + skill); this.skill = skill; }
      if (!!this.c960 !== chess960) { this.send('setoption name UCI_Chess960 value ' + chess960); this.c960 = chess960; }
      const lines = {};
      const trace = []; // meilleur coup vu à chaque profondeur
      this.handler = (l) => {
        if (l.startsWith('info ') && l.includes(' pv ') && !l.includes('bound')) {
          const t = l.split(' ');
          const mi = t.indexOf('multipv');
          const k = mi >= 0 ? Number(t[mi + 1]) : 1;
          const si = t.indexOf('score');
          const line = { pv: t.slice(t.indexOf('pv') + 1) };
          line.move = line.pv[0];
          if (t[si + 1] === 'cp') line.cp = Number(t[si + 2]);
          else line.mate = Number(t[si + 2]);
          lines[k] = line;
          if (k === 1) trace[Number(t[t.indexOf('depth') + 1])] = line.move;
        } else if (l.startsWith('bestmove')) {
          this.handler = null;
          const out = [];
          for (let k = 1; k <= multipv; k++) if (lines[k]) out.push(lines[k]);
          res({ best: l.split(' ')[1], lines: out, trace });
        }
      };
      this.send('position fen ' + fen);
      this.send(`go depth ${depth} movetime ${movetime}${searchmoves && searchmoves.length ? ' searchmoves ' + searchmoves.join(' ') : ''}`);
    });
    const p = (this.queue || this.ready).then(run, run);
    this.queue = p.catch(() => {});
    return p;
  }

  stop() {
    if (this.handler) this.send('stop');
  }
}
