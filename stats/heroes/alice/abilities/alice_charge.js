export const ABILITY = {
  id: 'alice_charge',
  name: 'Charge de l’aurore',
  troop: 'alice',
  apCost: 100,
  acCost: 0,
  targeting: 'self',
  requiresVisibleEnemy: true,
  momentumConversionRateBonus: 0.35,
  momentumDecayRate: 0.0,
  hooveringAfterTurns: 2,
  airborneAfterTurns: 4,
  doubleDamageAfterTurns: 6,
  dragDistanceForceMultiplier: 0.5,
  stunDuration: 2,
  momentumImpactIntensityBonus: 2,
  damageType: 'physical',
  scaling: { force: 1.4 },
  description:
    'Alice convertit 35 % de son déplacement en momentum et devient immunisée aux repoussements. Après 2 de ses tours de charge, elle passe en hoovering; après 4, elle devient aérienne. Elle empale le premier ennemi rencontré et l’étourdit 2 tours. Le coup inflige les dégâts de base plus un bonus qui atteint les dégâts de base après 6 de ses tours. La charge prend fin si aucun ennemi n’est visible ou si Alice subit un contrôle dur; le silence ne l’interrompt pas.',
};
export default ABILITY;
