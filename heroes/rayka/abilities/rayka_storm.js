import { createRaykaThunderstorm } from '../passive.js';

export const abilityId = 'rayka_storm';

export function validateAbility(_game, rayka, data) {
  if (data.requiresEnergy && rayka.energy <= 0)
    return { valid: false, message: `${data.name} requires ${rayka.stats.name} to have energy` };
  return null;
}

export function activateAbility(game, rayka, data) {
  if (!data.raykaStormEmpower) return false;
  const consumed = rayka.energy;
  rayka.energy = 0;
  rayka.energyIdleTurns = 0;
  rayka.energyGeneratedThisTurn = false;
  rayka.addEffect({
    id: `${data.id}-active`, type: 'rayka-storm-empower', energyConsumed: consumed,
    stormMultiplier: 1 + consumed * data.energyDamageAndRadiusPerStack,
    remainingTurns: data.duration,
  });
  game.addEvent(`${game.teamName(rayka.team)} ${rayka.stats.name} consumed ${consumed.toFixed(1)} energy to empower her storms.`, rayka.team);
  return true;
}

export function onZoneHit(game, rayka, zone, target, healthDamage) {
  if (!zone.affectsStructures) return;
  const empowered = rayka.effects.some(
    (effect) => effect.type === 'rayka-storm-empower' && effect.remainingTurns > 0,
  );
  if (empowered && target.stats && !target.stats.isBuilding)
    target.addEffect({ id: `rayka-confused-${zone.id}`, type: 'confused', remainingTurns: 2 });

  if (!target.stats || target.stats.isBuilding || healthDamage <= 0) return;
  const aegis = rayka.effects.find(
    (effect) => effect.type === 'rayka-aegis' && effect.remainingTurns > 0,
  );
  if (!aegis) return;
  game.applyHealing(rayka, healthDamage * aegis.healMultiplier, rayka);
  rayka.energy += aegis.energyPerHit;
  rayka.energyGeneratedThisTurn = true;
}

export function chainZone(_game, rayka, zone, target) {
  return createRaykaThunderstorm(_game, rayka, target.x, target.y, {
    duration: zone.remainingTurns,
    radius: zone.radius,
    damageMultiplier: zone.damageMultiplier,
    chainOnBuildings: false,
  });
}

export default { abilityId, validateAbility, activateAbility, onZoneHit, chainZone };
