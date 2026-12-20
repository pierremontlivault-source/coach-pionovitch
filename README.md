# Coach Pionovitch

Application Android d'analyse de parties d'échecs, avec un vieux maître humoristique (Maître Pionovitch), un mode carrière, un mode Jouer (contre l'ordinateur, le coach ou un ami en ligne) et des problèmes à résoudre.
*Android chess game analysis app with a humorous old grandmaster coach, a career mode, a Play mode (against the computer, the coach or a friend online) and puzzles.*

L'analyse utilise [Stockfish](https://stockfishchess.org/) via [stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL v3).
Ce projet est donc lui aussi distribué sous **licence GNU GPL v3 ou ultérieure** (voir `LICENSE`).

## Structure

| Dossier | Contenu |
|---|---|
| `web/` | Le jeu : HTML, CSS et JavaScript (analyse, coach, carrière, histoire, traductions FR/EN) |
| `src/` | L'enveloppe Expo / React Native, qui affiche le jeu dans une WebView |
| `scripts/` | Construction du jeu, icônes, captures du Play Store, construction Android |
| `assets/` | Icônes et écran de démarrage |
| `firebase/` | Règles de la base Firebase (Realtime Database) du mode en ligne |

## Construire / Build

```
npm install
node scripts/build-game.mjs      # assemble web/ + Stockfish + polices -> src/game/gameHtml.ts
node scripts/serve-game.mjs      # test dans un navigateur (http://localhost:8102)
npx expo start                   # test sur téléphone avec Expo Go
eas build --platform android --profile production
```

`build-game.mjs` crée deux fichiers générés, absents de ce dépôt : `web/_sf.js` (Stockfish 19 lite, JS + WASM)
et `src/game/gameHtml.ts` (tout le jeu en une page).

## Bibliothèques

- Stockfish / stockfish.js — GPL v3
- chess.js — BSD 2-Clause
- chessground — GPL v3
- Expo, React Native — MIT
- Firebase JS SDK — Apache 2.0
- Problèmes / puzzles : [base de problèmes de Lichess](https://database.lichess.org/#puzzles) — CC0 (domaine public).
  `web/puzzles.json` en est une sélection, créée par `node scripts/extract-puzzles.mjs lichess_db_puzzle.csv.zst 12`.
- Parties / games (« Devine le Elo ») : [base de parties de Lichess](https://database.lichess.org/) — CC0 (domaine public), sans les pseudos.
  `web/parties.json` en est une sélection, créée par `node scripts/extract-parties.mjs parties.pgn.zst`.
- Polices Bricolage Grotesque, Playfair Display, DM Mono — SIL Open Font License

Tous les personnages, joueurs, journaux et journalistes du mode carrière sont fictifs.
*All characters, players, newspapers and journalists in career mode are fictional.*
