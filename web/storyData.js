// Textes de l'histoire du mode carrière : journaux, conférences de presse, rival, stars.
// Variables : {joueur} (prénom nom), {prenom}, {pays}, {tournoi}, {rival}, {rivalPrenom}, {elo}, {rang}, {titre}, {star}, {surnom}.
// Tous les journaux, journalistes et joueurs sont fictifs.

export const JOURNAUX = ['La Gazette des Échecs', 'Le Courrier du Roque', 'Échiquier Matin', 'Le Petit Pion Illustré'];

export const JOURNALISTES = [
  ['Claire Dumont', 'Échiquier Matin'], ['Hugo Lambert', 'La Gazette des Échecs'], ['Inès Moreau', 'Radio 64 Cases'],
  ['Paul Verdier', 'Le Courrier du Roque'], ['Sofia Benali', 'Chess TV International'], ['Marc Delattre', 'Le Petit Pion Illustré'],
];

// ---------- Articles ----------
export const ARTICLES = {
  prodige: [
    { titre: 'UN NOUVEAU PRODIGE DES ÉCHECS', sous: '{joueur} remporte {leTournoi} et fait sensation', texte: 'Le club n\'en revient pas. Inconnu il y a encore quelques semaines, {prenom} a dominé {leTournoi} avec un sang-froid étonnant. « Je l\'ai repéré tout de suite », assure son entraîneur, le légendaire Maître Pionovitch, en lissant sa moustache. Un nom à retenir.' },
    { titre: 'UNE ÉTOILE EST NÉE', sous: 'Premier tournoi, premier trophée pour {joueur}', texte: 'Il y a des débuts qui ne trompent pas. En s\'imposant {auTournoi}, {prenom} a montré une maturité rare. Les habitués du club parlent déjà d\'un « futur champion ». Le principal intéressé, lui, reste concentré : « Ce n\'est qu\'un début. »' },
  ],
  victoire: [
    { titre: '{joueur} ENCORE VAINQUEUR', sous: '{LeTournoi} tombe dans son escarcelle', texte: 'Rien ne semble arrêter {prenom}. {AuTournoi}, le joueur a encore fait la différence dans les moments décisifs. Avec {elo} points Elo, sa progression impressionne les observateurs.' },
    { titre: '{leTournoi} POUR {joueur}', sous: '{surnom} frappe encore', texte: 'Partie après partie, {prenom} a déroulé son jeu. Ses adversaires ont tout essayé, en vain. « Il calcule plus vite que son ombre », confie un joueur battu, encore sonné.' },
    { titre: 'CHAMPAGNE POUR {joueur} !', sous: 'Victoire nette {auTournoi}', texte: 'Le public a assisté à une démonstration. {prenom} remporte {leTournoi} et grimpe à {elo} points Elo. Son entraîneur, Maître Pionovitch, aurait été vu en train d\'esquisser un sourire. Un événement en soi.' },
  ],
  podium: [
    { titre: 'PODIUM POUR {joueur}', sous: '{rang}ᵉ place {auTournoi}', texte: 'Pas de trophée cette fois, mais une belle régularité. {prenom} termine sur le podium {duTournoi} et confirme sa place parmi les joueurs qui montent.' },
  ],
  desastre: [
    { titre: 'COUP DUR POUR {joueur}', sous: 'Dernière place {auTournoi}', texte: 'Le jeune talent a vécu un tournoi cauchemardesque. Fatigue ? Pression ? « Il a joué comme un pigeon sous la pluie », aurait lâché Maître Pionovitch, connu pour sa franchise. Le rebond est attendu.' },
    { titre: 'LA CHUTE', sous: '{joueur} sombre {auTournoi}', texte: 'Rien n\'a fonctionné pour {prenom}, qui termine en bas du classement. Ses détracteurs se frottent les mains. Ses supporters, eux, attendent la réaction.' },
  ],
  titre: [
    { titre: '{joueur} DEVIENT {titre}', sous: 'Une nouvelle étape franchie', texte: 'C\'est officiel : avec {elo} points Elo, {prenom} décroche le titre de {titre}. Une récompense qui vient saluer des mois de travail acharné… et quelques séances de thé avec Maître Pionovitch.' },
  ],
  classement: [
    { titre: '{joueur} ENTRE DANS LE CLASSEMENT MONDIAL', sous: '{rang}ᵉ joueur de la planète', texte: 'Le petit joueur de club est devenu grand. {prenom} fait son entrée dans le classement des meilleurs joueurs du monde. Les stars commencent à surveiller ses parties.' },
  ],
  top10: [
    { titre: 'DANS LE TOP 10 MONDIAL !', sous: '{joueur} parmi l\'élite, {rang}ᵉ au monde', texte: 'Il ne reste plus grand monde devant {prenom}. Avec {elo} points Elo, le voilà {rang}ᵉ joueur mondial. Le titre suprême n\'a jamais semblé aussi proche.' },
  ],
  n1: [
    { titre: 'NUMÉRO 1 MONDIAL !', sous: '{joueur} au sommet des échecs', texte: 'C\'est historique. Parti d\'un modeste tournoi de club, {prenom} est désormais le meilleur joueur de la planète. Maître Pionovitch, ému, n\'a dit qu\'une phrase : « Je l\'avais dit. » Il ne l\'avait pas dit.' },
  ],
  champion: [
    { titre: 'CHAMPION DU MONDE !', sous: '{joueur} détrône le roi des échecs', texte: 'Le monde des échecs a un nouveau roi. Au terme d\'un match haletant, {prenom} s\'empare du titre mondial. Dans son pays, on danse dans les rues. Au club, on a sorti les biscuits.' },
  ],
  candidats: [
    { titre: 'CAP SUR LES CANDIDATS', sous: '{joueur} qualifié pour le tournoi des Candidats', texte: 'Seuls les meilleurs y ont accès. En terminant sur le podium {duTournoi}, {prenom} décroche son billet pour le tournoi des Candidats. Le vainqueur défiera le champion du monde.' },
  ],
  mondial: [
    { titre: 'LE MATCH DU SIÈCLE', sous: '{joueur} défiera le champion du monde', texte: 'C\'est fait : {prenom} remporte le tournoi des Candidats et affrontera le champion du monde dans un match en cinq parties. Le monde entier retient son souffle.' },
  ],
  // Rival
  rivalIntro: [
    { titre: '{rival} NE MÂCHE PAS SES MOTS', sous: 'Le jeune loup s\'en prend à {joueur}', texte: 'Interrogé sur la nouvelle recrue du circuit, {rival} a été cinglant : « {prenom} ? Un joueur de club qui a eu de la chance. Qu\'il vienne m\'affronter, et on verra qui est le vrai talent. » Le ton est donné.' },
  ],
  rivalClashVictoire: [
    { titre: '{rival} MINIMISE', sous: '« Il a battu des débutants »', texte: 'La victoire de {prenom} n\'impressionne pas {rival} : « Bravo, il a battu des joueurs qui confondent le fou et le cavalier. Quand il jouera des vrais adversaires, on en reparlera. »' },
    { titre: 'PIQUE DE {rival}', sous: 'Le rival de {joueur} sort les griffes', texte: '« Chance, chance et encore chance », répète {rival} à qui veut l\'entendre. « Moi, je joue les vrais tournois. Lui, il collectionne les trophées en chocolat. »' },
  ],
  rivalClashDefaite: [
    { titre: '{rival} SE MOQUE', sous: '« Je l\'avais bien dit »', texte: 'Le mauvais résultat de {prenom} a fait au moins un heureux. « Je l\'avais dit : c\'est un feu de paille », ricane {rival}. « Il devrait retourner jouer aux dames. »' },
    { titre: '{rival} ENFONCE LE CLOU', sous: 'Ambiance électrique', texte: '« Vous avez vu son tournoi ? J\'ai rigolé pendant une semaine », lance {rival}. « Il n\'est pas prêt. Il ne le sera jamais. » L\'intéressé n\'a pas répondu. Pour l\'instant.' },
  ],
  rivalReponse: [
    { titre: 'LA GUERRE DES MOTS', sous: '{rival} répond à {joueur}', texte: 'Les déclarations de {prenom} en conférence de presse n\'ont pas plu. « Qu\'il parle moins et qu\'il joue mieux », a rétorqué {rival}, visiblement piqué. La rivalité monte d\'un cran.' },
  ],
  rivalVictoire: [
    { titre: '{joueur} FAIT TAIRE {rival}', sous: 'Fin du duel : le rival s\'incline', texte: 'Le choc tant attendu a tourné à l\'avantage de {prenom}. Beau joueur, {rival} a reconnu sa défaite : « Je me suis trompé sur lui. C\'est un grand joueur. Respect. » Une page se tourne.' },
  ],
  rivalDefaite: [
    { titre: '{rival} GAGNE LE DUEL', sous: '{joueur} tombe face à son rival', texte: '« Je vous l\'avais dit », jubile {rival} après sa victoire contre {prenom}. « Il n\'est pas à mon niveau. » Le perdant, lui, ne dit rien. Mais Maître Pionovitch prévient : « La revanche viendra. »' },
  ],
  rivalNulle: [
    { titre: 'DUEL SANS VAINQUEUR', sous: '{joueur} et {rival} se neutralisent', texte: 'Le choc s\'est terminé par une nulle. « J\'étais mieux, il a eu de la chance », assure {rival}. Les deux joueurs se reverront, c\'est certain.' },
  ],
};

