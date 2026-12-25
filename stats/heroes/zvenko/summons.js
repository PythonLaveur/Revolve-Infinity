export const SUMMONS = [
  {
    id: 'zvenko_sunflower', name: 'Tournesol', icon: 'Z', size: 0.4, hp: 1, force: 0, atk: 0, apt: 0,
    armor: 0, magicResist: 0, movement: 0, range: 0, sight: 0, mass: 0.1,
    attackStyle: 'none', attackTypes: ['ground'], movementType: 'ground', isMinion: true,
    isBuilding: true, isSummon: true, directTargetable: false, canBeDisplaced: false,
    initialAC: 0, acPerTurn: 0, criticalChance: 0, criticalDamage: 0, tenacity: 0,
    momentumConversionRate: 0, momentumMaximum: 5, momentumDecayRate: 0.1,
  },
  {
    id: 'zvenko_carcass', name: 'Carcasse', icon: 'Z', size: 0.65, hp: 1, force: 0, atk: 0, apt: 0,
    armor: 0, magicResist: 0, movement: 0, range: 0, sight: 0, mass: 2,
    attackStyle: 'none', attackTypes: ['ground'], movementType: 'ground', isMinion: true,
    isBuilding: true, isSummon: true, isDestructibleObstacle: true, areaDamageable: true,
    initialAC: 0, acPerTurn: 0, criticalChance: 0, criticalDamage: 0, tenacity: 0,
    momentumConversionRate: 0, momentumMaximum: 5, momentumDecayRate: 0.1,
  },
  {
    id: 'zvenko_fpv_drone', name: 'Drone FPV', icon: 'Z', size: 0.5, hp: 60, force: 0, atk: 30, apt: 0,
    armor: 0, magicResist: 0, movement: 56, range: 0, sight: 170, mass: 0.2,
    attackStyle: 'none', attackTypes: ['ground'], movementType: 'air', isMinion: true,
    isDrone: true, isSummon: true, initialAC: 0, acPerTurn: 0,
    criticalChance: 0, criticalDamage: 0, tenacity: 0,
    momentumConversionRate: 0, momentumMaximum: 5, momentumDecayRate: 0.1,
  },
];
