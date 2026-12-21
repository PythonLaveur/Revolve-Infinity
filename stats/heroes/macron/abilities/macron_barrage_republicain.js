export const ABILITY = {
  id: 'macron_barrage_republicain',
  name: 'Barrage républicain',
  troop: 'macron',
  apCost: 350,
  acCost: 15,
  targeting: 'unit',
  targetTeam: 'enemy',
  targetRange: 70,
  dashToTarget: true,
  dashIgnoresTerrain: true,
  arenaRadius: 80,
  arenaDurationTurns: 6,
  outsideDamageMultiplier: 0.5,
  outsideTargetPriorityMultiplier: 0.5,
  briefUntargetableSeconds: 0.7,
  description:
    'Saute sur un héros ennemi et le rejoint même à travers le terrain. À l’arrivée, les autres unités mobiles dans l’hexagone sont repoussées jusqu’à son bord, sans pondération par la masse. Macron et sa cible restent dans l’arène pendant 6 tours ; sa diagonale mesure 160 unités.',
};
export default ABILITY;
