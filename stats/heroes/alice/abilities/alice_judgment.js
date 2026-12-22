export const ABILITY = {
  id: 'alice_judgment', name: 'Jugement de l’Aube', troop: 'alice', apCost: 350, acCost: 9,
  targeting: 'area', precision: 1, castRange: 140, radius: 84, duration: 8,
  zoneArmorReductionScaling: { apt: 1 }, zoneArmorPenetrationFraction: 0.5,
  zoneMagicPenetrationFraction: 0.3, strikeRadius: 14, strikeDamageScaling: { apt: 0.7 },
  lightningVisualKey: 'aliceSkill3Lightning', lightningVisualWidth: 84, lightningVisualHeight: 126,
  sightRangeMultiplier: 0.5, sightReductionDuration: 2,
  hatedTargetMoveSpeedMultiplier: 0.8, exitKnockbackForce: 4, damageType: 'magic',
  description: 'Invoque les chevaliers de l’Aube dans une zone de rayon 84 à portée 140 pendant 8 tours. Les ennemis présents perdent de l’armure et de la résistance magique. À chacun des tours d’Alice, un éclair visuel frappe la petite zone de 14 centrée sur l’ennemi le plus proche du centre, selon la priorité de cible; il inflige 70 % de son APT en dégâts magiques et réduit la vue de 50 % pendant 2 tours. L’ennemi haï est ralenti de 20 %. Un ennemi est repoussé par la première sortie de zone avant Alice; l’ennemi haï est repoussé à chaque sortie.',
};
export default ABILITY;
