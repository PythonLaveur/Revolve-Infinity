import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';
import { HERO_PASSIVE_ICON_URLS } from '../../../assets/heroes/ability_icons.js';

export const abilityId = 'medhi_vanne';
const RIRE = 'medhi-rire';
const REF = 'medhi-tas-la-ref';
const AURA = 'medhi-good-mood-aura';

function applyRire(target, medhi, data) {
  target.effects = target.effects.filter((effect) => effect.type !== RIRE && effect.type !== REF);
  target.addEffect({
    id: `${RIRE}-${medhi.id}-${target.id}`, type: RIRE, category: 'buff', displayLabel: 'Rire',
    remainingTurns: data.duration, sourceUnit: medhi, sourceActionType: abilityId,
    energyGainMultiplier: data.laughterEnergyGainMultiplier,
    healingBypassFraction: data.laughterHealingBypassFraction,
    iconUrl: EFFECT_ICON_URLS.medhiRire,
    visual: { type: 'icon-above', iconKey: 'medhiRire', color: '#f5dc82' },
  });
}

export function castAbility(game, medhi, data) {
  if (data.id !== abilityId) return;
  const allies = game.board.troops.filter((unit) => unit !== medhi && unit.team === medhi.team && unit.hp > 0 &&
    !unit.stats?.isBuilding && !unit.stats?.isMinion && !unit.stats?.isSummon && Math.hypot(unit.x - medhi.x, unit.y - medhi.y) <= data.radius);
  let consumed = 0;
  for (const ally of allies) {
    const references = ally.effects.filter((effect) => effect.type === REF);
    consumed += references.reduce((sum, effect) => sum + Math.max(1, Number(effect.stacks) || 1), 0);
    ally.effects = ally.effects.filter((effect) => effect.type !== REF);
    applyRire(ally, medhi, data);
  }
  if (consumed > 0) game.applyHealing(medhi, medhi.maxHp * data.referenceHealFraction * consumed, medhi);
  game.showDamageArea({
    x: medhi.x, y: medhi.y, radius: data.radius, team: medhi.team,
    visualKey: 'medhiGoodMoodAura',
    visualPresentation: { opacity: data.castVisualOpacity, initialScale: 0.88 },
  });
  if (allies.length) {
    medhi.effects = medhi.effects.filter((effect) => effect.type !== 'medhi-medhi-healing-bypass');
    medhi.addEffect({
      id: `medhi-medhi-healing-bypass-${medhi.id}`, type: 'medhi-medhi-healing-bypass',
      remainingTurns: data.duration, sourceUnit: medhi, sourceActionType: abilityId,
      healingOutputBypassFraction: data.sourceHealingBypassFraction,
      displayLabel: 'Soins de Medhi', iconUrl: HERO_PASSIVE_ICON_URLS.medhi,
    });
  }
  if (consumed >= data.auraMinimumConsumedEffects) {
    medhi.effects = medhi.effects.filter((effect) => effect.type !== AURA);
    medhi.addEffect({
      id: `${AURA}-${medhi.id}`, type: AURA, category: 'buff', displayLabel: 'Aura de bonne humeur',
      radius: data.auraRadius, remainingTurns: data.auraDuration, sourceUnit: medhi, sourceActionType: abilityId,
      iconUrl: HERO_PASSIVE_ICON_URLS.medhi,
      visual: { type: 'sprite-aura', spriteKey: 'medhiGoodMoodAura', radius: data.auraRadius, opacity: 0.62 },
    });
  }
  return { handled: true };
}

export function onEffectExpired(game, medhi, target, effect) {
  if (effect.type !== RIRE || effect.sourceUnit !== medhi || target.hp <= 0) return;
  target.addEffect({
    id: `${REF}-${medhi.id}-${target.id}`, type: REF, category: 'buff', displayLabel: 'T’as la réf ?',
    remainingTurns: game.abilities[abilityId].referenceDuration, sourceUnit: medhi, sourceActionType: abilityId,
    iconUrl: EFFECT_ICON_URLS.medhiTasLaRef,
    visual: { type: 'icon-above', iconKey: 'medhiTasLaRef', color: '#ff9aa6' },
  });
}

export default { abilityId, castAbility, onEffectExpired };
