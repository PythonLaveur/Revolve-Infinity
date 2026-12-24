export const ABILITY = {
  id: 'amelie_selfie_solidaire',
  name: 'Selfie solidaire',
  troop: 'amelie',
  apCost: 100,
  acCost: 4,
  targeting: 'unit',
  targetTeam: 'ally',
  targetRange: 70,
  duration: 6,
  pullForceMultiplier: 0.5,
  selfHealthSacrificeFraction: 0.12,
  participantHealthSacrificeFraction: 0.06,
  shieldPerHealthSacrificed: 2,
  shieldDurationTurns: 4,
  participantApCost: 50,
  participantAcCost: 4,
  regenerationEffectId: 'amelie-shared-regeneration',
  description:
    'Amélie attire un héros allié, sacrifie une partie de ses PV et lui confère un bouclier. Des héros alliés supplémentaires peuvent participer pour renforcer ce bouclier.',
};
export default ABILITY;
