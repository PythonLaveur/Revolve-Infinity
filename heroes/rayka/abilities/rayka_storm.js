export const abilityId = 'rayka_storm';

export function createRaykaThunderstorm(game, rayka, x, y, overrides = {}) {
  const empowerment = rayka.effects.find(
    (effect) => effect.type === 'rayka-storm-empower' && effect.remainingTurns > 0,
  );
  const multiplier = overrides.damageMultiplier ?? empowerment?.stormMultiplier ?? 1;
  const radius = overrides.radius ?? rayka.stats.basicAttack.thunderstormRadius * multiplier;
  const duration = overrides.duration ?? (empowerment ? 4 : rayka.stats.basicAttack.thunderstormDuration);
  const zone = {
    id: `rayka-storm-${game.squadCounter++}`,
    abilityId,
    caster: rayka,
    team: rayka.team,
    x,
    y,
    radius,
    remainingTurns: duration,
    damagePerTurnScaling: rayka.stats.basicAttack.scaling,
    damageMultiplier: multiplier,
    affectsStructures: true,
    structureDamageMultiplier: 0.5,
    chainOnStructures: overrides.chainOnBuildings ?? true,
    chainedStructures: new Set(),
    visualizeDamage: false,
    visual: {
      fill: 'rgba(41, 153, 223, 0.17)',
      stroke: '#ffe27a',
      lineWidth: 4,
      dash: [14, 7],
      innerRadiusMultiplier: 0.72,
      label: 'THUNDERSTORM',
    },
  };
  game.board.zones.push(zone);
  return zone;
}

export function validateAbility(_game, rayka, data) {
  if (data.requiresEnergy && rayka.energy <= 0)
    return { valid: false, message: `${data.name} requires ${rayka.stats.name} to have energy` };
  return null;
}

export function activateAbility(game, rayka, data) {
  if (!data.raykaStormEmpower) return false;
  const consumed = game.consumeEnergy(rayka, rayka.energy, data.id);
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
  game.gainEnergy(rayka, aegis.energyPerHit, zone.id);
}

export function chainZone(_game, rayka, zone, target) {
  return createRaykaThunderstorm(_game, rayka, target.x, target.y, {
    duration: zone.remainingTurns,
    radius: zone.radius,
    damageMultiplier: zone.damageMultiplier,
    chainOnBuildings: false,
  });
}

export function beforeBasicAttack(game, rayka, target, profile) {
  if (!profile.thunderstorm) return null;
  createRaykaThunderstorm(game, rayka, target.x, target.y);
  rayka.focus = target;
  return { handled: true, result: 0 };
}

export default { abilityId, createRaykaThunderstorm, beforeBasicAttack, validateAbility, activateAbility, onZoneHit, chainZone };
