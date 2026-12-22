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
  ['RU', 'Russie', '🇷🇺', 'eu'], ['AM', 'Arménie', '🇦🇲', 'eu'], ['HU', 'Hongrie', '🇭🇺', 'eu'], ['UZ', 'Ouzbékistan', '🇺🇿', 'as'],
];

// Les 20 stars du classement mondial (joueurs inventés). elo = classique, blitz = Elo en blitz.
// [français, anglais] pour le surnom, le style, la présentation et ce qu'ils disent avant la partie.
export const STARS = [
  { nom: 'Sven Holmgaard', pays: 'NO', elo: 2835, blitz: 2870, surnom: ['Le Glacier', 'The Glacier'], style: ['Calme, presque jamais d\'erreur', 'Calm, almost never makes a mistake'], phrase: ['Il n\'a pas perdu une partie depuis deux ans.', 'He has not lost a game in two years.'], dit: ['Bonne chance. Tu en auras besoin.', 'Good luck. You will need it.'] },
  { nom: 'Tyler Brooks', pays: 'US', elo: 2812, blitz: 2895, surnom: ['L\'Éclair', 'Lightning'], style: ['Roi du blitz, joue très vite', 'King of blitz, plays very fast'], phrase: ['Il joue ses coups avant même que tu aies fini les tiens.', 'He plays his moves before you have finished yours.'], dit: ['On se dépêche ? J\'ai un autre tournoi après.', 'Shall we hurry? I have another tournament after this.'] },
  { nom: 'Rohan Deshpande', pays: 'IN', elo: 2798, blitz: 2858, surnom: ['Le Prodige', 'The Prodigy'], style: ['17 ans, progresse à chaque tournoi', '17 years old, better at every tournament'], phrase: ['17 ans, et déjà la terreur des champions.', '17 years old, and already every champion\'s nightmare.'], dit: ['Mon entraîneur dit que tu es fort. On va vérifier.', 'My coach says you are strong. Let\'s check.'] },
  { nom: 'Théo Marchetti', pays: 'FR', elo: 2790, blitz: 2826, surnom: ['Le Panache', 'Panache'], style: ['Sacrifie des pièces pour le spectacle', 'Sacrifices pieces for the show'], phrase: ['Il préfère perdre avec style que gagner sans.', 'He would rather lose with style than win without it.'], dit: ['J\'espère que tu aimes les sacrifices.', 'I hope you like sacrifices.'] },
  { nom: 'Ethan Callahan', pays: 'US', elo: 2781, blitz: 2790, surnom: ['Le Professeur', 'The Professor'], style: ['Connaît toutes les ouvertures par cœur', 'Knows every opening by heart'], phrase: ['Il connaît chaque ouverture jusqu\'au 25ᵉ coup.', 'He knows every opening up to move 25.'], dit: ['J\'ai préparé cette partie toute la nuit.', 'I prepared for this game all night.'] },
  { nom: 'Karthik Iyer', pays: 'IN', elo: 2774, blitz: 2785, surnom: ['L\'Ordinateur', 'The Computer'], style: ['Précis comme une machine', 'Precise like a machine'], phrase: ['Il calcule plus vite qu\'il ne cligne des yeux.', 'He calculates faster than he blinks.'], dit: ['Calcul en cours… Bonne partie.', 'Calculating… Have a good game.'] },
  { nom: 'Dmitri Volkonov', pays: 'RU', elo: 2768, blitz: 2741, surnom: ['Le Mur', 'The Wall'], style: ['Défend tout, n\'abandonne jamais', 'Defends everything, never gives up'], phrase: ['Pour le battre, il faut lui prendre ses pièces une par une.', 'To beat him, you must take his pieces one by one.'], dit: ['Attaque autant que tu veux. Je ne bougerai pas.', 'Attack all you like. I will not move.'] },
  { nom: 'Lars van Dijkhuis', pays: 'NL', elo: 2761, blitz: 2720, surnom: ['Le Stratège', 'The Strategist'], style: ['Gagne lentement, case après case', 'Wins slowly, square by square'], phrase: ['Il gagne sans que personne ne comprenne comment.', 'He wins without anyone understanding how.'], dit: ['Prends ton temps. Moi, j\'ai tout mon temps.', 'Take your time. I have all the time in the world.'] },
  { nom: 'Bastien Renaud', pays: 'FR', elo: 2755, blitz: 2818, surnom: ['Le Lion', 'The Lion'], style: ['Attaque le roi dès le début', 'Attacks the king from the start'], phrase: ['Dès le 10ᵉ coup, il vise ton roi.', 'By move 10, he is going after your king.'], dit: ['Ton roi a intérêt à bien se cacher.', 'Your king had better hide well.'] },
  { nom: 'Timur Rashidov', pays: 'UZ', elo: 2749, blitz: 2840, surnom: ['La Comète', 'The Comet'], style: ['Monte très vite au classement', 'Climbing the rankings very fast'], phrase: ['Inconnu il y a deux ans, dans le top 10 aujourd\'hui.', 'Unknown two years ago, top 10 today.'], dit: ['Je monte. Et tu es sur mon chemin.', 'I am climbing. And you are in my way.'] },
  { nom: 'Siddharth Rao', pays: 'IN', elo: 2742, blitz: 2752, surnom: ['Le Rêveur', 'The Dreamer'], style: ['Coups bizarres, mais dangereux', 'Strange moves, but dangerous'], phrase: ['Ses coups bizarres finissent toujours par marcher.', 'His strange moves always end up working.'], dit: ['Ne cherche pas à comprendre mes coups. Moi non plus.', 'Don\'t try to understand my moves. Neither do I.'] },
  { nom: 'Matthias Brenner', pays: 'DE', elo: 2736, blitz: 2696, surnom: ['L\'Ingénieur', 'The Engineer'], style: ['Prépare tout, déteste les surprises', 'Prepares everything, hates surprises'], phrase: ['Chaque coup est préparé, mesuré, vérifié.', 'Every move is prepared, measured, checked.'], dit: ['J\'ai analysé tes 50 dernières parties.', 'I have analysed your last 50 games.'] },
  { nom: 'Zhou Hanwen', pays: 'CN', elo: 2729, blitz: 2702, surnom: ['La Patience', 'Patience'], style: ['Peut réfléchir une heure sur un coup', 'Can think for an hour on one move'], phrase: ['Il peut réfléchir une heure sur un seul coup.', 'He can think for an hour on a single move.'], dit: ['Rien ne presse.', 'There is no hurry.'] },
  { nom: 'Connor Walsh', pays: 'US', elo: 2723, blitz: 2805, surnom: ['Le Showman', 'The Showman'], style: ['Adore la presse et les caméras', 'Loves the press and the cameras'], phrase: ['Il salue les caméras avant chaque coup.', 'He waves at the cameras before every move.'], dit: ['Souris, on est filmés !', 'Smile, we are on camera!'] },
  { nom: 'Aram Hovsepyan', pays: 'AM', elo: 2716, blitz: 2688, surnom: ['Le Vétéran', 'The Veteran'], style: ['42 ans, a tout vu, tout joué', '42 years old, has seen and played it all'], phrase: ['42 ans, et toujours là. Il a battu trois générations de champions.', '42 and still here. He has beaten three generations of champions.'], dit: ['J\'ai déjà joué contre ton entraîneur, tu sais.', 'I have played against your coach before, you know.'] },
  { nom: 'Pavel Gromkov', pays: 'RU', elo: 2710, blitz: 2733, surnom: ['Le Piège', 'The Trap'], style: ['Fait semblant d\'être en difficulté', 'Pretends to be in trouble'], phrase: ['Quand il a l\'air perdu, c\'est là qu\'il est dangereux.', 'When he looks lost, that is when he is dangerous.'], dit: ['Je suis un peu fatigué aujourd\'hui…', 'I am a bit tired today…'] },
  { nom: 'Bence Horváth', pays: 'HU', elo: 2703, blitz: 2709, surnom: ['La Tempête', 'The Storm'], style: ['Très fort en fin de partie', 'Very strong in the endgame'], phrase: ['Ne va jamais en finale contre lui.', 'Never go into an endgame against him.'], dit: ['On verra qui tient le plus longtemps.', 'We will see who lasts the longest.'] },
  { nom: 'Álvaro Ferrer', pays: 'ES', elo: 2697, blitz: 2772, surnom: ['Le Torero', 'The Toreador'], style: ['Provoque l\'adversaire, puis l\'esquive', 'Provokes you, then dodges'], phrase: ['Il provoque, puis il esquive au dernier moment.', 'He provokes you, then dodges at the last moment.'], dit: ['¡Olé! Viens donc m\'attaquer.', '¡Olé! Come and attack me.'] },
  { nom: 'Oskar Nowicki', pays: 'PL', elo: 2690, blitz: 2715, surnom: ['Le Bûcheron', 'The Lumberjack'], style: ['Échange toutes les pièces', 'Trades off every piece'], phrase: ['Il échange tout, jusqu\'à ce qu\'il ne reste que les rois.', 'He trades everything until only the kings are left.'], dit: ['On simplifie ? J\'adore simplifier.', 'Shall we simplify? I love simplifying.'] },
  { nom: 'Martín Ibarra', pays: 'AR', elo: 2684, blitz: 2760, surnom: ['Le Tango', 'The Tango'], style: ['Joue des ouvertures que personne ne connaît', 'Plays openings nobody knows'], phrase: ['Ses ouvertures ne sont dans aucun livre.', 'His openings are in no book.'], dit: ['Tu connais cette ouverture ? Moi non plus.', 'Do you know this opening? Neither do I.'] },
];

