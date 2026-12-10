// Copies the game's own art into public/ so the video looks exactly like the app:
// card faces and backs, the cloth grain, the app icon and the computer players' avatars.
// The game folder is not changed. Run again after the game's art changes:
//   npm run sync-assets
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const game = join(here, '..', '..'); // burkozel/
const pub = join(here, '..', 'public');

function copy(from, to) {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
}

let n = 0;
for (const f of readdirSync(join(game, 'public', 'cards'))) {
  copy(join(game, 'public', 'cards', f), join(pub, 'cards', f));
  n++;
}
copy(join(game, 'public', 'textures', 'noise.png'), join(pub, 'textures', 'noise.png'));
copy(join(game, 'assets', 'icon-only.png'), join(pub, 'icon.png'));
// you (3), Aziz (1), Dilnoza (4): the same faces as in the game
for (const a of ['av-01.svg', 'av-03.svg', 'av-04.svg', 'LICENSE.txt']) {
  copy(join(game, 'public', 'avatars', a), join(pub, 'avatars', a));
  n++;
}
console.log(`copied ${n + 2} files into public/`);
