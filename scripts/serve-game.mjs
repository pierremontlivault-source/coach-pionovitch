// Petit serveur local pour tester le jeu tel qu'il est dans l'appli (src/game/gameHtml.ts).
// Usage : npm.cmd run build-game ; node scripts/serve-game.mjs   puis ouvrir http://localhost:8102
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 8102;
createServer(async (req, res) => {
  try {
    const ts = await readFile(join(root, 'src/game/gameHtml.ts'), 'utf8');
    const html = JSON.parse(ts.match(/GAME_HTML = (.*);\s*$/s)[1]);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
  } catch (e) {
    res.writeHead(500);
    res.end(String(e));
  }
}).listen(port, () => console.log(`Jeu disponible sur http://localhost:${port}`));

