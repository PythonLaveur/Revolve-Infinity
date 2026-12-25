export const HERO_STATS = {
  id: 'eli', name: 'Eli', icon: 'E', description: 'An inventor who empowers allied turrets and commands self-replicating mechanical dolls.',
  placeholder: false, momentumConversionRate: 0, momentumMaximum: 5, momentumDecayRate: 0.1,
  criticalChance: 0, criticalDamage: 0, tenacity: 0, precision: 1, aggro: 1,
  preferredTargetTag: 'any', buildingDamageModifier: 1, size: 1, hp: 100, force: 15,
  atk: 10, apt: 22, armor: 40, magicResist: 50, range: 116, sight: 170,
  attackTypes: ['ground', 'air'],
  basicAttack: {
    name: 'Invocation de poupée automate', iconId: 'eli_doll_invocation',
    description: 'Action sans cible. Gagne 9 énergie; à 70 énergie, dépense 70 pour invoquer trois poupées automates autour d’Eli.',
    damageType: 'physical', scaling: {}, targetGroup: 'none', energyGain: 9,
  },
  attackStyle: 'none', attackCost: 9, initialAC: 14, acPerTurn: 15, movement: 35,
  inkCost: 900, mass: 1, color: '#b7a765', usesEnergy: true, resourceLabel: 'Energy', startingEnergy: 60,
};

export default HERO_STATS;
