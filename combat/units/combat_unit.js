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
    const base = this.effects
      .filter((effect) => effect.type === 'ac-generation' || Number.isFinite(Number(effect.acGenerationMultiplier)))
      .reduce((multiplier, effect) => multiplier * (
        Number.isFinite(Number(effect.multiplier)) ? Number(effect.multiplier) :
          Number.isFinite(Number(effect.acGenerationMultiplier)) ? Number(effect.acGenerationMultiplier) : 1
      ), 1 + bonus);
    return base * (1 + this.effects.reduce((total, effect) => total + (Number(effect.acGenerationBonusFraction) || 0), 0));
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
