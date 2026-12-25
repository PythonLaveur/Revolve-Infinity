export const PASSIVE_STATS = {
  psychologicalDamageConversions: [
    { type: 'opprobrium', damageTypes: ['physical', 'magic', 'true'], fraction: 0.5 },
  ],
  healthRegenPerGlobalTurnFraction: 0.03,
  healthRegenPerOpprobriumBurstFraction: 0.05,
  baffeDurationTurns: 4,
  baffeStacksForBurst: 4,
  baffeBurstAtkScaling: 2,
  baffeKnockbackForceMultiplier: 0.3,
  baffeImpactDurationSeconds: 0.45,
};

export default PASSIVE_STATS;
