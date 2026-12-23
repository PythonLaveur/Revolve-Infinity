export const ABILITY = {
  id: 'trump_tariff_line',
  name: 'The Great Tariff',
  troop: 'trump',
  apCost: 250,
  acCost: 0,
  targeting: 'area',
  castRange: 150,
  durationTurns: 8,
  energyStolenPerHit: 3,
  enemyInkTaxPerHit: 20,
  crossBorderRangeBonus: 70,
  preview: { kind: 'two-point-line', lineWidth: 5, stroke: '#f5cc61dd', rangeColor: '#ffd447' },
  borderVisual: {
    type: 'tariff-gate',
    glow: '#ffc34f',
    startColor: '#65e9ff',
    endColor: '#ff655b',
    stroke: '#fff2bd',
    lineWidth: 5,
    gateWidth: 18,
    stripeSpacing: 22,
    glowBlur: 18,
  },
  description:
    'Place une ligne tarifaire en deux clics; chaque point doit être à moins de 150 unités de Trump. Elle dure 8 tours. Les attaques de base alliées qui la franchissent volent 3 Énergie à la cible et la donnent à l’attaquant s’il peut en gagner; les aigles donnent leur gain à Trump. Les attaques ennemies qui la franchissent coûtent 20 Ink à leur équipe. Les attaques de Trump vers l’autre côté gagnent 70 de portée et deviennent à distance.',
};
export default ABILITY;