// Le fils du coach : il apparaît dans les tournois à partir de 2200 Elo.
export const YEV = {
  nom: 'Yevgueni Pionovitch', pays: 'RU', surnom: ['Le Fils du Maître', 'The Master\'s Son'],
  phrase: ['Le fils de ton entraîneur. Il connaît toutes ses méthodes.', 'Your coach\'s son. He knows all his methods.'],
};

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

// Tous les tournois sont ouverts dès le début, sauf les Candidats et le Championnat du monde (besoin = qualification).
// Tournois. tier = niveau de difficulté (0 club … 5 mondial) ; K = vitesse de progression Elo.
export const TOURNOIS = [
  { id: 'club-interne', tier: 0, nom: 'Tournoi interne du club', emoji: '🏠', rondes: 5, elo: [800, 1150], K: 32, type: 'Club' },
  { id: 'club-coupe', tier: 0, nom: 'Coupe du club', emoji: '🏅', rondes: 5, elo: [950, 1300], K: 40, type: 'Club' },
  { id: 'open-mineur', tier: 1, nom: 'Open mineur', emoji: '📋', rondes: 7, elo: [1200, 1700], K: 32, type: 'Mineur' },
  { id: 'champ-national', tier: 1, nom: 'Championnat national', emoji: '🏆', rondes: 7, elo: [1650, 2150], K: 40, type: 'Majeur' },
  { id: 'open-majeur', tier: 1, nom: 'Open international', emoji: '🌐', rondes: 7, elo: [1850, 2350], K: 32, type: 'Majeur' },
  { id: 'inter-mineur', tier: 2, nom: 'Tournoi international B', emoji: '✈️', rondes: 7, elo: [2200, 2500], K: 20, type: 'Mineur' },
  { id: 'inter-majeur', tier: 2, nom: 'Grand tournoi des maîtres', emoji: '👑', rondes: 7, elo: [2400, 2680], K: 28, type: 'Majeur' },
  { id: 'continental', tier: 3, nom: '{continent}', emoji: '🌍', rondes: 7, elo: [2500, 2720], K: 24, type: 'Continental', qualif: 'candidats' },
  { id: 'grand-prix', tier: 3, nom: 'Grand Prix mondial', emoji: '💎', rondes: 7, elo: [2620, 2790], K: 24, type: 'Majeur', qualif: 'candidats' },
  { id: 'candidats', tier: 4, nom: 'Tournoi des Candidats', emoji: '⚔️', rondes: 7, elo: [2690, 2810], K: 20, besoin: 'candidats', type: 'Mondial', qualif: 'mondial' },
  { id: 'mondial', tier: 4, nom: 'Championnat du monde', emoji: '🌟', rondes: 5, match: true, K: 20, besoin: 'mondial', type: 'Mondial' },
  // Blitz : 15 secondes par coup à jouer, classement Elo séparé.
  { id: 'blitz-club', blitz: true, tier: 0, nom: 'Blitz du club', emoji: '⚡', rondes: 5, elo: [800, 1250], K: 32, type: 'Club' },
  { id: 'blitz-open', blitz: true, tier: 1, nom: 'Open blitz', emoji: '⏱️', rondes: 7, elo: [1250, 1850], K: 32, type: 'Mineur' },
  { id: 'blitz-national', blitz: true, tier: 1, nom: 'Championnat national de blitz', emoji: '🏆', rondes: 7, elo: [1750, 2300], K: 36, type: 'Majeur' },
  { id: 'blitz-inter', blitz: true, tier: 2, nom: 'Blitz international', emoji: '✈️', rondes: 7, elo: [2200, 2600], K: 24, type: 'Majeur' },
  { id: 'blitz-elite', blitz: true, tier: 3, nom: 'Blitz des champions', emoji: '💎', rondes: 7, elo: [2550, 2800], K: 20, type: 'Majeur' },
  { id: 'blitz-mondial', blitz: true, tier: 4, nom: 'Championnat du monde de blitz', emoji: '🌟', rondes: 7, elo: [2680, 2900], K: 20, type: 'Mondial', minBlitz: 2450 },
];

