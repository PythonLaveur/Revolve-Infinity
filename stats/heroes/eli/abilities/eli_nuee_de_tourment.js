// Balance source of truth for Nuée de tourment.
export const ABILITY = {
  id: 'eli_nuee_de_tourment',
  name: 'Nuée de tourment',
  troop: 'eli',
  apCost: 100,
  acCost: 4,
  targeting: 'unit',
  targetTeam: 'enemy',
  targetRange: 126,
  duration: 6,
  radius: 35,
  damageType: 'physical',
  scaling: { apt: 0.3 },
  nonHeroDamageMultiplier: 2,
  dollHitDamageMultiplier: 2,
  spreadAfterHits: 3,
  spreadSearchRadius: 35,
  visual: {
    type: 'insect-swarm',
    insectCount: 10,
    orbitSpeedRadiansPerSecond: 1.7,
    insectSize: 5,
    radiusOpacity: 0.3,
    color: '#91d96b',
  },
  description:
    'Envoie une nuée visible d’insectes sur un ennemi pendant 6 tours. Les insectes tournent autour du porteur dans un rayon de 35 unités, marqué par un cercle vert léger. La nuée inflige des dégâts physiques chaque tour à sa cible et aux ennemis proches. Les sbires et les héros touchés par une poupée ce tour subissent le double. Après quatre touches, la nuée se propage à la cible touchée ; si son porteur meurt, elle cherche un nouvel ennemi à proximité.',
};
export default ABILITY;
