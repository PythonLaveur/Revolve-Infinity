export const ABILITY = {
  id: 'zarov_rouleau_compresseur',
  name: 'Rouleau compresseur',
  troop: 'zarov',
  apCost: 300,
  acCost: 2,
  targeting: 'self',
  roller: { momentumConversionRateBonus: 0.35, durationTurns: 4, crushDamagePerMassRoot: 20,
    slowPercentPerMassRoot: 20, slowDurationTurns: 4, minimumSlowMultiplier: 0.15 },
  description: 'Pendant quatre tours, Zarov gagne du taux de conversion du momentum et ne peut plus recevoir d’ordre de déplacement manuel. Il écrase les ennemis plus petits que lui en mouvement; les dégâts et le ralentissement dépendent de la racine carrée du rapport de masse. Une cible dont les PV actuels sont sous le seuil de dégâts est exécutée.',
};
export default ABILITY;
