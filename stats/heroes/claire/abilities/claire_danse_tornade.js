// Balance source of truth for Danse tornade.
export const ABILITY = {
  id: 'claire_danse_tornade',
  name: 'Danse tornade',
  troop: 'claire',
  apCost: 100,
  acCost: 0,
  targeting: 'area',
  castRange: 154,
  preview: { kind: 'orbit-radius' },
  maxOrbitRadius: 154,
  orbitBandWidth: 42,
  orbitRotationDegreesPerTurn: 90,
  orbitAnimationDurationSeconds: 2,
  upkeepApCost: 50,
  damageType: 'physical',
  scaling: { apt: 0.5 },
  knockbackScaling: { apt: 1 },
  selfMoveSpeedMultiplier: 0.7,
  description: 'Deux clics définissent le vecteur : le premier fixe le rayon initial, le second le sens de rotation. Deux tornades tournent de 90° en 2 secondes à chacun des tours de Claire; leur angle et leur vitesse sont multipliés par son multiplicateur de regain d’AC. Elles blessent les ennemis rencontrés dans une bande de 42 et les déplacent dans le sens de rotation. Claire est ralentie de 30 % tant que la danse reste active. L’activation crée deux actions gratuites : désactiver la danse ou changer son rayon. Chaque changement est limité à 42 unités et ne peut être réutilisé qu’une fois tous les 2 tours. L’entretien coûte 50 AP tous les 2 tours (à chaque fin de tour de Claire); la danse s’arrête si elle ne peut pas payer.',
};

export default ABILITY;
