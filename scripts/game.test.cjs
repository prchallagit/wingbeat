const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, statSync } = require('node:fs');
const { Script } = require('node:vm');
const search = require('../api/search.js');

const html = readFileSync('index.html', 'utf8');

test('the game script parses', () => {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length);
  for (const [, source] of scripts) new Script(source, { filename: 'index.html' });
});

test('every built-in recording has a local MP3', () => {
  const library = JSON.parse(html.match(/const library\s*=\s*(\[.*?\]);/s)[1]);
  assert.ok(library.length);
  // Touch (Drums) uses guide.mp3. Echo Bloom is synthesized in the game.
  for (const id of [...library.map(track => track.id), 'guide']) {
    assert.match(id, /^[a-z0-9_-]+$/i);
    const file = `audio/${id}.mp3`;
    assert.ok(statSync(file).size > 1024, file);
  }
});

test('cover, research and credits are present', () => {
  for (const file of ['cover.png', 'research.html', 'Credits.txt']) {
    assert.ok(statSync(file).size > 0, file);
  }
});

test('an empty song search is rejected locally', async () => {
  const res = {
    status(code) { this.code = code; return this; },
    json(data) { this.data = data; }
  };
  await search({ method: 'GET', url: '/api/search?q=' }, res);
  assert.equal(res.code, 400);
  assert.ok(res.data.error);
});
