export const ABILITY = {
  id: 'claire_tornado_adjust',
  name: 'Changer le rayon des tornades',
  troop: 'claire',
  apCost: 0,
  acCost: 0,
  targeting: 'area',
  maxOrbitRadius: 154,
  maxRadiusChange: 42,
  cooldownTurns: 2,
  temporaryActionOnly: true,
  preview: { kind: 'orbit-radius' },
  description: 'Modifie gratuitement le rayon de Danse tornade de 42 unités au maximum. Réactivation disponible une fois tous les 2 tours.',
};

export default ABILITY;
