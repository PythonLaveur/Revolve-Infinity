export const ABILITY = {
  id: 'grande_fleur_arc_en_ciel_radieux',
  name: 'Arc-en-ciel Radieux',
  troop: 'grande_fleur',
  basicAttackOnly: true,
  targeting: 'unit',
  damageType: 'magic',
  scaling: { apt: 0.1 },
  acCost: 3,
  energyPerHit: 5,
  slowPerEnergy: 0.009,
  maximumSlow: 0.9,
  slowDurationTurns: 2,
  description: 'Attaque de base magique qui canalise un rayon sur la cible, génère de l’Énergie prismatique et réduit sa vitesse ainsi que son regain d’AC.',
};
export default ABILITY;
