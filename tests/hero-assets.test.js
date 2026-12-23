import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

globalThis.Image = class ImageStub { src = ''; };

const registries = await Promise.all([
  import('../assets/heroes/icons.js'),
  import('../assets/heroes/ability_icons.js'),
  import('../assets/heroes/effect_icons.js'),
  import('../assets/heroes/effect_sprites.js'),
  import('../assets/heroes/weapons.js'),
]);

function collectImageUrls(value) {
  if (typeof value === 'string' && value.startsWith('file:')) return [value];
  if (!value || typeof value !== 'object') return [];
  if (typeof value.src === 'string' && value.src.startsWith('file:')) return [value.src];
  return Object.values(value).flatMap(collectImageUrls);
}

test('all registered hero art resolves inside its hero folder or shared folder', () => {
  const urls = registries.flatMap(collectImageUrls);

  assert.ok(urls.length > 0);
  for (const url of urls) {
    const path = fileURLToPath(url);
    assert.ok(existsSync(path), `Missing registered art: ${path}`);
    assert.equal(statSync(path).isFile(), true, `Registered art is not a file: ${path}`);
    assert.match(path.replaceAll('\\', '/'), /\/assets\/heroes\/(?:[a-z0-9_]+|shared)\//i);
  }
});

test('hero artwork is grouped by owner rather than by asset type', () => {
  const root = new URL('../assets/heroes/', import.meta.url);
  const legacyTypeFolders = new Set(['ability-icons', 'effect-icons', 'effects', 'icons', 'props', 'splash', 'summons']);
  const entries = readdirSync(fileURLToPath(root), { withFileTypes: true });
  for (const entry of entries.filter((item) => item.isDirectory())) {
    assert.equal(legacyTypeFolders.has(entry.name), false, `Legacy asset-type folder remains: ${entry.name}`);
  }
});
