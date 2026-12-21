import { isEn, tr } from './i18n.js';
import { GENTIL_LABELS_EN, LABELS_EN, P_EN, VERDICT_EN } from './coachEn.js';
// Le coach : Grand-Maître Pionovitch, vieux maître moustachu. Dessin SVG avec expressions + répliques.

const SKIN = '#F1C6A0';
const SKIN_D = '#DDA47B';
const HAIR = '#F8F5EF';
const HAIR_S = '#CFC8BA';
const JACKET = '#3E5B46';
const JACKET_D = '#2B4232';
const INK = '#2A1E16';
const TEAR = '#8FD3FF';

const EXPR = {
  neutre: { brows: 'neutre', eyes: 'point', mouth: 'sourire' },
  content: { brows: 'haut', eyes: 'joie', mouth: 'sourire', blush: true },
  extase: { brows: 'tresHaut', eyes: 'etoile', mouth: 'grandSourire', blush: true, sparkles: true },
  fier: { brows: 'sceptique', eyes: 'clin', mouth: 'sourire' },
  pensif: { brows: 'sceptique', eyes: 'enHaut', mouth: 'plat', dots: true },
  doute: { brows: 'sceptique', eyes: 'point', mouth: 'vague', question: true },
  inquiet: { brows: 'inquiet', eyes: 'petit', mouth: 'triste', sweat: true },
  choque: { brows: 'tresHaut', eyes: 'grand', mouth: 'o', askew: true, hairUp: true, sweat: true },
  pleure: { brows: 'inquiet', eyes: 'pleure', mouth: 'vague', tears: true },
  triste: { brows: 'inquiet', eyes: 'point', mouth: 'triste' },
  sage: { brows: 'neutre', eyes: 'joie', mouth: 'sourire' },
  blase: { brows: 'bas', eyes: 'mi', mouth: 'plat' },
  bienveillant: { brows: 'inquiet', eyes: 'joie', mouth: 'sourire', blush: true, heart: true },
  furieux: { brows: 'colere', eyes: 'petit', mouth: 'triste', red: true, steam: true },
};

function brow(x, kind, flip) {
  const shape = 'M-21 4 L-24 -3 L-17 -4 L-18 -11 L-10 -9 L-8 -15 L-1 -10 L4 -15 L7 -9 L14 -12 L14 -5 L22 -5 L19 2 Q10 7 1 3 Q-9 8 -21 4Z';
  let dy = 0;
  let rot = 0;
  if (kind === 'haut') dy = -5;
  if (kind === 'tresHaut') dy = -11;
  if (kind === 'inquiet') { rot = -16; dy = -3; }
  if (kind === 'colere') { rot = 20; dy = 4; }
  if (kind === 'bas') dy = 5;
  if (kind === 'sceptique') { if (flip) { rot = 10; dy = 2; } else { dy = -9; rot = -6; } }
  const sx = flip ? -1 : 1;
  return `<g transform="translate(${x} 80) scale(${sx} 1) rotate(${rot}) translate(0 ${dy - 2})"><path d="${shape}" fill="${HAIR}" stroke="#A89F90" stroke-width="1.8" stroke-linejoin="round"/></g>`;
}

function eye(x, kind, right) {
  const y = 100;
  switch (kind) {
    case 'joie':
      return `<path d="M${x - 7} ${y + 2} Q${x} ${y - 7} ${x + 7} ${y + 2}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    case 'clin':
      return right
        ? `<path d="M${x - 7} ${y} Q${x} ${y - 6} ${x + 7} ${y}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
        : `<circle cx="${x}" cy="${y}" r="4.5" fill="${INK}"/><circle cx="${x + 1.5}" cy="${y - 1.5}" r="1.4" fill="#fff"/>`;
    case 'etoile': {
      const p = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 4 : 10;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        p.push((x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1));
      }
      return `<polygon points="${p.join(' ')}" fill="#F4B400" stroke="#C98A00" stroke-width="1"/>`;
    }
    case 'grand':
      return `<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="2.6" fill="${INK}"/>`;
    case 'mi':
      return `<circle cx="${x}" cy="${y + 2}" r="4.5" fill="${INK}"/><path d="M${x - 10} ${y + 1} L${x + 10} ${y + 1} L${x + 10} ${y - 12} L${x - 10} ${y - 12}Z" fill="${SKIN}"/><path d="M${x - 8} ${y + 1} L${x + 8} ${y + 1}" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
    case 'petit':
      return `<circle cx="${x}" cy="${y + 1}" r="3" fill="${INK}"/>`;
    case 'enHaut':
      return `<circle cx="${x + 3}" cy="${y - 4}" r="4.5" fill="${INK}"/>`;
    case 'pleure':
      return `<path d="M${x - 7} ${y - 2} Q${x} ${y + 5} ${x + 7} ${y - 2}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    default:
      return `<circle cx="${x}" cy="${y}" r="4.5" fill="${INK}"/><circle cx="${x + 1.5}" cy="${y - 1.5}" r="1.4" fill="#fff"/>`;
  }
}

function mouth(kind) {
  switch (kind) {
    case 'grandSourire':
      return '<path d="M84 143 Q100 170 116 143 Z" fill="#7A2E2E"/><path d="M89 147 Q100 151 111 147 L110 145 L90 145Z" fill="#fff"/>';
    case 'o':
      return '<ellipse cx="100" cy="152" rx="8" ry="11" fill="#5A2020"/>';
    case 'triste':
      return `<path d="M88 153 Q100 143 112 153" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    case 'vague':
      return `<path d="M86 150 q3.5 -4 7 0 t7 0 t7 0 t7 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    case 'plat':
      return `<path d="M90 149 L110 149" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    default:
      return `<path d="M88 146 Q100 156 112 146" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  }
}

function tufts(up) {
  const L = [[52, 82, 13], [45, 97, 12], [47, 70, 10], [57, 64, 9], [50, 110, 9]];
  if (up) L.push([40, 55, 11], [52, 46, 10], [62, 40, 8]);
  let s = '';
  for (const [x, y, r] of L) {
    s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${HAIR}" stroke="${HAIR_S}" stroke-width="1.2"/>`;
    s += `<circle cx="${200 - x}" cy="${y}" r="${r}" fill="${HAIR}" stroke="${HAIR_S}" stroke-width="1.2"/>`;
  }
  return s;
}

