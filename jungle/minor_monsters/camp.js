import { Troop, aggroAdjustedDistance } from '../../combat/units/troop.js';
import { applyResistance, scaleDamage } from '../../combat/units/damage.js';
import { JUNGLE_MONSTER_TYPES } from '../../stats/monsters/index.js';
import { GAME_PARAMS } from '../../stats/constants/index.js';
import { JUNGLE_MONSTER_BEHAVIORS } from './index.js';
import { rewardCampClear } from '../rewards.js';

const randomItem = (items) => items[Math.floor(Math.random() * items.length)];

export class JungleCamp {
  constructor(game, index, position) {
    this.game = game;
    this.index = index;
    this.id = `jungle-camp-${index + 1}`;
    this.x = position.x;
    this.y = position.y;
    this.radius = GAME_PARAMS.jungle.campRadius;
    this.visualRadius = GAME_PARAMS.jungle.campVisualRadius;
    this.sprite = `jungle-camp${(index % 4) + 1}.png`;
    this.monsters = [];
    this.archetype = null;
    this.lastDamagedTurn = null;
    this.correspondenceAttacks = 0;
    this.apStored = 0;
    this.respawnAtTurn = GAME_PARAMS.jungle.firstSpawnTurn;
    this.respawnScheduled = false;
    this.rewardGranted = false;
  }

  get aliveMonsters() { return this.monsters.filter((monster) => monster.hp > 0); }
  get originalMonsters() { return this.monsters.filter((monster) => monster.isOriginalCampMember); }
  get aliveOriginalMonsters() { return this.originalMonsters.filter((monster) => monster.hp > 0); }
  get isSpawned() { return this.aliveOriginalMonsters.length > 0; }
  behavior(id = this.archetype?.id) { return JUNGLE_MONSTER_BEHAVIORS[id] || {}; }
  get isEnraged() {
    return this.lastDamagedTurn !== null &&
      this.game.turns.turnNumber - this.lastDamagedTurn < 4;
  }

  spawn() {
    this.archetype = randomItem(JUNGLE_MONSTER_TYPES);
    const config = this.archetype;
    this.lastDamagedTurn = null;
    this.correspondenceAttacks = 0;
    this.sharedHealth = config.sharedHp ? { hp: config.hp, maxHp: config.hp } : null;
    this.apStored = 0;
    this.apRefunded = false;
    this.rewardGranted = false;
    this.respawnScheduled = false;
    this.monsters = [];
    for (let index = 0; index < config.count; index++) {
      const angle = config.count === 1 ? 0 : (index / config.count) * Math.PI * 2;
      const formationRadius = config.count === 1 ? 0 : Math.min(42, config.size * 21);
      const stats = {
        id: config.id,
        name: config.name,
        icon: config.name[0],
        hp: config.hp,
        atk: config.atk,
        apt: config.apt,
        force: config.force,
        armor: config.armor,
        magicResist: config.magicResist,
        movementType: config.movementType || 'ground',
        movement: config.movement,
        range: config.range,
        attackStyle: config.attackStyle,
        attackTypes: config.attackTypes,
        attackCost: config.attackCost,
        initialAC: config.initialAC,
        acPerTurn: config.acPerTurn,
        size: config.size,
        mass: config.mass,
        aggro: config.aggro,
        preferredTargetTag: config.preferredTargetTag,
        isNeutralMonster: true,
        isMinion: config.isMinion,
        minionSize: config.minionSize,
        isBuilding: config.isBuilding,
        criticalChance: config.criticalChance,
        criticalDamage: config.criticalDamage,
        tenacity: config.tenacity,
        basicAttack: config.basicAttack,
        flatArmorPen: config.flatArmorPen,
        flatMagicPen: config.flatMagicPen,
        magicPenPercent: config.magicPenPercent,
      };
      const monster = new Troop(stats, -1,
        this.x + Math.cos(angle) * formationRadius,
        this.y + Math.sin(angle) * formationRadius,
      );
      monster.game = this.game;
      monster.stunned = false;
      monster.camp = this;
      monster.monsterConfig = config;
      monster.monsterIndex = index;
      monster.sprite = config.sprites?.[index] || config.sprite;
      monster.isNeutralMonster = true;
      monster.attackSplashRadius = config.splashRadius || 0;
      monster.damageDecayCount = 0;
      monster.nextInvisibleTrigger = true;
      monster.noJungleReward = false;
      monster.isOriginalCampMember = true;
      monster.isBonusLetter = false;
      monster.campAttackIndex = 0;
      monster.consecutiveTargetAttacks = 0;
      monster.consecutiveAttackTarget = null;
      if (this.sharedHealth) {
        Object.defineProperties(monster, {
          hp: { configurable: true, enumerable: true, get: () => this.sharedHealth.hp, set: (value) => { this.sharedHealth.hp = value; } },
          maxHp: { configurable: true, enumerable: true, get: () => this.sharedHealth.maxHp, set: (value) => { this.sharedHealth.maxHp = value; } },
        });
      }
      monster.damageBarHp = monster.hp;
      monster.damageBarUntil = 0;
      this.monsters.push(monster);
      this.game.board.addTroop(monster);
    }
    this.game.addEvent(`${config.name} camp spawned.`, null);
  }

