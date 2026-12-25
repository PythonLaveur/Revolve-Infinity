export const ABILITY = {
  id: 'xinyu_tang_regression_lineaire',
  name: 'Régression linéaire',
  troop: 'xinyu_tang',
  apCost: 400,
  acCost: 0,
  targeting: 'area',
  castRange: 280,
  lineWidth: 14,
  delayTurns: 2,
  duration: 6,
  lineAssetTileLengthUnits: 280,
  effectIconKey: 'xinyuRegressionLine',
  preview: { kind: 'two-point-infinite-line', stroke: '#88baffcc', glow: '#5d75ff', lineWidth: 7 },
  description:
    'Deux clics définissent une droite infinie. Une trace pointillée apparaît pendant 2 tours, puis la droite se matérialise pendant 6 tours. Les ennemis qui la touchent sont verrouillés dessus et ne peuvent se déplacer que le long de la droite.',
};

export default ABILITY;
