import { isEn } from './i18n.js';
// Données du mode carrière : ouvertures de départ, pays, noms, tournois.

// Ouvertures (notation anglaise, lue par chess.js) : point de départ des parties.
export const OUVERTURES = [
  ['Partie italienne', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6'],
  ['Partie espagnole', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7'],
  ['Sicilienne Najdorf', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'],
  ['Sicilienne Dragon', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6'],
  ['Défense française', 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7'],
  ['Caro-Kann', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6'],
  ['Scandinave', 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6'],
  ['Gambit dame refusé', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O'],
  ['Défense slave', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5'],
  ['Est-indienne', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O'],
  ['Nimzo-indienne', 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5'],
  ['Grünfeld', 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7'],
  ['Anglaise', 'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5'],
  ['Système de Londres', 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6'],
  ['Écossaise', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6'],
  ['Défense Pirc', 'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 O-O'],
  ['Hollandaise', 'd4 f5 g3 Nf6 Bg2 g6 Nf3 Bg7 O-O O-O'],
  ['Gambit du roi', 'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5 Nf6'],
  ['Deux cavaliers', 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O'],
  ['Ouverture Réti', 'Nf3 d5 g3 Nf6 Bg2 c6 O-O Bg4 d3 Nbd7'],
  ['Défense Alekhine', 'e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4 Be2 e6'],
  ['Catalane', 'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O'],
];

export const PAYS = [
  ['FR', 'France', '🇫🇷', 'eu'], ['BE', 'Belgique', '🇧🇪', 'eu'], ['CH', 'Suisse', '🇨🇭', 'eu'],
  ['CA', 'Canada', '🇨🇦', 'am'], ['MA', 'Maroc', '🇲🇦', 'af'], ['DZ', 'Algérie', '🇩🇿', 'af'],
  ['TN', 'Tunisie', '🇹🇳', 'af'], ['SN', 'Sénégal', '🇸🇳', 'af'], ['CI', "Côte d'Ivoire", '🇨🇮', 'af'],
  ['ES', 'Espagne', '🇪🇸', 'eu'], ['IT', 'Italie', '🇮🇹', 'eu'], ['DE', 'Allemagne', '🇩🇪', 'eu'],
  ['GB', 'Royaume-Uni', '🇬🇧', 'eu'], ['PT', 'Portugal', '🇵🇹', 'eu'], ['NL', 'Pays-Bas', '🇳🇱', 'eu'],
  ['NO', 'Norvège', '🇳🇴', 'eu'], ['PL', 'Pologne', '🇵🇱', 'eu'], ['US', 'États-Unis', '🇺🇸', 'am'],
  ['BR', 'Brésil', '🇧🇷', 'am'], ['AR', 'Argentine', '🇦🇷', 'am'], ['MX', 'Mexique', '🇲🇽', 'am'],
  ['IN', 'Inde', '🇮🇳', 'as'], ['CN', 'Chine', '🇨🇳', 'as'], ['JP', 'Japon', '🇯🇵', 'as'],
  ['VN', 'Viêt Nam', '🇻🇳', 'as'], ['AU', 'Australie', '🇦🇺', 'as'], ['EG', 'Égypte', '🇪🇬', 'af'],
];

export const CONTINENTS = {
  eu: "Championnat d'Europe", am: 'Championnat des Amériques', af: "Championnat d'Afrique", as: "Championnat d'Asie-Océanie",
};

// Noms inventés par région, combinés au hasard pour les adversaires.
export const NOMS = {
  eu: {
    p: ['Lucas', 'Hugo', 'Emma', 'Léa', 'Mateo', 'Jonas', 'Lars', 'Sofia', 'Marco', 'Elena', 'Tomás', 'Anna', 'Julien', 'Clara', 'Nils', 'Ines', 'Piotr', 'Greta'],
    n: ['Dubreuil', 'Vasquez', 'Lindqvist', 'Moretti', 'Kowalczyk', 'Hartmann', 'Novak', 'Brenner', 'Lambert', 'Ferreira', 'De Vries', 'Rossetti', 'Marchetti', 'Olsen', 'Garnier', 'Ostrowski'],
  },
  am: {
    p: ['Diego', 'Camila', 'Ethan', 'Sofía', 'Mateus', 'Valentina', 'Noah', 'Isabela', 'Santiago', 'Olivia', 'Gabriel', 'Lucía'],
    n: ['Alvarez', 'Carter', 'Silva', 'Ramos', 'Brooks', 'Mendoza', 'Pereira', 'Walsh', 'Ortega', 'Bennett', 'Castillo', 'Duarte'],
  },
  af: {
    p: ['Youssef', 'Amina', 'Koffi', 'Moussa', 'Fatou', 'Karim', 'Aïcha', 'Omar', 'Nadia', 'Ibrahima', 'Salma', 'Kwame'],
    n: ['Benali', 'Diallo', 'Mensah', 'Traoré', 'Haddad', 'Okafor', 'Bensaïd', 'Ndiaye', 'Kouassi', 'Mansour', 'Cissé', 'Amrani'],
  },
  as: {
    p: ['Arjun', 'Wei', 'Haruto', 'Priya', 'Min-jun', 'Anika', 'Kenji', 'Mei', 'Rohan', 'Linh', 'Ravi', 'Yuki'],
    n: ['Raman', 'Zhou', 'Takeda', 'Iyer', 'Park', 'Nair', 'Huang', 'Sato', 'Menon', 'Tran', 'Kapoor', 'Lin'],
  },
};

// Tournois. tier = niveau de difficulté (0 club … 5 mondial) ; K = vitesse de progression Elo.
export const TOURNOIS = [
  { id: 'club-interne', tier: 0, nom: 'Tournoi interne du club', emoji: '🏠', rondes: 5, elo: [800, 1150], K: 32, req: 0, type: 'Club' },
  { id: 'club-coupe', tier: 0, nom: 'Coupe du club', emoji: '🏅', rondes: 5, elo: [950, 1300], K: 40, req: 1000, type: 'Club' },
  { id: 'open-mineur', tier: 1, nom: 'Open mineur', emoji: '📋', rondes: 7, elo: [1200, 1700], K: 32, req: 1200, type: 'Mineur' },
  { id: 'champ-national', tier: 1, nom: 'Championnat national', emoji: '🏆', rondes: 7, elo: [1650, 2150], K: 40, req: 1600, type: 'Majeur' },
  { id: 'open-majeur', tier: 1, nom: 'Open international', emoji: '🌐', rondes: 7, elo: [1850, 2350], K: 32, req: 1800, type: 'Majeur' },
  { id: 'inter-mineur', tier: 2, nom: 'Tournoi international B', emoji: '✈️', rondes: 7, elo: [2200, 2500], K: 20, req: 2150, type: 'Mineur' },
  { id: 'inter-majeur', tier: 2, nom: 'Grand tournoi des maîtres', emoji: '👑', rondes: 7, elo: [2400, 2680], K: 28, req: 2350, type: 'Majeur' },
  { id: 'continental', tier: 3, nom: '{continent}', emoji: '🌍', rondes: 7, elo: [2500, 2720], K: 24, req: 2480, type: 'Continental', qualif: 'candidats' },
  { id: 'grand-prix', tier: 3, nom: 'Grand Prix mondial', emoji: '💎', rondes: 7, elo: [2620, 2790], K: 24, req: 2600, type: 'Majeur', qualif: 'candidats' },
  { id: 'candidats', tier: 4, nom: 'Tournoi des Candidats', emoji: '⚔️', rondes: 7, elo: [2690, 2810], K: 20, req: 2650, besoin: 'candidats', type: 'Mondial', qualif: 'mondial' },
  { id: 'mondial', tier: 4, nom: 'Championnat du monde', emoji: '🌟', rondes: 5, match: true, K: 20, req: 2650, besoin: 'mondial', type: 'Mondial' },
];

export const NIVEAUX = [
  { nom: 'Club', choix: 3, moments: 3 },
  { nom: 'National', choix: 4, moments: 4 },
  { nom: 'International', choix: 4, moments: 4 },
  { nom: 'Continental', choix: 5, moments: 5 },
  { nom: 'Mondial', choix: 5, moments: 5 },
];

// Pertes visées (en % de chances de gain) pour les coups proposés autres que le meilleur.
// Au club, les mauvais coups sont flagrants ; au niveau mondial, ils sont subtils.
export const PIEGES = [
  [[3, 12], [20, 100]],
  [[0, 4], [6, 15], [15, 50]],
  [[0, 4], [5, 12], [12, 35]],
  [[0, 3], [1, 6], [4, 10], [6, 16]],
  [[0, 3], [1, 5], [3, 8], [5, 12]],
];

// Avant chaque moment clé, l'adversaire commet une faute (perte visée en % de chances de gain)
// qui crée une occasion tactique : gain de pièce, sacrifice, mat… Énorme au club, subtile au niveau mondial.
export const GAFFES = [[22, 70], [16, 50], [12, 38], [9, 28], [7, 22]];

export const TITRES = [
  [2500, 'GMI', 'Grand Maître International'],
  [2400, 'MI', 'Maître International'],
  [2300, 'MF', 'Maître FIDE'],
  [2200, 'CM', 'Candidat Maître'],
];

export const RESULTATS = {
  victoire: {
    moqueur: [
      'Victoire ! Je savais que mes leçons finiraient par servir.', 'Gagné ! Ton adversaire rentre chez lui en pleurant.', 'Bravo ! Je vais même sourire. Regarde. Voilà.',
      'Un point de plus ! Je t\'offre un biscuit. Un seul, ne t\'emballe pas.', 'Gagné ! Je vais pouvoir me vanter au club. De moi, surtout.',
      'Victoire ! Ton adversaire a demandé à changer de sport.', 'Joli travail. Je raye une ligne dans ma liste de reproches.',
    ],
    gentil: [
      'Victoire ! Je suis tellement fier de toi.', 'Bravo, champion ! Tu as très bien joué.', 'Superbe partie, tu l\'as bien méritée !',
      'Quelle maîtrise ! Tu as été patient et précis.', 'Bravo ! Tu progresses à chaque partie, c\'est beau à voir.', 'Gagné ! Savoure, tu as travaillé pour ça.',
    ],
    serieux: ['Victoire.', 'Partie gagnée.', 'Victoire méritée.', 'Gain du point. Bonne gestion des moments clés.'],
    extreme: [
      'Gagné. Ton adversaire devait être fatigué.', 'Victoire. Ne t\'emballe pas, c\'était un petit niveau.', 'Tu as gagné. Je vérifie encore s\'il n\'y a pas d\'erreur.',
      'Victoire. Il avait sûrement oublié ses lunettes.', 'Gagné. Même un réveil cassé sonne à l\'heure de temps en temps.', 'Tu as gagné. J\'appelle l\'arbitre pour un contrôle antidopage.',
    ],
  },
  nulle: {
    moqueur: [
      'Match nul. Ni chaud ni froid. Comme mon thé.', 'Nulle. On partage le gâteau, mais tu as eu la plus petite part.',
      'Nulle. Un demi-point, c\'est mieux que rien. Mais c\'est la moitié de rien de plus.', 'Match nul. Tout le monde rentre à la maison, personne n\'est content.',
    ],
    gentil: ['Match nul, c\'est un bon résultat ! Tu as tenu bon.', 'Nulle ! Une partie solide, bravo.', 'Un demi-point bien mérité, tu n\'as rien lâché !', 'Nulle ! Contre ce niveau, c\'est une belle performance.'],
    serieux: ['Partie nulle.', 'Nulle. Position équilibrée jusqu\'au bout.'],
    extreme: ['Nulle. Tu n\'as même pas été capable de perdre proprement.', 'Match nul. Le néant absolu.', 'Nulle. Comme ton jeu.', 'Un demi-point. Je le mettrai dans ta tirelire, à côté de ta dignité.'],
  },
  defaite: {
    moqueur: [
      'Défaite. On va dire que c\'était une partie d\'entraînement.', 'Perdu. Je retourne à mes mots croisés.', 'Aïe. Ton adversaire te remercie pour le cadeau.',
      'Perdu. Ce n\'est pas grave, j\'ai l\'habitude des élèves difficiles.', 'Défaite. Je vais boire une camomille. Double dose.', 'Perdu ! Ton adversaire t\'a envoyé une carte de remerciement.',
    ],
    gentil: [
      'Défaite, mais chaque partie te rend plus fort. On rebondit !', 'Ce n\'est pas grave du tout. La prochaine sera la bonne !', 'Tu as perdu cette fois, mais j\'ai vu de très bonnes idées.',
      'Les plus grands champions ont perdu des centaines de parties. Celle-ci te fera progresser.', 'Courage ! Revois tes coups, tu vas comprendre et devenir plus fort.',
    ],
    serieux: ['Défaite.', 'Partie perdue.', 'Défaite. Revois les moments clés pour comprendre.'],
    extreme: [
      'Perdu. Évidemment.', 'Défaite. Je ne suis même plus déçu, je suis habitué.', 'Tu as perdu. Ton adversaire n\'a même pas eu besoin de réfléchir.',
      'Défaite. Tu veux que j\'appelle ta maman ?', 'Perdu. Si tu cherches un nouveau hobby, la pétanque recrute.', 'Perdu. J\'ai déjà oublié cette partie. Fais pareil.',
    ],
  },
};
// ---------- Anglais ----------
const OUV_EN = {
  'Partie italienne': 'Italian Game', 'Partie espagnole': 'Ruy Lopez', 'Sicilienne Najdorf': 'Sicilian Najdorf', 'Sicilienne Dragon': 'Sicilian Dragon',
  'Défense française': 'French Defence', 'Caro-Kann': 'Caro-Kann', 'Scandinave': 'Scandinavian', 'Gambit dame refusé': "Queen's Gambit Declined",
  'Défense slave': 'Slav Defence', 'Est-indienne': "King's Indian", 'Nimzo-indienne': 'Nimzo-Indian', 'Grünfeld': 'Grünfeld', 'Anglaise': 'English Opening',
  'Système de Londres': 'London System', 'Écossaise': 'Scotch Game', 'Défense Pirc': 'Pirc Defence', 'Hollandaise': 'Dutch Defence',
  'Gambit du roi': "King's Gambit", 'Deux cavaliers': 'Two Knights', 'Ouverture Réti': 'Réti Opening', 'Défense Alekhine': 'Alekhine Defence', 'Catalane': 'Catalan',
};
export const ouvNom = (fr) => (isEn() ? OUV_EN[fr] || fr : fr);

const PAYS_EN = {
  FR: 'France', BE: 'Belgium', CH: 'Switzerland', CA: 'Canada', MA: 'Morocco', DZ: 'Algeria', TN: 'Tunisia', SN: 'Senegal', CI: 'Ivory Coast',
  ES: 'Spain', IT: 'Italy', DE: 'Germany', GB: 'United Kingdom', PT: 'Portugal', NL: 'Netherlands', NO: 'Norway', PL: 'Poland', US: 'United States',
  BR: 'Brazil', AR: 'Argentina', MX: 'Mexico', IN: 'India', CN: 'China', JP: 'Japan', VN: 'Vietnam', AU: 'Australia', EG: 'Egypt',
};
export const paysNom = (p) => (isEn() ? PAYS_EN[p[0]] || p[1] : p[1]);

const CONTINENTS_EN = { eu: 'European Championship', am: 'Pan-American Championship', af: 'African Championship', as: 'Asia-Oceania Championship' };
export const continentNom = (k) => (isEn() ? CONTINENTS_EN : CONTINENTS)[k];

const TOURNOIS_EN = {
  'club-interne': 'Club Championship', 'club-coupe': 'Club Cup', 'open-mineur': 'Minor Open', 'champ-national': 'National Championship',
  'open-majeur': 'International Open', 'inter-mineur': 'International Tournament B', 'inter-majeur': 'Masters Tournament',
  continental: '{continent}', 'grand-prix': 'World Grand Prix', candidats: 'Candidates Tournament', mondial: 'World Championship',
};
export const tournoiNomBrut = (def) => (isEn() ? TOURNOIS_EN[def.id] || def.nom : def.nom);
const TYPES_EN = { Club: 'Club', Mineur: 'Minor', Majeur: 'Major', Continental: 'Continental', Mondial: 'World' };
export const typeNom = (t) => (isEn() ? TYPES_EN[t] || t : t);
const NIVEAUX_EN = ['Club', 'National', 'International', 'Continental', 'World'];
export const niveauNom = (i) => (isEn() ? NIVEAUX_EN[i] : NIVEAUX[i].nom);
const TITRES_EN = { GMI: ['GM', 'Grandmaster'], MI: ['IM', 'International Master'], MF: ['FM', 'FIDE Master'], CM: ['CM', 'Candidate Master'] };
export const titreAbr = (t) => (isEn() ? TITRES_EN[t[1]][0] : t[1]);
export const titreNom = (t) => (isEn() ? TITRES_EN[t[1]][1] : t[2]);
export const MOIS = () => (isEn()
  ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  : ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']);

export const RESULTATS_EN = {
  victoire: {
    moqueur: [
      'Victory! I knew my lessons would pay off eventually.', 'Won! Your opponent is going home in tears.', 'Bravo! I will even smile. Look. There.',
      'One more point! Have a biscuit. Just one, don\'t get carried away.', 'Won! Now I can brag at the club. About myself, mostly.',
      'Victory! Your opponent has asked to switch sports.', 'Nice work. I am crossing one line off my list of complaints.',
    ],
    gentil: [
      'Victory! I am so proud of you.', 'Well done, champion! You played very well.', 'Superb game, you really earned it!',
      'Such control! You were patient and precise.', 'Bravo! You improve with every game, it is lovely to see.', 'Won! Enjoy it, you worked hard for this.',
    ],
    serieux: ['Victory.', 'Game won.', 'Deserved win.', 'Full point. Key moments well handled.'],
    extreme: [
      'Won. Your opponent must have been tired.', 'Victory. Calm down, it was a weak field.', 'You won. I am still checking for a mistake.',
      'Victory. He surely forgot his glasses.', 'Won. Even a stopped clock is right twice a day.', 'You won. I am calling the arbiter for a doping test.',
    ],
  },
  nulle: {
    moqueur: [
      'A draw. Neither hot nor cold. Like my tea.', 'Draw. We share the cake, but you got the smaller slice.',
      'Draw. Half a point is better than nothing. Barely.', 'A draw. Everyone goes home, nobody is happy.',
    ],
    gentil: ['A draw is a good result! You held firm.', 'Draw! A solid game, well done.', 'A well-earned half point, you never gave up!', 'Draw! Against this level, that is a fine performance.'],
    serieux: ['Draw.', 'Draw. Balanced position to the end.'],
    extreme: ['A draw. You couldn\'t even lose properly.', 'A draw. Absolute nothingness.', 'Draw. Like your play: nothing.', 'Half a point. I will put it in your piggy bank, next to your dignity.'],
  },
  defaite: {
    moqueur: [
      'A loss. Let\'s call it a training game.', 'Lost. I am going back to my crossword.', 'Ouch. Your opponent thanks you for the gift.',
      'Lost. Never mind, I am used to difficult pupils.', 'A loss. I am off to drink a chamomile. Double dose.', 'Lost! Your opponent sent you a thank-you card.',
    ],
    gentil: [
      'A loss, but every game makes you stronger. We bounce back!', 'It doesn\'t matter at all. The next one will be the one!', 'You lost this time, but I saw some very good ideas.',
      'The greatest champions lost hundreds of games. This one will help you grow.', 'Chin up! Review your moves, you will understand and get stronger.',
    ],
    serieux: ['Loss.', 'Game lost.', 'Loss. Review the key moments to understand.'],
    extreme: [
      'Lost. Obviously.', 'A loss. I am not even disappointed any more, I am used to it.', 'You lost. Your opponent didn\'t even need to think.',
      'A loss. Shall I call your mum?', 'Lost. If you want a new hobby, the bowls club is recruiting.', 'Lost. I have already forgotten this game. Do the same.',
    ],
  },
};
export const resultats = () => (isEn() ? RESULTATS_EN : RESULTATS);