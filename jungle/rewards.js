import { GAME_PARAMS } from '../stats/constants/index.js';

export function grantJungleReward(player, rewards = {}) {
  if (!player) return;
  if (rewards.teamXp) player.awardHuntXp(rewards.teamXp);
  if (rewards.ink) player.ink = Math.min(GAME_PARAMS.economy.maxInk, player.ink + rewards.ink);
  if (rewards.ap) player.ap = Math.min(GAME_PARAMS.economy.maxAP, player.ap + rewards.ap);
}

export function rewardMonsterKill(camp, killer, killerPlayer, stats, { grantBuff = true } = {}) {
  if (!killerPlayer) return false;
  grantJungleReward(killerPlayer, stats.rewards);
  if (grantBuff && stats.killerBuff)
    applyJungleKillerBuff(killer, stats.killerBuff, `jungle-${stats.id}-${camp.id}`);
  const amounts = [
    stats.rewards?.teamXp ? `${stats.rewards.teamXp} team XP` : null,
    stats.rewards?.ink ? `${stats.rewards.ink} Ink` : null,
    stats.rewards?.ap ? `${stats.rewards.ap} AP` : null,
  ].filter(Boolean);
  if (amounts.length) camp.game.addEvent(`${stats.name} reward: ${amounts.join(', ')}.`, killerPlayer.team);
  return true;
}

export function rewardCampClear(camp, killer, killerPlayer, stats) {
  if (!killerPlayer || camp.rewardGranted || camp.aliveOriginalMonsters.length > 0) return false;
  camp.rewardGranted = true;
  rewardMonsterKill(camp, killer, killerPlayer, stats, { grantBuff: true });
  return true;
}

export function applyJungleKillerBuff(killer, buff, id, stacks = null) {
  if (!killer?.addEffect || !buff) return null;
  const icons = {
    'inactivity-virtue': '◷', tenacity: '⌁', 'aoe-radius': '✹',
    authenticity: '✧', 'percent-penetration': '⌖', 'conditional-defense': '⬟', 'death-heal': '✚',
  };
  const existing = killer.effects.find((effect) => effect.id === id);
  if (buff.type === 'authenticity') {
    const stackCount = Math.min(buff.maxStacks || 4, (existing?.stacks || 0) + (stacks || 1));
    if (existing) {
      existing.stacks = stackCount;
      return existing;
    }
    return killer.addEffect({
      id, type: 'jungle-authenticity', isJungleBuff: true, icon: icons.authenticity,
      displayLabel: `Authenticity: ${stackCount}/${buff.maxStacks} stacks (+3% AD, APT, Strength per stack)`,
      stacks: stackCount, modifierKey: 'jungle-authenticity', statModifiers: buff.statModifiers,
    });
  }
  const effect = {
    id, isJungleBuff: true, category: 'buff', icon: icons[buff.type] || '✦',
    displayLabel: `Jungle virtue: ${buff.type}`,
  };
  if (buff.type === 'inactivity-virtue') Object.assign(effect, {
    type: 'ac-generation', multiplier: 1, remainingTurns: undefined,
    inactivityTracker: true, idleTurns: 0, active: false, thresholdTurns: buff.turns,
    acGenerationMultiplier: buff.acGenerationMultiplier, movementMultiplier: buff.movementMultiplier,
    displayLabel: `Moving On: +${Math.round((buff.acGenerationMultiplier - 1) * 100)}% AC generation and movement after ${buff.turns} quiet turns`,
  });
  if (buff.type === 'tenacity') Object.assign(effect, {
    type: 'jungle-tenacity', amount: buff.amount, remainingTurns: undefined,
    displayLabel: `Peace of Mind: +${buff.amount} tenacity`,
  });
  if (buff.type === 'aoe-radius') Object.assign(effect, {
    type: 'jungle-buff', remainingTurns: undefined, statModifiers: { areaRadius: 1 + buff.amount },
    displayLabel: `Open Heart: +${Math.round(buff.amount * 100)}% area radius`,
  });
  if (buff.type === 'percent-penetration') Object.assign(effect, {
    type: 'jungle-penetration', armorPenPercent: buff.armor, magicPenPercent: buff.magic,
    displayLabel: `Honesty: +${buff.armor}% armor and magic penetration`,
  });
  if (buff.type === 'conditional-defense') Object.assign(effect, {
    type: 'defense', armor: buff.armor, magicResist: buff.magicResist,
    conditionalRadius: buff.radius, isolatedMultiplier: buff.isolatedMultiplier,
    displayLabel: `Independence: +${buff.armor} armor and magic resistance, doubled when isolated`,
  });
  if (buff.type === 'death-heal') Object.assign(effect, {
    type: 'jungle-death-heal', radius: buff.radius, fractionOfMaxHp: buff.fractionOfMaxHp,
    displayLabel: `Selflessness: heals allied heroes within ${buff.radius} for ${Math.round(buff.fractionOfMaxHp * 100)}% max HP when you die`,
  });
  if (existing) Object.assign(existing, effect);
  else killer.addEffect(effect);
  return killer.effects.find((active) => active.id === id) || null;
}

export function tickJungleInactivityBuffs(game, team) {
  for (const unit of game.players[team]?.units || []) {
    for (const effect of unit.effects.filter((active) => active.inactivityTracker)) {
      if (unit.jungleLastCombatTurn === game.turns.turnNumber) effect.idleTurns = 0;
      else effect.idleTurns += 1;
      const active = effect.idleTurns >= effect.thresholdTurns;
      effect.active = active;
      effect.multiplier = active ? effect.acGenerationMultiplier : 1;
      effect.statModifiers = { movement: active ? effect.movementMultiplier : 1 };
    }
  }
}
