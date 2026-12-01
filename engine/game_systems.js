import { CombatSystem } from './combat_system.js';
import { DamageResolutionSystem } from './damage_resolution.js';
import { DeploymentSystem } from './deployment_system.js';
import { ManualMovementSystem } from './manual_movement.js';
import { AutomaticCombatSystem } from './automatic_combat.js';
import { AbilityResolutionSystem } from './ability_resolution.js';
import { ArenaSystem } from './arena_system.js';
import { NeutralDragonSystem } from './jungle/dragon_system.js';
import { TurnMovementSystem } from './turn_movement.js';
import { FrameUpdateSystem } from './frame_update.js';
import { AcademySystem } from './academy_system.js';
import { JungleSystem } from './jungle/system.js';

// These systems share the Game instance as their context, while keeping each
// gameplay domain in its own module. Game itself remains the match coordinator.
class GameState {}

const WithDamageResolution = DamageResolutionSystem(GameState);
const WithCombat = CombatSystem(WithDamageResolution);
const WithDeployment = DeploymentSystem(WithCombat);
const WithManualMovement = ManualMovementSystem(WithDeployment);
const WithAutomaticCombat = AutomaticCombatSystem(WithManualMovement);
const WithAbilityResolution = AbilityResolutionSystem(WithAutomaticCombat);
const WithArena = ArenaSystem(WithAbilityResolution);
const WithNeutralDragon = NeutralDragonSystem(WithArena);
const WithJungle = JungleSystem(WithNeutralDragon);
const WithTurnMovement = TurnMovementSystem(WithJungle);
const WithAcademy = AcademySystem(WithTurnMovement);

export class GameSystems extends FrameUpdateSystem(WithAcademy) {}
