// Captures d'écran Play Store (1080 x 1920) en français et en anglais + image de présentation (1024 x 500),
// prises avec Chrome headless sur l'appli embarquée (src/game/gameHtml.ts).
// Usage :  node scripts/captures-store.mjs   (après node scripts/build-game.mjs)
// Données de démonstration : scripts/captures-data.json (une partie analysée + une ronde de carrière).
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!chrome) throw new Error('Chrome ou Edge introuvable.');
const src = readFileSync(join(root, 'src/game/gameHtml.ts'), 'utf8');
const app = JSON.parse(src.slice(src.indexOf('= ') + 2, src.lastIndexOf(';')));
const data = JSON.parse(readFileSync(join(root, 'scripts/captures-data.json'), 'utf8'));

// ---------- Carrière de démonstration ----------
const P = ['Lucas', 'Arjun', 'Sofia', 'Diego', 'Wei', 'Amina', 'Lars', 'Camila', 'Kenji', 'Elena', 'Koffi', 'Priya', 'Marco', 'Noah', 'Greta'];
const N = ['Lindqvist', 'Raman', 'Moretti', 'Alvarez', 'Zhou', 'Diallo', 'Hartmann', 'Silva', 'Takeda', 'Novak', 'Mensah', 'Iyer', 'Ferreira', 'Brooks', 'Olsen'];
const C = ['NO', 'IN', 'IT', 'AR', 'CN', 'SN', 'DE', 'BR', 'JP', 'PL', 'CI', 'IN', 'PT', 'US', 'NL'];
const mondial = Array.from({ length: 50 }, (_, i) => ({ nom: `${P[i % 15]} ${N[(i * 7 + Math.floor(i / 15)) % 15]}`, pays: C[(i * 4) % 15], elo: 2835 - i * 5 }));
const rival = { nom: 'Mateo Brenner', pays: 'FR', elo: 2731, etat: 'actif', duels: [0.5], avatar: { peau: 1, cheveux: 0, coupe: 4, tenue: 5, lunettes: false } };
const joueurs = (tier, last) => {
  const l = [{ nom: 'Léa Moreau', pays: 'FR', elo: 2712, pts: 4.5, moi: true }];
  for (let i = 0; i < 7; i++) l.push({ ...mondial[8 + i * 3], pts: [4, 3.5, 3, 3, 2.5, 2, 1.5][i] });
  if (last) l[7] = { nom: rival.nom, pays: 'FR', elo: rival.elo, pts: 4.5, rival: true };
  return l;
};
const tournoi = (extra) => ({
  id: 'continental', nom: "Championnat d'Europe", emoji: '🌍', tier: 3, K: 24, rondes: 7, match: false, ronde: 0, resultats: [], fini: false,
  joueurs: joueurs(3), ordre: [1, 2, 3, 4, 5, 6, 7], ...extra,
});
function career(lang, extra = {}) {
  return {
    v: 2, prenom: 'Léa', nom: 'Moreau', pays: 'FR', avatar: { peau: 0, cheveux: 2, coupe: 1, tenue: 1, lunettes: true },
    elo: 2712, eloMax: 2724, mois: 31, bilan: { v: 61, n: 28, d: 17 },
    trophees: [
      { id: 'club-interne', nom: '', emoji: '🏆', rang: 1, date: '', mois: 2 }, { id: 'open-mineur', nom: '', emoji: '🏆', rang: 1, date: '', mois: 8 },
      { id: 'champ-national', nom: '', emoji: '🥈', rang: 2, date: '', mois: 14 }, { id: 'inter-majeur', nom: '', emoji: '🏆', rang: 1, date: '', mois: 26 },
    ],
    qualif: {}, champion: false, n1: false, mondial, tournoi: null, titre_GMI: true, titre_MI: true, titre_MF: true, titre_CM: true,
    story: { inbox: [], flags: { prodige: true, classe: true }, image: { humble: 1, confiant: 3, provoc: 1 }, nbT: 9 },
    rival, ...extra,
  };
}
const news = (lang) => (lang === 'en'
  ? { type: 'news', journal: 'The Chess Gazette', date: 'Aug 2028', titre: 'LÉA MOREAU WINS AGAIN', sous: 'The conqueror strikes again', texte: 'Nothing seems able to stop Léa. At the Masters Tournament, the decisive moments once again went the right way. With 2712 Elo points, the rise is impressing observers.', portraits: ['me'] }
  : { type: 'news', journal: 'La Gazette des Échecs', date: 'août 2028', titre: 'LÉA MOREAU ENCORE VAINQUEUR', sous: 'Le Grand tournoi des maîtres tombe dans son escarcelle', texte: 'Rien ne semble arrêter Léa. Au Grand tournoi des maîtres, elle a encore fait la différence dans les moments décisifs. Avec 2712 points Elo, sa progression impressionne les observateurs.', portraits: ['me'] });

