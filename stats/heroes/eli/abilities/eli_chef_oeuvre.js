// Balance source of truth for Chef d’œuvre suprême.
export const ABILITY = {
  id: 'eli_chef_oeuvre',
  name: 'Chef d’œuvre suprême',
  troop: 'eli',
  apCost: 500,
  acCost: 12,
  targeting: 'area',
  castRange: 70,
  radius: 0,
  description:
    'Invoque un golem mécanique attaché à son poteau. Il reste à 70 unités de son point d’ancrage, vit 30 tours et invoque une poupée toutes les 4 fins de tour. Un seul golem peut être actif à la fois. Les dégâts cumulés reçus par le golem au-delà de la moitié de ses PV max désarment leur auteur pendant 2 tours. Prolonge de 2 tours Affinité mécanique.',
};
export default ABILITY;