  contains(point, extraRadius = 0) {
    return Math.hypot(point.x - this.x, point.y - this.y) <= this.radius + extraRadius;
  }

  enemiesInCamp(team = null) {
    return this.game.board.troops.filter((unit) =>
      (unit.team === 0 || unit.team === 1) && (team === null || unit.team === team) &&
      unit.hp > 0 && !unit.burrowed && this.contains(unit, unit.collisionRadius),
    );
  }

  visibleEnemiesFor(monster, team = null) {
    return this.game.board.troops.filter((unit) =>
      (unit.team === 0 || unit.team === 1) && (team === null || unit.team === team) &&
      unit.hp > 0 && !unit.burrowed && !unit.isUntargetable && monster.canTarget(unit) &&
      monster.distanceToEdge(unit) <= monster.sightRange,
    );
  }

  hasVisibleEnemies() {
    const monsters = this.aliveMonsters;
    if (!monsters.length) return false;
    const enemies = this.game.board.troops.filter((unit) =>
      (unit.team === 0 || unit.team === 1) && unit.hp > 0 && !unit.burrowed && !unit.isUntargetable,
    );
    return enemies.some((unit) =>
      monsters.some((monster) => monster.distanceToEdge(unit) <= monster.sightRange),
    );
  }

  noteDamage(monster, source) {
    if (!source || (source.team !== 0 && source.team !== 1)) return;
    this.lastDamagedTurn = this.game.turns.turnNumber;
    for (const member of this.aliveMonsters) {
      member.focus = null;
      member.waypoints = [];
    }
    this.behavior(monster.monsterConfig.id).onDamaged?.({ camp: this, monster, source });
  }

  distanceEntityDamageReduction(monster) {
    return this.behavior(monster.monsterConfig.id).damageReduction?.({ camp: this, monster }) || 0;
  }

  onMonsterKilled(monster, killer) {
    if (monster.jungleDeathHandled) return;
    monster.jungleDeathHandled = true;
    const config = this.archetype;
    const killerTeam = killer?.team;
    const behavior = this.behavior(config.id);
    behavior.onDeath?.({ camp: this, monster, killer });
    if (killerTeam === 0 || killerTeam === 1) {
      const killerPlayer = this.game.players[killerTeam];
      const handled = behavior.onKill?.({ camp: this, monster, killer, killerPlayer });
      if (!handled && monster.isOriginalCampMember)
        rewardCampClear(this, killer, killerPlayer, config);
    }
    if (this.aliveOriginalMonsters.length === 0 && !this.respawnScheduled) {
      // Bonus letters belong to the encounter but do not delay completion or respawn.
      for (const bonus of this.monsters.filter((unit) => unit.isBonusLetter && unit.hp > 0)) bonus.hp = 0;
      this.respawnScheduled = true;
      this.respawnAtTurn = this.game.turns.turnNumber + GAME_PARAMS.jungle.respawnDelayTurns;
      this.lastDamagedTurn = null;
      this.game.addEvent(`${config.name} camp cleared. It will respawn in ${GAME_PARAMS.jungle.respawnDelayTurns} turns.`, killerTeam ?? null);
    }
  }

