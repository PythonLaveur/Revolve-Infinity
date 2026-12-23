export const ABILITY = {
  id: 'macron_crosswalk',
  name: 'Je traverse la rue',
  troop: 'macron',
  apCost: 200,
  acCost: 0,
  targeting: 'direction',
  range: 140,
  preview: { rangeFromCenter: true, showTargets: false },
  dashWaypointSpacing: 14,
  crosswalkWidth: 56,
  crosswalkDurationTurns: 6,
  actionDurationTurns: 2,
  jobPickupRadius: 28,
  description:
    'Macron traverse les unités sans collision dans la direction choisie et laisse un passage piéton semi-transparent pendant 6 tours. Il obtient temporairement Je trouve un boulot : il fonce sans collision sur un héros ennemi, lui inflige des dégâts physiques, gagne 30 % de génération d’AC pendant 6 tours et laisse une mallette cliquable qu’un héros allié peut rejoindre depuis le passage.',
};
export default ABILITY;
