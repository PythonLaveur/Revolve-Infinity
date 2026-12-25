import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const heroesRoot = fileURLToPath(new URL('../stats/heroes/', import.meta.url));
const folders = readdirSync(heroesRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory());
const abilityOrPassiveKeys = new Set([
  'passive', 'abilities', 'hymne', 'tractor', 'droneMobilization', 'roller', 'banner', 'bears', 'swarm',
  'droneStats', 'foundryBuildings', 'cloneSize', 'energyPenPerPoint', 'resourceThreshold',
  'origamiOrbitPeriodSeconds', 'origamiOrbitDistance', 'origamiVisualSize', 'origamiOrbitVerticalRatio',
  'psychologicalDamageConversions', 'passivePrecisionMultiplier', 'passivePsychologicalCleanseFraction',
  'dollStats', 'golemStats',
]);

test('hero base sheets do not contain passive or ability-only tuning', async () => {
  const statModules = await Promise.all(folders.map(async ({ name }) => {
    const url = pathToFileURL(path.join(heroesRoot, name, 'stats.js')).href;
    try { return { name, module: await import(url) }; }
    catch (error) {
      if (error?.code === 'ERR_MODULE_NOT_FOUND') return null;
      throw error;
    }
  }));

  for (const entry of statModules.filter(Boolean)) {
    const stats = entry.module.HERO_STATS;
    if (!stats) continue;
    const misplacedKeys = Object.keys(stats).filter((key) => abilityOrPassiveKeys.has(key));
    assert.deepEqual(misplacedKeys, [], `${entry.name}/stats.js should contain only hero baseline, summon, and presentation data`);
  }
});

test('separate passive stat sheets are exported by their hero index', async () => {
  for (const { name } of folders) {
    const passivePath = path.join(heroesRoot, name, 'passive.js');
    let passiveFileExists = false;
    try { readdirSync(path.dirname(passivePath)); passiveFileExists = (await import(pathToFileURL(passivePath).href)).PASSIVE_STATS !== undefined; }
    catch (error) {
      if (error?.code !== 'ERR_MODULE_NOT_FOUND' && error?.code !== 'ENOENT') throw error;
    }
    if (!passiveFileExists) continue;
    const index = await import(pathToFileURL(path.join(heroesRoot, name, 'index.js')).href);
    assert.ok(index.PASSIVE_STATS, `${name}/index.js should export PASSIVE_STATS`);
  }
});
