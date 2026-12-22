export const HERO_STATS = {
  id: 'alice', name: 'Alice', icon: 'A',
  description: 'Princesse de l’Aurore, une combattante de mêlée qui charge son momentum pour s’élever au-dessus du terrain.',
  hp: 218, force: 40, atk: 34, apt: 20, armor: 70, magicResist: 10,
  movement: 47.6, range: 44.8, sight: 168, size: 1.25, mass: 1,
  attackStyle: 'melee', attackTypes: ['ground'], canTargetAir: false, movementType: 'ground',
  attackCost: 14, initialAC: 9, acPerTurn: 15, inkCost: 1100,
  momentumConversionRate: 0, momentumMaximum: 47.6, momentumDecayRate: 0.1,
  criticalChance: 0, criticalDamage: 0, tenacity: 0, precision: 1, aggro: 1,
  preferredTargetTag: 'any', buildingDamageModifier: 1,
  flightVisual: { spriteKey: 'aliceWings', widthMultiplier: 5.2, heightMultiplier: 1.9 },
  weaponSprite: 'aliceSpear',
  weaponVisuals: {
    aliceSpear: {
      gripFraction: 1 / 3,
      gripOffsetY: 0.08,
      forwardReachMode: 'attack-range-from-edge',
      animationStyle: 'spear-thrust',
      animationDurationSeconds: 0.8,
      angleOffset: Math.PI / 4,
      impactTargetRadiusFraction: 0.55,
    },
  },
  basicAttack: { damageType: 'physical', scaling: { force: 1.4 }, canCrit: true },
  passive: {
    hatedTargetPriorityMultiplier: 2.5, hatedTargetDamageBonus: 0.15,
    cowardTargetRangeThreshold: 112, cowardTargetDamageBonus: 0.15,
  },
  color: '#b88cff',
};
export default HERO_STATS;
