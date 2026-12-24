export const ABILITY = {
  id: 'milo_water_pistol',
  name: 'Water Pistol',
  troop: 'milo',
  basicAttackOnly: true,
  apCost: 0,
  acCost: 16,
  targeting: 'unit',
  damageType: 'physical',
  scaling: { atk: 1.2 },
  projectileSpeed: 140,
  projectileColor: '#62e8ff',
  ricochetRange: 70,
  maxRicochets: 4,
  allyHealScaling: { atk: 0.75 },
  puddleRangeBonus: 28,
  description: 'Basic attack profile; not a hand card.',
};
export default ABILITY;
