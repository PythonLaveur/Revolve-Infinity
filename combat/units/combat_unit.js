import { EffectSystem } from '../effects/system.js';

/** Shared status and combat-state behavior for troops, minions and structures. */
export class CombatUnit {
  constructor() {
    this.effects = [];
    this.focus = null;
    this.stunned = false;
    this.ac = 0;
    this.game = null;
  }

  get acGenerationMultiplier() {
    const owner = this.stats?.acGenerationOwner ? this.summonedBy : this;
    const resource = Math.max(0, Number(owner?.energy) || 0);
    const bonus = Math.min(
      Number(this.stats?.acGenerationBonusMaximum ?? Infinity),
      resource * Number(this.stats?.acGenerationBonusPerEnergy ?? 0),
    );
    return this.effects
      .filter((effect) => effect.type === 'ac-generation')
      .reduce((multiplier, effect) => multiplier * (
        Number.isFinite(Number(effect.multiplier)) ? Number(effect.multiplier) : 1
      ), 1 + bonus);
  }

  addEffect(effect) {
    return EffectSystem.apply(this, effect);
  }

  tickEffects() {
    EffectSystem.tickTurns(this);
  }

  tickTimedEffects(seconds) {
    EffectSystem.tickTime(this, seconds);
  }
}
