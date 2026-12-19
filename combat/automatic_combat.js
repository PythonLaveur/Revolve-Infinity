import { NEUTRAL_DRAGON_STATS } from '../stats/dragons/dragon.js';

export const AutomaticCombatSystem = (Base) => class AutomaticCombatSystem extends Base {
  restoreDragonWaterBuff(player) {
    const stacks = player.dragonStacks.water;
    if (!stacks) return 0;
    const perStack = NEUTRAL_DRAGON_STATS.teamBuffs.find((buff) => buff.id === 'water').maxHealthRegenPerStack;
    let totalHealed = 0;
    for (const unit of player.units) {
      if (unit.hp <= 0) continue;
      const healed = this.applyHealing(unit, unit.maxHp * perStack * stacks);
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
      if (attacker.isArenaStructure) return this.turretAttackTarget(attacker);
      if (attacker.stats.isNeutralMonster)
        return attacker.camp?.attackTargetForTeam(attacker, player.team) || null;

      const enemies = this.targetsFor(attacker);
      attacker.validateFocus(enemies);
      if (!attacker.focus || attacker.attackDistanceTo(attacker.focus) > attacker.attackRange)
        attacker.updateFocus(enemies);
      const eligible = attacker.eligibleTargets(enemies);
      return attacker.focus && eligible.includes(attacker.focus) &&
        attacker.attackDistanceTo(attacker.focus) <= attacker.attackRange
        ? attacker.focus
        : null;
    };
    while (true) {
      // Resolve one attack per actor per pass. Heroes, minions, neutral
      // monsters, and arena structures share the same AC ordering.
      const candidates = [];
      for (const attacker of attackers) {
        const attackCost = attacker.isArenaStructure ? attacker.attackCost : attacker.stats.attackCost;
        const disabled = attacker.stunned || attacker.effects?.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup'].includes(effect.type));
        if (attacker.hp <= 0 || disabled || attacker.burrowed ||
          (attacker.stats?.isBuilding && !attacker.stats.isNeutralMonster) || attacker.isDrone || attacker.wanderer ||
          attacker.ac < attackCost) continue;
        const target = targetFor(attacker);
        if (!target) continue;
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
        const target = targetFor(attacker);
        const attackCost = attacker.isArenaStructure ? attacker.attackCost : attacker.stats.attackCost;
        const disabled = attacker.stunned || attacker.effects?.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup'].includes(effect.type));
        if (attacker.hp <= 0 || disabled || attacker.burrowed || attacker.ac < attackCost || !target) continue;
        const isMonster = Boolean(attacker.stats?.isNeutralMonster);
        const isStructure = Boolean(attacker.isArenaStructure);
        const troop = attacker;
        const targetName = target.stats
          ? target.stats.name
          : target.layer
            ? `${target.layer} turret`
            : 'base';
        const result = isStructure
          ? this.attackTurret(attacker, target)
          : isMonster
            ? attacker.camp?.attack(attacker, target)
            : this.attack(troop, target);
        if (result === false) continue;
        attacksThisPass += 1;
        if (isStructure) {
          const structureName = attacker.type === 'base' ? 'king tower' : `${attacker.layer} turret`;
          this.addEvent(`${this.teamName(player.team)} ${structureName} fired at ${targetName}.`, player.team);
          continue;
        }
        if (isMonster) continue;
        const heroMessage = this.applyHeroHook(troop, 'attackLog', targetName, result);
        if (heroMessage) {
          attacks.push(heroMessage);
        } else if (troop.stats.targetPreference === 'allies') {
          if (result <= 0) continue;
          attacks.push(`${this.teamName(player.team)} ${troop.stats.name} restored ${result} HP to allies`);
        } else {
          attacks.push(
            `${this.teamName(player.team)} ${troop.stats.name} dealt ${result} ${troop.stats.basicAttack.damageType} damage to ${targetName}`,
          );
        }
      }
      if (!attacksThisPass) break;
    }
    return attacks;
  }
};
