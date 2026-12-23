export const ABILITY = {
  id: 'medhi_tranquillisant',
  name: 'Tranquillisant',
  troop: 'medhi',
  apCost: 100,
  acCost: 5,
  targeting: 'direction',
  allowEmptyTarget: true,
  range: 70,
  dashCollisionIgnoresUnits: true,
  dashCollisionCorridorWidth: 42,
  forceMultiplier: 0.7,
  duration: 4,
  description: 'Medhi effectue un dash de 70 unités qui traverse les unités, mais s’arrête au premier obstacle fixe touché, comme un bâtiment ou la rivière. Le premier ennemi terrestre rencontré perd 30 % de Force pendant 4 tours.',
};
export default ABILITY;
