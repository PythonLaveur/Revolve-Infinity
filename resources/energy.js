import { GAME_PARAMS } from '../stats/constants/index.js';

const ENERGY = GAME_PARAMS.energy;

export const EnergyResolutionSystem = (Base) => class EnergyResolutionSystem extends Base {
  energyDisplayValue(unit, now = Date.now()) {
    const animation = unit?.energyBarAnimation;
    if (!animation) return Number(unit?.energy) || 0;
    const progress = Math.max(0, Math.min(1, (now - animation.startedAt) / animation.durationMs));
    const eased = progress * progress * (3 - 2 * progress);
    const value = animation.from + (animation.to - animation.from) * eased;
    if (progress >= 1) unit.energyBarAnimation = null;
    return value;
  }

  setEnergy(unit, value, kind) {
    if (!unit?.stats?.usesEnergy) return 0;
    const maximum = ENERGY.maximum;
    const previous = Math.max(0, Math.min(maximum, Number(unit.energy) || 0));
    const next = Math.max(0, Math.min(maximum, Number(value) || 0));
    const change = next - previous;
    if (Math.abs(change) < 1e-9) return 0;

    const now = Date.now();
    const from = this.energyDisplayValue(unit, now);
    unit.energy = next;
    unit.energyBarAnimation = {
      from,
      to: next,
      startedAt: now,
      durationMs: ENERGY.barAnimationSeconds * 1000,
    };
    this.damageNumbers.push({
      kind,
      x: unit.x,
      y: unit.y - (unit.collisionRadius || 14) - 7,
      amount: Math.round(Math.abs(change) * 10) / 10,
      createdAt: now,
      direction: Math.random() < 0.5 ? -1 : 1,
    });
    if (this.damageNumbers.length > 80) this.damageNumbers.splice(0, this.damageNumbers.length - 80);
    return change;
  }

  gainEnergy(unit, amount, _source = null) {
    const baseGain = Math.max(0, Number(amount) || 0);
    const gainMultiplier = unit?.effects?.reduce((multiplier, effect) =>
      multiplier * (Number(effect.energyGainMultiplier) || 1), 1) ?? 1;
    const gained = baseGain * gainMultiplier;
    if (!unit?.stats?.usesEnergy || gained <= 0) return 0;
    unit.energyGeneratedThisTurn = true;
    unit.energyIdleTurns = 0;
    return this.setEnergy(unit, (Number(unit.energy) || 0) + gained, 'energy-gain');
  }

  loseEnergy(unit, amount, _source = null) {
    const lost = Math.max(0, Number(amount) || 0);
    if (!unit?.stats?.usesEnergy || lost <= 0) return 0;
    return -this.setEnergy(unit, (Number(unit.energy) || 0) - lost, 'energy-loss');
  }

  consumeEnergy(unit, amount = unit?.energy, _source = null) {
    const consumed = Math.max(0, Number(amount) || 0);
    if (!unit?.stats?.usesEnergy || consumed <= 0) return 0;
    return -this.setEnergy(unit, (Number(unit.energy) || 0) - consumed, 'energy-consumption');
  }

  finishEnergyTurn(unit) {
    if (!unit?.stats?.usesEnergy) return;
    if (unit.energyGeneratedThisTurn) unit.energyIdleTurns = 0;
    else {
      unit.energyIdleTurns += 1;
      if (unit.energyIdleTurns > ENERGY.idleGraceTurns)
        this.loseEnergy(unit, ENERGY.idleLossPerTurn, 'idle-decay');
    }
    unit.energyGeneratedThisTurn = false;
  }
};

export { ENERGY as ENERGY_RULES };
