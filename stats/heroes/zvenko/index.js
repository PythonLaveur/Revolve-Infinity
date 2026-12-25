import { HERO_STATS as BASE_STATS } from './stats.js';
import hymne from './abilities/zvenko_hymne_patriotique.js';
import tractor from './abilities/zvenko_tracteur_du_peuple.js';
import mobilization from './abilities/zvenko_ligne_barbelee.js';
import donation from './abilities/zvenko_envoi_armes.js';
import launch from './abilities/zvenko_lancement_offensive.js';
import { PASSIVE_STATS } from './passive.js';

export const HERO_STATS = {
  ...BASE_STATS,
  hymne: hymne,
  tractor: tractor,
  droneMobilization: mobilization.mobilization,
};
export { PASSIVE_STATS };
export const ABILITIES = [hymne, tractor, mobilization, donation, launch];
export default { HERO_STATS, ABILITIES };
