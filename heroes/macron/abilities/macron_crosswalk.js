import { AbilityCard } from '../../../resources/cards/ability_card.js';

export const abilityId = 'macron_crosswalk';
const JOB_ID = 'macron_job';

export function castAbility(game, macron, data, context) {
  if (data.id !== abilityId) return;
  const end = { x: context.x, y: context.y };
  const length = Math.hypot(end.x - macron.x, end.y - macron.y);
  if (length > data.range) {
    end.x = macron.x + (end.x - macron.x) / length * data.range;
    end.y = macron.y + (end.y - macron.y) / length * data.range;
  }
  const radius = macron.collisionRadius;
  end.x = Math.max(radius, Math.min(game.board.width - radius, end.x));
  end.y = Math.max(radius, Math.min(game.board.height - radius, end.y));
  const start = { x: macron.x, y: macron.y };
  const points = Math.max(2, Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / data.dashWaypointSpacing));
  const route = Array.from({ length: points + 1 }, (_, index) => ({ x: start.x + (end.x - start.x) * index / points, y: start.y + (end.y - start.y) * index / points }));
  macron.waypoints = route.slice(1);
  macron.ignoreUnitCollisions = true;
  macron.ignoreObstaclesDuringDash = true;
  macron.resolveUnitCollisionsOnStop = true;
  macron.macronCrosswalkAbilityId = abilityId;
  macron.macronCrosswalk = { start, end, width: data.crosswalkWidth, team: macron.team, ownerId: macron.id, expiresAt: game.turns.turnNumber + data.crosswalkDurationTurns };
  game.board.macronCrosswalks ||= [];
  game.board.macronCrosswalks.push(macron.macronCrosswalk);
  const card = new AbilityCard(game.abilities[JOB_ID]);
  card.expiresWithUnitId = macron.id;
  card.expiresAtTurn = game.turns.turnNumber + data.actionDurationTurns;
  game.players[macron.team].abilityHand.addTemporary(card);
  return { handled: true };
}

export function onDashComplete(_game, macron) {
  if (macron.macronCrosswalkAbilityId !== abilityId) return;
  macron.macronCrosswalkAbilityId = null;
  macron.ignoreUnitCollisions = false;
  macron.ignoreObstaclesDuringDash = false;
}

export function onTurnEnd(game) {
  if (!game.board.macronCrosswalks) return;
  game.board.macronCrosswalks = game.board.macronCrosswalks.filter((crossing) => crossing.expiresAt > game.turns.turnNumber);
}

export default { abilityId, castAbility, onDashComplete, onTurnEnd };
