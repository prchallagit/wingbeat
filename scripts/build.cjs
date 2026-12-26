const { copyFileSync, mkdirSync, readdirSync, rmSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const out = join(root, 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'audio'), { recursive: true });

// Vercel serves api/search.js separately.
const audio = readdirSync(join(root, 'audio')).filter(name => name.endsWith('.mp3'));
for (const file of ['index.html', 'research.html', 'Credits.txt', 'cover.png',
                    ...audio.map(name => join('audio', name))]) {
  copyFileSync(join(root, file), join(out, file));
}
