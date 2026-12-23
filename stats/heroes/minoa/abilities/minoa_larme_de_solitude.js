export const ABILITY = {
  id: 'minoa_larme_de_solitude',
  name: 'Larme de solitude',
  troop: 'minoa',
  apCost: 200,
  acCost: 7,
  targeting: 'area',
  castRange: 224,
  radius: 70,
  delayedStrike: true,
  delayTurns: 2,
  damageType: 'magic',
  scaling: { apt: 0 },
  totalDamageRatio: 5,
  strikeAnimationDurationSeconds: 3,
  strikeAnimationFallHeightUnits: 112,
  strikeAnimationFramesKey: 'minoaTearStrike',
  strikeAnimationWidth: 140,
  strikeAnimationHeight: 186,
  description: 'Après deux tours, une larme s’écrase dans la zone. Le total de dégâts est réparti entre les groupes d’ennemis touchés; les héros reliés par Attraction toxique comptent comme un seul groupe.',
};

export default ABILITY;
