export const ABILITY = {
  id: 'xinyu_tang_loi_grands_nombres',
  name: 'Loi des grands nombres',
  troop: 'xinyu_tang',
  apCost: 500,
  acCost: 10,
  targeting: 'self',
  targetTeam: 'enemy',
  projectileCount: 20,
  projectileMovementPerTurn: 140,
  projectileLifetimeTurns: 12,
  projectileSpawnRadius: 10,
  projectileHitRadius: 9,
  projectileVisualLength: 56,
  projectileVisualWidth: 24,
  projectileDamageScaling: { apt: 0.4 },
  brownianStepStandardDeviation: 85,
  targetSeekingChance: 0.12,
  targetSeekingStrength: 0.55,
  slowTargetSeekingBonus: 0.12,
  projectileSpriteKey: 'xinyuLlnProjectile',
  description:
    'Émet 20 projectiles dans toutes les directions. À chaque tour, ils suivent un déplacement brownien avec une légère tendance à converger vers les ennemis. Chaque projectile disparaît après 12 tours ou au premier impact.',
};

export default ABILITY;
