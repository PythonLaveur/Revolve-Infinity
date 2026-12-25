import hymne from './zvenko_hymne_patriotique.js';
import tractor from './zvenko_tracteur_du_peuple.js';
import mobilization from './zvenko_ligne_barbelee.js';
import donation from './zvenko_envoi_armes.js';
import launch from './zvenko_lancement_offensive.js';

export const ABILITY_BEHAVIORS = {
  [hymne.abilityId]: hymne,
  [tractor.abilityId]: tractor,
  [mobilization.abilityId]: mobilization,
  [donation.abilityId]: donation,
  [launch.abilityId]: launch,
};
export default ABILITY_BEHAVIORS;
