import { HERO_STATS, EAGLE_STATS, PASSIVE_STATS } from '../../stats/heroes/trump/index.js';
import { Troop } from '../../combat/units/troop.js';
import { deploymentCompanionPositions } from '../../core/player/deployment_formation.js';

export const heroId = 'trump';

export function onDeployed(game, trump) {
  if (trump.stats.id !== heroId || trump.trumpEaglesSpawned) return;
  trump.trumpEaglesSpawned = true;
  for (const position of deploymentCompanionPositions(HERO_STATS, trump.x, trump.y, trump.team)) {
    const eagle = new Troop(EAGLE_STATS, trump.team, position.x, position.y);
    eagle.summonedBy = trump;
    eagle.isTrumpEagle = true;
    eagle.ownerHeroId = heroId;
    game.addTroop(eagle, { resolve: true, deploymentStun: true });
  }
}

function transferMount(game, trump) {
  const candidates = game.board.troops.filter((unit) => unit.isTrumpEagle && unit.summonedBy === trump && unit.hp > 0 &&
    Math.hypot(unit.x - trump.x, unit.y - trump.y) <= PASSIVE_STATS.mountTransferRange);
  const mount = candidates.sort((a, b) => Math.hypot(a.x - trump.x, a.y - trump.y) - Math.hypot(b.x - trump.x, b.y - trump.y))[0];
  if (!mount) return false;
  // Keep the hero entity and its card/ability ownership stable while transferring
  // the current mount's health and position to it.
  trump.x = mount.x;
  trump.y = mount.y;
  trump.hp = mount.hp;
  trump.maxHp = mount.maxHp;
  game.board.troops = game.board.troops.filter((unit) => unit !== mount);
  game.players[trump.team].units = game.players[trump.team].units.filter((unit) => unit !== mount);
  game.gainEnergy(trump, PASSIVE_STATS.energyOnMountTransfer, 'trump-mount-transfer');
  game.addEvent('Too Big to Fail: Trump transferred to a surviving eagle.', trump.team);
  return true;
}

export function onHealthDamage(game, trump, target, _source, _amount) {
  if (trump.stats.id !== heroId || target !== trump || trump.hp > 0) return;
  if (transferMount(game, trump)) trump.hp = Math.max(1, trump.hp);
}

export default function createPassiveBehavior() { return { onDeployed, onHealthDamage }; }
