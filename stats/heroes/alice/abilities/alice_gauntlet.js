export const ABILITY = {
  id: 'alice_gauntlet', name: 'Gantelet', troop: 'alice', apCost: 250, acCost: 6,
  targeting: 'self', duration: 2, damageReduction: 0.35, rangedDamageReduction: 0.7,
  rangedReductionDistance: 112, hatedTargetDamageReduction: 0.7,
  arcRange: 112, hatedTargetArcRange: 168, arcAngle: 10, arcDamageScaling: { apt: 1.5 },
  shieldDamageMultiplier: 3, silenceDuration: 2, damageType: 'magic',
  description: 'Réduit les dégâts reçus de 35 % pendant 2 tours, ou de 70 % contre les attaques à distance provenant de plus de 112 unités et contre l’ennemi haï. À la fin, frappe les héros ennemis dans un arc de 10° devant Alice : portée 112, ou 168 contre l’ennemi haï. Inflige 150 % de son APT en dégâts magiques, triplés contre les boucliers, et réduit les héros touchés au silence pendant 2 tours.',
};
export default ABILITY;
