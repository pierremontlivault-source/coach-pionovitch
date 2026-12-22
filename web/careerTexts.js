// Textes du mode carrière : stars du top 20, fils du coach, proposition de nulle, temps écoulé en blitz.
// Chaque bloc existe en français et en anglais, avec une version par humeur du coach.

// Le coach présente une star du top 20. {nom}, {surnom}, {style} sont remplacés.
export const COACH_STAR = {
  moqueur: [
    '« {surnom} »… Tout le monde a peur de lui. Moi, j\'ai surtout peur pour toi.',
    'Un joueur du top 20 ! Évite de lui demander un autographe pendant la partie.',
    '« {surnom} », rien que ça. Trouve-toi un surnom aussi, ça impressionne.',
  ],
  gentil: [
    'Un des meilleurs joueurs du monde ! Profite de cette partie, être là, c\'est déjà une victoire.',
    '« {surnom} » est très fort, mais toi aussi tu as ta place ici. Joue ton jeu !',
  ],
  serieux: [
    '{nom}, « {surnom} ». Son style : {style}. Adapte ton jeu.',
    'Adversaire du top 20 mondial. {style}. Concentration maximale.',
  ],
  extreme: [
    '« {surnom} » contre toi… C\'est un lion contre un hamster.',
    'Le top 20 mondial. J\'ai déjà prévenu l\'ambulance.',
  ],
};
export const COACH_STAR_EN = {
  moqueur: [
    '“{surnom}”… Everyone is scared of him. I am mostly scared for you.',
    'A top 20 player! Try not to ask for an autograph during the game.',
    '“{surnom}”, no less. Find yourself a nickname too, it impresses people.',
  ],
  gentil: [
    'One of the best players in the world! Enjoy this game, being here is already a victory.',
    '“{surnom}” is very strong, but you belong here too. Play your game!',
  ],
  serieux: [
    '{nom}, “{surnom}”. His style: {style}. Adapt your play.',
    'World top 20 opponent. {style}. Maximum focus.',
  ],
  extreme: [
    '“{surnom}” against you… A lion against a hamster.',
    'The world top 20. I have already called the ambulance.',
  ],
};

// Yevgueni Pionovitch, le fils du coach.
export const YEV_TXT = {
  dit1: 'Alors c\'est toi, l\'élève de mon père ? Il ne parle que de toi à la maison.',
  dit: ['Papa m\'a dit de ne pas te faire de cadeau.', 'Cette fois, c\'est moi qui gagne. Pour l\'honneur de la famille.', 'Encore toi ? Papa va encore me faire des reproches…'],
  coach1: {
    moqueur: ['C\'est mon fils, Yevgueni… Ne lui fais pas de cadeau. Enfin… pas trop.'],
    gentil: ['C\'est mon fils, Yevgueni ! Je suis fier de vous deux. Que le meilleur gagne !'],
    serieux: ['Yevgueni Pionovitch. Mon fils. Solide, bien préparé. Aucune faveur.'],
    extreme: ['Mon fils, Yevgueni. Lui au moins, il écoute mes conseils.'],
  },
  coach: {
    moqueur: ['Yevgueni… Je lui ai tout appris. Enfin, presque tout.', 'Mon fils encore ! Gagne, mais pas trop fort. Sa mère regarde.'],
    gentil: ['Mon fils contre mon élève… Mon cœur est partagé en deux !', 'Encore Yevgueni ! Faites-moi une belle partie, tous les deux.'],
    serieux: ['Yevgueni. Il connaît mes méthodes. Sois imprévisible.', 'Yevgueni. Il a progressé. Toi aussi, j\'espère.'],
    extreme: ['Yevgueni va t\'écraser. Et j\'applaudirai.', 'Mon fils contre toi. Je sais déjà qui va gagner, et ce n\'est pas toi.'],
  },
  gagne: {
    moqueur: ['Tu as battu mon fils… Je suis fier de toi. Et un peu vexé.'],
    gentil: ['Bravo ! Yevgueni s\'en remettra, je lui ferai un gâteau.'],
    serieux: ['Victoire contre Yevgueni. Bonne partie.'],
    extreme: ['Tu as battu mon fils ? Il est privé de dessert pendant un mois.'],
  },
  perd: {
    moqueur: ['Battu par mon fils… Au moins, ça reste dans la famille.'],
    gentil: ['Yevgueni a gagné cette fois, mais tu as très bien résisté !'],
    serieux: ['Défaite contre Yevgueni. Il connaissait tes faiblesses. Moi aussi.'],
    extreme: ['Mon fils t\'a battu. Logique, c\'est MON fils.'],
  },
  nulle: {
    moqueur: ['Nulle entre mon fils et mon élève. Parfait, personne ne boude au dîner.'],
    gentil: ['Une nulle ! Tout le monde est content, moi le premier.'],
    serieux: ['Nulle. Équilibre parfait.'],
    extreme: ['Nulle contre mon fils. Il devait être fatigué.'],
  },
};
export const YEV_TXT_EN = {
  dit1: 'So you are my father\'s pupil? He talks about nothing but you at home.',
  dit: ['Dad told me not to go easy on you.', 'This time I win. For the family\'s honour.', 'You again? Dad is going to lecture me again…'],
  coach1: {
    moqueur: ['This is my son, Yevgueni… Don\'t go easy on him. Well… not too easy.'],
    gentil: ['This is my son, Yevgueni! I am proud of you both. May the best player win!'],
    serieux: ['Yevgueni Pionovitch. My son. Solid, well prepared. No favours.'],
    extreme: ['My son, Yevgueni. At least he listens to my advice.'],
  },
  coach: {
    moqueur: ['Yevgueni… I taught him everything. Well, almost everything.', 'My son again! Win, but not too hard. His mother is watching.'],
    gentil: ['My son against my pupil… My heart is split in two!', 'Yevgueni again! Give me a beautiful game, both of you.'],
    serieux: ['Yevgueni. He knows my methods. Be unpredictable.', 'Yevgueni. He has improved. So have you, I hope.'],
    extreme: ['Yevgueni will crush you. And I will applaud.', 'My son against you. I already know who wins, and it is not you.'],
  },
  gagne: {
    moqueur: ['You beat my son… I am proud of you. And a little offended.'],
    gentil: ['Bravo! Yevgueni will get over it, I will bake him a cake.'],
    serieux: ['Win against Yevgueni. Good game.'],
    extreme: ['You beat my son? He gets no dessert for a month.'],
  },
  perd: {
    moqueur: ['Beaten by my son… At least it stays in the family.'],
    gentil: ['Yevgueni won this time, but you put up a great fight!'],
    serieux: ['Loss against Yevgueni. He knew your weaknesses. So do I.'],
    extreme: ['My son beat you. Of course, he is MY son.'],
  },
  nulle: {
    moqueur: ['A draw between my son and my pupil. Perfect, nobody sulks at dinner.'],
    gentil: ['A draw! Everyone is happy, me first.'],
    serieux: ['Draw. Perfect balance.'],
    extreme: ['A draw against my son. He must have been tired.'],
  },
};