// Quand le joueur monte très haut, les stars (fictives) du classement parlent de lui.
export const STARS = {
  1: [
    '« {prenom} ? J\'ai regardé quelques parties. Intéressant. Il a du potentiel. »',
    '« On m\'a parlé de {prenom}. Un joueur créatif. Il faudra le surveiller. »',
    '« Je ne le connais pas bien, mais ses résultats parlent pour lui. »',
  ],
  2: [
    '« {prenom} est devenu un adversaire très dangereux. Je prépare nos prochaines parties avec soin. »',
    '« Honnêtement, je n\'avais pas vu venir une progression aussi rapide. Chapeau. »',
    '« Il joue sans peur. C\'est rare à ce niveau. »',
  ],
  3: [
    '« {prenom} est le meilleur joueur du monde aujourd\'hui. Il faut le reconnaître. »',
    '« Jouer contre {prenom}, c\'est comme jouer contre un ordinateur qui aurait de l\'humour. »',
    '« Il a changé notre façon de voir les échecs. Je suis fier d\'être son contemporain. »',
  ],
};
export const STARS_TITRE = {
  1: { titre: 'LES STARS S\'INTÉRESSENT À {joueur}', sous: 'Le gratin mondial commente son ascension' },
  2: { titre: '{joueur}, LA MENACE', sous: 'Les meilleurs joueurs du monde s\'inquiètent' },
  3: { titre: 'LES LÉGENDES S\'INCLINENT', sous: 'Les grands noms saluent {joueur}' },
};

