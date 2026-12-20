// Balance source of truth for Voici le coupable.
export const ABILITY = {
  id: 'david_lisnard_voici_le_coupable',
  name: 'Voici le coupable',
  troop: 'david_lisnard',
  apCost: 250,
  acCost: 0,
  targeting: 'unit',
  targetTeam: 'enemy',
  castRange: 170,
  targetRange: 170,
  targetArenaStructures: true,
  damageType: 'magic',
  silence: true,
  silenceDuration: 4,
  markDuration: 4,
  explosionDamageType: 'magic',
  storedDamageRatio: 0.5,
  empoweredEnergyThreshold: 50,
  empoweredCleanseThresholdBase: 0.25,
  empoweredCleanseThresholdPerEnergy: 0.0025,
  description: 'Réduit un ennemi au silence pendant 4 tours et le marque. À l’expiration de la marque, inflige des dégâts magiques égaux à 50% des dégâts que David a infligés à cette cible pendant la marque. À partir de 50 énergie, consomme toute son énergie; tant que la marque est active, les alliés sont libérés des contrôles encore actifs appliqués par la cible lorsqu’elle passe sous un seuil de vie qui augmente avec l’énergie dépensée.',
};
export default ABILITY;