export function coachSVG(name = 'neutre') {
  const e = EXPR[name] || EXPR.neutre;
  const glasses = `<g ${e.askew ? 'transform="rotate(9 100 100) translate(0 4)"' : ''}>
    <circle cx="80" cy="100" r="15" fill="#fff" fill-opacity=".22" stroke="#4A3526" stroke-width="3"/>
    <circle cx="120" cy="100" r="15" fill="#fff" fill-opacity=".22" stroke="#4A3526" stroke-width="3"/>
    <path d="M95 99 Q100 94 105 99" fill="none" stroke="#4A3526" stroke-width="3"/>
    <path d="M65 98 L52 101 M135 98 L148 101" stroke="#4A3526" stroke-width="2.5"/>
    ${e.askew ? '<path d="M112 90 L119 99 L114 104 L124 111" fill="none" stroke="#fff" stroke-width="1.6"/>' : ''}
  </g>`;
  const extras = [];
  if (e.heart) extras.push('<path class="heart" d="M168 40 c-4 -7 -14 -4 -12 4 c1 5 8 9 12 13 c4 -4 11 -8 12 -13 c2 -8 -8 -11 -12 -4z" fill="#E86A7A" stroke="#B8475A" stroke-width="1.2"/>');
  if (e.red) extras.push('<ellipse cx="100" cy="100" rx="50" ry="58" fill="#E5483B" opacity=".28"/>');
  if (e.steam) extras.push('<g class="steam" fill="#E8E2D6" opacity=".9"><circle cx="34" cy="62" r="7"/><circle cx="26" cy="50" r="9"/><circle cx="22" cy="34" r="11"/><circle cx="166" cy="62" r="7"/><circle cx="174" cy="50" r="9"/><circle cx="178" cy="34" r="11"/></g>');
  if (e.blush) extras.push('<ellipse cx="66" cy="122" rx="8" ry="5" fill="#F28B82" opacity=".55"/><ellipse cx="134" cy="122" rx="8" ry="5" fill="#F28B82" opacity=".55"/>');
  if (e.sweat) extras.push(`<path class="sweat" d="M156 62 C151 71 150 77 156 78 C162 77 161 71 156 62Z" fill="${TEAR}" stroke="#4BA3D9" stroke-width="1"/>`);
  if (e.tears) extras.push(`<path class="tear" d="M75 108 q-3 18 1 40" fill="none" stroke="${TEAR}" stroke-width="5" stroke-linecap="round"/><path class="tear" d="M125 108 q3 18 -1 40" fill="none" stroke="${TEAR}" stroke-width="5" stroke-linecap="round"/>`);
  if (e.question) extras.push(`<text x="160" y="52" font-size="34" font-weight="800" fill="#F4B400" font-family="Georgia,serif" stroke="${INK}" stroke-width="1">?</text>`);
  if (e.dots) extras.push(`<g fill="${HAIR}" stroke="${HAIR_S}"><circle cx="158" cy="56" r="4"/><circle cx="168" cy="44" r="5.5"/><circle cx="181" cy="29" r="7.5"/></g>`);
  if (e.sparkles) extras.push('<g fill="#F4B400"><path d="M30 40 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/><path d="M170 30 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z"/><path d="M178 92 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/></g>');
  return `<svg viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg" class="coach-svg">
  <path d="M18 230 C24 190 56 172 100 170 C144 172 176 190 182 230 Z" fill="${JACKET}"/>
  <path d="M83 171 L100 206 L117 171 Z" fill="#FBF8F0"/>
  <path d="M82 171 L100 210 L86 230 L66 184Z M118 171 L100 210 L114 230 L134 184Z" fill="${JACKET_D}"/>
  <path d="M100 180 L83 171 L83 189Z M100 180 L117 171 L117 189Z" fill="#B23A3A"/><circle cx="100" cy="180" r="4.5" fill="#8E2C2C"/>
  <g transform="translate(140 196)"><circle r="7" fill="#E9C46A" stroke="#B8902F" stroke-width="1.2"/><path d="M-2.5 3 L-2.5 -1 L-4 -1 L-4 -3 L-1 -3 L-1 -5 L1 -5 L1 -3 L4 -3 L4 -1 L2.5 -1 L2.5 3Z" fill="#6B4E16"/></g>
  <rect x="87" y="148" width="26" height="26" rx="6" fill="${SKIN_D}"/>
  <ellipse cx="50" cy="108" rx="9" ry="13" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="1.5"/>
  <ellipse cx="150" cy="108" rx="9" ry="13" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="1.5"/>
  <ellipse cx="100" cy="100" rx="50" ry="58" fill="${SKIN}"/>
  <ellipse cx="84" cy="58" rx="15" ry="7" fill="#fff" opacity=".35" transform="rotate(-20 84 58)"/>
  <path d="M84 62 Q100 57 116 62 M86 69 Q100 65 114 69" fill="none" stroke="${SKIN_D}" stroke-width="2" stroke-linecap="round"/>
  ${tufts(e.hairUp)}
  ${eye(80, e.eyes, false)}${eye(120, e.eyes, true)}
  ${glasses}
  ${brow(80, e.brows, false)}${brow(120, e.brows, true)}
  <ellipse cx="100" cy="118" rx="11" ry="13" fill="${SKIN_D}"/><ellipse cx="96" cy="113" rx="3.5" ry="4" fill="#fff" opacity=".35"/>
  ${mouth(e.mouth)}
  <path d="M100 129 C92 122 78 122 70 130 C62 138 52 136 47 127 C49 142 66 149 80 143 C90 139 96 137 100 137 C104 137 110 139 120 143 C134 149 151 142 153 127 C148 136 138 138 130 130 C122 122 108 122 100 129Z" fill="${HAIR}" stroke="${HAIR_S}" stroke-width="1.5"/>
  <path d="M93 160 Q100 176 107 160 Q100 165 93 160Z" fill="${HAIR}" stroke="${HAIR_S}" stroke-width="1.2"/>
  ${extras.join('')}
</svg>`;
}

export const COACH_NAME = 'Maître Pionovitch';

// Classes de coups : libellé, symbole, couleur, expression et animation du coach.
export const CLASSES = {
  exceptionnel: { label: 'Coup exceptionnel', sym: '!!!', color: '#9B4DCA', expr: 'extase', anim: 'jump' },
  brillant: { label: 'Coup brillant', sym: '!!', color: '#1FB5AD', expr: 'extase', anim: 'jump' },
  genial: { label: 'Coup génial', sym: '!', color: '#4F8FD6', expr: 'extase', anim: 'jump' },
  mat: { label: 'Échec et mat', sym: '#', color: '#E0A526', expr: 'extase', anim: 'jump' },
  meilleur: { label: 'Meilleur coup', sym: '★', color: '#7DB343', expr: 'fier', anim: 'nod' },
  excellent: { label: 'Excellent', sym: '✓', color: '#8DBF55', expr: 'content', anim: 'nod' },
  bon: { label: 'Bon coup', sym: '✓', color: '#A3B888', expr: 'sage', anim: 'nod' },
  livre: { label: 'Théorie', sym: '≡', color: '#B08D6E', expr: 'sage', anim: '' },
  imprecision: { label: 'Imprécision', sym: '?!', color: '#E8C23A', expr: 'doute', anim: 'tilt' },
  erreur: { label: 'Erreur', sym: '?', color: '#F0913C', expr: 'inquiet', anim: 'shake' },
  gaffe: { label: 'Gaffe', sym: '??', color: '#E5483B', expr: 'choque', anim: 'faint' },
  catastrophe: { label: 'Coup catastrophique', sym: '???', color: '#111111', text: '#E8E2D6', ring: '#E8E2D6', expr: 'pleure', anim: 'faint' },
};

// En mode Gentil, les mauvais coups ont des noms qui encouragent au lieu de sanctionner.
const GENTIL_LABELS = {
  imprecision: { label: 'Presque !', sym: '≈' },
  erreur: { label: 'Il y avait mieux', sym: '↗' },
  gaffe: { label: 'Coup à revoir', sym: '↺' },
  catastrophe: { label: 'Grosse leçon', sym: '📚' },
};
export function classInfo(cls, tone) {
  let K = CLASSES[cls];
  if (isEn()) K = { ...K, label: LABELS_EN[cls] || K.label };
  if (tone === 'gentil' && GENTIL_LABELS[cls]) return { ...K, ...GENTIL_LABELS[cls], ...(isEn() ? { label: GENTIL_LABELS_EN[cls] } : {}) };
  return K;
}

