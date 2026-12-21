// Balance source of truth for Bond.
export const ABILITY = {
  id: 'susan_bond',
  name: 'Bond',
  troop: 'susan',
  apCost: 200,
  acCost: 4,
  targeting: 'area',
  targetTeam: 'any',
  castRange: 168,
  range: 84,
  extendedRange: 168,
  targetingRadius: 56,
  radius: 56,
  leapOverUnits: true,
  scaling: { atk: 1.1 },
  damageType: 'physical',
  stunDuration: 2,
  animationDuration: 0.7,
  structureDamageMultiplier: 0.5,
  description:
    'Choisis une zone à 84 unités de Susan, ou jusqu’à 168 si une unité valide proche se trouve dans la portée d’une tourelle alliée. La zone doit contenir au moins une unité alliée ou ennemie. Susan saute par-dessus les unités et repousse celles qui occupent la zone d’arrivée comme lors d’un déploiement. À l’atterrissage, si un ennemi se trouve dans la zone, Susan frappe et étourdit pendant 2 tours l’ennemi le plus proche du centre.',
};
export default ABILITY;
