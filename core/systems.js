import { CombatSystem } from '../combat/combat_system.js';
import { DamageResolutionSystem } from '../combat/damage_resolution.js';
import { DeploymentSystem } from './player/deployment.js';
import { ManualMovementSystem } from './player/manual_movement.js';
import { AutomaticCombatSystem } from '../combat/automatic_combat.js';
import { AbilityResolutionSystem } from '../combat/abilities/resolution.js';
import { ArenaSystem } from '../map/arena_system.js';
import { NeutralDragonSystem } from '../jungle/dragons/system.js';
import { TurnMovementSystem } from './movement/automatic_movement.js';
import { FrameUpdateSystem } from './frame_update.js';
import { AcademySystem } from '../academy/system.js';
import { JungleSystem } from '../jungle/system.js';
import { EnergyResolutionSystem } from '../resources/energy.js';

// These systems share the Game instance as their context, while keeping each
// gameplay domain in its own module. Game itself remains the match coordinator.
class GameState {}

const WithEnergy = EnergyResolutionSystem(GameState);
const WithDamageResolution = DamageResolutionSystem(WithEnergy);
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
