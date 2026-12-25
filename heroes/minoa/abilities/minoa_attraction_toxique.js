import data from '../../../stats/heroes/minoa/abilities/minoa_attraction_toxique.js';
import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';
import { collisionRadiusOf, edgeDistanceBetween } from '../../../combat/units/stats.js';
import { applyResistance } from '../../../combat/units/damage.js';

export const abilityId = data.id;

function validHero(unit) {
  return unit?.stats && !unit.stats.isBuilding && !unit.stats.isMinion && !unit.stats.isSummon &&
    !unit.stats.isNeutralMonster && !unit.isClone && !unit.isDrone && !unit.isSummon;
}

function lineHits(game, minoa, x, y) {
  let dx = x - minoa.x;
  let dy = y - minoa.y;
  const length = Math.hypot(dx, dy) || 1;
  const maxRange = data.range;
  if (length > maxRange) { dx *= maxRange / length; dy *= maxRange / length; }
  const end = { x: minoa.x + dx, y: minoa.y + dy };
  return game.board.troops.map((unit) => {
    const px = unit.x - minoa.x;
    const py = unit.y - minoa.y;
    const projection = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
    const offset = Math.hypot(px - dx * projection, py - dy * projection);
    return { unit, projection, offset };
  }).filter(({ unit, offset, projection }) => unit !== minoa && unit.hp > 0 && validHero(unit) &&
    projection > 0 && offset <= data.lineWidth / 2 + collisionRadiusOf(unit))
    .sort((a, b) => a.projection - b.projection).slice(0, 2).map(({ unit }) => unit);
}

function applyInitialDamage(game, minoa, targets) {
  for (const target of targets) if (target.team !== minoa.team && target.hp > 0)
    game.damageWithAbility({ ...data, damageType: 'magic', scaling: data.initialDamageScaling }, minoa, target);
}

function applyEnemyLink(game, minoa, first, second) {
  const linkId = `${abilityId}-${game.turns.turnNumber}-${minoa.id}-${first.id}-${second.id}`;
  const apply = (owner, other) => owner.addEffect({
    id: linkId, type: 'minoa-enemy-link', displayLabel: 'Attraction toxique',
    activeUntilRemoved: true,
    linkId, linkedUnit: other, enemyPullDistance: data.enemyPullDistancePerTurn,
    enemyDamageScaling: data.enemyDamageScaling, minoaUnit: minoa,
    iconUrl: ABILITY_ICON_URLS[abilityId], visual: data.linkVisual,
    sourceUnit: minoa, sourceActionType: abilityId,
  });
  apply(first, second); apply(second, first);
}

function applyAllyLink(game, minoa, ally, enemy) {
  ally.addEffect({
    id: `${abilityId}-ally-link-${ally.id}-${enemy.id}`, type: 'minoa-ally-link',
    displayLabel: 'Attraction toxique', category: 'debuff', isNegative: true, isControl: true,
    purgeable: false, transferable: true, remainingTurns: data.allyLinkDurationTurns,
    linkedUnit: enemy, minoaUnit: minoa, manualControlDisabled: true, manualAbilitiesAllowed: true,
    visual: data.linkVisual,
    iconUrl: EFFECT_ICON_URLS[data.allyEffectIconKey], sourceUnit: minoa, sourceActionType: abilityId,
  });
  ally.addEffect({
    id: `${abilityId}-ally-buff-${ally.id}-${enemy.id}`, type: 'minoa-ally-buff',
    displayLabel: 'Attraction toxique · bénéfices', remainingTurns: data.allyLinkDurationTurns,
    linkedUnit: enemy, minoaUnit: minoa,
    flatArmorPenetrationBonus: minoa.flatMagicPen * data.allyFlatPenetrationFraction,
    flatMagicPenetrationBonus: minoa.flatMagicPen * data.allyFlatPenetrationFraction,
    acGenerationMultiplier: data.allyAcGenerationMultiplier,
    statModifiers: { movement: data.allyMovementMultiplier },
    psychologicalDamageOnMagicFraction: data.allyPsychologicalDamageOnMagicFraction,
    trueHealthLossFraction: data.allyHealthLossPerTurnFraction,
    missingHealthHealFraction: data.allyKillHealMissingHealthFraction,
    iconUrl: EFFECT_ICON_URLS[data.allyEffectIconKey],
    sourceUnit: minoa, sourceActionType: abilityId,
  });
  ally.focus = enemy;
}

