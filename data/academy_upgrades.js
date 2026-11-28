// Initial Academy catalogue. Effects are copied onto newly deployed hero stats.
export const ACADEMY_LEVEL_COSTS = Object.freeze([100, 130, 160, 200]);
export const ACADEMY_MAX_LEVEL = ACADEMY_LEVEL_COSTS.length + 1;

export const ACADEMY_UPGRADES = Object.freeze([
  {
    id: 'arcane-conduit',
    name: 'Arcane Conduit',
    icon: '✧',
    description: '+10% APT and +5% movement. Passive: gain armor equal to 100% of effective APT.',
    modifiers: { aptPercent: 0.10, movementPercent: 0.05, armorFromAptRatio: 1 },
  },
  {
    id: 'spell-piercer',
    name: 'Spell Piercer',
    icon: '➶',
    description: '+10% APT and +30 percentage points of magic penetration.',
    modifiers: { aptPercent: 0.10, magicPenPercent: 30 },
  },
  {
    id: 'overcharge-core',
    name: 'Overcharge Core',
    icon: '⟡',
    description: '+10% APT. Passive: +15% APT multiplicatively, calculated after additive upgrades and temporary stat effects.',
    modifiers: { aptPercent: 0.10, passiveAptMultiplier: 1.15 },
  },
]);

export function academyUpgradeById(id) {
  return ACADEMY_UPGRADES.find((upgrade) => upgrade.id === id) || null;
}
