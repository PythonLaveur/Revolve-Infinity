// Balance source of truth for Éveil génique.
export const ABILITY = {
  id: 'susan_gene_awaken',
  name: 'Éveil génique',
  troop: 'susan',
  apCost: 500,
  acCost: 0,
  targeting: 'self',
  duration: 10,
  sizeMultiplier: 2,
  forceMultiplier: 1.3,
  energyDefenseMultiplier: 2,
  origamiRange: 140,
  origamiCount: 3,
  origamiOrbitPeriodSeconds: 2.4,
  origamiOrbitVerticalRatio: 0.77,
  origamiProjectileDuration: 0.32,
  origamiStaggerSeconds: 0.06,
  origamiScaling: { apt: 0.75 },
  slowMultiplier: 0.75,
  slowDuration: 4,
  structureDamageMultiplier: 0.5,
  description:
    'Susan devient géante pendant 10 tours, gagne 30 % de Force et double le bonus de résistances de son énergie. Chaque tour, trois origamis flottants frappent l’ennemi visible le plus proche à 140 unités : dégâts magiques égaux à 75 % de l’APT au total et ralentissement de 25 % pendant quatre tours.',
};
export default ABILITY;