export function castAbility(game, minoa, ability, context) {
  if (ability.id !== abilityId) return null;
  const from = { x: minoa.x, y: minoa.y };
  const to = { x: context.x, y: context.y };
  const distance = Math.min(data.range, Math.hypot(to.x - from.x, to.y - from.y));
  const directionLength = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const endpoint = {
    x: from.x + (to.x - from.x) / directionLength * distance,
    y: from.y + (to.y - from.y) / directionLength * distance,
  };
  const duration = distance / data.projectileSpeed;
  game.board.attackAnimations.push({
    kind: 'directional-charge', attacker: minoa, from, target: endpoint,
    color: data.projectileColor, elapsed: 0, duration: data.projectileChargeDurationSeconds,
  });
  const animation = {
    kind: 'projectile', attacker: minoa, target: { x: endpoint.x, y: endpoint.y, collisionRadius: 0 }, from,
    projectileSpriteKey: data.projectileSpriteKey, projectileVisualWidth: data.projectileVisualWidth,
    projectileVisualHeight: data.projectileVisualHeight, elapsed: 0, duration,
    damageType: 'magic', delaySeconds: data.projectileChargeDurationSeconds,
    projectileColor: data.projectileColor, projectileFilter: data.projectileFilter,
    onProjectileImpact: () => {
      const hits = lineHits(game, minoa, endpoint.x, endpoint.y);
      if (hits.length && hits[0].team === minoa.team) {
        const ally = hits[0];
        const focusedEnemy = minoa.focus;
        if (focusedEnemy && focusedEnemy.team !== minoa.team && focusedEnemy.hp > 0 && validHero(focusedEnemy) && edgeDistanceBetween(ally, focusedEnemy) <= data.allyTargetRange) {
          const ricochetDistance = Math.hypot(focusedEnemy.x - ally.x, focusedEnemy.y - ally.y);
          game.board.attackAnimations.push({
            kind: 'projectile', attacker: minoa, target: focusedEnemy,
            from: { x: ally.x, y: ally.y },
            projectileSpriteKey: data.projectileSpriteKey,
            projectileVisualWidth: data.projectileVisualWidth,
            projectileVisualHeight: data.projectileVisualHeight,
            projectileColor: data.projectileColor,
            projectileFilter: data.projectileFilter,
            elapsed: 0, duration: ricochetDistance / data.projectileSpeed,
            damageType: 'magic',
            onProjectileImpact: () => {
              if (ally.hp <= 0 || focusedEnemy.hp <= 0) return;
              applyInitialDamage(game, minoa, [focusedEnemy]);
              applyAllyLink(game, minoa, ally, focusedEnemy);
            },
          });
        }
        return;
      }
      applyInitialDamage(game, minoa, hits);
      if (hits.length >= 2 && hits[0].team !== minoa.team && hits[1].team !== minoa.team)
        applyEnemyLink(game, minoa, hits[0], hits[1]);
    },
  };
  game.board.attackAnimations.push(animation);
  return { handled: true };
}

function pathToward(game, unit, other, distance) {
  const path = game.findPath(unit, other);
  if (!path?.length) return;
  let remaining = distance;
  let x = unit.x;
  let y = unit.y;
  const waypoints = [];
  for (const point of path.slice(1)) {
    const segment = Math.hypot(point.x - x, point.y - y);
    if (segment >= remaining) {
      const ratio = remaining / (segment || 1);
      waypoints.push({ x: x + (point.x - x) * ratio, y: y + (point.y - y) * ratio });
      break;
    }
    waypoints.push({ x: point.x, y: point.y });
    remaining -= segment;
    x = point.x; y = point.y;
  }
  if (waypoints.length) unit.waypoints = waypoints;
}

export function onTurnEnd(game, unit) {
  const links = unit.effects.filter((effect) => effect.sourceActionType === abilityId);
  for (const link of links) {
    if (game.turns.currentTeam !== link.minoaUnit?.team) continue;
    if (link.type === 'minoa-enemy-link') {
      const partner = link.linkedUnit;
      if (!partner || unit.hp <= 0 || partner.hp <= 0) {
        for (const member of [unit, partner]) if (member) member.effects = member.effects.filter((effect) => effect.linkId !== link.linkId);
        continue;
      }
      if (String(unit.id) > String(partner.id)) continue;
      pathToward(game, unit, partner, link.enemyPullDistance);
      pathToward(game, partner, unit, link.enemyPullDistance);
      const scaling = link.enemyDamageScaling;
      for (const victim of [unit, partner]) {
        const raw = (link.minoaUnit.effectiveAttributes.apt * scaling.minoaApt +
          victim.effectiveAttributes.apt * scaling.selfApt + victim.effectiveAttributes.force * scaling.selfForce +
          victim.effectiveAttributes.atk * scaling.selfAtk) / Math.max(1, edgeDistanceBetween(unit, partner));
        const damage = applyResistance(raw, victim.magicResist ?? victim.stats?.magicResist ?? 0, 'magic',
          partner.flatMagicPen || 0, partner.magicPenPercent || 0);
        game.applyDamage(victim, damage, partner, { damageType: 'magic', sourceActionType: abilityId });
      }
    }
    if (link.type === 'minoa-ally-buff') {
      const ally = unit;
      const enemy = link.linkedUnit;
      if (ally.hp <= 0 || !enemy || enemy.hp <= 0) {
        ally.effects = ally.effects.filter((effect) => effect.type !== 'minoa-ally-link' || effect.linkedUnit !== enemy);
        if (enemy?.hp <= 0 && !link.enemyKillResolved) {
          game.applyHealing(ally, (ally.maxHp - ally.hp) * link.missingHealthHealFraction, link.minoaUnit);
          link.trueHealthLossFraction = 0;
          link.enemyKillResolved = true;
          ally.effects = ally.effects.filter((effect) => !(effect.type === 'minoa-ally-link' && effect.linkedUnit === enemy));
        }
        continue;
      }
      if (link.trueHealthLossFraction > 0)
        game.applyDamage(ally, ally.maxHp * link.trueHealthLossFraction, link.minoaUnit, { damageType: 'true', skipPsychologicalConversion: true, sourceActionType: abilityId });
    }
  }
}

export default { abilityId, castAbility, onTurnEnd };
