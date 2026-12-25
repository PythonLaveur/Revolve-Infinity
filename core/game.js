import { cast, applyAbilityArea, applyAbilityToTarget, teleportDestination, damageWithAbility, directionalAbilityTargets, applyDirectionalAbility, knockbackTarget } from '../combat/abilities/system.js';
import { findPath, isPathSegmentClear, moveAutomatically } from './movement/pathfinding.js';
import { TROOPS } from '../stats/troops.js';
import { SUMMONS } from '../stats/summons.js';
import { ABILITIES } from '../stats/abilities.js';
import { TroopStats } from '../combat/units/stats.js';
import { aggroAdjustedDistance } from '../combat/units/troop.js';
import { TroopCard } from '../resources/cards/troop_card.js';
import { AbilityCard } from '../resources/cards/ability_card.js';
import { Board } from '../map/board.js';
import { TurnManager } from './turn_manager.js';
import { Draft } from '../menu/draft.js';
import { CombatHistory } from '../combat/history.js';
import { loadHeroBehavior } from '../heroes/registry.js';
import { GAME_PARAMS } from '../stats/constants/index.js';
import { Player } from '../resources/player.js';
import { GameSystems } from './systems.js';
import { boundaryZoneEffectMultiplier } from '../map/boundary_zones.js';
import { isImmobileBuilding } from '../combat/units/stats.js';

const HERO_ABILITY_HOOKS = new Set([
  'validateAbility', 'getCastCosts', 'activateAbility', 'castAbility', 'onAbilityHit', 'onZoneHit', 'chainZone', 'onProjectileFrame',
  'onAreaEffectVisualComplete',
  'onAreaEffectFrame',
  'resolveDelayedStrike',
]);

