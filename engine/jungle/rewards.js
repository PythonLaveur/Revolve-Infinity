import { GAME_PARAMS } from '../../data/game_parameters.js';

export function grantJungleReward(player, rewards = {}) {
  if (!player) return;
  if (rewards.teamXp) player.awardHuntXp(rewards.teamXp);
  if (rewards.ink) player.elixir = Math.min(GAME_PARAMS.economy.maxElixir, player.elixir + rewards.ink);
  if (rewards.ap) player.ap = Math.min(GAME_PARAMS.economy.maxAP, player.ap + rewards.ap);
}

export function rewardCampClear(camp, killer, killerPlayer, stats, rewardId = stats.id) {
  if (!killerPlayer || camp.rewardGranted || camp.aliveMonsters.some((unit) => unit.hp > 0)) return false;
  camp.rewardGranted = true;
  grantJungleReward(killerPlayer, stats.rewards);
  applyJungleKillerBuff(killer, stats.killerBuff, `jungle-${rewardId}-${camp.id}`);
  const amounts = [
    stats.rewards?.teamXp ? `${stats.rewards.teamXp} team XP` : null,
    stats.rewards?.ink ? `${stats.rewards.ink} Ink` : null,
    stats.rewards?.ap ? `${stats.rewards.ap} AP` : null,
  ].filter(Boolean);
  if (amounts.length)
    camp.game.addEvent(`${stats.name} camp reward: ${amounts.join(', ')}.`, killerPlayer.team);
  return true;
}

export function applyJungleKillerBuff(killer, buff, id, stacks = null) {
  if (!killer?.addEffect || !buff) return;
  const iconByBuff = {
    'flat-penetration': '⌖',
    'aoe-radius': '✹',
    'basic-slow': '❄',
    defense: '⬟',
    'damage-delay': '◷',
    'death-explosion': '☠',
  };
  if (buff.type === 'flat-penetration') {
    killer.stats.flatArmorPen = (killer.stats.flatArmorPen || 0) + buff.armor;
    killer.stats.flatMagicPen = (killer.stats.flatMagicPen || 0) + buff.magic;
    killer.addEffect({
      id,
      type: 'jungle-buff',
      isJungleBuff: true,
      icon: iconByBuff[buff.type],
      displayLabel: `Jungle reward: +${buff.armor} armor pen / +${buff.magic} magic pen`,
    });
    return;
  }
  const effect = {
    id,
    isJungleBuff: true,
    icon: iconByBuff[buff.type] || '✦',
    displayLabel: `Jungle reward: ${buff.type}`,
  };
  if (buff.type === 'aoe-radius') effect.statModifiers = { areaRadius: 1 + buff.amount };
  if (buff.type === 'basic-slow') Object.assign(effect, { type: 'jungle-basic-slow', amount: buff.amount });
  if (buff.type === 'defense') Object.assign(effect, { type: 'defense', armor: buff.armor, magicResist: buff.magicResist });
  if (buff.type === 'damage-delay') Object.assign(effect, {
    type: 'jungle-damage-delay',
    fraction: buff.fraction,
    duration: buff.duration,
  });
  if (buff.type === 'death-explosion') Object.assign(effect, {
    type: 'jungle-death-explosion',
    damageFractionPerStack: buff.damageFractionPerStack,
    radius: buff.radius,
  });
  if (stacks !== null) {
    const existing = killer.effects.find((active) => active.id === id);
    effect.stacks = existing ? (existing.stacks || 1) + stacks : stacks;
  }
  killer.addEffect(effect);
}