const P = {
  moqueur: {
    exceptionnel: [
      "Trois points d'exclamation. TROIS. Je n'en avais jamais donné de ma vie !",
      "C'est… c'est le coup du siècle ! Il faut prévenir la presse !",
      "J'ai fait tomber mon thé, mes lunettes et mon dentier. En même temps.",
      "Ce coup sera enseigné dans les écoles. Avec mon nom dessus, en tant que coach.",
      "Attends… c'est toi, le champion du monde ? Non, sérieusement, montre-moi ta carte d'identité !",
      "Je pleure. Je ris. Je pleure encore. Quel coup !",
    ],
    brillant: [
      "Attends… c'est toi, le champion du monde ? Montre-moi ta carte d'identité !",
      "Magnifique ! J'en ai fait tomber mon dentier.",
      "Ce coup-là, je vais l'encadrer au-dessus de ma cheminée.",
      "Sacrifier ça ? Fou ! Génial ! Fou génial !",
      "En 60 ans de carrière, j'ai vu ça trois fois. Et deux fois, c'était moi.",
      "Qui t'a soufflé ce coup ? Avoue, il y a un ordinateur sous la table.",
      "Bravo ! Même ma moustache applaudit.",
      "Je pleure. De joie, pour une fois. Profite, ça ne durera pas.",
      "Tu offres une pièce comme on offre des chocolats. Et ça marche !",
      "Je retire tout ce que j'ai dit sur toi. Enfin… presque tout.",
      "Je vais raconter ce coup à tout le club. Personne ne va me croire.",
      "Sortez les feux d'artifice ! Ah, c'est déjà fait.",
    ],
    genial: [
      "Le seul coup qui tenait, et tu l'as trouvé. Coïncidence ? Je ne crois pas.",
      "Bien vu ! Tu marchais sur un fil et tu n'es pas tombé.",
      "Ah ! Voilà enfin l'élève que j'attendais.",
      "Joli ! Tout le reste perdait. Tu le savais, hein ? Hein ?",
      "Un coup précis comme ma montre à gousset.",
      "Excellent ! Je me ressers une tasse de thé pour fêter ça.",
      "Tu as trouvé l'aiguille dans la botte de foin. Bravo !",
    ],
    mat: [
      "ÉCHEC ET MAT ! Sortez les feux d'artifice !",
      "Mat ! Le roi adverse part en retraite anticipée.",
      "Et c'est terminé ! Je t'offre une médaille en chocolat.",
      "Mat ! Je n'ai plus rien à t'apprendre. Enfin, si, plein de choses. Mais bravo !",
    ],
    meilleur: [
      "Le meilleur coup. Même l'ordinateur est d'accord avec toi.",
      "Parfait. Rien à dire. Ça m'énerve un peu.",
      "C'est exactement ce que j'aurais joué. En 1974.",
      "Bien joué, petit scarabée.",
      "Coup parfait ! Tu as lu mon livre ou quoi ?",
      "Impeccable. Je n'ai même pas eu besoin de mes lunettes.",
      "Stockfish et toi, même combat.",
      "Voilà ! Quand tu veux, tu peux.",
      "Hop, le meilleur coup. Je note ça dans mon carnet.",
    ],
    excellent: [
      "Très bon coup. Pas parfait, mais je suis vieux, je ne chipote pas.",
      "Excellent ! Ma moustache frétille de satisfaction.",
      "Solide. Comme ma vieille chaise en chêne.",
      "Bien ! Tu progresses. Je suis presque fier.",
      "C'est propre, c'est net. Rien à signaler.",
    ],
    bon: [
      "Correct. Pas de quoi réveiller les voisins.",
      "Bon coup. Un peu tiède, comme mon thé.",
      "Ça passe. On dira que c'est du style.",
      "Pas mal. Il y avait mieux, mais je suis de bonne humeur.",
      "Un coup honnête. Comme moi. Enfin, presque.",
    ],
    livre: [
      "Du classique. Tout le monde a joué ça avant toi.",
      "Théorie ! Tu as révisé, je vois.",
      "Ouverture connue. Rien de nouveau sous le soleil.",
      "Coup de livre. Mon livre, d'ailleurs.",
      "On connaît. On a même écrit des encyclopédies dessus.",
    ],
    imprecision: [
      "Hmm… intéressant. Pas bon, mais intéressant.",
      "Tu as hésité, hein ? Moi aussi, en te regardant.",
      "Un peu approximatif. Comme ma vue sans lunettes.",
      "Ce n'est pas faux. Ce n'est pas juste non plus.",
      "Je lève un sourcil. Le gauche. C'est mauvais signe.",
      "Mouais. Je vais faire semblant de n'avoir rien vu.",
      "Tu as joué ça les yeux fermés ? Ouvre-les, la prochaine fois.",
    ],
    erreur: [
      "Aïe. Je sens une goutte de sueur couler sous ma calvitie.",
      "Erreur ! Même mon chat aurait vu mieux. Et il dort tout le temps.",
      "Oh là là… Il va me falloir une camomille.",
      "Tu étais où, là ? Dans la lune ?",
      "Ce coup, je vais faire comme s'il n'avait jamais existé.",
      "Ma moustache vient de se friser toute seule. De stress.",
      "Hmm. On en reparlera. Longtemps.",
      "Erreur. Je ne le dirai à personne. Sauf au club. Et à ma sœur.",
    ],
    catastrophe: [
      "Ce n'est plus une gaffe, c'est une catastrophe naturelle.",
      "Trois points d'interrogation. J'ai dû en inventer un troisième rien que pour toi.",
      "Appelez une ambulance. Pas pour toi : pour moi.",
      "Ce coup a fait trembler l'échiquier jusqu'en Sibérie.",
      "Je… je vais m'allonger. Réveille-moi quand ce sera fini.",
      "Même ton adversaire est gêné pour toi.",
    ],
    gaffe: [
      "NOOON ! Mes lunettes ! Mes lunettes ont explosé !",
      "Ta position vient de démissionner. Sans préavis.",
      "Je… je dois m'asseoir. Ah, je suis déjà assis. Je dois m'allonger.",
      "C'est une gaffe. Une vraie. Une belle. Une historique.",
      "Même un pigeon sur l'échiquier aurait mieux joué.",
      "J'appelle les pompiers. Ta position est en feu.",
      "Tu l'as fait exprès ? Dis-moi que tu l'as fait exprès.",
      "Je vais encadrer ce coup… dans ma salle des horreurs.",
      "Mes 60 ans de carrière viennent de défiler devant mes yeux.",
      "Qu'est-ce que c'était ? Non, ne réponds pas. Je ne veux pas savoir.",
      "Gaffe ! Ton adversaire te dit merci. Moi, je pleure.",
      "Tu avais pitié de ton adversaire ? C'est gentil. Mais non.",
    ],
  },
  // Mode Gentil : coach très bienveillant, qui encourage toujours. {best} = meilleur coup.
  gentil: {
    exceptionnel: [
      "Un coup exceptionnel ! C'est le genre de coup dont on se souvient toute sa vie.",
      "Je suis ému… Ce coup est un chef-d'œuvre. Bravo, du fond du cœur !",
      "Trois points d'exclamation ! Tu as joué comme les plus grands de l'histoire.",
      "Magnifique ! Ce coup mérite d'être montré à tout le monde.",
    ],
    brillant: [
      "Superbe sacrifice ! Tu as vu plus loin que ton adversaire.",
      "Coup brillant ! Tu peux être vraiment fier de toi.",
      "Quelle imagination ! C'est ça, la beauté des échecs.",
      "Bravo, très peu de joueurs auraient osé ce coup.",
      "Exceptionnel ! Tu as trouvé un coup de grand maître.",
      "Waouh ! Je suis tellement fier de toi. Ce coup est magnifique !",
      "Tu as vu ce que personne ne voyait. Bravo, champion !",
    ],
    genial: [
      "Très fort ! C'était le seul bon coup, et tu l'as trouvé.",
      "C'était le coup le plus difficile de la partie. Bravo !",
      "Tu as gardé ton calme sous la pression. Magnifique !",
      "Précis et courageux, j'adore !",
    ],
    mat: [
      "Échec et mat, bravo ! Tu l'as bien méritée, cette victoire.",
      "Mat ! Quelle belle conclusion, je suis fier de toi.",
      "Et voilà le mat ! Savoure ce moment, champion.",
    ],
    meilleur: [
      "Le meilleur coup, bravo !",
      "Exactement ce qu'il fallait jouer. Tu as l'œil !",
      "Parfait ! Continue comme ça, tu es sur la bonne voie.",
      "Très bon réflexe, je suis fier de toi.",
      "Tu joues comme un vrai maître sur ce coup-là !",
    ],
    excellent: [
      "Excellent coup ! Tu as bien compris la position.",
      "Très joli choix, bravo.",
      "Bien joué ! Tu progresses à vue d'œil.",
      "Super ! C'est presque le meilleur coup, il n'y a rien à redire.",
    ],
    bon: [
      "Bon coup ! Il y avait un tout petit peu mieux, mais c'est très bien.",
      "C'est un coup solide, bravo.",
      "Tu gardes une bonne position, continue comme ça.",
      "Bien ! Tu joues avec sérieux, ça se voit.",
    ],
    livre: [
      "Tu connais bien tes ouvertures, bravo !",
      "Coup classique et solide, très bien.",
      "C'est la théorie, et tu la maîtrises. Super !",
    ],
    imprecision: [
      "Pas mal du tout ! Il y avait juste un peu mieux : {best}.",
      "C'est une idée intéressante. {best} était un poil plus précis.",
      "Presque ! Tu étais tout près du meilleur coup, {best}.",
      "Ce n'est pas grave du tout, la partie continue. Pense à {best} la prochaine fois.",
      "Joli essai ! Il y avait un petit peu mieux avec {best}.",
    ],
    erreur: [
      "Il y avait de l'idée ! Mais {best} était plus fort.",
      "Ce n'est pas grave, tout le monde fait des erreurs. Ici, {best} était meilleur.",
      "Je vois ce que tu voulais faire, c'était courageux. {best} était plus solide.",
      "Pas de panique ! C'est en se trompant qu'on apprend. Regarde la flèche verte : {best}.",
      "Ton idée n'était pas mauvaise, mais il y avait mieux : {best}.",
    ],
    catastrophe: [
      "Ce coup a coûté cher, mais c'est celui qui t'apprendra le plus. Retiens {best} !",
      "Ça arrive à tout le monde, même aux grands maîtres. Respire : le meilleur coup était {best}.",
      "Dans le feu de l'action, c'était un piège très facile à manquer. Le bon coup était {best} : on le regarde ensemble ?",
    ],
    gaffe: [
      "Il y avait de l'idée, mais il y avait un meilleur coup à jouer : {best}.",
      "Oups ! Ça arrive même aux champions du monde. Le bon coup était {best}.",
      "Ne t'en veux pas, beaucoup de joueurs tombent dans ce piège. Regarde {best}.",
      "Respire, ce n'est qu'une partie ! La prochaine fois, tu penseras à {best}.",
      "La position était difficile. Le meilleur coup était {best} : retiens-le, il te servira !",
      "Tout le monde gaffe, même moi avec mes 60 ans d'échecs ! Le coup à jouer était {best}.",
      "Je suis sûr que tu avais un plan. Il y avait juste plus solide : {best}.",
    ],
  },
  adversaireGentil: {
    exceptionnel: ["Ton adversaire a sorti un coup exceptionnel. Personne n'aurait pu l'éviter !"],
    bien: ["Ton adversaire joue bien, mais tu tiens bon !", "Joli coup adverse. Reste concentré, tu peux le faire.", "Ton adversaire est solide. C'est une belle partie !"],
    brillant: ["Ton adversaire a trouvé un très beau coup. Ce n'est pas ta faute, c'était fort !"],
    imprecision: ["Ton adversaire hésite. C'est le moment de prendre confiance !"],
    erreur: ["Ton adversaire se trompe : regarde bien, il y a peut-être une occasion pour toi !"],
    catastrophe: ["Ton adversaire a fait une très grosse erreur. Une super occasion pour toi !"],
    gaffe: ["Ton adversaire vient de faire une gaffe. Belle occasion pour toi, cherche bien !"],
    mat: ["Défaite, mais tu as bien lutté. Chaque partie te rend plus fort !", "Ce n'est qu'une partie. La prochaine sera la bonne, j'en suis sûr !"],
  },
  specialGentil: {
    manque: ["Ton adversaire venait de te laisser une belle occasion. Pas facile à voir ! Regarde la flèche verte.","Il y avait un cadeau à saisir ici. Tu n'as rien perdu, mais la flèche verte va te plaire."],
    cadeauRate: [
      "Ton adversaire t'avait laissé une ouverture. Pas facile à voir, mais la prochaine fois, tu la repéreras !",
      "Il y avait une belle occasion ici. Regarde la flèche verte, tu vas apprendre un truc super.",
    ],
    missedMate: ["Il y avait un mat en {n} ! Pas évident à voir. Regarde la flèche verte, tu vas adorer."],
    debut: ["Je suis content de voir ta partie ! Appuie sur ▶, on regarde ça ensemble.", "Installe-toi bien. On va découvrir tes bonnes idées ! Appuie sur ▶."],
    accueil: [
      "Bonjour ! Je suis ravi de te voir. On regarde ta partie ensemble ?",
      "Chaque partie analysée te rend plus fort. Montre-moi la tienne !",
      "Te revoilà ! J'ai hâte de voir tes progrès.",
    ],
    reflexion: ["Je regarde ta partie avec attention…", "Je vois déjà de bonnes idées !", "Je prépare mes conseils…", "Hmm, intéressant… *sourit*"],
  },
  // Mode Extrême (déconseillé aux âmes sensibles). « | » = faux compliment en deux temps :
  // la 1re partie s'affiche avec un coach ravi, puis la 2e tombe avec un coach blasé.
  extreme: {
    exceptionnel: [
      "Trois points d'exclamation. Je vérifie si Stockfish n'est pas en panne.",
      "Exceptionnel. Je ne dirai rien de méchant. Pour une fois. Profite, ça ne reviendra jamais.",
      "OK. C'est génial. Et je suis furieux que ce soit toi qui l'aies joué.",
      "Qui a pris ton téléphone ? Rends-le à son propriétaire, celui qui a joué ça.",
    ],
    brillant: [
      "Un coup brillant. Toi. Je vérifie s'il n'y a pas une caméra cachée.",
      "Bon. Même une horloge cassée donne l'heure juste deux fois par jour.",
      "Brillant ? Ton doigt a glissé, avoue.",
      "Profite bien, tu n'en reverras pas avant 2040.",
      "Je vais appeler l'arbitre. C'est trop beau pour être honnête.",
      "Bravo. Note la date, c'est un jour historique. Et le dernier.",
    ],
    genial: [
      "Le seul bon coup. Même un écureuil aveugle trouve une noisette de temps en temps.",
      "Tu as trouvé. Je ne sais pas comment. Toi non plus, d'ailleurs.",
      "Correct. Ne t'habitue pas aux compliments, c'était le dernier.",
      "Bien joué. C'est fou ce que la chance peut faire.",
      "Je suis surpris, c'était le seul bon coup et tu l'as trouvé. Tu as copié sur quelqu'un ?",
      "Bon, d'accord, c'était fort. Mais tu avais vraiment besoin de vingt minutes pour ça ?",
    ],
    mat: [
      "Mat. Ton adversaire devait être encore pire que toi. Chapeau, c'était pas gagné.",
      "Échec et mat. Je ne te félicite pas : il jouait aussi mal que toi.",
      "Mat ! Enfin, c'est fini. J'ai failli mourir d'ennui.",
    ],
    meilleur: [
      "Le meilleur coup. Tu l'as joué au hasard, avoue.",
      "Bon coup. Tu veux une médaille ? Il n'y en a pas.",
      "Même une horloge cassée a raison deux fois par jour.",
      "Parfait. Note-le quelque part, ça ne se reproduira pas.",
      "Tu as joué comme Stockfish. Une fois. Sur trente coups.",
      "Waouh ! Enfin un beau coup !|… Bon, c'est vrai, il est bon. Ça m'énerve.",
      "Je suis surpris : ton coup est bon. Sûrement un coup de chance.",
      "C'est sûrement ce que j'aurais fait. Mais c'était facile à trouver.",
      "Oui, c'est le meilleur coup. Mais tu avais vraiment besoin de réfléchir autant pour ça ?",
      "Bravo, tu as trouvé le coup évident. Tu veux qu'on organise une fête ?",
      "Bon coup. Je le note, au cas où ça ne se reproduirait jamais.",
    ],
    excellent: [
      "Pas mauvais. Je dirais même… non, je ne dirai rien.",
      "Excellent coup. Pour un débutant de six ans.",
      "Mouais. Mon poisson rouge l'aurait trouvé aussi. Mais il est doué, lui.",
      "Ça va. N'en fais pas une affaire d'État.",
      "Oui, pas mal. Mais tu avais vraiment besoin de réfléchir autant pour faire ça ?",
      "Je suis surpris, ton coup est bon. Sûrement un coup de chance.",
      "C'est sûrement ce que j'aurais fait. Mais bon, c'était facile à trouver.",
      "Bien joué. Ton adversaire t'a un peu aidé, quand même.",
      "Correct. Même ton chat aurait cliqué au même endroit.",
    ],
    bon: [
      "Bof. Le genre de coup qu'on oublie aussitôt.",
      "Ni bon ni mauvais. Juste triste.",
      "Un coup tiède. Comme ta carrière aux échecs.",
      "Waouh ! Enfin un beau coup !|… Non, je rigole. C'est juste moyen.",
      "Oui, pas mal. Mais tu avais vraiment besoin de réfléchir autant pour faire ça ?",
      "Je suis surpris, ce n'est pas mauvais. Sûrement un coup de chance.",
      "Pas mal. Un enfant de huit ans l'aurait trouvé en deux secondes, mais pas mal.",
    ],
    livre: [
      "Tu récites la théorie. Dommage que tu ne la comprennes pas.",
      "Coup de livre. Profite, c'est le seul moment où tu joues bien.",
      "Bravo, tu sais copier. Le vrai test arrive dans trois coups.",
    ],
    imprecision: [
      "Waouh ! Enfin un beau coup !|… Non, je rigole. C'est pourri.",
      "Imprécis. Comme tout ce que tu fais.",
      "Tu as réfléchi avant de jouer ça ? Ne réponds pas, je connais la réponse.",
      "C'est ça, ton plan ? Tu appelles ça un plan ?",
      "Ma grand-mère aurait trouvé mieux. Et elle jouait aux dames.",
      "Alerte, coup pourri. Je répète : COUP POURRI.",
      "Sérieusement ? Tu as un abonnement aux coups moyens ?",
      "C'est pas une erreur, c'est pire : c'est mou.",
      "Joli coup !|… Joli comme un parking sous la pluie.",
      "Tu pousses du bois. Ça s'appelle pas jouer aux échecs, ça.",
      "Encore un coup comme ça et je change d'élève.",
    ],
    erreur: [
      "C'est une blague ? Dis-moi que c'est une blague.",
      "Erreur. Je suis déçu. Pas surpris, hein. Juste déçu.",
      "Superbe coup !|… Pour ton adversaire.",
      "Tu joues dans quelle équipe, exactement ?",
      "J'ai vu des pigeons jouer plus intelligemment. Et ils renversaient les pièces.",
      "Je vais aller pleurer dans la cuisine. Ne me suis pas.",
      "Alerte, coup pourri. C'est une blague ??? Dégage.",
      "Arrête les échecs. Franchement. C'est pas pour toi.",
      "Tu as joué ça les yeux fermés ? Rouvre-les, par pitié.",
      "Bravo !|… Bravo d'avoir réussi à trouver un coup aussi nul.",
      "Pose ce téléphone. Lentement. Et éloigne-toi de l'échiquier.",
      "Même le pion en a honte. Regarde-le, il rougit.",
      "Je t'ai appris quoi, moi ? Rien, visiblement.",
    ],
    catastrophe: [
      "Catastrophe. Je n'ai pas d'autre mot. Si, j'en ai un : NUL.",
      "Tu ne pouvais pas faire pire. J'ai vérifié : c'était littéralement le pire coup possible.",
      "Waouh, un coup historique !|… Historiquement catastrophique. Désinstalle les échecs.",
      "Je porte le deuil de ta partie. Tenue noire obligatoire.",
      "Même en jouant au hasard, il fallait de la malchance pour trouver ça.",
      "ALERTE ROUGE. Coup pourri détecté. Évacuez l'échiquier.",
      "C'est une blague ??? Dégage. Non, vraiment, dégage.",
      "Arrête les échecs. Mets-toi au Uno. Et encore, je ne suis pas sûr.",
      "Je viens d'appeler la Fédération. Ils te retirent ton échiquier.",
      "Ce coup, c'est un crime. Et je suis témoin.",
      "Magnifique !|… Magnifiquement catastrophique. Rends-moi mes 20 ans de coaching.",
      "Tu as perdu la partie, ma patience et mon respect. En un seul coup. Record.",
    ],
    gaffe: [
      "C'est une blague… Tu ne pouvais pas faire pire. Non. Vraiment pas.",
      "Waouh ! Enfin un beau coup !|… Non, je rigole. C'est pourri. C'est même le pire coup de la partie.",
      "Magnifique ! Sublime ! Historique !|… Historiquement nul, je veux dire.",
      "Je démissionne. Pas de la partie : de mon poste de coach.",
      "Félicitations, tu viens d'inventer une nouvelle façon de perdre.",
      "Range l'échiquier. Range-le loin. Très loin.",
      "Ce coup devrait être interdit par la Fédération.",
      "J'ai 82 ans, et tu viens de m'en enlever dix.",
      "Si la gaffe était un sport olympique, tu aurais l'or.",
      "Alerte, coup pourri. C'est une blague ??? Dégage.",
      "Arrête les échecs, c'est pas pour toi. Essaie la pétanque.",
      "Tu viens d'offrir une pièce. Tu fais des cadeaux à tout le monde comme ça ?",
      "Non. Non non non. NON. Retourne d'où tu viens.",
      "Sublime !|… Sublime gaffe. Je l'encadre et je la mets aux toilettes.",
      "Je ferme les yeux, je compte jusqu'à trois, et tu as disparu de ma vue.",
      "Ton adversaire te remercie. Moi, je te renie.",
      "Tu joues pour l'autre équipe ? Dis-le, au moins.",
    ],
  },
  adversaireExtreme: {
    exceptionnel: ["Ton adversaire a joué un chef-d'œuvre. Toi, tu as servi de décor."],
    bien: ["Ton adversaire joue bien. Lui, au moins.", "Coup solide en face. Prends des notes, ça te changera.", "Il sait jouer. Contrairement à certains."],
    brillant: ["Ton adversaire est brillant. Toi, tu es juste… là.", "Il joue comme un maître. Toi, comme un meuble."],
    imprecision: ["Ton adversaire se trompe un peu. Tu ne vas rien voir, comme d'habitude."],
    erreur: ["Erreur adverse ! Je parie que tu ne vas pas la punir.", "Il se trompe. Allez, rate l'occasion, je te connais."],
    catastrophe: ["Ton adversaire a fait une catastrophe. Allez, je parie que tu vas en faire une aussi."],
    gaffe: ["Ton adversaire t'offre la partie. Allez, rate-la, je sais que tu en es capable.", "CADEAU ! On parie combien que tu ne le vois pas ?"],
    mat: ["Mat. Tu t'es fait écraser. Ça ne m'étonne absolument pas.", "Échec et mat. Ton roi a fui la partie. Tu aurais dû faire pareil."],
  },
  specialExtreme: {
    manque: ["Il t'a tendu la victoire sur un plateau, et tu as regardé le plafond. Au moins, tu n'as rien cassé.","Une occasion en or, et tu passes à côté. Tu collectionnes les regrets ?"],
    cadeauRate: [
      "Il t'avait offert la victoire… et tu l'as rendue. C'est presque de l'art.",
      "Le cadeau était sous ton nez. Tu as préféré regarder ailleurs. Classique.",
    ],
    missedMate: ["Mat en {n}. MAT EN {n} ! Et toi tu… Non. Je n'ai même plus la force."],
    debut: ["Allez, montre-moi le carnage. Appuie sur ▶, si tu l'oses.", "J'ai préparé un seau, au cas où. Appuie sur ▶."],
    accueil: [
      "Encore toi ? Je pensais que tu avais arrêté les échecs. Dommage.",
      "Mode extrême activé. Accroche-toi, je ne ferai aucun cadeau.",
      "Montre-moi ta partie. Je promets d'être horrible.",
    ],
    reflexion: [
      "Je cherche un bon coup dans ta partie… je cherche encore…",
      "Mes yeux saignent. Je continue quand même.",
      "Hmm… non… non… NON.",
      "Je compte tes fautes. Ma calculatrice chauffe.",
    ],
  },
  adversaire: {
    exceptionnel: ["Ton adversaire vient de jouer le coup du siècle. Contre toi. Pas de chance.", "Trois points d'exclamation… pour ton adversaire. Ça fait mal."],
    bien: [
      "Ton adversaire joue bien. Méfiance.",
      "Coup solide d'en face.",
      "Il sait jouer, celui-là.",
      "Rien à redire sur ce coup adverse.",
      "Ton adversaire ne te fait pas de cadeau.",
    ],
    brillant: ["Ouch. Ton adversaire a sorti le grand jeu.", "Coup brillant… mais pas pour toi.", "Ton adversaire a trouvé une perle. Ça pique."],
    imprecision: ["Ton adversaire tâtonne. Profites-en !", "Petite imprécision en face. Ouvre l'œil."],
    erreur: ["Ton adversaire se trompe ! Il y a quelque chose à prendre.", "Erreur adverse ! À toi de la punir."],
    catastrophe: ["Ton adversaire vient de s'autodétruire. Il ne te reste qu'à ramasser les morceaux !"],
    gaffe: [
      "CADEAU ! Ton adversaire vient de gaffer. Ne refuse pas !",
      "Ton adversaire a gaffé. Tu l'as vu, j'espère ?",
      "Il vient de t'offrir la partie sur un plateau d'argent.",
    ],
    mat: ["Mat. Ton roi est tombé. On en rejoue une ?", "Échec et mat… pour lui. Courage !"],
  },
  special: {
    manque: ["Ton adversaire t'offrait un cadeau, et tu ne l'as même pas ouvert. Au moins, tu n'as rien perdu.","Occasion manquée ! Il venait de se tromper. Regarde la flèche verte.","Il y avait une belle affaire à faire ici. Tu es passé devant la vitrine sans entrer."],
    cadeauRate: [
      "Il t'avait fait un cadeau, et tu le lui as rendu. Quelle politesse !",
      "Ton adversaire avait gaffé… et tu n'as rien vu. Je m'arrache les trois cheveux qui me restent.",
      "Le cadeau était sous ton nez. Tu l'as renvoyé à l'expéditeur.",
    ],
    missedMate: [
      "Il y avait un mat en {n} ! Un MAT ! Je vais m'évanouir.",
      "Mat en {n} disponible, et tu as préféré faire autre chose. Fascinant.",
    ],
    debut: [
      "Allez, voyons ce chef-d'œuvre. Avance coup par coup avec ▶.",
      "Installe-toi, je prends mes lunettes. Appuie sur ▶ pour commencer.",
      "Montre-moi ce que tu as fait. Sois honnête, je verrai tout de toute façon.",
    ],
    accueil: [
      "Ah, un nouvel élève ! Montre-moi ta partie, je ne mords pas. Enfin, rarement.",
      "Bonjour ! J'ai 60 ans d'échecs derrière moi et du thé chaud. Montre-moi ta partie.",
      "Encore toi ! Qu'as-tu fait à ce pauvre échiquier cette fois ?",
      "Assieds-toi. Une partie à analyser ? J'ai sorti mes lunettes.",
    ],
    reflexion: [
      "Hmm… *ajuste ses lunettes*",
      "Je calcule. Ne me parle pas.",
      "Intéressant… très intéressant…",
      "Je vois des choses. Des choses terribles. Et des jolies aussi.",
      "Je consulte mon vieux pote Stockfish…",
      "Attends, je relis ce coup. Non, c'est bien ce que je crains.",
      "*se lisse la moustache*",
    ],
  },
};

