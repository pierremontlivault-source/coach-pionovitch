# Coach Pionovitch

Application Android d'analyse de parties d'échecs, avec un vieux maître humoristique (Maître Pionovitch) et un mode carrière.
*Android chess game analysis app with a humorous old grandmaster coach and a career mode.*

L'analyse utilise [Stockfish](https://stockfishchess.org/) via [stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL v3).
Ce projet est donc lui aussi distribué sous **licence GNU GPL v3 ou ultérieure** (voir `LICENSE`).

## Structure

| Dossier | Contenu |
|---|---|
| `web/` | Le jeu : HTML, CSS et JavaScript (analyse, coach, carrière, histoire, traductions FR/EN) |
| `src/` | L'enveloppe Expo / React Native, qui affiche le jeu dans une WebView |
| `scripts/` | Construction du jeu, icônes, captures du Play Store, construction Android |
| `assets/` | Icônes et écran de démarrage |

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
- Polices Bricolage Grotesque, Playfair Display, DM Mono — SIL Open Font License

Tous les personnages, joueurs, journaux et journalistes du mode carrière sont fictifs.
*All characters, players, newspapers and journalists in career mode are fictional.*
