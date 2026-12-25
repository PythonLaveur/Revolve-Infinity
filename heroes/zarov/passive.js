import { HERO_STATS, PASSIVE_STATS } from '../../stats/heroes/zarov/index.js';
import { EFFECT_ICON_URLS } from '../../assets/heroes/effect_icons.js';
import { aggroAdjustedDistance } from '../../combat/units/troop.js';
import { edgeDistanceBetween } from '../../combat/units/stats.js';
import { movementTypeOf } from '../../combat/units/movement_mode.js';

export { HERO_STATS };
export const heroId = 'zarov';

function updateImperialMass(zarov) {
  if (!zarov || zarov.stats?.id !== heroId) return;
  const data = PASSIVE_STATS;
  const baseHp = Math.max(1, Number(zarov.stats.hp) || 1);
  const bonusHealthPercent = Math.max(0, ((zarov.maxHp || baseHp) / baseHp - 1) * 100);
  const armor = Math.max(0, Number(zarov.effectiveAttributes?.armor ?? zarov.stats.armor) || 0);
  zarov.mass = data.massBase * (1 + bonusHealthPercent * data.massPerBonusHealthPercent) *
    (1 + armor * data.massPerArmorPoint);
}

function rocketCandidates(game, zarov) {
  const candidates = [...game.board.troops, ...game.board.turrets, ...game.board.towers];
  const dragon = game.neutralDragonTargetFor(zarov.team);
  if (dragon) candidates.push(dragon);
  const data = PASSIVE_STATS;
  return [...new Set(candidates)].filter((target) => {
    if (!target || target === zarov || target.hp <= 0 || target.team === zarov.team ||
      target.burrowed || target.isUntargetable || target.directTargetable === false) return false;
    if (target.isNeutralDragonTarget) return true;
    return ['ground', 'air'].includes(movementTypeOf(target));
  }).filter((target) => {
    const distance = edgeDistanceBetween(zarov, target);
    return distance >= data.rocketMinimumRange && distance <= data.rocketMaximumRange;
  }).sort((a, b) => aggroAdjustedDistance(zarov, a) - aggroAdjustedDistance(zarov, b));
}

function rocketPoint(zarov) {
  const target = zarov.zarovRocketFocus;
  if (target?.hp > 0) {
    zarov.zarovRocketLastPoint = { x: target.x, y: target.y };
    return zarov.zarovRocketLastPoint;
  }
  return zarov.zarovRocketLastPoint || { x: zarov.x, y: zarov.y };
}

function launchRocket(game, zarov, point, damageMultiplier = 1) {
  const data = PASSIVE_STATS;
  const id = `zarov-rocket-${zarov.id}-${game.turns.turnNumber}-${Math.random().toString(36).slice(2, 8)}`;
  const warningZoneIds = [`${id}-warning`, `${id}-sprite`];
  game.board.visualZones.push({
    id: warningZoneIds[0], x: point.x, y: point.y, radius: data.rocketImpactRadius,
    visual: { fill: '#f4252630', stroke: '#ff473e', lineWidth: 3, opacity: 0.9 },
  });
  game.board.visualZones.push({
    id: warningZoneIds[1], x: point.x, y: point.y, radius: 1,
    visual: { type: 'sprite', spriteKey: 'zarovRocket', width: 48, height: 30, opacity: 0.94 },
  });
  game.board.strikes.push({
    id,
    zarovRocket: true,
    abilityId: 'zarov-death-hand',
    caster: zarov,
    team: zarov.team,
    x: point.x,
    y: point.y,
    radius: data.rocketImpactRadius,
    remainingTurns: data.rocketDelayTurns,
    damageMultiplier,
    warningZoneIds,
  });
  game.addEvent(`${zarov.stats.name} locks a rocket strike.`, zarov.team);
}

function removeZarovFlags(game, zarov) {
  const flags = game.board.troops.filter((unit) => unit.zarovBannerOwnerId === zarov.id);
  game.board.troops = game.board.troops.filter((unit) => unit.zarovBannerOwnerId !== zarov.id);
  for (const player of game.players) player.units = player.units.filter((unit) => unit.zarovBannerOwnerId !== zarov.id);
  for (const unit of [...game.board.troops, ...game.board.turrets, ...game.board.towers])
    unit.effects = unit.effects.filter((effect) => !(effect.type === 'zarov-banner-armor' && effect.sourceUnit === zarov));
  for (const flag of flags) flag.hp = 0;
}

