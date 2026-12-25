import { GAME_PARAMS } from '../stats/constants/index.js';
import { NEUTRAL_DRAGON_STATS } from '../stats/dragons/dragon.js';
import { Deck } from './cards/deck.js';
import { Hand } from './cards/hand.js';
import { ACADEMY_LEVEL_COSTS, ACADEMY_MAX_LEVEL, academyUpgradeById } from '../academy/academy.js';

export const RESOURCE_STATS = {
  hunt: { min: 0, max: 2, step: 0.5, startingValue: 0, apPerStep: 25 },
  teamXpBarMaximum: 2000,
};

// Owns one team's spendable resources, card hands, and Hunt progression.
export class Player {
  constructor(team) {
    this.team = team;
    this.ink = GAME_PARAMS.economy.startingInk;
    this._ap = GAME_PARAMS.economy.startingAP;
    this.heroDeck = new Deck([]);
    this.abilityDeck = new Deck([]);
    this.heroHand = new Hand(this.heroDeck, GAME_PARAMS.hands.heroCards);
    this.abilityHand = new Hand(this.abilityDeck, GAME_PARAMS.hands.abilityCards);
    this.units = [];
    this.huntLevel = RESOURCE_STATS.hunt.startingValue;
    this.huntXp = 0;
    this.academyHeroes = Object.create(null);
    this.pendingDeploymentEffects = [];
    this.zvenkoPermanentArmor = Object.create(null);
    this.zvenkoPermanentArmorIcons = Object.create(null);
    this.zvenkoInkFraction = 0;
    this.dragonKillsByElement = Object.fromEntries(NEUTRAL_DRAGON_STATS.teamBuffs.map(({ id }) => [id, 0]));
    this.dragonStacks = Object.fromEntries(NEUTRAL_DRAGON_STATS.teamBuffs.map(({ id }) => [id, 0]));
    this.completedDragonSets = 0;
  }

  get ap() { return this._ap; }
  set ap(value) {
    const previous = this._ap || 0;
    this._ap = Math.max(0, Number(value) || 0);
    const spent = Math.max(0, previous - this._ap);
    if (spent > 0) this.game?.onAPSpent?.(this.team, spent);
  }

  generate() {
    this.ink = Math.min(GAME_PARAMS.economy.maxInk, this.ink + GAME_PARAMS.economy.inkPerTurn);
    this.ap = Math.min(GAME_PARAMS.economy.maxAP, this.ap + GAME_PARAMS.economy.APPerTurn);
  }

  loseInk(amount) {
    const lost = Math.min(Math.max(0, Number(this.ink) || 0), Math.max(0, Number(amount) || 0));
    this.ink -= lost;
    return lost;
  }

  gainInk(amount) {
    const gained = Math.max(0, Number(amount) || 0);
    const previous = this.ink;
    this.ink = Math.min(GAME_PARAMS.economy.maxInk, this.ink + gained);
    return this.ink - previous;
  }

  setHuntLevel(requestedLevel) {
    const config = RESOURCE_STATS.hunt;
    const level = Math.max(config.min, Math.min(config.max, Math.round(requestedLevel / config.step) * config.step));
    const steps = Math.round(Math.abs(level - this.huntLevel) / config.step);
    const cost = steps * config.apPerStep;
    if (this.ap < cost) return { success: false, level, cost };
    this.ap -= cost;
    this.huntLevel = level;
    return { success: true, level, cost };
  }

  awardHuntXp(amount) {
    this.huntXp = Math.min(RESOURCE_STATS.teamXpBarMaximum, this.huntXp + Math.max(0, amount));
    return this.huntXp;
  }

  queueDeploymentEffect(heroId, effect) {
    if (!heroId) throw new Error('A queued deployment effect requires a hero id.');
    if (!effect?.id) throw new Error('A queued deployment effect requires an id.');
    this.pendingDeploymentEffects.push({ heroId, effect: { ...effect } });
  }

  consumeDeploymentEffects(heroId) {
    const effects = [];
    this.pendingDeploymentEffects = this.pendingDeploymentEffects.filter((queued) => {
      if (queued.heroId !== heroId) return true;
      effects.push(queued.effect);
      return false;
    });
    return effects;
  }

  academyProgress(heroId) {
    return this.academyHeroes[heroId] || { level: 1, upgradeIds: [] };
  }

  purchaseAcademyUpgrade(heroId, upgradeId) {
    const inDeck = [...this.heroDeck.cards, ...this.heroHand.cards]
      .some((card) => card.troopId === heroId);
    const upgrade = academyUpgradeById(upgradeId);
    if (!inDeck || !upgrade) return { success: false, reason: 'invalid' };
    const current = this.academyProgress(heroId);
    if (current.upgradeIds.includes(upgradeId)) return { success: false, reason: 'owned' };
    if (current.level >= ACADEMY_MAX_LEVEL) return { success: false, reason: 'max-level' };
    const cost = ACADEMY_LEVEL_COSTS[current.level - 1];
    if (this.huntXp < cost) return { success: false, reason: 'not-enough-xp', cost };
    this.huntXp -= cost;
    this.academyHeroes[heroId] = {
      level: current.level + 1,
      upgradeIds: [...current.upgradeIds, upgradeId],
    };
    return { success: true, cost, level: current.level + 1 };
  }

  recordDragonKill(element) {
    if (!(element in this.dragonKillsByElement)) return null;
    const priorKills = this.dragonKillsByElement[element];
    const earnedStacks = priorKills + 1;
    this.dragonKillsByElement[element] += 1;
    this.dragonStacks[element] += earnedStacks;

    const completeSets = Math.min(...Object.values(this.dragonStacks));
    const newSets = Math.max(0, completeSets - this.completedDragonSets);
    if (newSets) {
      for (const buff of NEUTRAL_DRAGON_STATS.teamBuffs)
        this.dragonStacks[buff.id] += newSets;
      // Mark the stacks granted by a set as already accounted for, preventing
      // the reward from recursively creating another set on the next kill.
      this.completedDragonSets = completeSets + newSets;
    }
    return { earnedStacks, completedSets: newSets, stacks: { ...this.dragonStacks } };
  }
}
