export const ABILITY = {
  id: 'amelie_taille',
  name: 'Prends-t’en à quelqu’un de ta taille !',
  troop: 'amelie',
  apCost: 300,
  acCost: 5,
  targeting: 'unit',
  targetTeam: 'enemy',
  targetRange: 210,
  baseTargetRange: 70,
  dashToTarget: true,
  damageType: 'physical',
  scaling: { force: 2 },
  flatArmorPenetrationFromTargetFraction: 1,
  baseKnockbackForceMultiplier: 1,
  aggravationRadius: 56,
  aggravationMaxBonus: 2,
  description:
    'Amélie charge un héros ennemi, lui assène un coup et le repousse. La portée, les dégâts et le repoussement augmentent si ses alliés ont récemment agressé l’équipe d’Amélie.',
};
export default ABILITY;