function seed(lang, carriere) {
  const g = { ...data.morphy };
  if (lang === 'en') g.pgn = g.pgn.replace('Opéra de Paris', 'Paris Opera').replace('Duc de Brunswick et comte Isouard', 'Duke of Brunswick and Count Isouard'), g.black = 'Duke of Brunswick and Count Isouard';
  const set = {
    'analyse-echecs-langue': lang, 'analyse-echecs-reglages': { tone: 'moqueur', prof: 'normal', son: '0', plateau: 'brun' },
    'analyse-echecs-historique': [g],
  };
  if (carriere) set['analyse-echecs-carriere'] = carriere;
  const lines = Object.entries(set).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(JSON.stringify(v))});`).join('');
  // Windows n'a pas les drapeaux emoji (ils s'afficheraient « FR ») : on les retire des captures.
  const noFlags = `<script>new MutationObserver(function(){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(/[\\u{1F1E6}-\\u{1F1FF}]/u.test(n.nodeValue))n.nodeValue=n.nodeValue.replace(/[\\u{1F1E6}-\\u{1F1FF}]{2}\\s?/gu,'');}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});</script>`;
  return noFlags + `<script>(function(){let a=20261216;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};try{localStorage.clear();${lines}}catch(e){}})();</script>`;
}

// Scènes : [carrière ou null, script lancé après le chargement]
const Q = (s) => `document.querySelector(${JSON.stringify(s)})`;
const scenes = (lang) => ({
  '1-accueil': [null, ''],
  '2-coup-exceptionnel': [null, `${Q('#historyList [data-h]')}.click();setTimeout(()=>${Q('#movesStrip .mv[data-p="31"]')}.click(),300);`],
  '3-bilan': [null, `${Q('#historyList [data-h]')}.click();setTimeout(()=>${Q('#btnSummary')}.click(),300);`],
  '4-carriere': [career(lang), `${Q('#btnCareer')}.click();`],
  '5-journal': [career(lang, { story: { ...career(lang).story, inbox: [news(lang)] } }), `${Q('#btnCareer')}.click();`],
  '6-conference': [career(lang, { tournoi: tournoi({ press: 'pending', ronde: 5, resultats: [1, 0.5, 1, 1, 1].map((s, i) => ({ adv: mondial[8 + i * 3].nom, pays: mondial[8 + i * 3].pays, score: s, delta: s === 1 ? 7 : -1, moments: [] })) }) }), `${Q('#btnCareer')}.click();setTimeout(()=>{${Q('#hubList [data-resume]')}.click();setTimeout(()=>${Q('#prGo')}.click(),300);},300);`],
  '7-rival': [career(lang, { tournoi: tournoi({ id: 'grand-prix', emoji: '💎', ronde: 6, joueurs: joueurs(3, true), rivalFinale: true,
    resultats: [1, 0.5, 1, 1, 0.5, 0.5].map((s, i) => ({ adv: mondial[8 + i * 3].nom, pays: mondial[8 + i * 3].pays, score: s, delta: s === 1 ? 7 : -1, moments: [] })) }) }),
    `${Q('#btnCareer')}.click();setTimeout(()=>${Q('#hubList [data-resume]')}.click(),300);`],
  '8-explications': [career(lang, { tournoi: tournoi({ id: 'open-mineur', emoji: '📋', tier: 1, ronde: 1, resultats: [data.resultat] }) }),
    `${Q('#btnCareer')}.click();setTimeout(()=>{${Q('#hubList [data-resume]')}.click();setTimeout(()=>{${Q('.resRow.rvOk')}.click();setTimeout(()=>{${Q('#rvNext')}.click();${Q('#rvNext')}.click();${Q('#rvNext')}.click();},300);},300);},300);`],
});

const tmp = join(tmpdir(), 'pionovitch-captures');
mkdirSync(tmp, { recursive: true });
function shoot(file, html, w, h, scale = 2) {
  const page = join(tmp, file.replace(/[\\/]/g, '_') + '.html');
  writeFileSync(page, html);
  const png = join(root, 'store', file + '.png');
  mkdirSync(dirname(png), { recursive: true });
  rmSync(png, { force: true });
  const profile = join(tmp, 'profil');
  rmSync(profile, { recursive: true, force: true });
  spawnSync(chrome, ['--headless=new', '--hide-scrollbars', `--force-device-scale-factor=${scale}`, `--window-size=${w},${h}`, '--virtual-time-budget=9000',
    `--user-data-dir=${profile}`, `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 180000 });
  console.log(existsSync(png) ? `OK  ${file}` : `ECHEC  ${file}`);
}

