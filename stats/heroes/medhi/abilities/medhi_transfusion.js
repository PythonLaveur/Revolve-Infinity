export const ABILITY = {
  id: 'medhi_transfusion',
  name: 'Transfert sanguin',
  troop: 'medhi',
  apCost: 0,
  acCost: 0,
  targeting: 'unit',
  castRange: 56,
  targetRange: 56,
  temporaryActionOnly: true,
  linkDuration: 8,
  linkHealingFraction: 0.1,
  linkHealingBonusOnImpactHit: 0.3,
  selfDamageMultiplier: 0.5,
  enemyDamageDealtMultiplier: 0.8,
  tetherMaximumDistance: 84,
  description: 'Relie Medhi à une unité proche pendant 8 tours. Une cible alliée récupère 10 % de ses PV maximum par tour, avec +30 % si une cible ennemie a été touchée à l’impact. Medhi réduit ses dégâts reçus de 50 %. Une cible ennemie inflige 20 % de dégâts en moins.',
};
export default ABILITY;
