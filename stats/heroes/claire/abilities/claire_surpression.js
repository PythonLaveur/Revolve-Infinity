// Balance source of truth for Surpression.
export const ABILITY = {
  id: 'claire_surpression',
  name: 'Surpression',
  troop: 'claire',
  apCost: 200,
  acCost: 0,
  targeting: 'self',
  duration: 8,
  basicAttackRadiusMultiplier: 1.25,
  basicAttackDamageMultiplier: 1.1,
  visual: {
    type: 'wind-currents',
    color: '#b8f5ff',
    radiusMultiplier: 1.45,
    alpha: 0.3,
    speedRadiansPerSecond: 1.7,
  },
  description: 'Pendant 8 tours, les explosions de Claire gagnent 25 % de rayon et ses attaques de base infligent 10 % de dégâts supplémentaires. Les alliés pris dans ces explosions reçoivent aussi son passif pour la durée restante.',
};

export default ABILITY;
