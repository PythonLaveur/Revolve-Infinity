import data from '../../../stats/heroes/zvenko/abilities/zvenko_tracteur_du_peuple.js';
import { HERO_STATS } from '../../../stats/heroes/zvenko/index.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { movementTypeOf } from '../../../combat/units/movement_mode.js';

export const abilityId = data.id;

function isPlayerHero(game, team, unit) {
  if (!unit || unit.team !== team || unit.hp <= 0 || unit.stats?.isMinion || unit.stats?.isSummon || unit.stats?.isNeutralMonster) return false;
  const player = game.players[team];
  return [...(player?.heroDeck.cards || []), ...(player?.heroHand.cards || [])].some((card) => card.troopId === unit.stats.id);
}

function deliverArmor(game, owner, recipient, reserve) {
  if (!recipient || recipient.hp <= 0 || !(reserve > 0)) return;
  const player = game.players[owner.team];
  const currentPermanent = player.zvenkoPermanentArmor?.[recipient.stats.id] || 0;
  const permanent = Math.min(reserve * HERO_STATS.tractor.permanentArmorFraction,
    Math.max(0, HERO_STATS.tractor.permanentArmorCap - currentPermanent));
  const temporary = reserve * HERO_STATS.tractor.temporaryArmorFraction +
    Math.max(0, reserve * HERO_STATS.tractor.permanentArmorFraction - permanent);
  if (permanent > 0) {
    player.zvenkoPermanentArmor ||= Object.create(null);
    player.zvenkoPermanentArmorIcons ||= Object.create(null);
    player.zvenkoPermanentArmor[recipient.stats.id] = currentPermanent + permanent;
    player.zvenkoPermanentArmorIcons[recipient.stats.id] = EFFECT_ICON_URLS.zvenkoArmorPermanent;
    recipient.addEffect({
      id: `zvenko-permanent-armor-${recipient.stats.id}`, type: 'defense', category: 'buff',
      displayLabel: 'Armure permanente', armor: currentPermanent + permanent, activeUntilRemoved: true,
      iconUrl: EFFECT_ICON_URLS.zvenkoArmorPermanent, sourceUnit: owner,
    });
  }
  if (temporary > 0) recipient.addEffect({
    id: `zvenko-temporary-armor-${owner.id}-${game.turns.turnNumber}-${recipient.id}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'defense', category: 'buff', displayLabel: 'Blindage temporaire', armor: temporary,
    remainingTurns: HERO_STATS.tractor.temporaryArmorTurns,
    iconUrl: EFFECT_ICON_URLS.zvenkoArmorTemporary, sourceUnit: owner,
  });
  game.addEvent(`${recipient.stats.name} received armor from a tractor delivery.`, owner.team);
}

function createTractor(game, owner, carcass) {
  const start = { x: carcass.x, y: carcass.y };
  const end = { x: owner.x, y: owner.y };
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const duration = Math.max(0.2, length / HERO_STATS.tractor.visualSpeedPerSecond);
  game.board.areaEffects.push({
    id: `zvenko-tractor-${owner.id}-${carcass.id}-${game.turns.turnNumber}`,
    abilityId, caster: owner, kind: 'zvenko-tractor', start, end,
    reserve: carcass.armorReserve, elapsed: 0, duration, remainingSeconds: duration,
    lastPoint: start, visualZoneId: `zvenko-tractor-sprite-${carcass.id}`,
  });
}

export function validateAbility(game, zvenko, ability) {
  if (ability.id !== abilityId) return null;
  const carcasses = game.board.troops.filter((unit) => unit.isZvenkoCarcass && unit.team === zvenko.team && unit.hp > 0 &&
    Math.hypot(unit.x - zvenko.x, unit.y - zvenko.y) <= zvenko.attackRange + zvenko.collisionRadius + unit.collisionRadius);
  return carcasses.length ? { valid: true } : { valid: false, message: 'Aucune carcasse n’est à portée.' };
}

export function castAbility(game, zvenko, ability) {
  if (ability.id !== abilityId) return null;
  const carcasses = game.board.troops.filter((unit) => unit.isZvenkoCarcass && unit.team === zvenko.team && unit.hp > 0 &&
    Math.hypot(unit.x - zvenko.x, unit.y - zvenko.y) <= zvenko.attackRange + zvenko.collisionRadius + unit.collisionRadius);
  for (const carcass of carcasses) {
    const reserve = Math.max(0, Number(carcass.armorReserve) || 0);
    const raw = Math.min(zvenko.effectiveScalingStats.atk * HERO_STATS.tractor.maximumAtkRatio,
      zvenko.effectiveScalingStats.atk * HERO_STATS.tractor.atkRatio + carcass.originalVictimMaxHp * HERO_STATS.tractor.victimHealthFraction);
    const victims = game.board.troops.filter((unit) => unit.team !== zvenko.team && unit.hp > 0 &&
      !unit.burrowed && movementTypeOf(unit) === 'ground' &&
      Math.hypot(unit.x - carcass.x, unit.y - carcass.y) <= HERO_STATS.tractor.radius + collisionRadiusOf(unit));
    game.showDamageArea({ x: carcass.x, y: carcass.y, radius: HERO_STATS.tractor.radius, team: zvenko.team });
    for (const victim of victims) game.damageWithAbility({
      id: abilityId, troop: 'zvenko', targeting: 'area', damageType: 'physical', damage: raw,
      structureDamageMultiplier: 0.5,
    }, zvenko, victim);
    createTractor(game, zvenko, carcass);
    carcass.hp = 0;
  }
  game.addEvent(`${carcasses.length} carcass${carcasses.length === 1 ? '' : 'es'} converted into armor deliveries.`, zvenko.team);
  return { handled: true };
}

export function onAreaEffectFrame(game, _zvenko, effect, dt) {
  if (effect.kind !== 'zvenko-tractor') return;
  effect.elapsed += dt;
  const progress = Math.min(1, effect.elapsed / effect.duration);
  const point = {
    x: effect.start.x + (effect.end.x - effect.start.x) * progress,
    y: effect.start.y + (effect.end.y - effect.start.y) * progress,
  };
  const previous = effect.lastPoint || effect.start;
  const dx = point.x - previous.x;
  const dy = point.y - previous.y;
  const len2 = dx * dx + dy * dy;
  const recipients = game.board.troops.filter((unit) => unit !== effect.caster && isPlayerHero(game, effect.caster.team, unit) &&
    (unit.id !== effect.deliveredToId));
  const crossed = recipients.map((unit) => {
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((unit.x - previous.x) * dx + (unit.y - previous.y) * dy) / len2)) : 0;
    const nearest = { x: previous.x + dx * t, y: previous.y + dy * t };
    return { unit, distance: Math.hypot(unit.x - nearest.x, unit.y - nearest.y), t };
  }).filter(({ distance }) => distance <= HERO_STATS.tractor.pickupRadius)
    .sort((a, b) => a.distance - b.distance || String(a.unit.id).localeCompare(String(b.unit.id)));
  if (crossed.length) {
    effect.deliveredToId = crossed[0].unit.id;
    deliverArmor(game, effect.caster, crossed[0].unit, effect.reserve);
    effect.elapsed = effect.duration;
  }
  effect.lastPoint = point;
  let sprite = game.board.visualZones.find((zone) => zone.id === effect.visualZoneId);
  if (!sprite) {
    sprite = { id: effect.visualZoneId, radius: 1, visual: { type: 'sprite', spriteKey: 'zvenkoTractor', width: 42, height: 28 } };
    game.board.visualZones.push(sprite);
  }
  sprite.x = point.x; sprite.y = point.y;
}

export function onAreaEffectVisualComplete(game, _zvenko, effect) {
  if (effect.kind !== 'zvenko-tractor') return;
  game.board.visualZones = game.board.visualZones.filter((zone) => zone.id !== effect.visualZoneId);
  if (effect.deliveredToId) return;
  if (effect.caster.hp > 0) deliverArmor(game, effect.caster, effect.caster, effect.reserve);
}

export default { abilityId, validateAbility, castAbility, onAreaEffectFrame, onAreaEffectVisualComplete };
