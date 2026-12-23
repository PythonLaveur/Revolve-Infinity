// Balance source of truth for Court-circuit administratif.
export const ABILITY = {
  id: 'david_lisnard_court_circuit_administratif',
  name: 'Court-circuit administratif',
  troop: 'david_lisnard',
  apCost: 200,
  acCost: 5,
  targeting: 'direction',
  precision: 1,
  targetTeam: 'enemy',
  range: 112,
  dashDistance: 112,
  collisionRadius: 16,
  scaling: { atk: 0.8 },
  damageType: 'physical',
  energyPerTarget: 5,
  perTargetEffectWeight: true,
  empoweredEnergyThreshold: 50,
  empoweredRecast: true,
  recastRangePerEnergy: 0.5,
  recastDamageMultiplierPerEnergy: 0.01,
  description:
    'Fonce dans la direction visée, traverse les unités, blesse les ennemis croisés et gagne de l’énergie pour chaque cible touchée. À partir de 50 énergie, consomme toute son énergie et peut relancer la compétence; la portée et les dégâts de cette seconde charge augmentent avec l’énergie consommée.',
};
export default ABILITY;
