import { HERO_STATS } from './stats.js';
import normality from './abilities/xinyu_tang_hypothese_normalite.js';
import regression from './abilities/xinyu_tang_regression_lineaire.js';
import largeNumbers from './abilities/xinyu_tang_loi_grands_nombres.js';
import { PASSIVE_STATS } from './passive.js';

export { HERO_STATS, PASSIVE_STATS };
export const ABILITIES = [normality, regression, largeNumbers];
export default { HERO_STATS, ABILITIES };
