// Career story texts in English (same structure as storyData.js).
// Variables: {joueur}, {prenom}, {rival}, {rivalPrenom}, {elo}, {rang} (ordinal: 3rd), {titre}, {surnom},
// {leTournoi} (the X), {LeTournoi} (The X), {auTournoi} (at the X), {AuTournoi} (At the X), {duTournoi} (of the X).
// All papers, journalists and players are fictional.

export const JOURNAUX = ['The Chess Gazette', 'The Castling Courier', 'Morning Board', 'The Little Pawn Illustrated'];

export const JOURNALISTES = [
  ['Claire Dumont', 'Morning Board'], ['Hugo Lambert', 'The Chess Gazette'], ['Ines Moreau', 'Radio 64 Squares'],
  ['Paul Verdier', 'The Castling Courier'], ['Sofia Benali', 'Chess TV International'], ['Marc Delattre', 'The Little Pawn Illustrated'],
];

export const ARTICLES = {
  prodige: [
    { titre: 'A NEW CHESS PRODIGY', sous: '{joueur} wins {leTournoi} and causes a sensation', texte: 'The club can hardly believe it. Unknown just a few weeks ago, {prenom} dominated {leTournoi} with astonishing composure. "I spotted the talent at once," claims the coach, the legendary Master Pionovitch, smoothing his moustache. A name to remember.' },
    { titre: 'A STAR IS BORN', sous: 'First tournament, first trophy for {joueur}', texte: 'Some debuts say it all. By winning {leTournoi}, {prenom} showed rare maturity. The club regulars are already talking about a "future champion". The player stays focused: "This is only the beginning."' },
  ],
  victoire: [
    { titre: '{joueur} WINS AGAIN', sous: '{LeTournoi} falls into the bag', texte: 'Nothing seems able to stop {prenom}. {AuTournoi}, the decisive moments once again went the right way. With {elo} Elo points, the rise is impressing observers.' },
    { titre: '{leTournoi} GOES TO {joueur}', sous: '{surnom} strikes again', texte: 'Game after game, {prenom} rolled out a smooth plan. Opponents tried everything, in vain. "Calculates faster than a shadow," admits one beaten player, still stunned.' },
    { titre: 'CHAMPAGNE FOR {joueur}!', sous: 'A clear win {auTournoi}', texte: 'The crowd witnessed a masterclass. {prenom} wins {leTournoi} and climbs to {elo} Elo. Coach Master Pionovitch was reportedly seen almost smiling. An event in itself.' },
  ],
  podium: [
    { titre: 'PODIUM FOR {joueur}', sous: '{rang} place {auTournoi}', texte: 'No trophy this time, but impressive consistency. {prenom} finishes on the podium {duTournoi} and confirms a place among the rising players.' },
  ],
  desastre: [
    { titre: 'TOUGH BLOW FOR {joueur}', sous: 'Last place {auTournoi}', texte: 'The young talent lived through a nightmare tournament. Fatigue? Pressure? "Played like a pigeon in the rain," Master Pionovitch reportedly said, famous for his frankness. A comeback is expected.' },
    { titre: 'THE FALL', sous: '{joueur} sinks {auTournoi}', texte: 'Nothing worked for {prenom}, who finishes at the bottom of the table. The critics are rubbing their hands. The fans are waiting for a reaction.' },
  ],
  titre: [
    { titre: '{joueur} BECOMES {titre}', sous: 'A new milestone reached', texte: 'It is official: with {elo} Elo points, {prenom} earns the title of {titre}. A reward for months of hard work… and a few cups of tea with Master Pionovitch.' },
  ],
  classement: [
    { titre: '{joueur} ENTERS THE WORLD RANKING', sous: '{rang} best player on the planet', texte: 'The little club player has grown up. {prenom} enters the ranking of the best players in the world. The stars are starting to watch these games.' },
  ],
  top10: [
    { titre: 'IN THE WORLD TOP 10!', sous: '{joueur} among the elite, {rang} in the world', texte: 'Very few players are still ahead of {prenom}. With {elo} Elo, that makes world {rang}. The supreme title has never looked so close.' },
  ],
  n1: [
    { titre: 'WORLD NUMBER 1!', sous: '{joueur} at the top of chess', texte: 'It is historic. Starting from a humble club tournament, {prenom} is now the best player on the planet. A moved Master Pionovitch said only one sentence: "I told you so." He did not say so.' },
  ],
  champion: [
    { titre: 'WORLD CHAMPION!', sous: '{joueur} dethrones the king of chess', texte: 'The chess world has a new king. After a breathtaking match, {prenom} takes the world title. Back home, people are dancing in the streets. At the club, they opened the biscuits.' },
  ],
  candidats: [
    { titre: 'ON TO THE CANDIDATES', sous: '{joueur} qualifies for the Candidates Tournament', texte: 'Only the very best get in. By finishing on the podium {duTournoi}, {prenom} earns a ticket to the Candidates Tournament. The winner will challenge the world champion.' },
  ],
  mondial: [
    { titre: 'THE MATCH OF THE CENTURY', sous: '{joueur} will challenge the world champion', texte: 'It is done: {prenom} wins the Candidates Tournament and will face the world champion in a five-game match. The whole world is holding its breath.' },
  ],
  rivalIntro: [
    { titre: '{rival} DOES NOT MINCE WORDS', sous: 'The young wolf takes aim at {joueur}', texte: 'Asked about the new face on the circuit, {rival} was scathing: "{prenom}? A club player who got lucky. Let them come and face me, and we will see who the real talent is." The tone is set.' },
  ],
  rivalClashVictoire: [
    { titre: '{rival} PLAYS IT DOWN', sous: '"Beat a bunch of beginners"', texte: '{prenom}\'s win does not impress {rival}: "Well done, beating players who mix up the bishop and the knight. When it is real opponents, we can talk again."' },
    { titre: 'A JAB FROM {rival}', sous: '{joueur}\'s rival shows the claws', texte: '"Luck, luck and more luck," {rival} keeps telling anyone who will listen. "I play real tournaments. That one collects chocolate trophies."' },
  ],
  rivalClashDefaite: [
    { titre: '{rival} MOCKS', sous: '"I told you so"', texte: '{prenom}\'s bad result made at least one person happy. "I said it: a flash in the pan," sneers {rival}. "Should go back to playing draughts."' },
    { titre: '{rival} RUBS IT IN', sous: 'Electric atmosphere', texte: '"Did you see that tournament? I laughed for a week," says {rival}. "Not ready. Never will be." No reply so far. For now.' },
  ],
  rivalReponse: [
    { titre: 'THE WAR OF WORDS', sous: '{rival} answers {joueur}', texte: '{prenom}\'s press conference remarks did not go down well. "Talk less and play better," {rival} shot back, visibly stung. The rivalry heats up.' },
  ],
  rivalVictoire: [
    { titre: '{joueur} SILENCES {rival}', sous: 'End of the duel: the rival bows', texte: 'The long-awaited clash went the way of {prenom}. Gracious in defeat, {rival} admitted: "I was wrong. A great player. Respect." A page has turned.' },
  ],
  rivalDefaite: [
    { titre: '{rival} WINS THE DUEL', sous: '{joueur} falls to the rival', texte: '"I told you," crows {rival} after beating {prenom}. "Not at my level." The loser says nothing. But Master Pionovitch warns: "Revenge will come."' },
  ],
  rivalNulle: [
    { titre: 'NO WINNER IN THE DUEL', sous: '{joueur} and {rival} cancel each other out', texte: 'The clash ended in a draw. "I was better, it was luck," insists {rival}. The two players will meet again, that much is certain.' },
  ],
};

