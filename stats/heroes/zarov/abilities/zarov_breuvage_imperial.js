export const ABILITY = {
  id: 'zarov_breuvage_imperial',
  name: 'Breuvage impérial',
  troop: 'zarov',
  apCost: 200,
  acCost: 3,
  targeting: 'self',
  durationTurns: 8,
  movementSlowPerOwnerTurn: 0.1,
  minimumMovementMultiplier: 0.2,
  healMissingHealthFraction: 0.05,
  energyPerOwnerTurn: 2,
  spitRange: 70,
  spitArcDegrees: 30,
  burnCurrentHealthFraction: 0.04,
  description:
    'Zarov boit pendant huit tours : il se ralentit de 10 % par tour, soigne 5 % de ses PV manquants et gagne 2 énergie à chacun de ses tours. La réactivation arrête la boisson et projette une gerbe en cône; les ennemis touchés brûlent à hauteur de 4 % de leurs PV actuels par tour pendant la durée restante.',
};
export default ABILITY;