// moments = nombre de coups que le joueur joue lui-même dans une partie accélérée.
export const NIVEAUX = [
  { nom: 'Club', elo: 0, moments: 2 },
  { nom: 'National', elo: 1200, moments: 3 },
  { nom: 'International', elo: 2150, moments: 4 },
  { nom: 'Continental', elo: 2480, moments: 5 },
  { nom: 'Mondial', elo: 2650, moments: 6 },
];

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
  RU: 'Russia', AM: 'Armenia', HU: 'Hungary', UZ: 'Uzbekistan',
};
export const paysNom = (p) => (isEn() ? PAYS_EN[p[0]] || p[1] : p[1]);

const CONTINENTS_EN = { eu: 'European Championship', am: 'Pan-American Championship', af: 'African Championship', as: 'Asia-Oceania Championship' };
export const continentNom = (k) => (isEn() ? CONTINENTS_EN : CONTINENTS)[k];

const TOURNOIS_EN = {
  'club-interne': 'Club Championship', 'club-coupe': 'Club Cup', 'open-mineur': 'Minor Open', 'champ-national': 'National Championship',
  'open-majeur': 'International Open', 'inter-mineur': 'International Tournament B', 'inter-majeur': 'Masters Tournament',
  continental: '{continent}', 'grand-prix': 'World Grand Prix', candidats: 'Candidates Tournament', mondial: 'World Championship',
  'blitz-club': 'Club Blitz', 'blitz-open': 'Blitz Open', 'blitz-national': 'National Blitz Championship', 'blitz-inter': 'International Blitz',
  'blitz-elite': 'Champions Blitz', 'blitz-mondial': 'World Blitz Championship',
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