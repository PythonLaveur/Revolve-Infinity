export const ABILITY = {
  id: 'minato_ride_my_wave', name: 'Ride my wave', troop: 'minato', apCost: 400, recastApCost: 0, acCost: 0,
  targeting: 'area', riverCastRange: 140, waveLength: 126, waveWidth: 98, durationTurns: 8,
  advanceDistancePerTurn: 84, damageScaling: { apt: 1 }, buildingDamageMultiplier: 1.5,
  pushbackDistance: 56, alliedMovementMultiplier: 1.15, hooveringTurns: 2,
  iconKey: 'minato_ride_my_wave', waveSpriteKey: 'minatoTsunami',
  description: 'Invoque une vague mobile dans la rivière. Elle transporte les unités, emporte les alliés et repousse les ennemis.',
};
export default ABILITY;