// ---------- Conférences de presse ----------
// s : humble | confiant | provoc
export const PRESSE = {
  general: [
    { q: 'Comment abordez-vous ce tournoi ?', r: [
      { t: 'Avec humilité. Chaque adversaire est dangereux.', s: 'humble' },
      { t: 'Je viens pour gagner, rien d\'autre.', s: 'confiant' },
      { t: 'Les autres feraient bien de s\'inquiéter.', s: 'provoc' },
    ] },
    { q: 'Quel est le secret de votre progression ?', r: [
      { t: 'Le travail, et un entraîneur exigeant.', s: 'humble' },
      { t: 'Je calcule plus loin que les autres.', s: 'confiant' },
      { t: 'Le talent. Ça ne s\'apprend pas.', s: 'provoc' },
    ] },
    { q: 'Votre entraîneur, Maître Pionovitch, est connu pour son franc-parler. Comment le vivez-vous ?', r: [
      { t: 'Il m\'apprend énormément. Je l\'écoute.', s: 'humble' },
      { t: 'Ses critiques me motivent.', s: 'confiant' },
      { t: 'Je fais semblant de l\'écouter.', s: 'provoc' },
    ] },
    { q: 'Ressentez-vous de la pression ?', r: [
      { t: 'Un peu, c\'est normal. J\'essaie de rester calme.', s: 'humble' },
      { t: 'La pression, c\'est pour les autres.', s: 'confiant' },
      { t: 'La seule pression, c\'est celle que je mets sur mes adversaires.', s: 'provoc' },
    ] },
    { q: 'Quel est votre objectif cette saison ?', r: [
      { t: 'Progresser, partie après partie.', s: 'humble' },
      { t: 'Gagner des tournois, le plus possible.', s: 'confiant' },
      { t: 'Le titre mondial. Et vite.', s: 'provoc' },
    ] },
    { q: 'Vous préparez vos ouvertures longtemps à l\'avance ?', r: [
      { t: 'Oui, je travaille beaucoup la théorie.', s: 'humble' },
      { t: 'J\'ai quelques surprises en réserve.', s: 'confiant' },
      { t: 'Je n\'ai pas besoin de préparer, j\'improvise mieux que les autres.', s: 'provoc' },
    ] },
  ],
  favori: [
    { q: 'Beaucoup vous voient favori. Êtes-vous d\'accord ?', r: [
      { t: 'Il y a beaucoup de joueurs forts ici. Je ne suis pas seul.', s: 'humble' },
      { t: 'Oui. Je me sens prêt.', s: 'confiant' },
      { t: 'Favori ? Je suis le seul vrai candidat.', s: 'provoc' },
    ] },
  ],
  mondial: [
    { q: 'Vous affrontez le champion du monde. Que lui dites-vous ?', r: [
      { t: 'Je le respecte énormément. Ce sera un honneur.', s: 'humble' },
      { t: 'Qu\'il profite de son titre : il ne le gardera pas longtemps.', s: 'confiant' },
      { t: 'Qu\'il prépare son discours de défaite.', s: 'provoc' },
    ] },
  ],
  rival: [
    { q: '{rival} a déclaré que vous aviez « eu de la chance ». Une réaction ?', r: [
      { t: 'Chacun est libre de penser ce qu\'il veut. Je préfère répondre sur l\'échiquier.', s: 'humble' },
      { t: 'On verra bien quand on se rencontrera.', s: 'confiant' },
      { t: '{rivalPrenom} parle beaucoup parce qu\'il gagne peu.', s: 'provoc', rival: true },
    ] },
    { q: 'Vous pourriez croiser {rival} dans ce tournoi. Vous y pensez ?', r: [
      { t: 'Je pense d\'abord à mes premières parties.', s: 'humble' },
      { t: 'J\'ai hâte. Vraiment.', s: 'confiant' },
      { t: 'Je vais lui apprendre à se taire.', s: 'provoc', rival: true },
    ] },
  ],
};