for (const lang of ['fr', 'en']) {
  for (const [name, [car, setup]] of Object.entries(scenes(lang))) {
    const html = app.replace('<body>', '<body>' + seed(lang, car)).replace('</body>', `<script>setTimeout(function(){${setup}},500);</script></body>`);
    shoot(`${lang}/capture-${name}`, html, 540, 960);
  }
}

// Image de présentation 1024 x 500 : titre à gauche, coach à droite, échiquier en fond.
for (const lang of ['fr', 'en']) {
  const sub = lang === 'en' ? 'Analyse your games with a cheeky<br>old grandmaster · Career mode' : 'Analyse tes parties avec un vieux<br>maître sans pitié · Mode carrière';
  const banner = app.replace('<body>', '<body>' + seed(lang, null)).replace('</body>', `<style>
    body{overflow:hidden;background:#1E1A16;margin:0}
    .bn{position:fixed;left:0;top:0;width:512px;height:250px;transform:scale(2);transform-origin:0 0;z-index:99;background:radial-gradient(circle at 78% 55%,#3A2E22 0,#1E1A16 60%);overflow:hidden}
    .bn-grid{position:absolute;right:-40px;top:-40px;width:330px;height:330px;opacity:.13;background:repeating-conic-gradient(#E9C46A 0 25%,transparent 0 50%) 0 0/82px 82px;transform:rotate(12deg)}
    .bn-t{position:absolute;left:30px;top:30px;font-family:'Playfair Display',serif;font-weight:800;font-size:46px;line-height:1;color:#E9C46A}
    .bn-s{position:absolute;left:32px;top:134px;font-size:14px;line-height:1.45;color:#E8DCC4;font-weight:600}
    .bn-b{position:absolute;left:32px;bottom:24px;display:flex;gap:8px}
    .bn-b span{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;color:#fff;font:900 11px Arial}
    .bn-c{position:absolute;right:26px;bottom:-6px;width:190px}
  </style><script>setTimeout(function(){
    const d=document.createElement('div');d.className='bn';
    d.innerHTML='<div class="bn-grid"></div><div class="bn-t">Coach<br>Pionovitch</div><div class="bn-s">${sub}</div><div class="bn-b"><span style="background:#9B4DCA">!!!</span><span style="background:#1FB5AD">!!</span><span style="background:#7DB343">★</span><span style="background:#E5483B">??</span><span style="background:#111;box-shadow:0 0 0 2px #E8E2D6">???</span></div><div class="bn-c">'+document.querySelector('#homeCoach').innerHTML+'</div>';
    document.body.appendChild(d);
  },500);</script></body>`);
  shoot(`${lang}/feature-graphic`, banner, 1024, 500, 1);
}
