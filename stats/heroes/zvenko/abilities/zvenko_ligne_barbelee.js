export const ABILITY = {
  id: 'zvenko_ligne_barbelee', name: 'Ligne de barbelée', troop: 'zvenko',
  apCost: 400, acCost: 0, targeting: 'self',
  description: 'Mobilise une escadrille de drones FPV qui peut recevoir des dons d’armes avant de lancer une offensive sur une cible terrestre.',
  mobilization: {
    durationTurns: 8,
    waitAfterProductionTurns: 4,
    dronesPerTurn: 1,
    orbitRadius: 56,
    normalHpAtkRatio: 0.8,
    normalAtkRatio: 0.4,
    movement: 56,
    donationAcCost: 10,
    boostedHpDonorAtkRatio: 1.2,
    boostedAtkDonorAtkRatio: 0.6,
    donorPenaltyFractions: [0.5, 0.4, 0.3, 0.2, 0.1],
    launchRange: 280,
    launchArmorPenBonus: 20,
    launchArmorPenZvenkoFraction: 0.25,
  },
};
export default ABILITY;
