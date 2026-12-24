export const ABILITY = {
  id: 'minato_promesse_des_flots', name: 'Promesse des flots', troop: 'minato', apCost: 200, acCost: 0,
  targeting: 'direction', letterRange: 280, letterSpeed: 280, shieldAptRatio: 2, allyShieldTurns: 4,
  recastWindowTurns: 4, duckMass: 0.1, duckSize: 0.3, duckMinSpeed: 42, duckMaxSpeed: 140,
  duckAimDistanceForMaxSpeed: 280, duckSpeedDecayMultiplier: 0.88, duckPursuitMovementFraction: 0.5,
  retrievalRange: 70, splashRadius: 84, splashDamageScaling: { force: 1.5 }, splashKnockbackDistance: 56,
  selfShieldTurns: 4, forceBonusFraction: 0.2, forceBonusTurns: 6,
  iconKey: 'minato_promesse_des_flots', recastIconKey: 'minato_promesse_des_flots_reactivation',
  letterSpriteKey: 'minatoLetter', description: 'Envoie une lettre à un héros allié, puis lance son canard pour le récupérer et bondir jusqu’à lui.',
};
export default ABILITY;