// Répliques supplémentaires (ajoutées aux listes ci-dessus).
const EXTRA = {
  moqueur: {
    exceptionnel: [
      "Je viens d'envoyer un pigeon voyageur à la Fédération. Ce coup doit être homologué.",
      "Mon cœur de vieillard a fait un double salto. Ne refais pas ça trop souvent.",
    ],
    brillant: [
      "Un sacrifice ! Et il tient ! Je dois réviser mon opinion sur toi. Légèrement.",
      "Ce coup a du panache. Moi aussi j'avais du panache, en 1962.",
      "Tu as donné une pièce et tu as gagné la partie. Ça s'appelle le génie. Ou la chance. Je vote génie.",
    ],
    genial: [
      "Tout le monde aurait raté ça. Sauf toi. Et moi, évidemment.",
      "Précis comme un horloger suisse. Un horloger qui aurait bu du café, mais précis.",
      "J'avais préparé un discours pour ta défaite. Je le range.",
    ],
    mat: [
      "Mat ! Je vais l'annoncer au club avec ma trompette.",
      "Le roi adverse est tombé. Une minute de silence. Bon, ça suffit.",
    ],
    meilleur: [
      "Le meilleur coup. Je commence à m'inquiéter : tu deviens bon.",
      "Exactement ça. J'ai failli renverser mon thé de surprise.",
      "Coup parfait. Je l'ajoute à ma liste. Elle est courte, ta liste.",
      "Rien à corriger. C'est vexant pour un coach.",
      "Bien ! Ma moustache approuve, et elle est très exigeante.",
      "Le coup juste. Comme quoi, les miracles existent.",
    ],
    excellent: [
      "Très bien ! Je range mon stylo rouge.",
      "Joli. Pas le coup du siècle, mais un très bon coup du mardi.",
      "Bon réflexe. Tu as dû écouter mes conseils, pour une fois.",
      "Propre. On dirait presque que tu sais ce que tu fais.",
    ],
    bon: [
      "C'est jouable. Pas inoubliable, mais jouable.",
      "Un coup sage. Un peu trop sage, peut-être.",
      "Mouais, ça ira. Je ne vais pas me fâcher pour si peu.",
      "Correct. Ton adversaire ne va pas trembler, mais correct.",
      "Ça tient debout. Comme moi le matin : de justesse.",
    ],
    imprecision: [
      "Tu as joué à côté de la plaque. Pas loin, mais à côté.",
      "Il y avait mieux. Il y a toujours mieux. Mais là, il y avait vraiment mieux.",
      "Ce coup me fait froncer les sourcils. Et j'ai de gros sourcils.",
      "Pas terrible. Pas grave non plus. Mais pas terrible.",
    ],
    erreur: [
      "Tu viens de donner des idées à ton adversaire. Il n'en demandait pas tant.",
      "Erreur ! Je vais devoir rallonger ma séance de yoga.",
      "Tu as vu un fantôme sur l'échiquier ? Parce que ce coup fait peur.",
      "Mon dentier vient de grincer. Ce n'est jamais bon signe.",
      "Ce coup, c'est un peu comme mettre du sel dans le café.",
    ],
    gaffe: [
      "Gaffe ! Je crois que ton adversaire a dû se pincer pour y croire.",
      "Tu viens d'offrir un cadeau de Noël en avance.",
      "Je ferme les yeux. Je compte jusqu'à dix. C'est toujours là.",
      "Ce coup, je ne le montrerai à personne. Par respect pour toi.",
      "Ta position avait de l'avenir. Elle avait.",
    ],
    catastrophe: [
      "Même en cherchant le pire coup exprès, peu de gens l'auraient trouvé. Bravo, dans un sens.",
      "Je viens de vieillir de vingt ans. J'en ai déjà quatre-vingts.",
      "Les historiens étudieront ce coup. En cours d'horreur.",
    ],
  },
  gentil: {
    exceptionnel: ["Je n'ai pas de mots… C'est un coup de légende. Bravo !", "Tu viens de jouer un coup qu'on raconte aux jeunes joueurs. Félicitations !"],
    brillant: ["Quel courage ! Tu as fait confiance à ton calcul, et tu avais raison.", "Un sacrifice parfaitement calculé. Je suis épaté !", "C'est ce genre de coup qui fait aimer les échecs. Merci !"],
    genial: ["Bravo ! Tu as trouvé le seul chemin, comme un vrai professionnel.", "Sous la pression, tu as trouvé le coup juste. C'est une qualité rare !", "Je suis vraiment impressionné par ta précision."],
    mat: ["Mat ! Tu as conclu comme un champion. Félicitations !", "Bravo pour ce mat, tu l'as construit coup après coup !"],
    meilleur: ["Le coup parfait ! Tu as tout compris.", "Bravo, c'est exactement le coup des grands joueurs.", "Superbe ! Tu as vu juste.", "Encore le meilleur coup ! Tu es en forme aujourd'hui.", "C'est précis et intelligent, bravo !"],
    excellent: ["Très bon choix ! Tu as le sens de la position.", "Bravo, c'est un coup de joueur expérimenté.", "Très joli ! Tu prends confiance, ça se voit.", "Excellent ! Tu as bien pesé ta décision."],
    bon: ["C'est un coup raisonnable, bravo.", "Bien vu ! Tu gardes le contrôle.", "C'est solide. Petit à petit, tu construis ta victoire.", "Bon choix ! La position reste saine."],
    imprecision: ["Tu y étais presque ! {best} était juste un peu plus fort.", "Bonne intuition ! La petite nuance, c'était {best}.", "C'est loin d'être mauvais. Avec {best}, c'était encore mieux !"],
    erreur: ["Ne t'inquiète pas, la partie est encore longue. {best} était plus fort ici.", "C'est en essayant qu'on progresse ! Le coup à retenir : {best}.", "Tu avais une idée, et c'est déjà bien. {best} allait plus loin."],
    gaffe: ["Personne n'est parfait, même pas les champions ! Le bon coup était {best}.", "Ce n'est qu'un petit accident de parcours. Retiens {best}, tu le verras la prochaine fois.", "Allez, on ne se décourage pas ! {best} était le coup à jouer."],
    catastrophe: ["C'est une erreur qui arrive à tout le monde, je t'assure. Retiens {best} et on repart !", "On a tous vécu ce genre de moment. Le bon coup était {best} : la prochaine fois sera la bonne."],
  },
  extreme: {
    exceptionnel: ["Exceptionnel. Je suppose que même un singe tapant au hasard finit par écrire un poème.", "Bon. C'était magnifique. Je ne te le redirai jamais, alors enregistre-le."],
    brillant: ["Brillant. Je vais vérifier ton historique de recherche.", "Waouh ! Quel coup !|… Je n'arrive pas à trouver quoi critiquer. C'est insupportable.", "Tu as sacrifié une pièce et ça marche. Moi, je sacrifie ma patience et ça ne marche pas."],
    genial: ["Le seul coup qui tenait. Tu as dû tomber dessus en éternuant.", "Bien vu. Je suis presque déçu de ne pas pouvoir te crier dessus.", "Ah, tu as trouvé. La prochaine fois, trouve-le plus vite."],
    mat: ["Mat. Ne fais pas cette tête-là, tout le monde peut mater un mauvais joueur.", "Mat. Bon. Tu veux un câlin ? Non. Moi non plus."],
    meilleur: ["Meilleur coup. Tu as copié sur ton voisin ?", "C'est bon. Ne souris pas, ça m'agace.", "Ah, enfin ! Il t'a fallu combien de parties pour en arriver là ?", "Bien. Maintenant, refais-le dix fois de suite et on en reparle.", "Le meilleur coup. Je vais quand même trouver quelque chose à redire. Laisse-moi chercher."],
    excellent: ["Excellent… pour toi. Pour un vrai joueur, ce serait normal.", "Pas mal. J'en ai vu des meilleurs. Dans un livre pour enfants.", "Ça va. Tu ne vas pas non plus te faire tatouer ce coup."],
    bon: ["Coup moyen pour joueur moyen. Tout est cohérent.", "Ça passe. Comme un train de banlieue en retard.", "C'est pas faux. C'est juste sans intérêt.", "Bof. On dirait un coup joué entre deux bâillements."],
    imprecision: ["Tu as le droit de réfléchir, tu sais. C'est gratuit.", "Encore un coup approximatif. Tu fais une collection ?", "Imprécision. Ton adversaire te remercie poliment."],
    erreur: ["Erreur. J'ai envie de jeter l'échiquier par la fenêtre. Et toi avec.", "Tu as joué ça avec les coudes ?", "Bravo, tu viens de rendre ton adversaire heureux. C'est ta bonne action du jour.", "Je respire… je respire… Non, ça ne marche pas."],
    gaffe: ["Je ne suis pas en colère. Je suis juste… non, je suis en colère.", "Tu viens d'écrire « je perds » en langage échecs.", "Ce coup a fait pleurer ma moustache.", "Félicitations, tu as trouvé le bouton « autodestruction »."],
    catastrophe: ["Tu as réussi l'impossible : faire pire que d'habitude.", "Je vais encadrer ce coup. Pour me rappeler pourquoi je bois.", "Le pire coup de la position. Tu as un talent, au moins un."],
  },
};
for (const [tone, cats] of Object.entries(EXTRA)) for (const [cat, lines] of Object.entries(cats)) P[tone][cat].push(...lines);
// Réplique demandée pour les coups exceptionnels, dans toutes les humeurs (Sérieux : voir moveLine).
const ART = ['À ce niveau, c\'est de l\'art.', 'At this level, it is art.'];
for (const tone of ['moqueur', 'gentil', 'extreme']) { P[tone].exceptionnel.push(ART[0]); P_EN[tone].exceptionnel.push(ART[1]); }

