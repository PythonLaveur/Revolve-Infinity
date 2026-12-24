export const HERO_STATS = {
  id: 'minato', name: 'Minato', icon: 'M', description: 'Un coureur de mêlée qui transforme les vagues en mobilité et en protection.',
  placeholder: false, isPlayableHero: true, size: 1.3, movementType: 'ground',
  hp: 175, force: 35, atk: 17, apt: 12, armor: 55, magicResist: 20,
  movement: 84, range: 28, sight: 168, aggro: 1, mass: 1.3,
  attackTypes: ['ground'], attackStyle: 'melee', attackCost: 15, initialAC: 15, acPerTurn: 50,
  criticalChance: 0, criticalDamage: 0, tenacity: 0, precision: 1,
  momentumConversionRate: 0, momentumMaximum: 5, momentumDecayRate: 0.1,
  inkCost: 600, preferredTargetTag: 'building', buildingDamageModifier: 1.5,
  basicAttack: { damageType: 'physical', scaling: { force: 0.6 } },
  passive: { riverEdgeDistance: 70, movementMultiplier: 1.5, durationTurns: 4 },
};
export default HERO_STATS;
