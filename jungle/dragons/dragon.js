import { NEUTRAL_DRAGON_STATS } from '../../stats/dragons/dragon.js';
import { GAME_PARAMS } from '../../stats/constants/index.js';
import { RADIUS_PER_SIZE } from '../../combat/units/stats.js';
import { applyResistance } from '../../combat/units/damage.js';

export class NeutralDragon {
  constructor(game, variantIndex = 0) {
    this.game = game;
    this.variantIndex = variantIndex % NEUTRAL_DRAGON_STATS.variants.length;
    this.variant = NEUTRAL_DRAGON_STATS.variants[this.variantIndex];
    this.x = game.board.centralHazard.x;
    this.y = game.board.centralHazard.y;
    this.size = NEUTRAL_DRAGON_STATS.size;
    this.radius = RADIUS_PER_SIZE * this.size;
    this.collisionRadius = this.radius;
    this.alive = true;
    this.lastDamageTurnByTeam = [null, null];
    this.focusByTeam = [null, null];
    this.bars = [0, 1].map(() => ({
      hp: NEUTRAL_DRAGON_STATS.hp,
      maxHp: NEUTRAL_DRAGON_STATS.hp,
      shield: NEUTRAL_DRAGON_STATS.hp * NEUTRAL_DRAGON_STATS.shieldFractionOfHp,
      maxShield: NEUTRAL_DRAGON_STATS.hp * NEUTRAL_DRAGON_STATS.shieldFractionOfHp,
      damageBarHp: NEUTRAL_DRAGON_STATS.hp,
      damageBarUntil: 0,
    }));
    this.targets = [0, 1].map((team) => this.createTarget(team));
  }

  createTarget(attackingTeam) {
    const dragon = this;
    const stats = {
      id: `${NEUTRAL_DRAGON_STATS.id}_${attackingTeam}`,
      name: this.variant.name,
      movementType: 'ground',
      size: this.size,
      aggro: this.game.players[attackingTeam].huntLevel,
      armor: this.armor,
      magicResist: this.magicResist,
      atk: NEUTRAL_DRAGON_STATS.basicDamage * this.variant.damageMultiplier,
      apt: 0,
      force: 0,
      movement: 0,
      mass: NEUTRAL_DRAGON_STATS.mass,
      acPerTurn: 0,
      hp: NEUTRAL_DRAGON_STATS.hp,
      flatArmorPen: this.variant.flatArmorPen,
      flatMagicPen: this.variant.flatMagicPen,
      isNeutralMonster: true,
    };
    const target = {
      isNeutralDragonTarget: true,
      dragon,
      attackingTeam,
      x: this.x,
      y: this.y,
      radius: this.radius,
      collisionRadius: this.radius,
      size: this.size,
      team: 1 - attackingTeam,
      stats,
      get effects() { return []; },
      set effects(_value) {},
      get hp() { return dragon.alive ? dragon.bars[attackingTeam].hp : 0; },
      set hp(value) { dragon.bars[attackingTeam].hp = value; },
      get maxHp() { return dragon.bars[attackingTeam].maxHp; },
      get armor() { return dragon.armor; },
      get magicResist() { return dragon.magicResist; },
      get shield() { return dragon.bars[attackingTeam].shield; },
      get damageBarHp() { return dragon.bars[attackingTeam].damageBarHp; },
      set damageBarHp(value) { dragon.bars[attackingTeam].damageBarHp = value; },
      get damageBarUntil() { return dragon.bars[attackingTeam].damageBarUntil; },
      set damageBarUntil(value) { dragon.bars[attackingTeam].damageBarUntil = value; },
      takeDamage(amount) {
        const bar = dragon.bars[attackingTeam];
        if (bar.shield > 0) {
          const shieldDamage = Math.min(bar.shield, amount);
          bar.shield -= shieldDamage;
          return amount - shieldDamage;
        }
        bar.hp -= amount;
        return amount;
      },
      addEffect(_effect) { return false; },
      get aggro() { return dragon.game.players[attackingTeam].huntLevel; },
    };
    return target;
  }

