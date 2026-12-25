export const ABILITY = {
  id: 'milo_papa', name: 'Dad!', troop: 'milo', apCost: 500, acCost: 0,
  targeting: 'direction', targetTeam: 'enemy', allowEmptyTarget: true, delayedStrike: true, delayTurns: 2,
  preview: { extendToArenaEdge: true, showTargets: false },
  width: 112, planeSpawnOffset: 84, centerBandWidth: 56,
  waterBlockSpacing: 56, waterBlockDurationSeconds: 0.72,
  waterBlockVisualWidth: 84, waterBlockVisualHeight: 56,
  waterBlockFallHeight: 112,
  scaling: { apt: 2 }, slowMultiplier: 0.6, slowDurationTurns: 2,
  puddleDurationTurns: 6, centerDamageAndHealingMultiplier: 1.5,
  description: 'After two turns, the hydroplane flies from Milo to the arena edge along the chosen direction. Its full flight path damages and slows ground enemies, heals allies and leaves puddles.',
};
export default ABILITY;