// Le joueur propose la nulle : réponses de l'adversaire et commentaire du coach en cas de refus.
export const DRAW_ADV = {
  ok: ['D\'accord, nulle. Bonne partie !', 'Avec plaisir, j\'accepte.', 'Nulle acceptée. On en reste là.'],
  ouf: ['Ouf… J\'accepte avec plaisir !', 'Nulle ? Oui, oui, tout de suite !'],
  non: ['Non merci, je joue pour gagner.', 'La nulle ? Pas maintenant.', 'Je refuse. La partie ne fait que commencer.'],
  mieux: ['La nulle ? Dans cette position ? Sûrement pas.', 'Tu plaisantes ? Je suis mieux, je continue.'],
};
export const DRAW_ADV_EN = {
  ok: ['Fine, a draw. Good game!', 'With pleasure, I accept.', 'Draw accepted. Let\'s leave it there.'],
  ouf: ['Phew… I accept with pleasure!', 'A draw? Yes, yes, right away!'],
  non: ['No thanks, I play to win.', 'A draw? Not now.', 'I decline. The game has only just begun.'],
  mieux: ['A draw? In this position? Certainly not.', 'Are you joking? I am better, I play on.'],
};
export const DRAW_COACH = {
  moqueur: ['Refusée. Il croit en ses chances. À toi de lui prouver le contraire.', 'Il refuse ta nulle. Vexant, non ?'],
  gentil: ['Il a refusé, ce n\'est pas grave. Continue à bien jouer !'],
  serieux: ['Nulle refusée. Concentre-toi sur la position.'],
  extreme: ['Même ton adversaire ne veut pas de ta nulle. C\'est dire.'],
};
export const DRAW_COACH_EN = {
  moqueur: ['Declined. He believes in his chances. Prove him wrong.', 'He turns down your draw. Annoying, isn\'t it?'],
  gentil: ['He declined, never mind. Keep playing well!'],
  serieux: ['Draw declined. Focus on the position.'],
  extreme: ['Even your opponent doesn\'t want your draw. That says it all.'],
};

// Blitz : temps écoulé.
export const TEMPS = {
  adv: ['Le temps ! Désolé, c\'est le blitz.', 'Ton drapeau est tombé ! Merci pour la partie.'],
  coach: {
    moqueur: ['Ton drapeau est tombé ! En blitz, réfléchir trop longtemps, c\'est perdre.'],
    gentil: ['Le temps est écoulé… Ce n\'est pas grave, en blitz ça arrive à tout le monde. Joue un peu plus vite la prochaine fois !'],
    serieux: ['Perte au temps. En blitz, un coup correct joué à temps vaut mieux qu\'un coup parfait trop tard.'],
    extreme: ['Perdu au temps. Même la pendule en avait marre de t\'attendre.'],
  },
};
export const TEMPS_EN = {
  adv: ['Time! Sorry, that\'s blitz.', 'Your flag fell! Thanks for the game.'],
  coach: {
    moqueur: ['Your flag fell! In blitz, thinking too long means losing.'],
    gentil: ['Time is up… Never mind, it happens to everyone in blitz. Play a little faster next time!'],
    serieux: ['Lost on time. In blitz, a decent move played in time beats a perfect move played too late.'],
    extreme: ['Lost on time. Even the clock got tired of waiting for you.'],
  },
};
