// Balance source of truth for Éclats en série.
export const ABILITY = {
  id: 'claire_eclats_en_serie',
  name: 'Éclats en série',
  troop: 'claire',
  apCost: 600,
  acCost: 7,
  targeting: 'direction',
  range: 140,
  allowEmptyTarget: true,
  damageType: 'physical',
  scaling: { apt: 1 },
  generationRadii: [70, 56, 42],
  followupsPerTarget: 3,
  sameGenerationDamageRetention: 0.7,
  buildingDamageMultiplier: 0.4,
  projectileSpeedByGeneration: [140, 56, 56],
  explosionVisualKey: 'claireSkill3Explosion',
  explosionVisualOpacity: 0.62,
  explosionInitialScale: 0.12,
  explosionScaleInDurationSeconds: 0.2,
  projectileHitRadius: 5,
  projectileVisualRadii: [13, 9, 6],
  description:
    'Lance un ballon jusqu’à 140 unités à 140 unités d’arène par seconde. Il explose au premier ennemi rencontré ou à la fin de sa trajectoire (rayon 70). Chaque cible touchée, sauf la cible initiale, peut envoyer un ballon moyen (rayon 56) vers jusqu’à trois cibles proches. Chaque ballon moyen envoie de la même façon jusqu’à trois petits ballons (rayon 42). Les explosions sont affichées en cercle au rayon correspondant pendant 0,75 seconde; les projectiles de la génération suivante partent après leur disparition. Tous les dégâts sont appliqués à la fin de la chaîne. Les ballons secondaire et tertiaire vont à 56 unités par seconde. Les explosions d’une même génération infligent chacune 30 % de moins à une cible déjà touchée par cette génération. Les bâtiments subissent 60 % de dégâts en moins.',
};

export default ABILITY;
