export const ABILITY = {
  id: 'xinyu_tang_hypothese_normalite',
  name: 'Hypothèse de normalité',
  troop: 'xinyu_tang',
  apCost: 200,
  acCost: 8,
  targeting: 'area',
  targetTeam: 'enemy',
  castRange: 280,
  radius: 112,
  delayedStrike: true,
  delayTurns: 2,
  gaussianSigmaRadiusRatio: 2.4,
  duration: 6,
  maxTickDamageScaling: { apt: 2.5 },
  maximumSlowFraction: 0.8,
  strikeAnimationFramesKey: 'xinyuNormalityStrike',
  strikeAnimationDurationSeconds: 0.75,
  strikeAnimationWidth: 224,
  strikeAnimationHeight: 224,
  effectIconKey: 'xinyuNormality',
  description:
    'Après 2 tours, une frappe unique touche la zone. Les dégâts maximums et le ralentissement maximum sont appliqués au centre, puis décroissent continûment avec la distance.',
};

export default ABILITY;
