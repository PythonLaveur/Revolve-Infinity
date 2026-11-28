import { NEUTRAL_DRAGON_STATS } from '../data/stats/neutral_dragon.js';

export const AutomaticCombatSystem = (Base) => class AutomaticCombatSystem extends Base {
  restoreDragonWaterBuff(player) {
    const stacks = player.dragonStacks.water;
    if (!stacks) return 0;
    const perStack = NEUTRAL_DRAGON_STATS.teamBuffs.find((buff) => buff.id === 'water').maxHealthRegenPerStack;
    let totalHealed = 0;
    for (const unit of player.units) {
      if (unit.hp <= 0) continue;
      const before = unit.hp;
      unit.hp = Math.min(unit.maxHp, unit.hp + unit.maxHp * perStack * stacks);
      const healed = unit.hp - before;
      if (healed > 0) {
        this.history.healing(null, unit, healed);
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
    const unitOrder = new Map(player.units.map((unit, index) => [unit, index]));
    while (true) {
      // Resolve one attack per unit per pass. Rank by AC that would remain
      // after that attack, then begin another pass for units with AC left.
      const candidates = [];
      for (const troop of player.units) {
        if (troop.hp <= 0 || troop.stunned || troop.burrowed || troop.stats.isBuilding || troop.isDrone) continue;
        if (troop.ac < troop.stats.attackCost) continue;
        const enemies = this.targetsFor(troop);
        troop.validateFocus(enemies);
        if (!troop.focus || troop.attackDistanceTo(troop.focus) > troop.attackRange)
          troop.updateFocus(enemies);
        const eligible = troop.eligibleTargets(enemies);
        if (!troop.focus || !eligible.includes(troop.focus) ||
          troop.attackDistanceTo(troop.focus) > troop.attackRange) continue;
        candidates.push({
          troop,
          remainingAfterAttack: troop.ac - troop.stats.attackCost,
          order: unitOrder.get(troop),
        });
      }
      if (!candidates.length) break;
      candidates.sort((a, b) =>
        b.remainingAfterAttack - a.remainingAfterAttack || a.order - b.order,
      );

      let attacksThisPass = 0;
      for (const { troop } of candidates) {
        if (troop.hp <= 0 || troop.stunned || troop.burrowed || troop.ac < troop.stats.attackCost) continue;
        const enemies = this.targetsFor(troop);
        troop.validateFocus(enemies);
        const eligible = troop.eligibleTargets(enemies);
        if (!troop.focus || !eligible.includes(troop.focus) ||
          troop.attackDistanceTo(troop.focus) > troop.attackRange)
          troop.focus = troop.selectTarget(enemies, { maxRange: troop.attackRange });
        if (!troop.focus || troop.attackDistanceTo(troop.focus) > troop.attackRange) continue;

        const target = troop.focus;
        const targetName = target.stats
          ? target.stats.name
          : target.layer
            ? `${target.layer} turret`
            : 'base';
        const result = this.attack(troop, target);
        if (result === false) continue;
        attacksThisPass += 1;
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
