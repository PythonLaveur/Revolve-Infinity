import { arcaneConduit } from './academy/upgrades/arcane_conduit.js';
import { spellPiercer } from './academy/upgrades/spell_piercer.js';
import { overchargeCore } from './academy/upgrades/overcharge_core.js';

export const ACADEMY_LEVEL_COSTS = Object.freeze([600, 780, 960, 1200]);
export const ACADEMY_MAX_LEVEL = ACADEMY_LEVEL_COSTS.length + 1;
export const ACADEMY_UPGRADES = Object.freeze([
  arcaneConduit,
  spellPiercer,
  overchargeCore,
]);

const academyUpgradeByIdMap = new Map(ACADEMY_UPGRADES.map((upgrade) => [upgrade.id, upgrade]));

export function academyUpgradeById(id) {
  return academyUpgradeByIdMap.get(id) || null;
}

export function applyAcademyUpgrades(baseStats, upgradeIds = []) {
  if (!baseStats || !upgradeIds.length) return baseStats;

  const upgrades = upgradeIds.map(academyUpgradeById).filter(Boolean);
  if (!upgrades.length) return baseStats;

  const additivePercent = Object.create(null);
  const flat = Object.create(null);
  for (const upgrade of upgrades) {
    for (const [attribute, bonus] of Object.entries(upgrade.deploymentModifiers?.additivePercent || {}))
      additivePercent[attribute] = (additivePercent[attribute] || 0) + bonus;
    for (const [attribute, bonus] of Object.entries(upgrade.deploymentModifiers?.flat || {}))
      flat[attribute] = (flat[attribute] || 0) + bonus;
  }

  const stats = Object.assign(Object.create(Object.getPrototypeOf(baseStats)), baseStats);
  for (const [attribute, bonus] of Object.entries(additivePercent)) {
    if (Number.isFinite(stats[attribute])) stats[attribute] *= 1 + bonus;
  }
  for (const [attribute, bonus] of Object.entries(flat))
    stats[attribute] = (Number(stats[attribute]) || 0) + bonus;

  // Upgrade-specific deployment mechanics can extend the shared stat setup.
  for (const upgrade of upgrades) upgrade.applyToDeployment?.(stats, baseStats);
  stats.academyUpgradeIds = upgrades.map((upgrade) => upgrade.id);
  return stats;
}

export function academyDerivedAttributeModifiers(upgradeIds = [], snapshot, unit) {
  const result = { additive: Object.create(null), multiplicative: Object.create(null) };
  for (const id of upgradeIds) {
    const modifiers = academyUpgradeById(id)?.getDerivedAttributeModifiers?.(snapshot, unit);
    if (!modifiers) continue;
    for (const [attribute, value] of Object.entries(modifiers.additive || {}))
      result.additive[attribute] = (result.additive[attribute] || 0) + value;
    for (const [attribute, value] of Object.entries(modifiers.multiplicative || {}))
      result.multiplicative[attribute] = (result.multiplicative[attribute] || 1) * value;
  }
  return result;
}
