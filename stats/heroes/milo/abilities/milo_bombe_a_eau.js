export const ABILITY = {
  id: 'milo_bombe_a_eau', name: 'Water Bomb', troop: 'milo',
  apCost: 250, acCost: 14, targeting: 'area', castRange: 112,
  delayedStrike: true, delayTurns: 2, radius: 84,
  damageType: 'physical', scaling: { atk: 2 }, knockbackScaling: { atk: 0.5 },
  puddleDurationTurns: 6, slideStunTurns: 2,
  description: 'After two turns, bursts for physical damage and knockback to ground enemies in an area, then leaves a puddle.',
};
export default ABILITY;
