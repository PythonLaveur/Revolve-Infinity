// Balance source of truth for Danse tornade.
export const ABILITY = {
  id: 'claire_danse_tornade',
  name: 'Danse tornade',
  troop: 'claire',
  apCost: 100,
  acCost: 0,
  targeting: 'area',
  castRange: 154,
  maxOrbitRadius: 154,
  orbitBandWidth: 42,
  orbitRotationDegreesPerTurn: 90,
  orbitAnimationDurationSeconds: 2,
  upkeepApCost: 75,
  damageType: 'physical',
  scaling: { apt: 0.5 },
  knockbackScaling: { apt: 1 },
  selfMoveSpeedMultiplier: 0.7,
  description: 'Choisis un rayon jusqu’à 154 et le sens par le côté où tu vises. Deux tornades tournent de 90° en 2 secondes à chacun de tes tours; leur angle et leur vitesse sont multipliés par le multiplicateur de regain d’AC de Claire. Elles blessent les ennemis rencontrés dans une bande de 42 et les déplacent dans le sens de rotation. Claire est ralentie de 30 % tant que la danse reste active. L’activation crée deux actions gratuites : désactiver la danse ou en changer le rayon. Le changement de rayon est prévisualisé et limité à 42 unités par action. L’entretien coûte 75 AP par tour et arrête la danse si Claire ne peut pas le payer.',
};

export default ABILITY;