// Tirage sans répétition : on évite les répliques utilisées récemment dans la même liste.
const recent = new WeakMap();
function pickFrom(list) {
  if (!list || !list.length) return '';
  if (list.length === 1) return list[0];
  const r = recent.get(list) || [];
  const keep = Math.min(r.length, Math.max(1, Math.floor(list.length * 0.6)));
  const avoid = new Set(r.slice(r.length - keep));
  const pool = list.map((_, i) => i).filter((i) => !avoid.has(i));
  const i = pool[Math.floor(Math.random() * pool.length)];
  r.push(i);
  if (r.length > 30) r.shift();
  recent.set(list, r);
  return list[i];
}
export { pickFrom as pickFresh };

// Répliques dans la langue actuelle.
const PL = () => (isEn() ? P_EN : P);

// Humeur « Sérieux » (celle du premier lancement) : accueil et analyse sans moquerie.
const SERIEUX = [{
  accueil: ['Bonjour. Choisis une activité : jouer, analyser une partie ou t\'entraîner.', 'Bienvenue. Importe une partie à analyser, ou joue contre moi.', 'Bonjour. Que veux-tu travailler aujourd\'hui ?'],
  debut: ['Appuie sur ▶ pour parcourir la partie coup par coup.', 'Analyse prête. Avance avec ▶.'],
  reflexion: ['Analyse de la partie en cours…', 'J\'examine chaque position…', 'Je compare tes coups aux meilleurs coups…'],
}, {
  accueil: ['Hello. Choose an activity: play, analyse a game or train.', 'Welcome. Import a game to analyse, or play against me.', 'Hello. What would you like to work on today?'],
  debut: ['Press ▶ to go through the game move by move.', 'Analysis ready. Step forward with ▶.'],
  reflexion: ['Analysing the game…', 'Examining each position…', 'Comparing your moves with the best moves…'],
}];