export class Game extends GameSystems {
  constructor() {
    super();
    this.stats = Object.fromEntries([...TROOPS, ...SUMMONS].map((t) => [t.id, new TroopStats(t)]));
    this.abilities = Object.fromEntries(ABILITIES.map((a) => [a.id, a]));
    this.players = [new Player(0), new Player(1)];
    for (const player of this.players) player.game = this;
    this.phase = 'menu';
    this.draft = new Draft(TROOPS.filter((hero) => hero.isPlayableHero !== false).map((hero) => hero.id), {
      onPick: (team, heroId) => this.addDraftedHero(team, heroId),
      onComplete: () => this.finishHeroSetup('Draft complete. Blue takes the first turn.'),
    });
    this.board = new Board();
    this.board.setGame(this);
    this.turns = new TurnManager();
    this.score = [0, 0];
    this.winner = null;
    this.scoredTurrets = new Set();
    this.squadCounter = 1;
    this.shakeTimer = 0;
    this.events = [];
    this.message = 'Blue: deploy or act';
    this.beginningMovementQueue = null;
    this.history = new CombatHistory();
    this.damageNumbers = [];
    this.movementDiagnostics = [];
    this.meleeAttackAnimationIndex = 0;
    this.heroBehaviors = new Map();
    this.heroLoads = new Map();
    this.loadingProgress = { loaded: 0, total: 0 };
    this.neutralDragon = null;
    this.neutralDragonRespawnAt = GAME_PARAMS.neutralDragon.initialSpawnAfterTurns + 1;
    this.neutralDragonNextVariantIndex = 0;
    this.neutralDragonCollapseDelayLogged = false;
    this.initializeJungle();
  }
  teamName(team) {
    return team === 0 ? 'Blue' : 'Red';
  }
  startDraft() {
    if (this.phase !== 'menu') return false;
    this.phase = 'draft';
    return true;
  }
  startRandomMatch(random = Math.random) {
    if (this.phase !== 'menu') return false;
    const pool = TROOPS.filter((hero) => hero.isPlayableHero !== false).map((hero) => hero.id);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const teamSize = GAME_PARAMS.teamSize;
    const selected = pool.slice(0, teamSize * 2);
    for (let team = 0; team < 2; team++)
      for (const heroId of selected.slice(team * teamSize, (team + 1) * teamSize))
        this.addDraftedHero(team, heroId);
    this.phase = 'loading';
    this.finishHeroSetup('All Random match ready. Blue takes the first turn.');
    return true;
  }
  finishHeroSetup(message) {
    this.phase = 'loading';
    const loadingStartedAt = Date.now();
    const loads = [...this.heroLoads.values()];
    this.loadingProgress = { loaded: 0, total: loads.length };
    const trackedLoads = loads.map((load) => load.then(
      (value) => { this.loadingProgress.loaded += 1; return value; },
      (error) => { this.loadingProgress.loaded += 1; throw error; },
    ));
    Promise.allSettled(trackedLoads).then(async (results) => {
      const minimumLoadingMs = 450;
      const remainingLoadingMs = minimumLoadingMs - (Date.now() - loadingStartedAt);
      if (remainingLoadingMs > 0)
        await new Promise((resolve) => setTimeout(resolve, remainingLoadingMs));
      const failures = results.filter((result) => result.status === 'rejected');
      for (const player of this.players) {
        player.heroDeck.shuffle();
        player.abilityDeck.shuffle();
        player.heroHand.fill();
        player.abilityHand.fill();
      }
      this.phase = 'battle';
      this.turns.currentTeam = 0;
      this.startJungle();
      if (failures.length) {
        console.error('Failed to load selected hero behavior modules:', failures.map((result) => result.reason));
        this.addEvent(`${failures.length} hero behavior module(s) failed to load; the match will continue with generic behavior.`, null);
      } else this.addEvent(message, 0);
    });
  }
  surrender(team = this.turns.currentTeam) {
    if (this.phase !== 'battle' || this.winner !== null) return false;
    this.winner = 1 - team;
    this.addEvent(`${this.teamName(team)} surrendered. ${this.teamName(this.winner)} wins.`, team);
    return true;
  }
  addEvent(message, team = null) {
    this.message = message;
    this.events.push({ message, team });
  }
  addDraftedHero(team, heroId) {
    const player = this.players[team];
    const stats = this.stats[heroId];
    if (!player || !stats) return;
    player.heroDeck.cards.push(new TroopCard(stats));
    for (const ability of Object.values(this.abilities).filter((item) => item.troop === heroId && !item.temporaryActionOnly && !item.basicAttackOnly))
      player.abilityDeck.cards.push(new AbilityCard(ability));
    this.loadDraftedHeroBehavior(heroId);
    this.addEvent(`${this.teamName(team)} drafted ${stats.name}.`, team);
  }
  loadDraftedHeroBehavior(heroId) {
    if (this.heroLoads.has(heroId)) return this.heroLoads.get(heroId);
    const loading = loadHeroBehavior(heroId).then((behavior) => {
      this.heroBehaviors.set(heroId, behavior);
      return behavior;
    });
    this.heroLoads.set(heroId, loading);
    return loading;
  }
  applyHeroHook(troop, hook, ...args) {
    const abilities = this.abilities || {};
    let owner = troop;
    while (owner && !this.heroBehaviors.has(owner.stats?.id) && !this.heroLoads.has(owner.stats?.id))
      owner = owner.summonedBy;
    const heroId = owner?.stats?.id || troop?.stats?.id;
    const behavior = this.heroBehaviors.get(heroId);
    const abilityIds = new Set();
    const addAbilityId = (value) => {
      if (typeof value !== 'string') return;
      if (!this.abilities || abilities[value]) {
        abilityIds.add(value);
        return;
      }
      for (const knownId of Object.keys(abilities))
        if (value.startsWith(`${knownId}-`)) abilityIds.add(knownId);
    };
    const inspectAbilityContext = (value) => {
      if (!value || typeof value !== 'object') return;
      for (const key of ['id', 'abilityId', 'sourceActionId', 'sourceActionType', 'sourceAbilityId'])
        addAbilityId(value[key]);
      for (const [key, nested] of Object.entries(value)) {
        if (!/ability/i.test(key)) continue;
        if (typeof nested === 'string') addAbilityId(nested);
        else addAbilityId(nested?.abilityId);
      }
    };
    for (const arg of args) inspectAbilityContext(arg);
    if (!HERO_ABILITY_HOOKS.has(hook)) {
      for (const effect of troop?.effects || []) inspectAbilityContext(effect);
      for (const [key, value] of Object.entries(troop || {})) {
        if (!/ability/i.test(key)) continue;
        if (typeof value === 'string') addAbilityId(value);
        else addAbilityId(value?.abilityId);
      }
    }
    const invoke = (loaded) => {
      let passiveResult = loaded[hook]?.(this, troop, ...args);
      let abilityResult;
      const routedAbilityIds = new Set(abilityIds);
      if (!HERO_ABILITY_HOOKS.has(hook)) {
        // Lifecycle callbacks can be tied to runtime state instead of an
        // effect (for example a dash target or a building's summon role).
        // Let each owning module check its own state; modules for copied
        // abilities are also selected through the source IDs above.
        for (const [abilityId, module] of Object.entries(loaded.abilities || {}))
          if (typeof module?.[hook] === 'function') routedAbilityIds.add(abilityId);
      }
      for (const abilityId of routedAbilityIds) {
        const abilityOwnerId = abilities[abilityId]?.troop;
        const abilityOwner = this.heroBehaviors.get(abilityOwnerId) ||
          (loaded.heroId === abilityOwnerId ? loaded : null);
        const abilityHook = abilityOwner?.abilities?.[abilityId]?.[hook];
        if (typeof abilityHook !== 'function') continue;
        const result = abilityHook(this, troop, ...args);
        if (result === true || (abilityResult === undefined && result !== undefined)) abilityResult = result;
      }
      if (HERO_ABILITY_HOOKS.has(hook)) return abilityResult;
      if (passiveResult === undefined || passiveResult === false) return abilityResult ?? passiveResult;
      return passiveResult ?? abilityResult;
    };
    if (behavior) return invoke(behavior);
    const loading = this.heroLoads.get(heroId);
    if (loading) return loading.then(invoke);
    const abilityId = abilityIds.values().next().value;
    for (const routedId of abilityIds) {
      const abilityOwnerId = abilities[routedId]?.troop;
      const abilityBehavior = this.heroBehaviors.get(abilityOwnerId);
      const result = abilityBehavior?.abilities?.[routedId]?.[hook]?.(this, troop, ...args);
      if (result !== undefined) return result;
    }
    const abilityOwnerId = abilities[abilityId]?.troop;
    const abilityLoading = this.heroLoads.get(abilityOwnerId);
    return abilityLoading?.then((loaded) => loaded.abilities?.[abilityId]?.[hook]?.(this, troop, ...args));
  }
  notifyHeroHooks(hook, ...args) {
    return this.board.troops
      .filter((troop) => this.stats[troop.stats?.id])
      .map((troop) => this.applyHeroHook(troop, hook, ...args));
  }
  activeHeroes() {
    return this.board.troops.filter((troop) => this.stats[troop.stats?.id]);
  }
  chooseDraftHero(heroId) {
    return this.phase === 'draft' && this.draft.choose(heroId);
  }
  historyOf(unit) { return this.history.ensure(unit); }
  mostDamageDealer(unit) { return this.history.mostDamageDealer(unit); }
  alliesAttackedNear(unit, radius, sinceEventId = 0) {
    return this.history.allyAttackedWithin(unit, radius, sinceEventId);
  }
  matchSummary(team = null) { return this.history.summary(team); }
  recordMovementDiagnostic(type, unit = null, details = {}) {
    const position = unit && Number.isFinite(unit.x) && Number.isFinite(unit.y)
      ? { x: Number(unit.x.toFixed(2)), y: Number(unit.y.toFixed(2)) }
      : null;
    const focus = unit?.focus;
    const movementState = unit ? {
      id: unit.id ?? null,
      name: unit.stats?.name || unit.stats?.id || unit.name || 'unknown',
      position,
      hp: Number.isFinite(unit.hp) ? Number(unit.hp.toFixed(2)) : null,
      maxHp: Number.isFinite(unit.maxHp) ? Number(unit.maxHp.toFixed(2)) : null,
      collisionRadius: Number.isFinite(unit.collisionRadius) ? Number(unit.collisionRadius.toFixed(2)) : null,
      movementType: unit.stats?.movementType || unit.stats?.movementMode || 'ground',
      movementRemaining: Number.isFinite(unit.movementRemaining) ? Number(unit.movementRemaining.toFixed(2)) : null,
      availableMovement: Number.isFinite(unit.availableMovement) ? Number(unit.availableMovement.toFixed(2)) : null,
      movementSpeedMultiplier: Number.isFinite(unit.movementSpeedMultiplier) ? Number(unit.movementSpeedMultiplier.toFixed(3)) : null,
      movementBudget: Number.isFinite(unit.stats?.movement) ? unit.stats.movement : null,
      attackRange: Number.isFinite(unit.attackRange) ? Number(unit.attackRange.toFixed(2)) : null,
      sightRange: Number.isFinite(unit.sightRange) ? Number(unit.sightRange.toFixed(2)) : null,
      force: Number.isFinite(unit.effectiveAttributes?.force) ? Number(unit.effectiveAttributes.force.toFixed(2)) : null,
      mass: Number.isFinite(unit.mass) ? unit.mass : Number.isFinite(unit.stats?.mass) ? unit.stats.mass : null,
      ac: Number.isFinite(unit.ac) ? Number(unit.ac.toFixed(2)) : null,
      stunned: Boolean(unit.stunned),
      isMoving: typeof unit.isMoving === 'function' ? unit.isMoving() : null,
      focus: focus ? {
        id: focus.id ?? null,
        name: focus.stats?.name || focus.stats?.id || focus.name || focus.type || (focus.layer ? `${focus.layer} turret` : 'unknown'),
        team: focus.team ?? null,
        position: Number.isFinite(focus.x) && Number.isFinite(focus.y)
          ? { x: Number(focus.x.toFixed(2)), y: Number(focus.y.toFixed(2)) }
          : null,
        hp: Number.isFinite(focus.hp) ? Number(focus.hp.toFixed(2)) : null,
        distance: Number.isFinite(focus.x) && Number.isFinite(focus.y)
          ? Number(Math.hypot(unit.x - focus.x, unit.y - focus.y).toFixed(2))
          : null,
      } : null,
      waypoints: (unit.waypoints || []).slice(0, 8).map((point) => ({
        x: Number(point.x.toFixed(2)), y: Number(point.y.toFixed(2)),
      })),
      remainingWaypointCount: Math.max(0, (unit.waypoints || []).length - 8),
      effects: (unit.effects || []).map((effect) => ({
        type: effect.type,
        turnsRemaining: effect.turnsRemaining ?? effect.durationTurns ?? null,
        secondsRemaining: Number.isFinite(effect.remainingSeconds) ? Number(effect.remainingSeconds.toFixed(2)) : null,
        stacks: effect.stacks ?? 1,
      })),
      collisionFlags: {
        ignoreUnitCollisions: Boolean(unit.ignoreUnitCollisions),
        ignoreObstaclesDuringDash: Boolean(unit.ignoreObstaclesDuringDash),
        canBeDisplaced: unit.canBeDisplaced !== false && unit.stats?.canBeDisplaced !== false,
        burrowed: Boolean(unit.burrowed),
      },
    } : null;
    const activeBoundaryZones = (this.board?.boundaryZones || [])
      .filter((zone) => zone.active !== false)
      .map((zone) => ({
        id: zone.id || null,
        shape: zone.shape || 'circle',
        center: { x: zone.x, y: zone.y },
        radius: zone.radius,
        participantIds: zone.participantIds || [],
        unitIsParticipant: Boolean(unit && zone.participantIds?.includes(unit.id)),
        unitCenterInside: Boolean(unit && Math.hypot(unit.x - zone.x, unit.y - zone.y) <= zone.radius),
      }));
    this.movementDiagnostics.push({
      diagnosticVersion: 2,
      type,
      unit: unit?.stats?.name || unit?.stats?.id || 'unknown',
      team: unit?.team ?? null,
      turn: this.turns?.turnNumber ?? null,
      activeTeam: this.turns?.currentTeam ?? null,
      timestamp: new Date().toISOString(),
      boardState: this.board ? {
        width: this.board.width,
        height: this.board.height,
        troopCount: this.board.troops?.filter((troop) => troop.hp > 0).length ?? null,
        turretCount: this.board.turrets?.filter((structure) => structure.hp > 0).length ?? null,
        towerCount: this.board.towers?.filter((structure) => structure.hp > 0).length ?? null,
        centralHazardPhase: this.board.centralHazard?.phase ?? null,
        activeBoundaryZones,
      } : null,
      movementState,
      ...details,
    });
  }
  showDamageArea(area) {
    const duration = area.durationSeconds ?? GAME_PARAMS.combat.damageAreaVisualDurationSeconds;
    this.board.areaEffects.push({ ...area, duration, remainingSeconds: duration });
  }
  segmentIntersects(a, b, c, d) {
    const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    const abC = cross(a, b, c),
      abD = cross(a, b, d);
    const cdA = cross(c, d, a),
      cdB = cross(c, d, b);
    return abC * abD <= 0 && cdA * cdB <= 0;
  }
  isArenaTower(source) {
    return Boolean(source && (source.type === 'base' || source.layer));
  }
  activePlayer() {
    return this.players[this.turns.currentTeam];
  }
  targetsFor(troop) {
    if (troop.wanderer) return [];
    if (troop.stats.isNeutralMonster) {
      return this.board.troops.filter((unit) =>
        (unit.team === 0 || unit.team === 1) && unit.hp > 0 && !unit.burrowed &&
        troop.camp?.contains(unit, unit.collisionRadius),
      );
    }
    if (troop.stats.targetPreference === 'allies')
      return this.board.troops.filter(
        (unit) =>
          unit.team === troop.team &&
          unit !== troop &&
          unit.hp > 0 &&
          !unit.isUntargetable &&
          !unit.burrowed &&
          !isImmobileBuilding(unit),
      );
    const targets = this.board.enemyTargets(troop.team);
    if ((this.players[troop.team]?.huntLevel || 0) > 0) {
      const dragonTarget = this.neutralDragon?.targetFor(troop.team);
      if (dragonTarget) targets.push(dragonTarget);
      targets.push(...this.jungleTargetsFor(troop.team));
    }
    return targets;
  }
  boundaryDamageMultiplier(source, target) { return boundaryZoneEffectMultiplier(this.board, source, target, 'damageMultiplier'); }
  boundaryHealingMultiplier(source, target) { return boundaryZoneEffectMultiplier(this.board, source, target, 'healingMultiplier'); }
  isMoving() {
    return Boolean(this.endTurnResolution || this.beginningMovementQueue?.length) ||
      this.board.troops.some((t) => !t.wanderer && t.isMoving());
  }
  discardAbilities(resource, cards = null) {
    if (this.winner !== null) return false;
    const player = this.activePlayer();
    const enough = resource === 'ink'
      ? player.ink >= GAME_PARAMS.economy.redrawCost
      : player.ap >= GAME_PARAMS.economy.redrawCost;
    if (!enough) {
      this.message = 'Not enough resource';
      return false;
    }
    const count = cards
      ? player.abilityHand.discardSelected(cards, GAME_PARAMS.hands.redrawMax)
      : player.abilityHand.discardSelected(
          player.abilityHand.cards.filter((card) => !card.temporaryAction).slice(0, GAME_PARAMS.hands.redrawMax),
          GAME_PARAMS.hands.redrawMax,
        );
    if (!count) {
      this.message = 'No skill cards selected';
      return false;
    }
    if (resource === 'ink') player.ink -= GAME_PARAMS.economy.redrawCost;
    else player.ap -= GAME_PARAMS.economy.redrawCost;
    const resourceName = resource === 'ink' ? 'Ink' : 'AP';
    this.message = `Discarded ${count} skill card${count === 1 ? '' : 's'} (-${GAME_PARAMS.economy.redrawCost} ${resourceName})`;
    return true;
  }
  endTurn() {
    if (this.winner !== null || this.phase !== 'battle' || this.endTurnResolution) return;
    const ending = this.activePlayer();
    for (const troop of this.combatants()) this.applyHeroHook(troop, 'onTurnStart');
    this.endTurnResolution = { ending, autoAttacks: [], iterations: 0 };
    this.resolveEndTurnCombatCycle();
  }
  resolveEndTurnCombatCycle() {
    const state = this.endTurnResolution;
    if (!state || this.winner !== null) {
      this.endTurnResolution = null;
      return;
    }
    state.iterations += 1;
    const attackMessages = this.autoAttack(state.ending);
    state.autoAttacks.push(...attackMessages);
    if (this.winner !== null) {
      this.endTurnResolution = null;
      return;
    }
    const movers = state.ending.units.filter((unit) =>
      unit.hp > 0 && !isImmobileBuilding(unit) && !unit.stunned && !unit.burrowed && unit.availableMovement > 0.01,
    );
    if (movers.length && state.iterations < 16) {
      const positions = new Map(movers.map((unit) => [unit, { x: unit.x, y: unit.y }]));
      this.executeBeginningMovement(state.ending, {
        units: movers,
        applyMomentum: false,
        onComplete: () => {
          const moved = movers.some((unit) => {
            const start = positions.get(unit);
            return start && Math.hypot(unit.x - start.x, unit.y - start.y) > 0.05;
          });
          if (moved) this.resolveEndTurnCombatCycle();
          else this.finishEndTurn(state.ending);
        },
      });
      return;
    }
    this.finishEndTurn(state.ending);
  }
  finishEndTurn(ending) {
    const state = this.endTurnResolution;
    if (!state || this.winner !== null) {
      this.endTurnResolution = null;
      return;
    }
    [...ending.units, ...this.board.turrets, ...this.board.towers]
      .filter((unit) => unit.team === ending.team)
      .forEach((unit) => unit.prepareEndTurn(this.targetsFor(unit)));
    this.finishJungleTeamTurn(ending.team);
    this.tickZones();
    for (const troop of this.combatants()) {
      this.applyHeroHook(troop, 'onTurnEnd');
      this.finishEnergyTurn(troop);
    }
    this.players[ending.team]?.abilityHand.expireTemporaryActions(this.turns.turnNumber);
    this.tickStrikes();
    for (const troop of this.combatants()) {
      this.tickDelayedDamage(troop);
      this.tickPsychologicalDamage(troop);
      const effectsBeforeTick = [...troop.effects];
      troop.tickEffects();
      for (const effect of effectsBeforeTick)
        if (!troop.effects.includes(effect))
          this.applyHeroHook(effect.sourceUnit || troop, 'onEffectExpired', troop, effect);
    }
    this.tickGrassPatches();
    for (const troop of this.combatants()) this.applyHeroHook(troop, 'onAfterTurnResolution');
    this.tickBuildings();
    this.board.removeDefeated();
    this.board.removeExpiredTroops(this.turns.turnNumber);
    this.cleanBoundaryZones?.();
    for (const player of this.players) {
      player.units = player.units.filter((u) => u.hp > 0);
    }
    this.restoreDragonWaterBuff(ending);
    if (this.hasPendingTurnAnimations()) {
      state.awaitingAnimations = true;
      return;
    }
    this.advanceToNextTurn(ending, state);
  }
  hasPendingTurnAnimations() {
    return (this.board.attackAnimations?.length || 0) > 0 ||
      (this.board.impacts?.length || 0) > 0 ||
      (this.board.projectiles || []).some((projectile) => !projectile.persistsAcrossTurns);
  }
  completeEndTurnAfterAnimations() {
    const state = this.endTurnResolution;
    if (!state?.awaitingAnimations || this.winner !== null || this.hasPendingTurnAnimations()) return false;
    this.advanceToNextTurn(state.ending, state);
    return true;
  }
  advanceToNextTurn(ending, state) {
    this.turns.end();
    this.tickCentralHazard();
    this.tickNeutralDragon(ending.team);
    this.tickJungle(ending.team);
    const next = this.activePlayer();
    for (const troop of next.units)
      this.applyHeroHook(troop, 'onTeamTurnStart', next.team);
    next.generate();
    [...next.units, ...this.board.turrets, ...this.board.towers]
      .filter((unit) => unit.team === next.team)
      .forEach((unit) => unit.reset(this.targetsFor(unit)));
    this.prepareJungleTeamTurn(next.team);
    this.endTurnResolution = null;
    this.executeBeginningMovement(next, { onComplete: () => this.gainTurnAC(next) });
    const turnMsg = `${this.teamName(next.team)}'s turn; ${next.ink} Ink and ${next.ap} AP available`;
    this.message = state.autoAttacks.length > 0 ? `${state.autoAttacks.join('; ')}. ${turnMsg}` : turnMsg;
    for (const event of state.autoAttacks) this.events.push({ message: event, team: ending.team });
    this.events.push({ message: turnMsg, team: next.team });
  }
  gainTurnAC(player) {
    const activeUnits = [...player.units, ...this.board.turrets, ...this.board.towers]
      .filter((unit) => unit.team === player.team && unit.hp > 0);
    for (const unit of activeUnits) {
      if (!unit.turnACGainDisabled) {
        unit.validateFocus(this.targetsFor(unit));
        if (unit.focus && unit.focus.hp > 0) {
          const budget = Math.max(0, Number(unit.turnACMovementBudget) || 0);
          const spentBeforeFocus = unit.turnACFocusSpendBefore === null
            ? budget
            : Math.max(0, Number(unit.turnACFocusSpendBefore) || 0);
          const focusFraction = budget > 0
            ? Math.max(0, Math.min(1, 1 - spentBeforeFocus / budget))
            : 1;
          const gain = Math.round((unit.stats.acPerTurn ?? 15) * unit.acGenerationMultiplier * focusFraction);
          unit.ac += gain;
        }
      }
      delete unit.turnACGainDisabled;
      delete unit.turnACMovementBudget;
      delete unit.turnACFocusSpendBefore;
    }
  }
  combatants() {
    return [...this.board.troops, ...this.board.turrets, ...this.board.towers];
  }
  cast(...args) { return cast(this, ...args); }
  applyAbilityArea(...args) { return applyAbilityArea(this, ...args); }
  applyAbilityToTarget(...args) { return applyAbilityToTarget(this, ...args); }
  teleportDestination(...args) { return teleportDestination(this, ...args); }
  damageWithAbility(...args) { return damageWithAbility(this, ...args); }
  directionalAbilityTargets(...args) { return directionalAbilityTargets(this, ...args); }
  applyDirectionalAbility(...args) { return applyDirectionalAbility(this, ...args); }
  knockbackTarget(...args) { return knockbackTarget(this, ...args); }
  findPath(...args) { return findPath(this, ...args); }
  isPathSegmentClear(...args) { return isPathSegmentClear(this, ...args); }
  moveAutomatically(...args) { return moveAutomatically(this, ...args); }

}
