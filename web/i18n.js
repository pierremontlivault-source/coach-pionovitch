// Langue de l'appli : français ou anglais.
// Au premier lancement : langue du téléphone (français si elle commence par « fr », anglais sinon).
// Ensuite : le choix fait dans les réglages (sauvegardé, comme le reste, avec le préfixe analyse-echecs).
const KEY = 'analyse-echecs-langue';

let lang = (() => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v === 'fr' || v === 'en') return v;
  } catch {}
  const n = (navigator.language || 'fr').toLowerCase();
  return n.startsWith('fr') ? 'fr' : 'en';
})();

export const getLang = () => lang;
export const isEn = () => lang === 'en';
// Texte selon la langue : tr('Bonjour', 'Hello').
export const tr = (fr, en) => (lang === 'en' ? en : fr);
// Choisit le jeu de données de la bonne langue.
export const byLang = (fr, en) => (lang === 'en' ? en : fr);

export function setLang(l) {
  lang = l === 'en' ? 'en' : 'fr';
  try { localStorage.setItem(KEY, JSON.stringify(lang)); } catch {}
  applyStatic();
}

// Textes fixes de la page (index.html) en anglais. Le français d'origine est gardé
// dans l'élément la première fois, pour pouvoir revenir en arrière.
// [sélecteur, texte anglais (HTML), attribut éventuel]
const STATIC = [
  ['#btnReglages', 'Settings', 'aria-label'],
  ['#home .brand p', 'Analyse your chess games… with a merciless old master'],
  ['#btnPgn', '📋 Paste a game <small>(PGN)</small>'],
  ['#btnCareer', '🏆 Career mode <small>from your club to the world title</small>'],
  ['#btnPlay', '♟️ Play <small>against the computer, the coach or a friend</small>'],
  ['#psTitle', 'Play'],
  ['#psOppLbl', 'Against whom?'],
  ['#psOpp [data-o="coach"]', '<span class="i">🧓</span><span><b>The coach</b><small>He plays against you and comments on each of your moves</small></span>'],
  ['#psOpp [data-o="ordi"]', '<span class="i">🤖</span><span><b>The computer</b><small>8 levels, from beginner to grandmaster</small></span>'],
  ['#psOpp [data-o="ami"]', '<span class="i">👥</span><span><b>A friend online</b><small>Each on their own phone, with a game code</small></span>'],
  ['#psNivLbl', 'Level'],
  ['#psColLbl', 'Your pieces'],
  ['#psCol [data-c="w"]', '♔ White'],
  ['#psCol [data-c="h"]', '🎲 Random'],
  ['#psCol [data-c="b"]', '♚ Black'],
  ['#psCadLbl', 'Clock'],
  ['#psCad [data-k="0"]', 'None'],
  ['#psGo', '▶ Start the game'],
  ['#pgFlip', 'Flip the board', 'aria-label'],
  ['#pgWhy', '🔍 Why?'],
  ['#pgHint', '💡 Hint'],
  ['#pgUndo', '↶ Take back'],
  ['#pgDraw', '½ Draw'],
  ['#pgResign', '🏳️ Resign'],
  ['#peAnalyse', '🔍 Analyse this game'],
  ['#peAgain', '🔁 Play again'],
  ['#peHome', '🏠 Home'],
  ['#pqTitle', 'Resign the game?'],
  ['#pqText', 'Resigning counts as a loss.'],
  ['#pqStay', 'Keep playing'],
  ['#pqQuit', '🏳️ Resign'],
  ['#pqSheetClose', 'Close'],
  ['#btnPuzzles', '🧩 Puzzles <small>find the winning move</small>'],
  ['#pzHubTitle', 'Puzzles'],
  ['#pzGo', '▶ Next puzzle <small>matched to your level</small>'],
  ['#pzThemesT', 'By theme'],
  ['#pzCredit', 'Puzzles from the free Lichess database (CC0 licence).'],
  ['#btnOpenings', '📖 Learn an opening <small>move by move with the coach</small>'],
  ['#opHubTitle', 'Openings'],
  ['#opWT', '♔ With White'],
  ['#opBT', '♚ With Black'],
  ['#btnFun', '🎲 Variants and games <small>960, handicap, battles, guess the Elo…</small>'],
  ['#fhTitle', 'Variants and games'],
  ['#fhVarT', '🔀 Variants'],
  ['#fhJeuT', '🎯 Games'],
  ['#fhKnightT', 'The knight\'s tour'],
  ['#fhKnightS', 'Visit every square, from 5×5 to 8×8'],
  ['#fhBattlesT', 'Battles'],
  ['#fhBattlesS', 'No king: take everything, let no pawn through'],
  ['#fhEloT', 'Guess the Elo'],
  ['#fhEloS', 'Watch a real game and find the players\' level'],
  ['#elTitle', 'Guess the Elo'],
  ['#elPrev', 'Previous move', 'aria-label'],
  ['#elNext', 'Next move', 'aria-label'],
  ['#elFin', 'End of the game', 'aria-label'],
  ['#elCredit', 'Real games from the free Lichess database (CC0 licence), without usernames. The Elo is the Lichess rating.'],
  ['#vsOppLbl', 'Against whom?'],
  ['#vsOpp [data-o="ordi"]', '🤖 Computer'],
  ['#vsOpp [data-o="local"]', '📱 Two players'],
  ['#vsOpp [data-o="ami"]', '👥 Online'],
  ['#vsNivLbl', 'Level'],
  ['#vsColLbl', 'Your pieces'],
  ['#vsCol [data-c="w"]', '♔ White'],
  ['#vsCol [data-c="h"]', '🎲 Random'],
  ['#vsCol [data-c="b"]', '♚ Black'],
  ['#vsGo', '▶ Start the game'],
  ['#ktTitle', 'The knight\'s tour'],
  ['#ktUndo', '↶ Undo'],
  ['#ktHint', '💡 Hint'],
  ['#ktAgain', '🔁 Restart'],
  ['#btListTitle', 'Battles'],
  ['#btIntro', 'No king: you win by capturing every black piece. You lose if a black pawn reaches the end, if you have no pieces left or if you run out of moves.'],
  ['#btnHand', '✍️ Enter my moves <small>then analyse the game</small>'],
  ['#btnPos', '🛠️ Set up a position <small>and see the best moves</small>'],
  ['#hgTitle', 'Enter my moves'],
  ['#hgFlip', 'Flip the board', 'aria-label'],
  ['#hgPrev', 'Previous move', 'aria-label'],
  ['#hgNext', 'Next move', 'aria-label'],
  ['#hgUndo', '↶ Undo'],
  ['#hgClear', '🗑 Clear'],
  ['#hgColLbl', 'You were playing:'],
  ['#hgCol [data-c="w"]', '♔ White'],
  ['#hgCol [data-c="b"]', '♚ Black'],
  ['#hgGo', '🔍 Analyse the game'],
  ['#peEdTitle', 'Set up a position'],
  ['#peFlip', 'Flip the board', 'aria-label'],
  ['#peMain', '✋ Move'],
  ['#peGomme', '🧽 Eraser'],
  ['#peInit', '↺ Start'],
  ['#peVide', '🗑 Empty'],
  ['#peTrait [data-c="w"]', '♔ White to move'],
  ['#peTrait [data-c="b"]', '♚ Black to move'],
  ['#peRoqLbl', 'Castling allowed:'],
  ['#peGo', '🔍 See the best moves'],
  ['#peFenLbl', 'Position code (FEN), to copy or paste:'],
  ['#pvTitle', 'Best moves'],
  ['#pvFlip', 'Flip the board', 'aria-label'],
  ['#pvUndo', '↶ Undo'],
  ['#pvStart', '⏮ Start'],
  ['#pvEdit', '🛠️ Edit'],
  ['#pvHint', 'Tap a move in the list, or play your own on the board, to see what comes next.'],
  ['#historyBox .section-t', 'My analyses'],
  ['#impTitle', 'Import a game'],
  ['label[for=pgnText]', 'Paste your game in PGN format'],
  ['#pgnText', '1. e4 e5 2. Nf3 Nc6 3. Bb5 …', 'placeholder'],
  ['#panelPgn label:not([for])', 'You played with…'],
  ['#colorSeg [data-c=w]', '♔ White'],
  ['#colorSeg [data-c=b]', '♚ Black'],
  ['#btnAnalysePgn', 'Analyse the game'],
  ['#userInput', 'username', 'placeholder'],
  ['#btnCancel', 'Cancel'],
  ['#btnArrow', 'Best move arrow', 'aria-label'],
  ['#btnFlip', 'Flip the board', 'aria-label'],
  ['#btnSummary', 'Summary', 'aria-label'],
  ['#summary .topbar h2', 'The master\'s verdict'],
  ['#btnBest', '🎆 Replay my best move'],
  ['#btnHome', '🏠 Home'],
  ['#careerNew .topbar h2', 'Create your player'],
  ['#cnPrenom', 'First name', 'placeholder'],
  ['#cnNom', 'Last name', 'placeholder'],
  ['#careerNew .panel > label:nth-of-type(1)', 'Skin'],
  ['#careerNew .panel > label:nth-of-type(2)', 'Hair colour'],
  ['#careerNew .panel > label:nth-of-type(3)', 'Hairstyle'],
  ['#careerNew .panel > label:nth-of-type(4)', 'Outfit'],
  ['#cnCreate', '🏁 Start my career'],
  ['#careerHub .topbar h2', 'My career'],
  ['#hubTrophees', '🏆 Trophies'],
  ['#hubClassement', '🌍 Rankings'],
  ['#careerHub .section-t', 'Tournaments'],
  ['#hubReset', 'Start a new career'],
  ['#careerReview .topbar h2', 'Review my moves'],
  ['#rvPlay', '▶ Play the line'],
  ['#crReview', '🔍 Review my moves'],
  ['#crNext', 'Continue'],
  ['#careerQuit h3', 'Resign the game?'],
  ['#careerQuit p', 'Resigning counts as a loss.'],
  ['#cqStay', 'Keep playing'],
  ['#cqQuit', '🏳️ Resign'],
  ['#cSheetClose', 'Close'],
  ['#settings h3', 'Settings'],
  ['#lblTone', 'Coach mood'],
  ['#lblProf', 'Analysis depth'],
  ['#lblPlateau', 'Board colour'],
  ['#lblSon', 'Sound & effects'],
  ['[data-set=tone] [data-v=gentil]', '😊 Kind'],
  ['[data-set=tone] [data-v=moqueur]', '😏 Cheeky'],
  ['[data-set=tone] [data-v=serieux]', '🧐 Serious'],
  ['[data-set=tone] [data-v=extreme]', '💀 Extreme'],
  ['[data-set=prof] [data-v=rapide]', 'Fast'],
  ['[data-set=prof] [data-v=normal]', 'Normal'],
  ['[data-set=prof] [data-v=profond]', 'Deep'],
  ['[data-set=plateau] [data-v=brun]', '<i class="sw brun"></i>Wood'],
  ['[data-set=plateau] [data-v=vert]', '<i class="sw vert"></i>Green'],
  ['[data-set=plateau] [data-v=bleu]', '<i class="sw bleu"></i>Blue'],
  ['[data-set=plateau] [data-v=gris]', '<i class="sw gris"></i>Grey'],
  ['[data-set=son] [data-v="1"]', '🔊 On'],
  ['[data-set=son] [data-v="0"]', '🔇 Off'],
  ['#settings .foot', 'Analysis by the Stockfish engine (GPL v3), built into the app: everything works offline, except the Lichess / Chess.com import.<br>Coach Pionovitch is free software (GPL v3): its source code is at github.com/pierremontlivault-source/coach-pionovitch'],
];

export function applyStatic() {
  for (const [sel, en, attr] of STATIC) {
    for (const el of document.querySelectorAll(sel)) {
      const k = attr ? 'fr_' + attr.replace('-', '_') : 'frHtml';
      if (el.dataset[k] == null) el.dataset[k] = attr ? el.getAttribute(attr) || '' : el.innerHTML;
      const v = lang === 'en' ? en : el.dataset[k];
      if (attr) el.setAttribute(attr, v);
      else el.innerHTML = v;
    }
  }
  document.documentElement.lang = lang;
}
