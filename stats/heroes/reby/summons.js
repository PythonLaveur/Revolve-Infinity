export const REBY_DRONE_STATS = {
  id: 'reby_drone', momentumConversionRate: 0, momentumMaximum: 5, momentumDecayRate: 0.1,
  criticalChance: 0, criticalDamage: 0, tenacity: 0, name: 'Kamikaze Drone', icon: 'd', hpFraction: 0.16,
  force: 5, atk: 10, apt: 10, armor: 10, magicResist: 10, range: 68, sight: 122.4,
  attackTypes: ['ground', 'air'], basicAttack: { damageType: 'magic', scaling: { atk: 3.5 } },
  attackStyle: 'melee', attackCost: 0, initialAC: 0, movement: 81.6, movementType: 'air',
  isDrone: true, isMinion: true, minionSize: 'small', size: 0.5, mass: 0.2,
  damageMultiplier: 3.5, splashRadius: 40.8, waveSize: 3,
};

export const FOUNDRY_UNIT_STATS = {
  ranged: { id: 'reby_scout', momentumConversionRate: 0, momentumMaximum: 5, momentumDecayRate: 0.1,
    name: 'Foundry Scout', icon: 's', force: 8, atk: 10, apt: 10, criticalChance: 0, criticalDamage: 0,
    tenacity: 0, armor: 25, magicResist: 25, range: 149.6, sight: 149.6, attackTypes: ['ground', 'air'],
    basicAttack: { damageType: 'physical', scaling: { atk: 0.8 } }, attackStyle: 'ranged', attackCost: 8,
    initialAC: 8, movement: 81.6, isMinion: true, minionSize: 'small', size: 0.5, mass: 0.6 },
  melee: { id: 'reby_guard', momentumConversionRate: 0, momentumMaximum: 5, momentumDecayRate: 0.1,
    name: 'Foundry Guard', icon: 'g', force: 16, atk: 10, apt: 10, criticalChance: 0, criticalDamage: 0,
    tenacity: 0, armor: 35, magicResist: 25, range: 24, sight: 143, attackTypes: ['ground'],
    basicAttack: { damageType: 'physical', scaling: { atk: 0.8 } }, attackStyle: 'melee', attackCost: 8,
    initialAC: 8, movement: 61.2, isMinion: true, minionSize: 'large', size: 0.5, mass: 1.2 },
};

export default { REBY_DRONE_STATS, FOUNDRY_UNIT_STATS };