  recordApSpent(team, amount) {
    this.behavior().onApSpent?.({ camp: this, team, amount });
  }

  spawnBonusLetter(source) {
    const config = this.archetype;
    const stats = { ...source.stats, hp: source.maxHp / 3 };
    const bonus = new Troop(stats, -1, this.x, this.y);
    bonus.game = this.game;
    bonus.stunned = false;
    bonus.camp = this;
    bonus.monsterConfig = config;
    bonus.isNeutralMonster = true;
    bonus.noJungleReward = true;
    bonus.isOriginalCampMember = false;
    bonus.isBonusLetter = true;
    bonus.attackSplashRadius = 0;
    bonus.damageDecayCount = 0;
    bonus.nextInvisibleTrigger = false;
    bonus.damageBarHp = bonus.hp;
    this.monsters.push(bonus);
    this.game.board.addTroop(bonus);
    this.game.addEvent('An additional Notification Letter emerged from the camp.', null);
  }

  moveMonster(monster, target, enemies = [], {
    stopWithinAttackRange = true,
    goalRadius = monster.attackRange + monster.collisionRadius + (target.collisionRadius || 0),
    boundaryRadius = this.radius,
    ignoreTargetEligibility = false,
    ignoreVisibleEnemies = false,
  } = {}) {
    const startX = monster.x;
    const startY = monster.y;
    const startBudget = monster.movementRemaining;
    monster.movementRemaining = monster.stats.movement;
    const plannedWaypoints = this.game.moveAutomatically(
      monster, target, stopWithinAttackRange, enemies,
      (globalThis.performance?.now?.() ?? Date.now()) + GAME_PARAMS.jungle.monsterPathfindingBudgetMs,
      { goalRadius, ignoreTargetEligibility, ignoreVisibleEnemies },
    );
    monster.x = startX;
    monster.y = startY;
    monster.movementRemaining = startBudget;
    let previous = { x: startX, y: startY };
    const waypoints = [];
    for (const point of plannedWaypoints) {
      const inside = (candidate) => Math.hypot(candidate.x - this.x, candidate.y - this.y) <= boundaryRadius;
      if (inside(point)) {
        waypoints.push(point);
        previous = point;
        continue;
      }
      let low = 0;
      let high = 1;
      for (let iteration = 0; iteration < 16; iteration++) {
        const mid = (low + high) / 2;
        const candidate = {
          x: previous.x + (point.x - previous.x) * mid,
          y: previous.y + (point.y - previous.y) * mid,
        };
        if (inside(candidate)) low = mid;
        else high = mid;
      }
      if (low > 0) waypoints.push({
        x: previous.x + (point.x - previous.x) * low,
        y: previous.y + (point.y - previous.y) * low,
      });
      break;
    }
    if (waypoints.length) monster.waypoints = waypoints;
  }

  wander(monster) {
    if (monster.stats.movement <= 0 || monster.isMoving()) return;
    const roamRadius = this.radius * GAME_PARAMS.jungle.randomMovementRadiusFraction;
    if (roamRadius <= 0) return;

    for (let attempt = 0; attempt < 12; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = roamRadius * Math.sqrt(Math.random());
      const target = {
        x: this.x + Math.cos(angle) * distance,
        y: this.y + Math.sin(angle) * distance,
        hp: 1,
      };
      if (
        target.x < monster.collisionRadius || target.x > this.game.board.width - monster.collisionRadius ||
        target.y < monster.collisionRadius || target.y > this.game.board.height - monster.collisionRadius
      ) continue;
      if (this.game.isBlockedByTerrain(
        target.x,
        target.y,
        monster.collisionRadius,
        monster.stats.movementType || 'ground',
        monster,
      )) continue;

      this.moveMonster(monster, target, [], {
        stopWithinAttackRange: false,
        goalRadius: 0,
        boundaryRadius: this.radius,
        ignoreTargetEligibility: true,
        ignoreVisibleEnemies: true,
      });
      if (monster.isMoving()) return;
    }
  }

