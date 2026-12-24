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
  gaussianSigmaRadiusRatio: 2.4,
  duration: 6,
  maxTickDamageScaling: { apt: 2.5 },
  maximumSlowFraction: 0.8,
  effectIconKey: 'xinyuNormality',
  description:
    'Déploie une gaussienne 2D sur la zone ciblée. Les dégâts maximums et le ralentissement maximum sont appliqués au centre, puis décroissent continûment avec la distance.',
};

export default ABILITY;
