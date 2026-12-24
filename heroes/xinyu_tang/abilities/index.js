import normality from './xinyu_tang_hypothese_normalite.js';
import regression from './xinyu_tang_regression_lineaire.js';
import largeNumbers from './xinyu_tang_loi_grands_nombres.js';

export const ABILITY_BEHAVIORS = {
  [normality.abilityId]: normality,
  [regression.abilityId]: regression,
  [largeNumbers.abilityId]: largeNumbers,
};

export default ABILITY_BEHAVIORS;