// Réactions de la salle et du coach après chaque réponse.
export const PRESSE_REACT = {
  humble: ['Les journalistes hochent la tête, approbateurs.', 'Quelques sourires dans la salle. La réponse plaît.', 'Une réponse posée, saluée par l\'assistance.'],
  confiant: ['Un murmure parcourt la salle.', 'Les flashs crépitent. Les journalistes notent tout.', 'Quelqu\'un siffle d\'admiration au fond de la salle.'],
  provoc: ['Des « Ooooh ! » fusent dans la salle.', 'Un journaliste en lâche son stylo.', 'Silence gêné… puis tout le monde se met à écrire très vite.'],
};
export const COACH_PRESSE = {
  humble: {
    moqueur: ['Bonne réponse. Tu as appris à mentir poliment, je suis fier.'], gentil: ['Très belle réponse, pleine de respect !'],
    serieux: ['Réponse mesurée. Bien.'], extreme: ['Humble ? Toi ? Tu as raison, tu n\'as pas de quoi frimer.'],
  },
  confiant: {
    moqueur: ['Ambitieux. Maintenant, il va falloir assurer sur l\'échiquier.'], gentil: ['J\'aime ta confiance ! Elle va t\'aider.'],
    serieux: ['Confiant. Attention à ne pas te mettre trop de pression.'], extreme: ['Tu parles beaucoup pour quelqu\'un qui gaffe autant.'],
  },
  provoc: {
    moqueur: ['Oh là là… Tu viens de mettre une cible sur ton dos.'], gentil: ['Hmm, c\'était un peu fort… Mais je comprends, tu as du caractère !'],
    serieux: ['Provocation inutile. Concentre-toi sur le jeu.'], extreme: ['J\'adore. Maintenant, si tu perds, tu auras l\'air ridicule. Encore plus que d\'habitude.'],
  },
  refus: {
    moqueur: ['Tu fuis les journalistes ? Bon, je les comprends, ils posent des questions difficiles.'], gentil: ['Tu as le droit de te concentrer sur ton jeu. Je respecte ton choix !'],
    serieux: ['Pas de conférence. Ça te laissera plus de temps pour te préparer.'], extreme: ['Tu as peur des micros ? Ils ne mordent pas. Contrairement à moi.'],
  },
};