  get armor() { return NEUTRAL_DRAGON_STATS.armor + this.variant.armorBonus; }
  get magicResist() { return NEUTRAL_DRAGON_STATS.magicResist + this.variant.magicResistBonus; }
  targetFor(team) {
    if (!this.alive) return null;
    this.targets[team].stats.aggro = this.game.players[team].huntLevel;
    return this.targets[team];
  }
  damageProxyForTeam(team) {
    const proxy = Object.create(this.targets[team]);
    Object.defineProperty(proxy, 'team', { configurable: true, enumerable: true, value: team });
    return proxy;
  }
  isEnragedAgainst(team, turn = this.game.turns.turnNumber) {
    const lastDamageTurn = this.lastDamageTurnByTeam[team];
    return this.alive && lastDamageTurn !== null && turn - lastDamageTurn < NEUTRAL_DRAGON_STATS.angerDurationTurns;
  }
  isEnraged(turn = this.game.turns.turnNumber) {
    return this.isEnragedAgainst(0, turn) || this.isEnragedAgainst(1, turn);
  }
  recordDamage(team, turn = this.game.turns.turnNumber) {
    if (team === 0 || team === 1) this.lastDamageTurnByTeam[team] = turn;
  }
  selectFocus(team) {
    const candidates = this.game.board.troops.filter((unit) =>
      unit.team === team && unit.hp > 0 && !unit.burrowed &&
      Math.hypot(unit.x - this.x, unit.y - this.y) - unit.collisionRadius - this.radius <= NEUTRAL_DRAGON_STATS.range,
    );
    const aggroAdjustedDistance = (unit) => {
      const aggro = Math.max(0.01, unit.aggro ?? unit.stats?.aggro ?? 1);
      return Math.max(0, Math.hypot(unit.x - this.x, unit.y - this.y) - unit.collisionRadius - this.radius) / aggro;
    };
    const current = this.focusByTeam[team];
    if (current && candidates.includes(current)) return current;
    this.focusByTeam[team] = candidates.sort((a, b) => aggroAdjustedDistance(a) - aggroAdjustedDistance(b))[0] || null;
    return this.focusByTeam[team];
  }
  damageTeamAtIsland(team, game) {
    const primary = this.selectFocus(team);
    if (!primary) return false;
    const baseDamage = NEUTRAL_DRAGON_STATS.basicDamage * this.variant.damageMultiplier;
    const radius = NEUTRAL_DRAGON_STATS.splashRadius * this.variant.zoneRadiusMultiplier;
    const source = this.attackSource(team);
    const projectile = game.startBasicAttackAnimation(source, primary, { damageType: 'physical' });
    projectile.onProjectileImpact = () => {
      const impactX = primary.x;
      const impactY = primary.y;
      const nearby = game.board.troops.filter((unit) =>
        unit !== primary && unit.team === team && unit.hp > 0 && !unit.burrowed &&
        Math.hypot(unit.x - impactX, unit.y - impactY) <= radius + unit.collisionRadius,
      );
      const victims = [primary, ...nearby];
      game.showDamageArea({ x: impactX, y: impactY, radius, team: 1 - team, neutralDragon: true });
      for (let index = 0; index < victims.length; index++) {
        const target = victims[index];
        if (target.hp <= 0) continue;
        const fixedRaw = baseDamage * (index === 0 ? 1 : NEUTRAL_DRAGON_STATS.splashFixedDamageFraction);
        const hpRaw = target.hp * NEUTRAL_DRAGON_STATS.currentHpMagicDamageFraction * this.variant.damageMultiplier;
        this.applyDragonDamage(game, target, fixedRaw, 'physical', index > 0);
        this.applyDragonDamage(game, target, hpRaw, 'magic', index > 0);
        if (this.variant.waterSlow && target.hp > 0) {
          target.addEffect({ id: `neutral-dragon-water-${team}`, type: 'move-speed', displayLabel: 'Water Dragon slow', multiplier: 0.75, remainingTurns: 4 });
          target.addEffect({ id: `neutral-dragon-water-ac-${team}`, type: 'ac-generation', displayLabel: 'Water Dragon drain', multiplier: 0.75, remainingTurns: 4 });
        }
      }
      game.addEvent(`${this.variant.name} attacked ${game.teamName(team)}${nearby.length ? ` and splashed ${nearby.length} nearby unit(s)` : ''}.`, team);
      game.board.removeDefeated();
      for (const player of game.players) player.units = player.units.filter((unit) => unit.hp > 0);
      game.resolveStructureOutcomes();
    };
    return true;
  }
  attackSource(targetTeam) {
    return {
      isNeutralDragonSource: true,
      dragon: this,
      team: -1,
      stats: {
        id: NEUTRAL_DRAGON_STATS.id,
        name: this.variant.name,
        movementType: 'ground',
        attackStyle: 'ranged',
        flatArmorPen: this.variant.flatArmorPen,
        flatMagicPen: this.variant.flatMagicPen,
        magicPenPercent: 0,
      },
      size: this.size,
      collisionRadius: this.radius,
      x: this.x,
      y: this.y,
    };
  }
  applyDragonDamage(game, target, raw, damageType, splash) {
    const resistance = damageType === 'physical' ? target.armor : target.magicResist;
    const flatPen = damageType === 'physical' ? this.variant.flatArmorPen : this.variant.flatMagicPen;
    const damage = Math.round(applyResistance(raw, resistance, damageType, flatPen));
    game.applyDamage(target, damage, this.attackSource(target.team), {
      ranged: true,
      damageType,
      neutralDragonAttack: true,
      mitigationRatio: raw > 0 ? Math.min(1, damage / raw) : 1,
      hitByDragon: true,
    });
  }
  markDefeated(killerTeam) {
    if (!this.alive) return false;
    this.alive = false;
    this.killerTeam = killerTeam;
    this.onDefeated?.(this, killerTeam);
    const rewards = this.game.players[killerTeam].recordDragonKill(this.variant.id);
    this.game.players[killerTeam].awardHuntXp(NEUTRAL_DRAGON_STATS.teamXpPerKill);
    this.game.neutralDragonRespawnAt = this.game.turns.turnNumber + GAME_PARAMS.neutralDragon.respawnDelayTurns;
    this.game.neutralDragonNextVariantIndex = (this.variantIndex + 1) % NEUTRAL_DRAGON_STATS.variants.length;
    this.game.announceNeutralDragon(this, 'defeat');
    const setReward = rewards?.completedSets
      ? ` and completed ${rewards.completedSets} elemental set${rewards.completedSets === 1 ? '' : 's'} (+1 stack of every element per set)`
      : '';
    this.game.addEvent(
      `${this.game.teamName(killerTeam)} gained ${rewards?.earnedStacks || 1} ${this.variant.id} stack${rewards?.earnedStacks === 1 ? '' : 's'}${setReward}, ${NEUTRAL_DRAGON_STATS.teamXpPerKill} Hunting XP; the dragon returns in ${GAME_PARAMS.neutralDragon.respawnDelayTurns} turns.`,
      killerTeam,
    );
    return true;
  }
}

export { NEUTRAL_DRAGON_STATS };