export function specialLine(key, vars = {}, tone) {
  if (tone === 'serieux' && SERIEUX[0][key]) return pickFrom(SERIEUX[isEn() ? 1 : 0][key]);
  const P = PL();
  const alt = tone === 'extreme' ? P.specialExtreme : tone === 'gentil' ? P.specialGentil : null;
  const src = alt && alt[key] ? alt : P.special;
  return pickFrom(src[key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

// Réplique du coach pour un coup. own = coup du joueur ; tone = moqueur | gentil | serieux.
export function moveLine(c, own, tone, extraBest) {
  const K = classInfo(c.cls);
  const P = PL();
  if (tone === 'serieux') {
    if (c.cls === 'exceptionnel') return ART[isEn() ? 1 : 0];
    if (c.flags && c.flags.manque) return tr('Occasion manquée : l\'adversaire venait de faire une faute.', 'Missed chance: your opponent had just made a mistake.') + (c.best ? tr(' Meilleur coup : ', ' Best move: ') + c.best + '.' : '');
    let s = K.label + '.';
    if (!['meilleur', 'livre', 'mat', 'brillant', 'genial', 'exceptionnel'].includes(c.cls) && c.best) s += tr(' Meilleur coup : ', ' Best move: ') + c.best + '.';
    return s;
  }
  if (own) {
    if (c.flags.missedMate) return specialLine('missedMate', { n: c.flags.missedMate }, tone);
    if (c.flags.cadeauRate) return specialLine('cadeauRate', {}, tone);
    if (c.flags.manque) return specialLine('manque', {}, tone);
    let s = pickFrom((P[tone] || P.moqueur)[c.cls]).replace(/\{best\}/g, c.best || tr('un autre coup', 'another move'));
    if (extraBest && ['imprecision', 'erreur', 'gaffe', 'catastrophe'].includes(c.cls) && c.best) s += tr(' Il fallait jouer ', ' You had to play ') + c.best + '.';
    return s;
  }
  const A = tone === 'extreme' ? P.adversaireExtreme : tone === 'gentil' ? P.adversaireGentil : P.adversaire;
  let s;
  if (c.cls === 'mat') s = pickFrom(A.mat);
  else if (c.cls === 'exceptionnel') s = pickFrom(A.exceptionnel);
  else if (c.cls === 'brillant' || c.cls === 'genial') s = pickFrom(A.brillant);
  else if (A[c.cls]) s = pickFrom(A[c.cls]);
  else s = pickFrom(A.bien);
  return s;
}

// Expression du coach : pour un coup adverse, il réagit pour toi (content si l'adversaire gaffe).
export function moveExpr(c, own, tone) {
  if (tone === 'gentil') {
    if (!own) return ['mat', 'brillant', 'genial', 'exceptionnel'].includes(c.cls) ? 'bienveillant' : 'sage';
    if (['imprecision', 'erreur', 'gaffe', 'catastrophe'].includes(c.cls)) return 'bienveillant';
    return CLASSES[c.cls].expr;
  }
  if (tone === 'extreme') {
    if (c.cls === 'catastrophe') return own ? 'furieux' : 'blase';
    if (!own) return c.cls === 'gaffe' || c.cls === 'erreur' ? 'blase' : c.cls === 'mat' ? 'furieux' : 'blase';
    if (c.cls === 'gaffe') return Math.random() < 0.6 ? 'furieux' : 'pleure';
    if (c.cls === 'erreur') return 'furieux';
    if (['brillant', 'genial', 'exceptionnel'].includes(c.cls)) return 'choque';
    return 'blase';
  }
  if (own) {
    if (c.cls === 'gaffe') return Math.random() < 0.5 ? 'choque' : 'pleure';
    if (c.cls === 'catastrophe') return 'pleure';
    return CLASSES[c.cls].expr;
  }
  if (['gaffe', 'erreur', 'catastrophe'].includes(c.cls)) return 'content';
  if (['brillant', 'genial', 'exceptionnel'].includes(c.cls)) return 'choque';
  if (c.cls === 'mat') return 'pleure';
  if (c.cls === 'imprecision') return 'fier';
  return 'pensif';
}

export function verdict(acc, tone) {
  const col = { moqueur: 1, serieux: 2, extreme: 3, gentil: 4 }[tone] || 1;
  const V = [
    [90, "Une partie de grand maître ! Je n'ai rien à t'apprendre… Bon, si, un peu.", 'Partie remarquable, très peu d\'erreurs.', "Bon. C'était bien. Je suis sûr que tu as triché, mais c'était bien.", "Quelle partie ! Tu as joué comme un grand maître. Je suis très fier de toi !"],
    [80, "Très belle partie. Je suis fier. Ne le répète à personne.", 'Très bonne partie, quelques petites imprécisions.', "Pas terrible, pas catastrophique. Comme un plat tiède à la cantine.", "Très belle partie ! Tu as vraiment bien joué, continue comme ça."],
    [70, "Pas mal du tout ! Quelques trous dans la raquette, mais ça joue.", 'Bonne partie, avec quelques erreurs à corriger.', "Correct… pour quelqu'un qui découvre les règles.", "Belle partie ! Quelques petites erreurs, mais tu as de très bonnes idées."],
    [55, "Correct… On va dire que c'était une partie « d'échauffement ».", 'Partie moyenne : regarde tes erreurs pour progresser.', "J'ai vu des parties plus propres au fond d'une poubelle.", "Une partie pleine d'enseignements ! Regarde tes erreurs, tu vas vite progresser."],
    [40, "Il y a du travail. Beaucoup. Je vais rouvrir mon école rien que pour toi.", 'Partie difficile, avec plusieurs erreurs.', "C'est une blague ? Toute cette partie est une blague.", "Ce n'était pas ta meilleure partie, mais chaque erreur est une leçon. Je crois en toi !"],
    [0, "J'ai vu des parties plus propres jouées par des pigeons. Mais je t'aime bien quand même.", 'Partie compliquée, beaucoup d\'erreurs.', "Je raccroche ma moustache. Je ne veux plus jamais voir un échiquier.", "Partie difficile, mais l'important, c'est d'apprendre. La prochaine sera meilleure, j'en suis sûr !"],
  ];
  return (isEn() ? VERDICT_EN : V).find((r) => acc >= r[0])[col];
}