// Surnom donné par la presse selon l'attitude dominante en conférence.
export const SURNOMS = { humble: 'Le discret', confiant: 'Le conquérant', provoc: 'Le provocateur', neutre: 'Le jeune prodige' };

// ---------- Rival pendant les parties ----------
export const RIVAL_PARTIE = {
  avant: [
    'Alors, on se retrouve enfin. Prépare-toi à souffrir.',
    'J\'ai étudié toutes tes parties. Ça m\'a pris cinq minutes.',
    'Profite bien, c\'est la dernière fois qu\'on parle de toi.',
    'Tu as eu de la chance jusqu\'ici. Ça s\'arrête aujourd\'hui.',
  ],
  reconnait: [
    'Je… je me suis trompé sur toi. Tu es plus fort que moi. Bien joué, vraiment.',
    'D\'accord. Je retire tout ce que j\'ai dit. Respect.',
    'Tu as gagné, et tu le mérites. Je n\'aurais jamais dû te sous-estimer.',
  ],
  gagne: [
    'Qu\'est-ce que je disais ? Retourne au club.',
    'C\'était trop facile. Tu viendras chercher ta revanche… si tu oses.',
    'Je t\'avais prévenu. Tu n\'es pas à mon niveau.',
  ],
  nulle: [
    'Nulle… Tu as eu de la chance. La prochaine fois, je t\'écrase.',
    'Hmm. Tu t\'es bien défendu. Pour une fois.',
  ],
};
export const COACH_RIVAL = {
  avant: {
    moqueur: ['C\'est lui, ton rival. Il parle beaucoup. À toi de le faire taire.'], gentil: ['Ne te laisse pas impressionner. Joue ton jeu, je crois en toi !'],
    serieux: ['Ton rival. Ignore ses paroles, concentre-toi sur la position.'], extreme: ['Ton rival. S\'il gagne, je change d\'élève. Je plaisante. Quoique.'],
  },
  victoire: {
    moqueur: ['Tu l\'as fait taire ! Il était temps, il me cassait les oreilles.'], gentil: ['Tu as battu ton rival, et avec la manière ! Je suis si fier de toi !'],
    serieux: ['Rival battu. Belle victoire, sur l\'échiquier et en dehors.'], extreme: ['Tu as battu ton rival. Bon. Je l\'avoue : je suis content. Ne le répète pas.'],
  },
};
