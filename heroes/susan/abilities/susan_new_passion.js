import { HERO_STATS } from '../../../stats/heroes/susan/index.js';

export const abilityId = 'susan_new_passion';

export function setSusanForm(game, susan, form) {
  const choices = game.abilities[abilityId].choiceOptions || [];
  const choice = choices.find((item) => item.value === form);
  if (!choice) return false;
  susan.susanForm = form;
  susan.weaponSprite = choice.imageKey;
  return true;
}

function removeSusanMarks(game, susan) {
  for (const troop of game.board.troops)
    troop.effects = troop.effects.filter((effect) => !(effect.type === 'susan-mark' && effect.sourceUnit === susan));
}

export function validateAbility(game, susan, data, target) {
  const nextForm = target?.abilityChoice;
  if (!data.choiceOptions?.some((choice) => choice.value === nextForm))
    return { valid: false, message: 'Choose a passion before casting Nouvelle passion.' };
  if (nextForm === (susan.susanForm || HERO_STATS.startingForm))
    return { valid: false, message: 'Choose a different passion.' };
  return { valid: true };
}

export function castAbility(game, susan, _data, context) {
  const nextForm = context.target?.abilityChoice;
  if (!setSusanForm(game, susan, nextForm)) return { handled: true };
  removeSusanMarks(game, susan);
  game.addEvent(`${susan.stats.name} changes passion to ${susan.susanForm}.`, susan.team);
  return { handled: true };
}

export default { abilityId, validateAbility, castAbility };
