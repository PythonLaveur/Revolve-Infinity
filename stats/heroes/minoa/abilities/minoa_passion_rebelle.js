export const ABILITY = {
  id: 'minoa_passion_rebelle',
  name: 'Passion rebelle',
  troop: 'minoa',
  apCost: 400,
  acCost: 0,
  targeting: 'unit',
  targetTeam: 'any',
  targetSelf: true,
  targetRange: Infinity,
  duration: 4,
  shieldScaling: { apt: 4 },
  shieldDamageTypes: ['magic', 'psychological'],
  hostileReductionToAcGenerationFraction: 0.5,
  explosionRadius: 56,
  explosionScaling: { apt: 2 },
  allyEffectIconKey: 'minoaPassionRebelAc',
  description: 'Protège Minoa ou un héros allié lié par Attraction toxique. Le bouclier absorbe les dégâts magiques et psychologiques, convertit les réductions de stats hostiles en regain d’AC, puis explose à sa fin.',
};

export default ABILITY;
