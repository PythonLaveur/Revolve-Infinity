import { NEUTRAL_DRAGON_STATS } from '../stats/dragons/dragon.js';

export const AutomaticCombatSystem = (Base) => class AutomaticCombatSystem extends Base {
  restoreDragonWaterBuff(player) {
    const teamStacks = player.dragonStacks.water;
    const perStack = NEUTRAL_DRAGON_STATS.teamBuffs.find((buff) => buff.id === 'water').maxHealthRegenPerStack;
    let totalHealed = 0;
    const units = [
      ...player.units,
      ...this.board.turrets.filter((structure) => structure.team === player.team),
      ...this.board.towers.filter((structure) => structure.team === player.team),
    ];
    for (const unit of units) {
      if (unit.hp <= 0) continue;
      const bonusStacks = unit.effects?.reduce((total, effect) => total +
        (effect.elementalStackEquivalent?.element === 'water'
          ? Math.max(0, Number(effect.elementalStackEquivalent.count) || 0)
          : 0), 0) || 0;
      const healed = this.applyHealing(unit, unit.maxHp * perStack * (teamStacks + bonusStacks));
      if (healed > 0) {
        totalHealed += healed;
      }
    }
    return totalHealed;
  }

  tickBuildings() {
    for (const building of this.board.troops) {
      if (!building.stats.isBuilding || building.hp <= 0) continue;
      const lifetimeTurns = Number(building.stats.buildingLifetimeTurns);
      if (Number.isFinite(lifetimeTurns) && lifetimeTurns > 0)
        building.hp = Math.max(0, building.hp - building.maxHp / lifetimeTurns);
      if (building.hp <= 0) continue;
      if (this.applyHeroHook(building, 'onBuildingTurn') === true) continue;
      if (!building.stats.spawnRole) continue;
      building.spawnTurns -= 1;
      if (building.spawnTurns <= 0) {
        building.spawnTurns = this.applyHeroHook(building, 'spawnBuildingUnit')
          ? building.stats.spawnIntervalTurns
          : 1;
      }
    }
  }
  autoAttack(player) {
    const attacks = [];
    const structures = [...this.board.turrets, ...this.board.towers].filter((structure) => structure.team === player.team);
    const jungleMonsters = this.jungleStarted
      ? [...this.jungleCamps.flatMap((camp) => camp.isEnraged ? camp.aliveMonsters : []), ...this.jungleWanderers.aliveCreatures]
      : [];
    const attackers = [...player.units, ...structures, ...jungleMonsters];
    const unitOrder = new Map(attackers.map((unit, index) => [unit, index]));
    const targetFor = (attacker) => {
      if (attacker.stats.basicAttack?.targetGroup === 'none') return null;
      if (attacker.stats.isNeutralMonster)
        return attacker.camp?.attackTargetForTeam(attacker, player.team) || null;

      if (attacker.movementObstacleTargetId) {
        const obstacleTarget = this.board.troops.find((unit) => unit.id === attacker.movementObstacleTargetId && unit.hp > 0);
        if (obstacleTarget && attacker.canTarget(obstacleTarget) && attacker.attackDistanceTo(obstacleTarget) <= attacker.attackRangeAgainst(obstacleTarget))
          return obstacleTarget;
        if (!obstacleTarget || obstacleTarget.hp <= 0) attacker.movementObstacleTargetId = null;
      }

      const enemies = this.targetsFor(attacker);
      attacker.validateFocus(enemies);
      if (!attacker.focus || attacker.attackDistanceTo(attacker.focus) > attacker.attackRangeAgainst(attacker.focus))
        attacker.updateFocus(enemies);
      const eligible = attacker.eligibleTargets(enemies);
      return attacker.focus && eligible.includes(attacker.focus) &&
        attacker.attackDistanceTo(attacker.focus) <= attacker.attackRangeAgainst(attacker.focus)
        ? attacker.focus
        : null;
    };
    while (true) {
      // Resolve one attack per actor per pass. Heroes, minions, neutral
      // monsters, and arena structures share the same AC ordering.
      const candidates = [];
      for (const attacker of attackers) {
        const attackCost = attacker.stats.attackCost;
        const disabled = attacker.stunned || attacker.charmed || attacker.effects?.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup', 'disarm', 'fear'].includes(effect.type));
        if (attacker.hp <= 0 || disabled || attacker.burrowed ||
          !attacker.stats.basicAttack || attacker.isDrone || attacker.wanderer ||
          attacker.ac < attackCost || attacker.energy < (attacker.stats.basicAttack.energyCost || 0)) continue;
        const target = targetFor(attacker);
        const targetless = attacker.stats.basicAttack.targetGroup === 'none';
        if (!target && !targetless) continue;
        candidates.push({
          attacker,
          target,
          attackCost,
          remainingAfterAttack: attacker.ac - attackCost,
          order: unitOrder.get(attacker),
        });
      }
      if (!candidates.length) break;
      candidates.sort((a, b) =>
        b.remainingAfterAttack - a.remainingAfterAttack || a.order - b.order,
      );

      let attacksThisPass = 0;
      for (const { attacker } of candidates) {
        const controlledTarget = attacker.effects?.find((effect) => effect.manualControlDisabled && effect.linkedUnit?.hp > 0)?.linkedUnit;
        const target = controlledTarget || targetFor(attacker);
        const targetless = attacker.stats.basicAttack.targetGroup === 'none';
        const attackCost = attacker.stats.attackCost;
        const disabled = attacker.stunned || attacker.charmed || attacker.effects?.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup', 'fear'].includes(effect.type));
        if (attacker.hp <= 0 || disabled || attacker.burrowed || attacker.effects?.some((effect) => effect.type === 'disarm') || attacker.ac < attackCost || attacker.energy < (attacker.stats.basicAttack.energyCost || 0) || (!target && !targetless)) continue;
        const isMonster = Boolean(attacker.stats?.isNeutralMonster);
        const troop = attacker;
        const targetName = target?.stats
          ? target.stats.name
          : target?.layer
            ? `${target.layer} turret`
            : targetless
              ? 'no target'
              : 'base';
        const result = isMonster
            ? attacker.camp?.attack(attacker, target)
            : this.attack(troop, target, { automatic: true });
        if (result === false) continue;
        attacksThisPass += 1;
        if (isMonster) continue;
        const heroMessage = this.applyHeroHook(troop, 'attackLog', targetName, result);
        if (heroMessage) {
          attacks.push(heroMessage);
        } else if (troop.stats.targetPreference === 'allies') {
          if (result <= 0) continue;
          attacks.push(`${this.teamName(player.team)} ${troop.stats.name} restored ${result} HP to allies`);
        } else {
          attacks.push(targetless
            ? `${this.teamName(player.team)} ${troop.stats.name} used ${troop.stats.basicAttack.name || 'its basic action'}`
            : troop.attackStyleAgainst(target) === 'ranged'
              ? `${this.teamName(player.team)} ${troop.stats.name} launched a projectile toward ${targetName}`
              : `${this.teamName(player.team)} ${troop.stats.name} dealt ${result} ${troop.stats.basicAttack.damageType} damage to ${targetName}`);
        }
      }
      if (!attacksThisPass) break;
    }
    return attacks;
  }
};
