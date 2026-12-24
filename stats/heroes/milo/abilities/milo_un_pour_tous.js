export const ABILITY = {
  id: 'milo_un_pour_tous', name: 'One for All', troop: 'milo',
  apCost: 300, acCost: 0, targeting: 'self', temporaryActionOnly: true,
  durationAfterMiloDeathTurns: 6, participantRange: 168, maxParticipants: 4, maxEffectsPerParticipant: 2,
  donationHealthThreshold: 0.8, receptionHealthThreshold: 0.2,
  preview: { cardCenterFields: ['miloOwnerId', 'miloCompanionId'], radiusField: 'participantRange' },
  description: 'Preview the shared area around Milo and his companion. Nearby allied heroes and the companion can donate harmful transferable effects one by one. Then choose pooled effects and assign each to an eligible participant; anything left is assigned to Milo, then his companion, then Milo.',
};
export default ABILITY;
