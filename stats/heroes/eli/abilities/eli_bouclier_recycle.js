// Balance source of truth for Bouclier recyclé.
export const ABILITY = {
  id: 'eli_bouclier_recycle',
  name: 'Bouclier recyclé',
  troop: 'eli',
  apCost: 300,
  acCost: 0,
  targeting: 'self',
  duration: 8,
  targetRange: 116,
  armorReductionPerDamage: 0.05,
  shieldPerArmorReduced: 3,
  summonDeathShieldFraction: 0.3,
  description: 'Pendant 8 tours, les dégâts d’Eli et de ses invocations réduisent l’armure de leur cible de 5 %. Chaque réduction faite à moins de 116 unités d’Eli lui donne un bouclier égal à trois fois l’armure retirée. La destruction d’une invocation dans cette zone lui donne aussi un bouclier égal à 30 % des PV max de l’invocation.',
};
export default ABILITY;
