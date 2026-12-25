import data from '../../../stats/heroes/zarov/abilities/zarov_annexion_inarretable.js';
import { HERO_STATS } from '../../../stats/heroes/zarov/index.js';
import { Troop } from '../../../combat/units/troop.js';
import { collisionRadiusOf, edgeDistanceBetween } from '../../../combat/units/stats.js';
import { effectWeightOf } from '../../../combat/units/effect_weight.js';
import { EffectSystem } from '../../../combat/effects/system.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = data.id;

function makeBearStats(zarov) {
  const bear = HERO_STATS.bears;
  const source = zarov.effectiveAttributes;
  return {
    id: 'zarov_iron_bear', name: 'Ours de fer', icon: 'B',
    hp: Math.max(1, Math.round(zarov.maxHp * bear.hpFraction)),
    force: Math.max(1, Math.round(source.force * bear.forceFraction)),
    atk: Math.max(1, Math.round(source.atk * bear.atkFraction)),
    apt: Math.max(1, Math.round(source.apt * bear.aptFraction)),
    armor: Math.round(source.armor * bear.armorFraction),
    magicResist: Math.round(source.magicResist * bear.magicResistFraction),
    size: bear.size, mass: bear.mass,
    movement: Math.round(zarov.stats.movement * bear.movementMultiplier),
    range: bear.attackRange, sight: bear.sight,
    attackTypes: ['ground'], movementType: 'ground', attackStyle: 'melee',
    attackCost: bear.attackCost, initialAC: bear.initialAC, acPerTurn: bear.acPerTurn,
    criticalChance: 0, criticalDamage: 0, tenacity: 0, precision: 1, aggro: 1,
    momentumConversionRate: 0, momentumMaximum: 5, momentumDecayRate: 0.1,
    isMinion: true, isSummon: true, minionSize: 'large', summonedByHeroId: 'zarov',
    basicAttack: { damageType: 'physical', scaling: { atk: bear.attackAtkRatio } },
  };
}

function spawnBears(game, zarov, aimAngle) {
  const bearData = HERO_STATS.bears;
  const spread = bearData.spreadDegrees * Math.PI / 180;
  const stats = makeBearStats(zarov);
  const spawned = [];
  for (const sign of [-1, 1]) {
    const angle = aimAngle + sign * spread / 2;
    const requested = {
      x: zarov.x + Math.cos(angle) * bearData.spawnDistance,
      y: zarov.y + Math.sin(angle) * bearData.spawnDistance,
    };
    const position = game.findPlacementPosition(zarov.team, requested.x, requested.y, stats);
    if (!position) continue;
    const bear = new Troop(stats, zarov.team, position.x, position.y);
    bear.summonedBy = zarov;
    bear.visualIconId = 'zarov_iron_bear';
    bear.stunned = false;
    if (game.addTroop(bear)) spawned.push(bear);
  }
  return spawned;
}

function enemyTurretInRange(game, zarov) {
  return game.board.turrets.some((turret) => turret.team !== zarov.team && turret.hp > 0 &&
    edgeDistanceBetween(zarov, turret) <= HERO_STATS.banner.turretRange);
}

function spawnBanner(game, zarov) {
  const data = HERO_STATS.banner;
  const stats = {
    id: 'zarov_banner', name: 'Bannière du Tsar', icon: '⚑',
    hp: Math.max(1, Math.round(zarov.effectiveAttributes.apt * data.hpAptMultiplier)),
    force: 0, atk: 0, apt: 0, armor: 0, magicResist: 0,
    size: 0.5, mass: 0.1, movement: 0, range: 0, sight: 0,
    attackTypes: [], attackStyle: 'none', attackCost: 0, initialAC: 0, acPerTurn: 0,
    isBuilding: true, isSummon: true, directTargetable: false, targetNeutralMonsters: false,
    momentumConversionRate: 0, momentumMaximum: 0, momentumDecayRate: 0,
    visuals: { bodySpriteKey: 'zarovBanner', bodySpriteWidth: 42, bodySpriteHeight: 42 },
  };
  const distance = data.spawnBehindDistance;
  const point = { x: zarov.x - Math.cos(zarov.facing || 0) * distance,
    y: zarov.y - Math.sin(zarov.facing || 0) * distance };
  const position = game.findPlacementPosition(zarov.team, point.x, point.y, stats) || point;
  const banner = new Troop(stats, zarov.team, position.x, position.y);
  banner.directTargetable = false;
  banner.isUntargetable = true;
  banner.zarovBanner = true;
  banner.zarovBannerOwnerId = zarov.id;
  banner.summonedBy = zarov;
  banner.zarovBannerAge = 0;
  banner.stunned = false;
  game.addTroop(banner, { registerWithPlayer: false });
  game.addEvent(`${zarov.stats.name} plants an imperial banner.`, zarov.team);
}

function activateBanner(game, zarov, banner) {
  banner.zarovBannerActivated = true;
  game.addEvent('An imperial banner rallies nearby allies.', zarov.team);
}