export const STARS = {
  1: [
    '"{prenom}? I have looked at a few games. Interesting. There is potential."',
    '"People have told me about {prenom}. A creative player. One to watch."',
    '"I don\'t know {prenom} well, but the results speak for themselves."',
  ],
  2: [
    '"{prenom} has become a very dangerous opponent. I am preparing our next games carefully."',
    '"Honestly, I did not see such a fast rise coming. Hats off."',
    '"{prenom} plays without fear. That is rare at this level."',
  ],
  3: [
    '"{prenom} is the best player in the world today. We have to admit it."',
    '"Playing {prenom} is like playing a computer with a sense of humour."',
    '"{prenom} changed the way we see chess. I am proud to be a contemporary."',
  ],
};
export const STARS_TITRE = {
  1: { titre: 'THE STARS TAKE NOTICE OF {joueur}', sous: 'The world elite comments on the rise' },
  2: { titre: '{joueur}, THE THREAT', sous: 'The best players in the world are worried' },
  3: { titre: 'THE LEGENDS BOW', sous: 'The big names salute {joueur}' },
};

export const PRESSE = {
  general: [
    { q: 'How are you approaching this tournament?', r: [
      { t: 'With humility. Every opponent is dangerous.', s: 'humble' },
      { t: 'I am here to win, nothing else.', s: 'confiant' },
      { t: 'The others had better start worrying.', s: 'provoc' },
    ] },
    { q: 'What is the secret of your progress?', r: [
      { t: 'Hard work, and a demanding coach.', s: 'humble' },
      { t: 'I calculate further than the others.', s: 'confiant' },
      { t: 'Talent. You can\'t learn it.', s: 'provoc' },
    ] },
    { q: 'Your coach, Master Pionovitch, is famous for his bluntness. How do you cope?', r: [
      { t: 'He teaches me a lot. I listen to him.', s: 'humble' },
      { t: 'His criticism motivates me.', s: 'confiant' },
      { t: 'I pretend to listen.', s: 'provoc' },
    ] },
    { q: 'Do you feel any pressure?', r: [
      { t: 'A little, that is normal. I try to stay calm.', s: 'humble' },
      { t: 'Pressure is for the others.', s: 'confiant' },
      { t: 'The only pressure is the one I put on my opponents.', s: 'provoc' },
    ] },
    { q: 'What is your goal this season?', r: [
      { t: 'To improve, game after game.', s: 'humble' },
      { t: 'To win tournaments, as many as possible.', s: 'confiant' },
      { t: 'The world title. And soon.', s: 'provoc' },
    ] },
    { q: 'Do you prepare your openings long in advance?', r: [
      { t: 'Yes, I work a lot on theory.', s: 'humble' },
      { t: 'I have a few surprises up my sleeve.', s: 'confiant' },
      { t: 'I don\'t need to prepare, I improvise better than everyone.', s: 'provoc' },
    ] },
  ],
  favori: [
    { q: 'Many see you as the favourite. Do you agree?', r: [
      { t: 'There are many strong players here. I am not alone.', s: 'humble' },
      { t: 'Yes. I feel ready.', s: 'confiant' },
      { t: 'Favourite? I am the only real contender.', s: 'provoc' },
    ] },
  ],
  mondial: [
    { q: 'You are facing the world champion. What would you tell them?', r: [
      { t: 'I have huge respect for them. It will be an honour.', s: 'humble' },
      { t: 'Enjoy the title: it won\'t last long.', s: 'confiant' },
      { t: 'Start writing the losing speech.', s: 'provoc' },
    ] },
  ],
  rival: [
    { q: '{rival} said you "got lucky". Any reaction?', r: [
      { t: 'Everyone is free to think what they want. I prefer to answer over the board.', s: 'humble' },
      { t: 'We will see when we meet.', s: 'confiant' },
      { t: '{rivalPrenom} talks a lot because {rivalPrenom} wins very little.', s: 'provoc', rival: true },
    ] },
    { q: 'You might meet {rival} in this tournament. Are you thinking about it?', r: [
      { t: 'I am thinking about my first games first.', s: 'humble' },
      { t: 'I can\'t wait. Really.', s: 'confiant' },
      { t: 'I am going to teach {rivalPrenom} to keep quiet.', s: 'provoc', rival: true },
    ] },
  ],
};