  attack(monster, target) {
    const attackCost = monster.stats.attackCost;
    if (!target || monster.hp <= 0 || monster.stunned || monster.burrowed || monster.ac < attackCost)
      return false;
    this.game.spendAC(monster, attackCost);
    if (monster.hp <= 0) return false;
    const behavior = this.behavior(monster.monsterConfig.id);
    const profile = behavior.attackProfile?.({ camp: this, monster }) ||
      monster.monsterConfig.attackProfiles?.[monster.campAttackIndex % monster.monsterConfig.attackProfiles.length] ||
      monster.monsterConfig.basicAttack;
    const damageType = profile.damageType || monster.monsterConfig.damageType;
    const baseDamage = scaleDamage(monster.effectiveScalingStats, profile.scaling || monster.monsterConfig.basicAttack.scaling);
    const damage = (behavior.modifyBasicAttackDamage?.({ camp: this, monster, baseDamage }) ?? baseDamage) +
      (behavior.attackBonus?.({ camp: this, monster }) || 0);
    const splashRadius = profile.splashRadius ?? monster.attackSplashRadius;
    const resolveImpact = () => {
      const targets = splashRadius > 0
        ? this.enemiesInCamp(target.team).filter((unit) => unit.hp > 0 && !unit.burrowed &&
          Math.hypot(unit.x - target.x, unit.y - target.y) <= splashRadius + unit.collisionRadius)
        : [];
      if (splashRadius > 0)
        this.game.showDamageArea({ x: target.x, y: target.y, radius: splashRadius, team: monster.team });
      const hitTargets = new Set();
      const hit = (victim, rawDamage) => {
        if (!victim || victim.hp <= 0 || victim.burrowed || victim.isUntargetable) return;
        hitTargets.add(victim);
        let actual = rawDamage;
        if (damageType !== 'true') {
          const resistance = damageType === 'magic' ? victim.magicResist : victim.armor;
          const flatPen = damageType === 'physical' ? monster.flatArmorPen : monster.flatMagicPen;
          const percentPen = damageType === 'magic' ? monster.magicPenPercent : monster.armorPenPercent;
          actual = applyResistance(rawDamage, resistance, damageType, flatPen, percentPen);
        }
        const dealt = this.game.applyDamage(victim, actual, monster, {
          ranged: monster.monsterConfig.attackStyle === 'ranged', damageType,
          mitigationRatio: rawDamage > 0 ? Math.min(1, actual / rawDamage) : 1,
        });
        behavior.afterHit?.({ camp: this, monster, target: victim, actualDamage: dealt ?? actual, source: monster });
      };
      if (target.hp > 0) hit(target, damage);
      for (const victim of targets) {
        if (victim !== target) hit(victim, damage * 0.5);
      }
      const chain = monster.monsterConfig.chain;
      if (chain) {
        const chained = this.game.board.troops.filter((unit) =>
          unit.team === target.team && unit.hp > 0 && !unit.burrowed && !unit.isUntargetable && monster.canTarget(unit),
        )
          .filter((unit) => !hitTargets.has(unit) && Math.hypot(unit.x - target.x, unit.y - target.y) <= chain.radius + unit.collisionRadius)
          .sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y))[0];
        if (chained) hit(chained, damage * chain.damageMultiplier);
      }
      if (hitTargets.size) {
        behavior.afterAttack?.({ camp: this, monster, target, damage, profile });
        this.game.addEvent(`${monster.stats.name} attacked ${target.stats.name}.`, null);
      }
      this.game.board.removeDefeated();
      this.game.resolveStructureOutcomes();
    };
    monster.campAttackIndex += 1;
    if (monster.monsterConfig.attackStyle === 'ranged') {
      const animation = this.game.startBasicAttackAnimation(monster, target, {
        damageType,
      });
      animation.onProjectileImpact = resolveImpact;
    } else {
      resolveImpact();
    }
    return damage;
  }

  selectAttackTarget(monster, team = null) {
    const targets = this.visibleEnemiesFor(monster, team);
    const target = targets
      .slice()
      .sort((a, b) => aggroAdjustedDistance(monster, a) - aggroAdjustedDistance(monster, b))[0] || null;
    if (monster.focus !== target) this.behavior(monster.monsterConfig.id).onFocusChanged?.({ camp: this, monster, previous: monster.focus, target });
    monster.focus = target;
    return target;
  }

  attackTargetForTeam(monster, team) {
    if (!this.isEnraged) return null;
    const target = this.selectAttackTarget(monster, team);
    return target && monster.attackDistanceTo(target) <= monster.attackRange
      ? target
      : null;
  }

  prepareTeamTurn(team) {
    if (this.isEnraged && !this.hasVisibleEnemies()) this.lastDamagedTurn = null;
    const angry = this.isEnraged;
    for (const monster of this.aliveMonsters) {
      const previousAC = monster.ac;
      if (!angry) {
        // Calm camps keep their wandering paths through team-turn setup.
        monster.focus = null;
        monster.ac = monster.initialAC;
        monster.movementRemaining = monster.stats.movement;
        continue;
      }
      const teamTarget = angry ? this.selectAttackTarget(monster, team) : null;
      const visibleTarget = angry ? teamTarget || this.selectAttackTarget(monster) : null;
      const wasStunned = monster.stunned;
      const controlled = monster.effects.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup'].includes(effect.type));
      monster.stunned = controlled;
      monster.movementRemaining = monster.stats.movement;
      if (controlled || wasStunned || !visibleTarget) {
        if (controlled || wasStunned) this.behavior(monster.monsterConfig.id).onControl?.({ camp: this, monster });
        monster.focus = null;
        monster.ac = monster.initialAC;
        continue;
      }
      // Neutral camps can face a team whose turn is not ending yet. Keep
      // charging while any target remains visible so high-cost attacks build
      // AC across both sides' turns instead of resetting every other turn.
      const attackSpeedMultiplier = this.behavior(monster.monsterConfig.id).attackSpeedMultiplier?.({ camp: this, monster }) || 1;
      monster.ac = Math.round((monster.stats.acPerTurn ?? 15) * attackSpeedMultiplier * monster.acGenerationMultiplier) +
        Math.min(previousAC, monster.stats.attackCost);
      monster.focus = visibleTarget;
    }
  }

  finishTeamTurn(team) {
    for (const monster of this.aliveMonsters) {
      if (monster.effects.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup'].includes(effect.type)))
        this.behavior(monster.monsterConfig.id).onControl?.({ camp: this, monster });
      const target = this.isEnraged
        ? this.selectAttackTarget(monster, team) || this.selectAttackTarget(monster)
        : null;
      if (!target) {
        monster.focus = null;
        monster.ac = monster.initialAC;
        continue;
      }
      monster.focus = target;
      monster.ac = Math.min(monster.ac, monster.stats.attackCost);
    }
  }

  tick(endingTeam) {
    if (!this.isSpawned) {
      if (this.respawnScheduled && this.game.turns.turnNumber >= this.respawnAtTurn) this.spawn();
      return;
    }
    for (const monster of this.aliveMonsters) {
      if (monster.isUntargetable) {
        monster.invisibleTurns = (monster.invisibleTurns || 0) - 1;
        if (monster.invisibleTurns <= 0) monster.isUntargetable = false;
      }
    }
    const enemies = this.enemiesInCamp();
    if (this.isEnraged && !this.hasVisibleEnemies()) this.lastDamagedTurn = null;
    const angry = this.isEnraged;
    if (!angry) {
      this.lastDamagedTurn = null;
      for (const monster of this.aliveMonsters) {
        monster.focus = null;
        monster.ac = monster.initialAC;
        monster.hp = Math.min(
          monster.maxHp,
          monster.hp + monster.maxHp * GAME_PARAMS.neutralHealthRegenPerTurn,
        );
        this.behavior(monster.monsterConfig.id).onCalm?.({ camp: this, monster });
        if (!monster.stunned && !monster.effects.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup'].includes(effect.type)))
          this.wander(monster);
      }
      return;
    }
    for (const monster of this.aliveMonsters) {
      if (monster.stunned || monster.effects.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup'].includes(effect.type))) continue;
      const target = this.selectAttackTarget(monster, endingTeam);
      if (!target) continue;
      if (monster.attackDistanceTo(target) > monster.attackRange && monster.stats.movement > 0 && !monster.isMoving())
        this.moveMonster(monster, target, enemies);
    }
  }
}
