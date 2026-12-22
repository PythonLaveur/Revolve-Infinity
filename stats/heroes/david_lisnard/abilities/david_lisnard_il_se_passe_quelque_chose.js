// Balance source of truth for Il se passe quelque chose.
export const ABILITY = {
  id: 'david_lisnard_il_se_passe_quelque_chose',
  name: 'Il se passe quelque chose',
  troop: 'david_lisnard',
  apCost: 350,
  acCost: 0,
  targeting: 'self',
  healthCostMaxHpRatio: 0.1,
  preparationDuration: 4,
  totalDuration: 12,
  incomingDamageReductionPerForce: 0.2,
  energyGainMultiplier: 1.5,
  transformedSizeMultiplier: 1.5,
  transformedDuration: 8,
  transformedHealthPerEnergyGained: 0.5,
  transformedForcePerEnergyGained: 0.2,
  empoweredEnergyThreshold: 50,
  empoweredDamageReductionPerEnergySpent: 0.05,
  empoweredHealthPerEnergySpent: 0.3,
  empoweredForcePerEnergySpent: 0.1,
  description:
    'Sacrifie 10% de sa vie maximale pour réduire chaque instance de dégâts reçue d’une quantité fixe liée à sa Force et gagner 50% d’énergie supplémentaire pendant 12 tours. Après 4 tours, se transforme pour les 8 tours restants : sa taille double et il gagne de la vie actuelle, de la vie maximale et de la Force selon l’énergie gagnée pendant la préparation. À partir de 50 énergie, consomme toute son énergie pour augmenter la réduction et les bonus de transformation. La vie au-dessus de son maximum normal est perdue à la fin.',
};
export default ABILITY;
