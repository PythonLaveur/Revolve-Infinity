import { HERO_STATS, PASSIVE_STATS } from '../../stats/heroes/susan/index.js';
import { effectWeightOf } from '../../combat/units/effect_weight.js';
import { setSusanForm } from './abilities/susan_new_passion.js';

export { HERO_STATS };
export const heroId = 'susan';

const MARK_LABELS = {
  baseball: 'Baseball mark',
  violin: 'Violin mark',
  samurai: 'Samurai mark',
};

function markId(susan, form) {
  return `susan-mark-${form}-${susan.id}`;
}

function applyPassionMark(game, susan, target, profile) {
  if (!target?.addEffect || target.isNeutralDragonTarget || target.hp <= 0) return;
  const form = susan.susanForm || HERO_STATS.startingForm;
  const id = markId(susan, form);
  const existing = target.effects.find((effect) => effect.id === id && effect.sourceUnit === susan);
  if (existing) existing.remainingTurns = profile.markDuration;
  const mark = target.addEffect({
    id,
    type: 'susan-mark',
    displayLabel: MARK_LABELS[form],
    category: 'debuff',
    isNegative: true,
    stacks: 1,
    maxStacks: profile.markMaximumStacks,
    stacking: 'add',
    remainingTurns: profile.markDuration,
    sourceUnit: susan,
    sourceActionType: 'susan-basic-attack',
  });
  if (!mark || mark.stacks < profile.markMaximumStacks) return;

  target.effects = target.effects.filter((effect) => effect !== mark);
  if (form === 'baseball') {
    target.addEffect({
      id: `susan-baseball-blind-${susan.id}`,
      type: 'blind',
      displayLabel: 'Baseball blind',
      remainingTurns: profile.baseballBlindDuration,
      isNegative: true,
      sourceUnit: susan,
    });
  } else if (form === 'violin') {
    target.addEffect({
      id: `susan-violin-silence-${susan.id}`,
      type: 'silence',
      displayLabel: 'Violin silence',
      remainingTurns: profile.violinSilenceDuration,
      sourceUnit: susan,
    });
  } else {
    target.addEffect({
      id: `susan-samurai-bleed-${susan.id}`,
      type: 'bleed',
      displayLabel: 'Samurai bleed',
      intensity: Math.max(1, Math.round(susan.effectiveAttributes.force * profile.samuraiBleedPerForce)),
      remainingTurns: profile.samuraiBleedDuration,
      sourceUnit: susan,
    });
  }
  game.addEvent(`${susan.stats.name} completed four ${form} marks on ${target.stats?.name || 'a target'}.`, susan.team);
}

export function beforeBasicAttack(game, susan) {
  if (!susan.susanForm) setSusanForm(game, susan, HERO_STATS.startingForm);
}

export function onBasicAttack(game, susan, _target, _damage, profile, hitTargets = []) {
  for (const target of hitTargets) applyPassionMark(game, susan, target, profile);
}

export function onAttacked(game, susan, target, source) {
  if (target !== susan || !source || source.team === susan.team) return;
  susan.susanAttackers ||= new Set();
  const sourceId = source.id || source.stats?.id || source.name;
  if (susan.susanAttackers.has(sourceId)) return;
  susan.susanAttackers.add(sourceId);
  const weight = PASSIVE_STATS.energyGainPerEffectWeight ? effectWeightOf(source) : 1;
  game.gainEnergy(susan, PASSIVE_STATS.energyPerDistinctEnemy * weight, source);
}

export default function createPassiveBehavior() {
  return { beforeBasicAttack, onBasicAttack, onAttacked };
}