export const PRESSE_REACT = {
  humble: ['The journalists nod approvingly.', 'A few smiles in the room. The answer goes down well.', 'A measured answer, welcomed by the audience.'],
  confiant: ['A murmur runs through the room.', 'Cameras flash. The journalists write everything down.', 'Someone at the back whistles in admiration.'],
  provoc: ['"Ooooh!" rings out across the room.', 'A journalist drops a pen.', 'Awkward silence… then everyone starts writing very fast.'],
};
export const COACH_PRESSE = {
  humble: {
    moqueur: ['Good answer. You have learned to lie politely, I am proud.'], gentil: ['A lovely answer, full of respect!'],
    serieux: ['Measured answer. Good.'], extreme: ['Humble? You? Well, you are right, you have nothing to brag about.'],
  },
  confiant: {
    moqueur: ['Ambitious. Now you will have to deliver over the board.'], gentil: ['I love your confidence! It will help you.'],
    serieux: ['Confident. Careful not to put too much pressure on yourself.'], extreme: ['You talk a lot for someone who blunders so much.'],
  },
  provoc: {
    moqueur: ['Oh dear… You just painted a target on your back.'], gentil: ['Hmm, that was a bit strong… But I understand, you have character!'],
    serieux: ['Pointless provocation. Focus on the game.'], extreme: ['I love it. Now if you lose, you will look ridiculous. Even more than usual.'],
  },
  refus: {
    moqueur: ['Running from the journalists? Well, I understand, they ask difficult questions.'], gentil: ['You have every right to focus on your game. I respect your choice!'],
    serieux: ['No press conference. More time to prepare.'], extreme: ['Scared of microphones? They don\'t bite. Unlike me.'],
  },
};

export const SURNOMS = { humble: 'The quiet one', confiant: 'The conqueror', provoc: 'The provocateur', neutre: 'The young prodigy' };

export const RIVAL_PARTIE = {
  avant: [
    'So, we finally meet. Get ready to suffer.',
    'I studied all your games. It took me five minutes.',
    'Enjoy it, this is the last time anyone talks about you.',
    'You have been lucky so far. That ends today.',
  ],
  reconnait: [
    'I… I was wrong about you. You are stronger than me. Well played, really.',
    'All right. I take back everything I said. Respect.',
    'You won, and you deserve it. I should never have underestimated you.',
  ],
  gagne: [
    'What did I say? Go back to your club.',
    'That was too easy. Come back for revenge… if you dare.',
    'I warned you. You are not at my level.',
  ],
  nulle: [
    'A draw… You got lucky. Next time, I crush you.',
    'Hmm. You defended well. For once.',
  ],
};
export const COACH_RIVAL = {
  avant: {
    moqueur: ['That is your rival. Talks a lot. Your job is to shut that mouth.'], gentil: ['Don\'t let yourself be intimidated. Play your game, I believe in you!'],
    serieux: ['Your rival. Ignore the words, focus on the position.'], extreme: ['Your rival. If you lose, I am finding a new pupil. Just kidding. Maybe.'],
  },
  victoire: {
    moqueur: ['You silenced your rival! About time, my ears were hurting.'], gentil: ['You beat your rival, and in style! I am so proud of you!'],
    serieux: ['Rival beaten. A fine win, on the board and off it.'], extreme: ['You beat your rival. Fine. I admit it: I am pleased. Don\'t tell anyone.'],
  },
};