export function onDeployed(_game, zarov) {
  if (zarov.stats?.id !== heroId) return;
  zarov.energy = Number(zarov.stats.startingEnergy) || 0;
  zarov.zarovRocketFocus = null;
  zarov.zarovRocketDeathFired = false;
  updateImperialMass(zarov);
}

export function beforeBasicAttack(_game, zarov, _target, profile) {
  if (zarov.stats?.id !== heroId) return;
  const forceDamage = zarov.effectiveScalingStats.force * 0.5;
  const armorDamage = zarov.effectiveAttributes.armor * 0.06;
  profile.damageMultiplier = (profile.damageMultiplier || 1) *
    (forceDamage > 0 ? (forceDamage + armorDamage) / forceDamage : 1);
}

export function onHealthDamage(game, zarov, target, _source, healthDamage) {
  if (zarov.stats?.id !== heroId) return;
  updateImperialMass(zarov);
  if (target !== zarov) return;
  const amount = healthDamage / Math.max(1, zarov.maxHp) * 100 * PASSIVE_STATS.energyPerPercentHealthLost;
  if (amount > 0) game.gainEnergy(zarov, amount, 'zarov-death-hand');
  if (zarov.hp > 0 || zarov.zarovRocketDeathFired) return;
  zarov.zarovRocketDeathFired = true;
  removeZarovFlags(game, zarov);
  launchRocket(game, zarov, rocketPoint(zarov), PASSIVE_STATS.deathRocketDamageMultiplier);
}

export function onTeamTurnStart(game, zarov, team) {
  if (zarov.stats?.id !== heroId || team !== zarov.team || zarov.hp <= 0) return;
  updateImperialMass(zarov);
  zarov.zarovRocketFocus = rocketCandidates(game, zarov)[0] || null;
  if (!zarov.zarovRocketFocus) return;
  zarov.zarovRocketLastPoint = { x: zarov.zarovRocketFocus.x, y: zarov.zarovRocketFocus.y };
  if (zarov.energy < PASSIVE_STATS.rocketEnergyCost) return;
  game.consumeEnergy(zarov, PASSIVE_STATS.rocketEnergyCost, 'zarov-death-hand');
  launchRocket(game, zarov, zarov.zarovRocketLastPoint);
}

export function resolveDelayedStrike(game, zarov, strike) {
  if (!strike.zarovRocket) return false;
  game.board.visualZones = game.board.visualZones.filter((zone) => !strike.warningZoneIds?.includes(zone.id));
  const data = PASSIVE_STATS;
  const targets = [...game.board.troops, ...game.board.turrets, ...game.board.towers];
  const dragon = game.neutralDragonTargetFor(strike.team);
  if (dragon) targets.push(dragon);
  for (const target of [...new Set(targets)]) {
    if (!target || target.hp <= 0 || target.team === strike.team || target.burrowed || target.isUntargetable) continue;
    if (Math.hypot(target.x - strike.x, target.y - strike.y) > strike.radius + (target.collisionRadius || 0)) continue;
    game.damageWithAbility({
      id: 'zarov-death-hand', troop: heroId, targeting: 'area', damageType: 'physical',
      scaling: { atk: data.rocketDamageAtkRatio * strike.damageMultiplier },
    }, zarov, target, { ranged: true });
    if (target.hp <= 0 || target.isNeutralDragonTarget || target.stats?.isBuilding) continue;
    target.addEffect({
      id: `zarov-fear-${strike.id || strike.x}-${target.id}`,
      type: 'fear', category: 'debuff', displayLabel: 'Effroi du Tsar',
      iconUrl: EFFECT_ICON_URLS.zarovFear,
      remainingTurns: data.rocketFearDurationTurns,
      fearOrigin: { x: strike.x, y: strike.y },
      fleeDistance: data.rocketFleeDistance,
      sourceUnit: zarov,
      sourceActionType: 'zarov-death-hand',
    });
  }
  game.board.impacts.push({ kind: 'zarov-rocket', x: strike.x, y: strike.y, radius: strike.radius,
    duration: 0.75, remainingSeconds: 0.75 });
  game.shakeTimer = Math.max(game.shakeTimer || 0, 0.35);
  game.addEvent('Zarov’s rocket detonates.', strike.team);
  return true;
}

export default function createPassiveBehavior() {
  return { onDeployed, beforeBasicAttack, onHealthDamage, onTeamTurnStart, resolveDelayedStrike };
}
