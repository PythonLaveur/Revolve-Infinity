import { HERO_STATS } from '../../stats/heroes/eli/index.js';
import { spawnDolls } from './summons.js';

export const heroId = 'eli';

export function onDeployed(game, eli) {
  if (eli.stats.id !== heroId) return;
  for (const turret of game.board.turrets.filter((item) => item.team === eli.team && item.hp > 0)) {
    turret.addEffect({
      id: `eli-mechanical-affinity-${eli.id}`,
      type: 'attack-range',
      multiplier: HERO_STATS.passive.turretRangeMultiplier,
      remainingTurns: HERO_STATS.passive.turretBuffDuration,
      sourceUnit: eli,
      displayLabel: 'Affinité mécanique',
    });
    turret.addEffect({
      id: `eli-mechanical-affinity-damage-${eli.id}`,
      type: 'basic-attack-damage-type',
      damageType: HERO_STATS.passive.turretDamageType,
      remainingTurns: HERO_STATS.passive.turretBuffDuration,
      sourceUnit: eli,
      displayLabel: 'Attaques converties en dégâts bruts',
    });
  }
}

export function onBasicAttack(game, eli, _target, _damage, profile) {
  if (eli.stats.id !== heroId || profile.targetGroup !== 'none') return;
  if (eli.energy < HERO_STATS.passive.dollEnergyThreshold) return;
  game.consumeEnergy(eli, HERO_STATS.passive.dollEnergyThreshold, 'eli-doll-invocation');
  const startIndex = eli.eliDollCounter || 0;
  spawnDolls(game, eli, eli.x, eli.y, HERO_STATS.passive.dollsPerBurst, { startIndex });
  eli.eliDollCounter = (startIndex + HERO_STATS.passive.dollsPerBurst) % HERO_STATS.dollStats.ids.length;
  game.addEvent(`${eli.stats.name} invoked ${HERO_STATS.passive.dollsPerBurst} automaton dolls.`, eli.team);
}

export function onAttacked(game, eli, target, source) {
  if (eli.stats.id === heroId && source?.eliDoll && source.summonedBy === eli)
    target.eliDollHitTurn = game.turns.turnNumber;
}

export function onHealthDamage(game, eli, target) {
  if (eli.stats.id !== heroId) return;
  const turn = game.turns.turnNumber;
  if (target.eliDollHitTurn !== turn) return;
  if (target.hp > 0 || target.eliDollConvertedTurn === turn) return;
  const isHero = Boolean(game.stats[target.stats?.id]);
  const isLargeMinion = target.stats?.minionSize === 'large';
  if (!isHero && !isLargeMinion) return;
  target.eliDollConvertedTurn = turn;
  const startIndex = eli.eliDollCounter || 0;
  spawnDolls(game, eli, target.x, target.y, 1, { startIndex });
  eli.eliDollCounter = (startIndex + 1) % HERO_STATS.dollStats.ids.length;
  game.addEvent(`${target.stats?.name || 'A large minion'} was transformed into an automaton doll.`, eli.team);
}

export function attackLog(_game, eli) {
  return `${eli.stats.name} generated ${HERO_STATS.basicAttack.energyGain} energy`;
}

export default function createHeroBehavior() {
  return { heroId, onDeployed, onBasicAttack, onAttacked, onHealthDamage, attackLog };
}