function rallyNearbyAllies(game, zarov, banner) {
  const data = HERO_STATS.banner;
  const bonusArmor = zarov.effectiveAttributes.armor * data.armorBonusFraction;
  const allies = [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((unit) => unit.team === zarov.team && unit.hp > 0 &&
      Math.hypot(unit.x - banner.x, unit.y - banner.y) <= data.auraRadius + collisionRadiusOf(unit));
  for (const ally of allies) {
    const id = `zarov-banner-armor-${banner.id}-${ally.id}`;
    if (ally.effects.some((effect) => effect.id === id)) continue;
    ally.addEffect({ id, type: 'defense', category: 'buff', displayLabel: 'Bannière du Tsar',
      iconUrl: EFFECT_ICON_URLS.zarovBanner, armor: bonusArmor, sourceUnit: zarov, sourceActionType: abilityId });
  }
}

function tickBanner(game, zarov, banner) {
  if (banner.hp <= 0) return;
  banner.zarovBannerAge += 1;
  if (!banner.zarovBannerActivated && banner.zarovBannerAge >= HERO_STATS.banner.activateAfterOwnerTurns)
    activateBanner(game, zarov, banner);
  if (banner.zarovBannerActivated) rallyNearbyAllies(game, zarov, banner);
  const enemies = game.board.troops.filter((unit) => unit.team !== zarov.team && unit.hp > 0 &&
    !unit.isUntargetable && Math.hypot(unit.x - banner.x, unit.y - banner.y) <= HERO_STATS.banner.enemyDrainRadius + collisionRadiusOf(unit));
  for (const enemy of enemies) {
    if (banner.hp <= 0) break;
    const drain = HERO_STATS.banner.healthLossPerEnemyWeight * effectWeightOf(enemy);
    game.applyDamage(banner, drain, zarov, { damageType: 'true', skipDamageAmplifiers: true });
  }
}

export function validateAbility(game, zarov, ability, _target, _card, x, y) {
  if (ability.id !== abilityId) return null;
  if (Math.hypot(x - zarov.x, y - zarov.y) > data.castRange + collisionRadiusOf(zarov))
    return { valid: false, message: `Choose a point within ${data.castRange} units.` };
  return { valid: true };
}

export function castAbility(game, zarov, ability, context) {
  if (ability.id !== abilityId) return null;
  const dx = context.x - zarov.x;
  const dy = context.y - zarov.y;
  const aimAngle = Math.hypot(dx, dy) > 0.5 ? Math.atan2(dy, dx) : zarov.facing || 0;
  spawnBears(game, zarov, aimAngle);
  const aptTenacity = zarov.effectiveAttributes.apt * HERO_STATS.banner.tenacityAptMultiplier;
  zarov.addEffect({
    id: `${abilityId}-tenacity-${zarov.id}-${game.turns.turnNumber}`,
    type: 'jungle-tenacity', category: 'buff', displayLabel: 'Annexion inarrêtable',
    iconUrl: EFFECT_ICON_URLS.zarovBanner,
    amount: aptTenacity,
    remainingTurns: HERO_STATS.banner.activationDurationTurns,
    sourceUnit: zarov,
    sourceActionType: abilityId,
  });
  zarov.zarovBannerDurationRemaining = HERO_STATS.banner.activationDurationTurns;
  zarov.zarovBannerOwnerTurns = 0;
  return { handled: true };
}

export function onHostileEffectApplied(game, zarov, target, effect) {
  if (target !== zarov || zarov.hp <= 0 || !zarov.zarovBannerDurationRemaining) return;
  if (!['stun', 'root', 'airborne', 'knock-up', 'knockup'].includes(effect.type)) return;
  game.gainEnergy(zarov, HERO_STATS.banner.immobilizedEnergyGain, abilityId);
}

export function onTurnEnd(game, zarov) {
  if (zarov.stats?.id !== 'zarov' || zarov.hp <= 0 || game.turns.currentTeam !== zarov.team) return;
  if (zarov.zarovBannerDurationRemaining > 0) {
    zarov.zarovBannerDurationRemaining -= 1;
    zarov.zarovBannerOwnerTurns += 1;
    if (zarov.zarovBannerOwnerTurns % HERO_STATS.banner.spawnEveryOwnerTurns === 0 && enemyTurretInRange(game, zarov))
      spawnBanner(game, zarov);
  }
  for (const banner of game.board.troops.filter((unit) => unit.zarovBannerOwnerId === zarov.id)) tickBanner(game, zarov, banner);
}

export function onEffectExpired(_game, zarov, target, effect) {
  if (target !== zarov || effect.sourceActionType !== abilityId) return;
  if (effect.type === 'jungle-tenacity') zarov.zarovBannerDurationRemaining = 0;
  EffectSystem.remove(zarov, (active) => active === effect);
}

export default { abilityId, validateAbility, castAbility, onHostileEffectApplied, onTurnEnd, onEffectExpired };
