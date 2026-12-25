import { Game } from './core/game.js';
import { Renderer } from './map/rendering/renderer.js';
import { applyArenaTransform, arenaTransformScale, screenToArena } from './map/rendering/arena_coordinates.js';
import { drawStructureSprite } from './map/rendering/structure_sprites.js';
import { Hud } from './core/player/hud.js';
import { BottomPanel } from './resources/ui/bottom_panel.js';
import { getAbilityCardTargeting, getAbilityForCard } from './resources/cards/ability_lookup.js';
import { DraftPanel } from './menu/draft_panel.js';
import { MatchSummary } from './core/match_summary.js';
import { StartMenu } from './menu/start_menu.js';
import { WikiPanel } from './menu/wiki_panel.js';
import { applyResistance, scaleDamage } from './combat/units/damage.js';
import { collisionRadiusOf, edgeDistanceBetween, RADIUS_PER_SIZE } from './combat/units/stats.js';
import { GAME_PARAMS } from './stats/constants/index.js';
import { BASE_STATS, TURRET_STATS } from './stats/turrets.js';
import { NEUTRAL_DRAGON_STATS } from './stats/dragons/dragon.js';
import { RESOURCE_STATS } from './resources/player.js';
import { AcademyPanel } from './academy/panel.js';
import { AimNoise } from './core/player/aim_noise.js';
import { getOrbitRadiusPreview } from './core/player/targeting_preview.js';
import { abilityCanSelectArenaTargets, cancelTargetingContinuation } from './core/player/targeting.js';
import { HERO_MENU_BACKGROUND_URLS, UNIT_ICON_IMAGES } from './assets/heroes/icons.js';
import { ABILITY_ICON_URLS } from './assets/heroes/ability_icons.js';
import { WEAPON_IMAGES } from './assets/heroes/weapons.js';
import { EFFECT_SPRITE_IMAGES } from './assets/heroes/effect_sprites.js';
import { effectMetadata } from './combat/effects/catalog.js';
import { drawTariffLine } from './map/rendering/tariff_line.js';
import { traceUnitCircle } from './map/rendering/unit_shape.js';

const canvas = document.getElementById('battlefield');
canvas.width = GAME_PARAMS.arena.width;
canvas.height = GAME_PARAMS.arena.height;
const renderer = new Renderer(canvas);
const hud = new Hud();
const bottom = new BottomPanel();
const game = new Game();
const draftPanel = new DraftPanel((heroId) => {
  if (game.chooseDraftHero(heroId)) renderUI();
});
const matchSummary = new MatchSummary();
const wikiPanel = new WikiPanel(document.getElementById('wikiPanel'));
const startMenu = new StartMenu(document.getElementById('startMenu'), {
  onAllRandom: () => {
    if (game.startRandomMatch()) renderUI();
  },
  onDraft: () => {
    if (game.startDraft()) renderUI();
  },
  onWiki: () => wikiPanel.open(),
});
let selectedCard = null,
  selectedMode = 'select',
  activeTroop = null,
  activeStructure = null,
  activeNeutralDragon = null,
  activeJungleCamp = null,
  activeAura = null,
  inspectorExpanded = false,
  activeDragonBuff = null,
  hover = { x: GAME_PARAMS.arena.width / 2, y: GAME_PARAMS.arena.height / 2 },
  deploymentPreview = null;
let redrawMode = false,
  redrawResource = 'ink',
  selectedRedraw = [];
const gameLogLines = [];
window.activeTroop = activeTroop;
const $ = (id) => document.getElementById(id);
const academyPanel = new AcademyPanel($('abilityModal'), (heroId, upgradeId) => {
  if (game.purchaseAcademyUpgrade(heroId, upgradeId)) {
    renderUI();
    academyPanel.render();
  } else toast(game.message);
});
const aimNoise = new AimNoise(GAME_PARAMS.aiming);
let aimPoint = { ...hover };
const structureStats = (structure) => structure.type === 'base' ? BASE_STATS : TURRET_STATS;
const structureAttackRange = (structure) => structureStats(structure).range + RADIUS_PER_SIZE * structureStats(structure).size;
const structureInhibitionRange = (structure) => {
  const stats = structureStats(structure);
  return RADIUS_PER_SIZE * stats.size + stats.range * stats.inhibitionRangeMultiplier;
};
const toast = (s) => {
  const el = $('toast');
  el.textContent = s;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1400);
};
function flushGameEvents() {
  if (!game.events.length) return;
  const log = $('battleLog');
  const wasAtBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 20;
  for (const event of game.events.splice(0)) {
    const label = event.team === 0 || event.team === 1 ? game.teamName(event.team).toUpperCase() : 'ARENA';
    gameLogLines.push({ label, team: event.team, message: event.message });
    while (gameLogLines.length > 250) gameLogLines.shift();
  }
  log.innerHTML = gameLogLines.map(({ label, team, message }) =>
    `<div class="battle-log-entry ${team === 0 ? 'blue-entry' : team === 1 ? 'red-entry' : 'arena-entry'}"><b>${label}</b> ${escapeHtml(message)}</div>`,
  ).join('');
  if (wasAtBottom) log.scrollTop = log.scrollHeight;
}
function escapeHtml(text) {
  const node = document.createElement('span');
  node.textContent = text;
  return node.innerHTML;
}
const effectIconMarkup = (effect) => effect.iconUrl
  ? `<img src="${escapeHtml(effect.iconUrl)}" alt="" draggable="false">`
  : escapeHtml(effect.icon || effectMetadata(effect).icon);
function effectDurationText(effect) {
  if (effect.activeUntilRemoved) return 'ACTIF';
  if (Number.isFinite(effect.remainingSeconds)) return `${Math.max(0, effect.remainingSeconds).toFixed(1)}s`;
  if (Number.isFinite(effect.remainingTurns)) return String(Math.max(0, Math.ceil(effect.remainingTurns)));
  return 'P';
}
function effectDurationLabel(effect) {
  if (effect.activeUntilRemoved) return 'Active until interrupted';
  if (Number.isFinite(effect.remainingSeconds)) return `${Math.max(0, effect.remainingSeconds).toFixed(1)} seconds`;
  if (Number.isFinite(effect.remainingTurns)) {
    const turns = Math.max(0, Math.ceil(effect.remainingTurns));
    return `${turns} turn${turns === 1 ? '' : 's'}`;
  }
  return 'Permanent';
}
function effectTitle(effect) {
  if (effect.displayLabel) return effect.displayLabel;
  const labels = {
    'jungle-delayed-damage': 'Borrowed damage',
    'jungle-buff': 'Jungle reward',
    'jungle-basic-slow': 'Basic attack slow',
    'jungle-damage-delay': 'Borrowed time',
    'jungle-death-explosion': 'Death explosion',
    'move-speed': 'Movement speed',
    'attack-range': 'Attack range',
    'sight-range': 'Sight range',
    'ac-generation': 'AC generation',
    'magic-penetration': 'Magic penetration',
    defense: 'Defense',
    shield: 'Shield',
    'momentum-shield': 'Momentum shield',
    'damage-reflect': 'Damage reflection',
    'protective-dome': 'Protective dome',
  };
  return labels[effect.type] || effectMetadata(effect).label || String(effect.type || effect.id || 'Effect').replaceAll('-', ' ');
}
function effectDetailLines(effect) {
  const details = [];
  const percent = (value) => `${Math.round(Number(value) * 100)}%`;
  if (effect.type === 'jungle-damage-delay')
    details.push(`Defers ${percent(effect.fraction)} of incoming damage over ${effect.duration} turns.`);
  if (effect.type === 'jungle-basic-slow') details.push(`Basic attacks slow by ${percent(effect.amount)}.`);
  if (effect.type === 'jungle-death-explosion')
    details.push(`${percent(effect.damageFractionPerStack)} of maximum HP as true area damage per stack, within ${effect.radius} range.`);
  if (effect.type === 'jungle-delayed-damage')
    details.push(`${Number(effect.tickDamage || 0).toFixed(1)} true damage per turn; ${Math.max(0, effect.remainingTurns || 0)} ticks remain.`);
  if (effect.type === 'momentum-charge')
    details.push(
      `Converts ${Math.round((effect.momentumConversionRateBonus || 0) * 100)}% of movement into momentum and prevents forced displacement while active.`,
      `Stored momentum: ${Number(effect.momentumCurrent || 0).toFixed(1)} / ${Number(effect.momentumMaximum || 0).toFixed(1)}.`,
      `Charge: ${Math.max(0, Number(effect.chargeTurns) || 0)} / ${Number(effect.chargeTurnsForFullImpact) || 0} turns.`,
      `Impact damage: ${Math.max(0, Number(effect.impactDamage) || 0)} physical damage.`,
    );
  if (effect.type === 'move-speed') details.push(`Movement speed multiplier: ×${Number(effect.multiplier || 0).toFixed(2)}.`);
  if (effect.type === 'attack-range') details.push(`Attack range multiplier: ×${Number(effect.multiplier || 0).toFixed(2)}.`);
  if (effect.type === 'sight-range') details.push(`Sight range multiplier: ×${Number(effect.multiplier || 0).toFixed(2)}.`);
  if (effect.type === 'ac-generation') details.push(`AC generation multiplier: ×${Number(effect.multiplier || 0).toFixed(2)}.`);
  if (effect.type === 'defense') details.push(`Armor ${Number(effect.armor || 0) >= 0 ? '+' : ''}${effect.armor || 0}; magic resist ${Number(effect.magicResist || 0) >= 0 ? '+' : ''}${effect.magicResist || 0}.`);
  if (effect.type === 'jungle-tenacity') details.push(`Tenacity +${effect.amount || 0}; shortens negative status and control durations.`);
  if (effect.type === 'jungle-authenticity') details.push(`+3% AD, APT, and Strength per stack (${effect.stacks || 1}/${effect.maxStacks || 4}).`);
  if (effect.type === 'jungle-penetration') details.push(`Armor penetration +${effect.armorPenPercent || 0}%; magic penetration +${effect.magicPenPercent || 0}%.`);
  if (effect.type === 'jungle-death-heal') details.push(`When you die, each living allied hero within ${effect.radius} units heals for ${Math.round(effect.fractionOfMaxHp * 100)}% of your maximum HP.`);
  if (effect.conditionalRadius) details.push(`The listed defenses double while no allied living hero is within ${effect.conditionalRadius} units.`);
  if (effect.type === 'shield' || effect.type === 'momentum-shield') details.push(`${Math.ceil(effect.remainingAmount || 0)} shield HP remain.`);
  if (effect.type === 'psychological-damage-meter')
    details.push(`Force ${Number(effect.amount || 0).toFixed(1)} / ${Number(effect.maximum || 0).toFixed(1)}.`,
      `Magic resistance reduced by ${Number(effect.magicResistReduction || 0).toFixed(1)}.`);
  if (effect.type === 'charm') details.push('Moves toward the source, has movement slowed, and cannot attack or cast.');
  if (Number.isFinite(effect.acGenerationBonusFraction)) details.push(`Bonus AC generation +${Math.round(effect.acGenerationBonusFraction * 100)}%.`);
  if (effect.type === 'minoa-ally-buff') details.push(
    `Flat armor and magic penetration +${Number(effect.flatArmorPenetrationBonus || 0).toFixed(1)}.`,
    `AC generation ×${Number(effect.acGenerationMultiplier || 1).toFixed(2)}; movement ×${Number(effect.statModifiers?.movement || 1).toFixed(2)}.`,
    `Direct magic damage also applies ${Math.round((effect.psychologicalDamageOnMagicFraction || 0) * 100)}% as Passion.`,
    `Health loss per turn: ${Math.round((effect.trueHealthLossFraction || 0) * 100)}% of maximum HP.`,
  );
  if (effect.type === 'minoa-enemy-link') details.push(`Linked to ${effect.linkedUnit?.stats?.name || 'the other hero'}. Both heroes move toward each other and deal magic damage based on their attributes.`);
  if (effect.type === 'magic-penetration') details.push(`Magic penetration +${effect.amount || 0}%.`);
  if (effect.type === 'stat-steal') {
    for (const [attribute, amount] of Object.entries(effect.flatStatModifiers || {})) {
      if (!Number.isFinite(amount) || amount === 0) continue;
      const statName = attribute === 'atk' ? 'ATT' : attribute.toUpperCase();
      const magnitude = Math.abs(amount).toFixed(2);
      const attackerName = effect.sourceUnit?.stats?.name || 'the attacker';
      details.push(amount > 0
        ? `Stole ${magnitude} ${statName} from the affected target.`
        : `Lost ${magnitude} ${statName} to ${attackerName}.`);
    }
  }
  if (effect.type === 'medhi-transfusion-self' && Number.isFinite(effect.damageTakenMultiplier))
    details.push(`Damage taken reduced by ${Math.round((1 - effect.damageTakenMultiplier) * 100)}%.`);
  if (effect.type === 'jungle-buff' && effect.displayLabel) details.push(effect.displayLabel);
  if (!details.length) {
    const hiddenFields = new Set([
      'id', 'type', 'displayLabel', 'icon', 'iconUrl', 'category', 'tag', 'stacking', 'isJungleBuff', 'remainingTurns', 'remainingSeconds',
      'sourceUnit', 'statModifiers', 'momentumX', 'momentumY', 'maxSpeedBonus', 'maxSpeedMomentum',
      'activeUntilRemoved', 'momentumConversionRateBonus', 'knockbackImmune',
    ]);
    for (const [key, value] of Object.entries(effect)) {
      if (hiddenFields.has(key) || key === 'stacks' || value === null || typeof value === 'object') continue;
      if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean') {
        const label = key.replace(/([A-Z])/g, ' $1').replaceAll('-', ' ').toLowerCase();
        details.push(`${label}: ${value}.`);
      }
    }
  }
  if (effect.stacks !== undefined) details.push(`Stacks: ${effect.stacks}${effect.maxStacks ? ` / ${effect.maxStacks}` : ''}.`);
  if (Number.isFinite(effect.remainingSeconds)) details.push(`${Math.max(0, effect.remainingSeconds).toFixed(1)} seconds remain.`);
  else if (Number.isFinite(effect.remainingTurns)) details.push(`${Math.max(0, effect.remainingTurns)} turn${effect.remainingTurns === 1 ? '' : 's'} remain.`);
  else if (effect.activeUntilRemoved) details.push('Active until the charge ends or is interrupted.');
  else details.push('Permanent while this unit remains in the match.');
  return [...new Set(details)];
}
function showEffectDetails(troop, selectedEffect) {
  const dialog = document.createElement('dialog');
  dialog.className = 'effect-detail-dialog';
  const title = effectTitle(selectedEffect);
  const lines = effectDetailLines(selectedEffect);
  let delayedTable = '';
  if (selectedEffect.type === 'jungle-damage-delay' || selectedEffect.type === 'jungle-delayed-damage') {
    const entries = troop.effects.filter((effect) => effect.type === 'jungle-delayed-damage');
    delayedTable = entries.length
      ? `<table><thead><tr><th>Source</th><th>Stored damage</th><th>Damage / turn</th><th>Turns left</th></tr></thead><tbody>${entries.map((entry) => `<tr><td>${escapeHtml(entry.sourceUnit?.stats?.name || 'Unknown')}</td><td>${(entry.tickDamage * entry.remainingTurns).toFixed(1)}</td><td>${Number(entry.tickDamage || 0).toFixed(1)}</td><td>${Math.max(0, entry.remainingTurns || 0)}</td></tr>`).join('')}</tbody></table>`
      : '<p class="effect-empty">No delayed damage is currently stored.</p>';
  }
  dialog.innerHTML = `<form method="dialog" class="effect-detail-card"><button class="effect-detail-close" aria-label="Close">×</button><div class="effect-detail-heading"><span class="effect-detail-icon">${effectIconMarkup(selectedEffect)}</span><div><h2>${escapeHtml(title)}</h2><small>${escapeHtml(effectDurationLabel(selectedEffect))} · ${escapeHtml(selectedEffect.type || 'effect')} · ${escapeHtml(selectedEffect.category || effectMetadata(selectedEffect).category)}</small></div></div><ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>${delayedTable}</form>`;
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.showModal();
}
function showMovementBlockDetails(troop) {
  const status = troop?.movementBlockStatus;
  if (!status) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'effect-detail-dialog movement-block-dialog';
  const details = status.details
    ? Object.entries(status.details)
      .filter(([, value]) => value !== null && value !== undefined)
      .map(([key, value]) => `<li>${escapeHtml(key.replace(/([A-Z])/g, ' $1').replaceAll('-', ' ').toLowerCase())}: ${escapeHtml(String(value))}</li>`)
      .join('')
    : '';
  dialog.innerHTML = `<form method="dialog" class="effect-detail-card"><button class="effect-detail-close" aria-label="Close">×</button><div class="effect-detail-heading"><span class="movement-block-detail-icon">!</span><div><h2>${escapeHtml(status.title || 'Hard blocked')}</h2><small>${escapeHtml(status.source || 'movement')} · turn ${escapeHtml(String(status.turn ?? 'unknown'))}</small></div></div>${status.target ? `<p class="movement-block-target">Target: ${escapeHtml(status.target)}</p>` : ''}<h3>Cause</h3><ul>${(status.causes || ['No cause details available.']).map((cause) => `<li>${escapeHtml(cause)}</li>`).join('')}</ul>${details ? `<h3>Movement details</h3><ul>${details}</ul>` : ''}</form>`;
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.showModal();
}
const fieldPoint = (e) => {
  const r = canvas.getBoundingClientRect();
  const raw = {
    x: ((e.clientX - r.left) * canvas.width) / r.width,
    y: ((e.clientY - r.top) * canvas.height) / r.height,
  };
  return screenToArena(raw, GAME_PARAMS.arena.width, GAME_PARAMS.arena.height);
};
function auraAtBoundary(point) {
  const candidates = [
    ...(game.jungleRewardZones || []).map((zone) => ({ kind: 'jungle', zone })),
    ...(game.board.zones || [])
      .filter((zone) => zone.visual || zone.abilityId === 'rayka_storm')
      .map((zone) => ({ kind: 'ability', zone })),
  ];
  const boundaryTolerance = Math.max(5, GAME_PARAMS.arena.tileSize * 0.2);
  let selected = null;
  for (const candidate of candidates) {
    const { zone } = candidate;
    if (zone.remainingTurns <= 0) continue;
    const distance = Math.hypot(point.x - zone.x, point.y - zone.y);
    const boundaryDistance = Math.abs(distance - zone.radius);
    if (boundaryDistance <= boundaryTolerance &&
      (!selected || boundaryDistance < selected.boundaryDistance)) {
      selected = { ...candidate, boundaryDistance };
    }
  }
  return selected;
}
function macronJobAt(point) {
  return (game.board.macronJobs || []).find((job) => job.expiresAt > game.turns.turnNumber && Math.hypot(point.x - job.x, point.y - job.y) <= 22) || null;
}
function auraDescription(selection) {
  const { kind, zone } = selection;
  if (kind === 'jungle') {
    const config = zone.config;
    const effects = config.id === 'sanctuary_of_forgiveness'
      ? [
        `Allied units entering once have current control effects reduced by ${config.controlDurationReduction} turns.`,
        `Enemies inside lose ${config.flatArmorPenetrationReduction} flat armor penetration and ${config.flatMagicPenetrationReduction} flat magic penetration.`,
      ]
      : [
        `Each allied unit triggers one entry explosion dealing ${(config.explosionDamagePerInk * 100).toFixed(0)}% of its deployment Ink share as true damage within ${config.explosionRadiusTiles} tiles.`,
        `Enemies inside have armor and magic resistance reduced by ${config.armorReductionPercent}%.`,
      ];
    return {
      name: config.name,
      owner: zone.team === 0 ? 'BLUE' : 'RED',
      radius: `${config.radiusTiles} arena tiles`,
      effects,
    };
  }
  const ability = game.abilities?.[zone.abilityId];
  const scaling = Object.entries(zone.damagePerTurnScaling || {})
    .map(([attribute, ratio]) => `${Math.round(ratio * 100)}% ${attribute.toUpperCase()}`)
    .join(' + ');
  const effects = zone.description
    ? [zone.description]
    : scaling
      ? [`Deals recurring ${zone.caster?.stats?.basicAttack?.damageType || 'ability'} damage using ${scaling}${zone.damageMultiplier && zone.damageMultiplier !== 1 ? ` ×${zone.damageMultiplier}` : ''}.`,
        ...(zone.affectsStructures ? [`Structures take ${Math.round((zone.structureDamageMultiplier ?? 1) * 100)}% damage.`] : []),
        ...(zone.chainOnStructures ? ['Damage may chain between structures.'] : [])]
      : [ability?.description || 'Active area effect.'];
  return {
    name: zone.visual?.label || ability?.name || zone.abilityId || 'Area effect',
    owner: zone.team === 0 ? 'BLUE' : 'RED',
    radius: `${Math.round(zone.radius)} units`,
    effects,
  };
}
function updateTargetingPreview(now = performance.now()) {
  if (selectedMode === 'deploy' && selectedCard) {
    const stats = game.stats[selectedCard.troopId];
    aimPoint = aimNoise.sample(
      hover,
      { x: 0, y: 0 },
      stats?.precision ?? 1,
      GAME_PARAMS.aiming.deploymentDistance,
      now,
    );
    deploymentPreview = game.getDeploymentPlan(selectedCard, aimPoint.x, aimPoint.y);
    return;
  }
  if (selectedMode === 'ability' && selectedCard && activeTroop) {
    const ability = getAbilityForCard(game.abilities, selectedCard);
    const targeting = getAbilityCardTargeting(selectedCard, ability);
    if (ability && ['area', 'direction'].includes(targeting)) {
      let precision = Math.max(0.1, Number(ability.precision) || 1);
      for (const observer of game.board.troops) {
        if (observer.hp <= 0 || observer.team === activeTroop.team) continue;
        const modifier = game.applyHeroHook(observer, 'aimPrecisionMultiplier', ability, activeTroop, hover);
        if (Number.isFinite(modifier)) precision *= Math.max(0.01, modifier);
      }
      aimPoint = aimNoise.sample(hover, activeTroop, precision, null, now);
      deploymentPreview = null;
      return;
    }
  }
  aimPoint = { ...hover };
  deploymentPreview = null;
}

function troopAt(p) {
  return game.board.troops.find((t) => !t.burrowed && !t.isUntargetable && Math.hypot(t.x - p.x, t.y - p.y) <= t.collisionRadius + 8);
}
function turretAt(p) {
  return game.board.turrets.find(
    (t) => t.hp > 0 && t.team !== game.turns.currentTeam && Math.hypot(t.x - p.x, t.y - p.y) <= t.radius + 8,
  );
}
function baseAt(p) {
  return game.board.towers.find(
    (t) => t.hp > 0 && t.team !== game.turns.currentTeam && Math.hypot(t.x - p.x, t.y - p.y) <= t.radius + 8,
  );
}
function structureAt(p) {
  return [...game.board.turrets, ...game.board.towers].find(
    (structure) => structure.hp > 0 && Math.hypot(structure.x - p.x, structure.y - p.y) <= structure.radius + 8,
  );
}
function jungleCampAt(p) {
  return (game.jungleCamps || []).find((camp) =>
    Math.hypot(camp.x - p.x, camp.y - p.y) <= camp.visualRadius,
  ) || null;
}

function abilityTargetAt(p, ability, caster = activeTroop) {
  let target = troopAt(p) || game.jungleMonsterAt(p);
  if (!target && ability.targetTeam === 'enemy' && abilityCanSelectArenaTargets(ability)) {
    target = turretAt(p) || baseAt(p) || game.neutralDragonAt(p, caster.team);
  }
  if (!target || target.hp <= 0 || (target.burrowed && game.board.troops.includes(target))) return null;
  if (!game.board.troops.includes(target) &&
    !game.board.turrets.includes(target) && !game.board.towers.includes(target) &&
    !(target.isNeutralDragonTarget && target.dragon === game.neutralDragon)) return null;
  if (ability.targetTeam === 'ally' && (target.team !== caster.team || target === caster)) return null;
  if (ability.targetTeam === 'enemy' && target.team === caster.team) return null;
  if (ability.targetRange && edgeDistanceBetween(caster, target) > ability.targetRange) return null;
  return target;
}

function showTroopInspector() {
  const el = $('troopInspector');
  if (!activeTroop && !activeStructure && !activeNeutralDragon && !activeJungleCamp && !activeAura) {
    el.classList.add('hidden');
    el.classList.remove('unit-inspector-compact', 'unit-inspector-expanded');
    return;
  }
  const compactTroopInspector = Boolean(activeTroop && !activeTroop.wanderer && !inspectorExpanded);
  el.classList.toggle('unit-inspector-compact', compactTroopInspector);
  el.classList.toggle('unit-inspector-expanded', !compactTroopInspector);
  if (activeAura) {
    const auraStillActive = activeAura.kind === 'jungle'
      ? game.jungleRewardZones?.includes(activeAura.zone)
      : game.board.zones.includes(activeAura.zone);
    if (!auraStillActive) {
      activeAura = null;
      el.classList.add('hidden');
      return;
    }
    const details = auraDescription(activeAura);
    el.innerHTML = `<button class="inspector-close" id="closeInspector" aria-label="Close aura panel">×</button>
      <div class="inspector-heading"><strong>${escapeHtml(details.name)}</strong><span class="troop-state">${details.owner} · AURA</span></div>
      <div class="inspector-metrics"><span>DURATION <b>${Math.max(0, activeAura.zone.remainingTurns)} turns</b></span><span>RADIUS <b>${escapeHtml(details.radius)}</b></span></div>
      <div class="inspector-abilities">${details.effects.map((effect) => `<p>${escapeHtml(effect)}</p>`).join('')}</div>`;
    el.classList.remove('hidden');
    $('closeInspector').onclick = () => {
      activeAura = null;
      el.classList.add('hidden');
      renderUI();
    };
    return;
  }
  if (activeNeutralDragon) {
    const dragon = activeNeutralDragon;
    const turn = game.turns.turnNumber;
    const teamStatus = (team) => {
      const lastHit = dragon.lastDamageTurnByTeam[team];
      if (!dragon.isEnragedAgainst(team, turn)) return 'CALM';
      return `ENRAGED · ${Math.max(0, NEUTRAL_DRAGON_STATS.angerDurationTurns - (turn - lastHit))} TURNS`;
    };
    const focusName = (team) => dragon.focusByTeam[team]?.stats?.name || 'No target in range';
    const blueBar = dragon.bars[0];
    const redBar = dragon.bars[1];
    el.innerHTML = `<button class="inspector-close" id="closeInspector" aria-label="Close dragon panel">×</button>
      <div class="inspector-heading"><strong>${dragon.variant.name}</strong><span class="troop-state">NEUTRAL MONSTER · GROUND</span></div>
      <div class="inspector-metrics"><span>BLUE HP / SHIELD <b>${Math.ceil(blueBar.hp)} / ${Math.ceil(blueBar.shield)}</b></span><span>RED HP / SHIELD <b>${Math.ceil(redBar.hp)} / ${Math.ceil(redBar.shield)}</b></span><span>ARMOR <b>${dragon.armor}</b></span><span>MAGIC RESIST <b>${dragon.magicResist}</b></span><span>RANGE <b>${NEUTRAL_DRAGON_STATS.range}</b></span><span>SPLASH <b>${NEUTRAL_DRAGON_STATS.splashRadius * dragon.variant.zoneRadiusMultiplier}</b></span></div>
      <div class="inspector-abilities dragon-focus-status"><span class="dragon-blue-focus"><b>BLUE</b> · ${teamStatus(0)} · FOCUS: ${focusName(0)}</span><span class="dragon-red-focus"><b>RED</b> · ${teamStatus(1)} · FOCUS: ${focusName(1)}</span></div>`;
    el.classList.remove('hidden');
    $('closeInspector').onclick = () => {
      activeNeutralDragon = null;
      el.classList.add('hidden');
      renderUI();
    };
    return;
  }
  if (activeJungleCamp) {
    const camp = activeJungleCamp;
    const monsters = camp.aliveMonsters;
    const focus = [...new Set(monsters.map((monster) => monster.focus?.stats?.name).filter(Boolean))];
    const state = camp.isSpawned
      ? camp.isEnraged ? 'ENRAGED' : 'ACTIVE'
      : camp.respawnScheduled
        ? `RESPAWNS IN ${Math.max(0, camp.respawnAtTurn - game.turns.turnNumber)} TURNS`
        : 'WAITING FOR SPAWN';
    const composition = camp.archetype
      ? `${camp.archetype.name} · ${monsters.length}/${camp.monsters.length} alive`
      : 'Not spawned';
    el.innerHTML = `<button class="inspector-close" id="closeInspector" aria-label="Close jungle camp panel">×</button>
      <div class="inspector-heading"><strong>Jungle Camp ${camp.index + 1}</strong><span class="troop-state">${state}</span></div>
      <div class="inspector-metrics"><span>SPECIES <b>${composition}</b></span><span>CAMP RANGE <b>${camp.radius}</b></span><span>VISUAL RADIUS <b>${camp.visualRadius}</b></span><span>AGGRO <b>${camp.isEnraged ? 'ACTIVE' : 'CALM'}</b></span></div>
      <div class="inspector-abilities">FOCUS · ${focus.length ? focus.join(', ') : 'None'}</div>`;
    el.classList.remove('hidden');
    $('closeInspector').onclick = () => {
      activeJungleCamp = null;
      el.classList.add('hidden');
      renderUI();
    };
    return;
  }
  if (activeStructure) {
    const structure = activeStructure;
    const stats = structureStats(structure);
    const structureName = structure.type === 'base'
      ? 'King Tower'
      : `${structure.layer || 'Arena'} Turret`;
    const focusName = structure.focus?.stats?.name ||
      (structure.focus?.layer ? `${structure.focus.layer} turret` : structure.focus?.type === 'base' ? 'King Tower' : structure.focus ? 'Unit' : 'None');
    el.innerHTML = `<button class="inspector-close" id="closeInspector" aria-label="Close structure panel">×</button>
      <div class="inspector-heading"><strong>${structureName}</strong><span class="troop-state">${structure.team === 0 ? 'BLUE' : 'RED'}</span><span class="troop-hp">HP <b>${Math.round(structure.hp)}/${Math.round(structure.maxHp)}</b></span></div>
      <div class="inspector-metrics"><span>TYPE <b>${structure.type === 'base' ? 'KING TOWER' : 'TURRET'}</b></span><span>ATTACK RANGE <b>${stats.range}</b></span><span>INHIBITION RANGE <b>${Math.round(structureInhibitionRange(structure))}</b></span><span>INHIBITION FACTOR <b>×${stats.inhibitionRangeMultiplier}</b></span><span>DAMAGE <b>${stats.damage}</b></span><span>ARMOR <b>${stats.armor}</b></span><span>MAGIC RESIST <b>${stats.magicResist}</b></span><span>SIZE <b>${stats.size}</b></span><span>AGGRO <b>${stats.aggro}</b></span></div>
      <div class="inspector-abilities">FOCUS · ${focusName}</div>`;
    el.classList.remove('hidden');
    $('closeInspector').onclick = () => {
      activeStructure = null;
      activeNeutralDragon = null;
      el.classList.add('hidden');
    };
    return;
  }
  const s = activeTroop.stats;
  if (activeTroop.wanderer) {
    const config = activeTroop.stats.rewardZone;
    const status = 'ROAMING';
    const rewardDetails = config.id === 'sanctuary_of_forgiveness'
      ? `First allied entry removes up to ${config.controlDurationReduction} turns from current control effects. Enemies inside lose ${config.flatArmorPenetrationReduction} flat armor penetration and ${config.flatMagicPenetrationReduction} flat magic penetration.`
      : `First allied entry triggers a ${config.explosionRadiusTiles}-tile true-damage blast equal to ${Math.round(config.explosionDamagePerInk * 100)}% of that unit's share of its squad's deployment Ink cost. Enemies inside lose ${config.armorReductionPercent}% armor and magic resistance.`;
    el.innerHTML = `<button class="inspector-close" id="closeInspector" aria-label="Close neutral creature panel">×</button>
      <div class="inspector-heading"><strong>${escapeHtml(s.name)}</strong><span class="troop-state">NEUTRAL · ${status}</span><span class="troop-hp">HP <b>${Math.ceil(activeTroop.hp)}/${Math.ceil(activeTroop.maxHp)}</b></span></div>
      <div class="inspector-metrics"><span>TYPE <b>PASSIVE FLYER</b></span><span>HP <b>${s.hp}</b></span><span>ARMOR <b>${s.armor}</b></span><span>MAGIC RESIST <b>${s.magicResist}</b></span><span>MOVE <b>${s.movement}</b></span><span>SIZE <b>${s.size}</b></span><span>MASS <b>${s.mass}</b></span><span>REWARD ZONE <b>${config.name}</b></span><span>ZONE RADIUS <b>${config.radiusTiles} tiles</b></span><span>ZONE LIFETIME <b>${config.durationTurns} turns</b></span></div>
      <div class="inspector-abilities">${escapeHtml(rewardDetails)} Click the creature to display its arena orbit.</div>`;
    el.classList.remove('hidden');
    $('closeInspector').onclick = () => {
      el.classList.add('hidden');
      activeTroop = null;
      window.activeTroop = null;
      renderUI();
    };
    return;
  }
  const attributes = activeTroop.effectiveAttributes;
  const distanceLinkMarkup = activeTroop.camp?.archetype?.id === 'inseparable'
    ? (() => {
      const reduction = activeTroop.camp.distanceEntityDamageReduction(activeTroop);
      const partner = activeTroop.camp.aliveMonsters.find((monster) => monster !== activeTroop);
      return `<span class="distance-link-metric">LINK REDUCTION <b>${Math.round(reduction * 100)}%</b>${partner ? ` · PARTNER ${escapeHtml(partner.stats.name)}` : ' · LINK BROKEN'}</span>`;
    })()
    : '';
  const academyProgress = game.stats[s.id] ? game.players[activeTroop.team].academyProgress(s.id) : null;
  const abilities = Object.values(game.abilities).filter((a) => a.troop === s.id && !a.temporaryActionOnly);
  const abilityNames = abilities
    .map((a) => `${a.name} (${a.apCost} AP / ${a.acCost} AC)`)
    .join('  •  ');
  const effectIcons = activeTroop.effects.length
    ? activeTroop.effects.map((effect, index) => {
      const title = `${effectTitle(effect)} · ${effectDurationLabel(effect)}`;
      const stackValue = Number.isFinite(Number(effect.stacks)) ? Number(effect.stacks) : 1;
      const stackCount = stackValue > 1 ? `<b class="effect-stack-count">${stackValue}</b>` : '';
      const stackLabel = stackValue > 1 ? ` · ${stackValue} stacks` : '';
      return `<button type="button" class="effect-status-icon ${effect.isJungleBuff ? 'jungle-buff-icon' : ''} effect-${escapeHtml(effect.category || effectMetadata(effect).category)}" data-effect-index="${index}" title="${escapeHtml(title + stackLabel)}" aria-label="${escapeHtml(title + stackLabel)}">${stackCount}<span>${effectIconMarkup(effect)}</span><small>${escapeHtml(effectDurationText(effect))}</small></button>`;
    }).join('')
    : '<span class="effect-empty-inline">None</span>';
  const resourceDisplay = s.usesEnergy
    ? `<span>${(s.resourceLabel || 'Energy').toUpperCase()} <b>${activeTroop.energy.toFixed(1)}/${GAME_PARAMS.energy.maximum}</b></span><span>DECAY IN <b>${Math.max(0, GAME_PARAMS.energy.idleGraceTurns - activeTroop.energyIdleTurns)} turns</b></span>`
    : '';
  const penetrationMarkup = activeTroop.flatArmorPen || activeTroop.flatMagicPen
    ? `<span>ARMOR PEN <b>${activeTroop.flatArmorPen.toFixed(1)}</b></span><span>MAGIC PEN <b>${activeTroop.flatMagicPen.toFixed(1)}</b></span>`
    : '';
  const isOwner = activeTroop.team === game.turns.currentTeam;
  const controllable = isOwner && (activeTroop.isControllableMinion ||
    (!activeTroop.isMinion && !activeTroop.isDrone && !activeTroop.isClone && !activeTroop.isSummon && !s.isMinion && !s.isSummon));
  const canMove = controllable && !s.isBuilding && activeTroop.availableMovement > 0.01 && !activeTroop.stunned && !activeTroop.burrowed;
  const eligibleTargets = activeTroop.eligibleTargets(game.targetsFor(activeTroop));
  const hasTargetInRange = eligibleTargets.some((target) =>
    target.hp > 0 && activeTroop.attackDistanceTo(target) <= activeTroop.attackRangeAgainst(target),
  );
  const canAttack = controllable && !activeTroop.stunned && !activeTroop.burrowed &&
    activeTroop.ac >= s.attackCost && activeTroop.energy >= (s.basicAttack?.energyCost || 0) && hasTargetInRange;
  const movementFill = s.movement > 0
    ? Math.max(0, Math.min(100, (activeTroop.movementRemaining / s.movement) * 100))
    : 0;
  const attackEnergyCost = Number(s.basicAttack?.energyCost) || 0;
  const focusedName = activeTroop.focus?.stats?.name ||
    (activeTroop.focus?.layer ? `${activeTroop.focus.layer} turret` : activeTroop.focus?.type === 'base' ? 'King Tower' : activeTroop.focus ? 'Unit' : 'None');
  const actions = controllable
    ? `<div class="inspector-actions"><button id="inspectorMove" class="inspector-action move-action ${selectedMode === 'move' ? 'is-selected' : ''} ${canMove ? '' : 'no-budget'}" style="--movement-fill:${movementFill}%" ${!canMove ? 'disabled' : ''}><span>MOVE</span><small>${Math.round(activeTroop.availableMovement)} DIST</small></button><button id="inspectorAttack" class="inspector-action attack-action ${selectedMode === 'attack' ? 'is-selected' : ''} ${canAttack ? '' : 'no-budget'}" ${!canAttack ? 'disabled' : ''} title="${hasTargetInRange ? '' : 'No valid target in attack range'}"><span>ATTACK</span><small>${s.attackCost} AC${attackEnergyCost ? ` · ${attackEnergyCost} ${(s.resourceLabel || 'ENERGY').toUpperCase()}` : ''} · ${activeTroop.ac} LEFT</small></button></div>`
    : '';
  const academyMarkup = academyProgress
    ? `<button class="inspector-academy-button" id="inspectorAcademy" type="button">ACADEMY UPGRADES · LV ${academyProgress.level}</button>`
    : '';
  const movementBlock = activeTroop.movementBlockStatus;
  const movementBlockMarkup = movementBlock
    ? `<button type="button" class="movement-block-chip" data-movement-block-status title="${escapeHtml((movementBlock.causes || []).join(' '))}" aria-label="Automatic movement blocked; view cause">BLOCKED</button>`
    : '';
  const metricsMarkup = `<div class="inspector-metrics"><span>HP <b>${activeTroop.hp}/${activeTroop.maxHp}</b></span>${s.isNeutralMonster && activeTroop.camp ? `<span>CAMP RANGE <b>${activeTroop.camp.radius}</b></span><span>CAMP VISUAL RADIUS <b>${activeTroop.camp.visualRadius}</b></span>` : ''}${distanceLinkMarkup}${s.isBuilding ? '<span>TYPE <b>BUILDING</b></span><span>DECAY <b>Each turn</b></span>' : `<span>FORCE <b>${s.force}</b></span><span>ATTACK <b>${Math.round(attributes.atk)}</b></span><span>POWER <b>${Math.round(attributes.apt)}</b></span><span>ARMOR <b>${attributes.armor.toFixed(1)}</b></span><span>MAGIC RESIST <b>${attributes.magicResist.toFixed(1)}</b></span><span>CRIT CHANCE <b>${attributes.criticalChance.toFixed(1)}%</b></span><span>CRIT DAMAGE <b>${150 + attributes.criticalDamage}%</b></span><span>TENACITY <b>${attributes.tenacity.toFixed(1)}%</b></span><span>RANGE <b>${activeTroop.attackRange}</b></span><span>SIGHT <b>${activeTroop.sightRange}</b></span><span>${s.movementType === 'air' ? 'FLY MOVE' : 'MOVE'} <b>${Math.round(activeTroop.availableMovement)}/${Math.round(attributes.movement)}</b></span>${attributes.healthRegenPerTurn > 0 ? `<span>TEAM REGEN <b>${Math.round(attributes.healthRegenPerTurn * 100)}% MAX HP / TURN</b></span>` : ''}`}${penetrationMarkup}${resourceDisplay}<span>AC <b>${activeTroop.ac}</b></span></div>`;
  const detailsMarkup = inspectorExpanded
    ? `${metricsMarkup}<div class="inspector-abilities">FOCUS · ${focusedName} &nbsp; · &nbsp; ABILITIES · ${abilityNames}</div><div class="inspector-effects"><span class="effects-label">EFFECTS</span><div class="effect-status-list">${effectIcons}</div>${academyMarkup}</div>`
    : '';
  el.innerHTML = `<button class="inspector-close" id="closeInspector" aria-label="Close troop panel">×</button>
    <div class="inspector-heading"><strong>${s.name}</strong>${movementBlockMarkup}<button class="inspector-details-toggle" id="inspectorDetails" type="button">${inspectorExpanded ? 'LESS' : 'DETAILS'}</button>${inspectorExpanded ? `<span class="troop-hp">HP <b>${activeTroop.hp}/${activeTroop.maxHp}</b></span>` : ''}</div>
    ${detailsMarkup}
    ${actions}`;
  el.classList.remove('hidden');
  $('inspectorDetails').onclick = () => {
    inspectorExpanded = !inspectorExpanded;
    showTroopInspector();
  };
  el.querySelector('[data-movement-block-status]')?.addEventListener('click', () => showMovementBlockDetails(activeTroop));
  academyPanel.bindInlineInfo(el);
  el.querySelectorAll('[data-effect-index]').forEach((button) => {
    button.addEventListener('click', () => {
      const effect = activeTroop?.effects[Number(button.dataset.effectIndex)];
      if (effect && activeTroop) showEffectDetails(activeTroop, effect);
    });
  });
  $('inspectorAcademy')?.addEventListener('click', () => academyPanel.open(game, s.id, { readOnly: true, team: activeTroop.team }));
  $('closeInspector').onclick = () => {
    el.classList.add('hidden');
    activeTroop = null;
    activeStructure = null;
    activeNeutralDragon = null;
    activeJungleCamp = null;
    activeAura = null;
    window.activeTroop = null;
    inspectorExpanded = false;
    selectedMode = 'select';
    renderUI();
  };
  if (controllable) {
    $('inspectorMove').onclick = () => {
      if (game.isMoving() || !isOwner || activeTroop.stunned) return;
      cancelTargetingContinuation(game);
      selectedMode = selectedMode === 'move' ? 'select' : 'move';
      selectedCard = null;
      renderUI();
    };
    $('inspectorAttack').onclick = () => {
      if (game.isMoving() || !isOwner || activeTroop.stunned) return;
      cancelTargetingContinuation(game);
      if (selectedMode === 'attack') {
        selectedMode = 'select';
      } else {
        selectedMode = 'attack';
        const enemies = game.targetsFor(activeTroop);
        activeTroop.validateFocus(enemies);
        const eligible = activeTroop.eligibleTargets(enemies);
        const currentFocusInRange = activeTroop.focus && eligible.includes(activeTroop.focus) &&
          activeTroop.attackDistanceTo(activeTroop.focus) <= activeTroop.attackRangeAgainst(activeTroop.focus);
        const target = currentFocusInRange
          ? activeTroop.focus
          : activeTroop.selectTarget(enemies, { maxRange: activeTroop.attackRange });
        if (target) {
          activeTroop.focus = target;
          if (basicAttack(target)) selectedMode = 'select';
        } else toast('Choose a target in attack range');
      }
      selectedCard = null;
      renderUI();
    };
  }
}

function showCardInfo(card) {
  const el = $('abilityModal');
  if (card.kind === 'troop') {
    const hero = game.stats[card.troopId];
    if (!hero) return;
    const abilities = Object.values(game.abilities).filter((ability) => ability.troop === card.troopId && !ability.temporaryActionOnly);
    const basicAttack = hero.basicAttack;
    const basicAction = basicAttack?.iconId
      ? `<section class="hero-card-skills hero-basic-action"><strong>BASIC ACTION</strong><article><img src="${ABILITY_ICON_URLS[basicAttack.iconId] || ''}" alt=""><div><b>${basicAttack.name || 'Basic action'}</b><p>${basicAttack.description || ''}</p><small>${hero.attackCost} AC</small></div></article></section>`
      : '';
    const team = game.turns.currentTeam;
    const progress = game.players[team].academyProgress(card.troopId);
    el.classList.add('hero-card-modal');
    el.classList.remove('academy-modal');
    el.innerHTML = `<button class="modal-close" id="closeAbilityModal">×</button><small>HERO CARD</small><h3>${hero.name}</h3><p>${hero.description || 'Hero card.'}</p><div><span>Ink cost: ${hero.inkCost}</span><span>HP: ${hero.hp}</span><span>Attack range: ${hero.range}</span><span>Sight range: ${hero.sight}</span></div>${basicAction}<section class="hero-card-skills"><strong>SKILLS</strong>${abilities.map((ability) => `<article><b>${ability.name}</b><p>${ability.description || 'Hero ability.'}</p></article>`).join('')}</section><section class="hero-card-skills academy-inline"><strong>ACADEMY · LEVEL ${progress.level}</strong>${academyPanel.upgradeRowsMarkup(card.troopId, team, game)}</section>`;
    el.classList.remove('hidden');
    academyPanel.bindInlineInfo(el);
    $('closeAbilityModal').onclick = () => el.classList.add('hidden');
    return;
  }
  const data = getAbilityForCard(game.abilities, card);
  if (!data) return;
  el.classList.remove('hero-card-modal', 'academy-modal');
  const owner = game.stats[data.troop];
  const scaleText = Object.entries(data.scaling || {})
    .filter(([, ratio]) => ratio)
    .map(([stat, ratio]) => `${Math.round(ratio * 100)}% ${stat.toUpperCase()}`)
    .join(' + ');
  const damage = data.damagePerTurn
    ? `Damage: ${data.damagePerTurn} ${data.damageType || 'physical'} per turn`
    : data.damageFraction
    ? `Damage: ${Math.round(data.damageFraction * 100)}% max HP`
    : data.damage || scaleText
      ? `Damage: ${data.damage || 0}${scaleText ? ` + ${scaleText}` : ''}${data.damageType ? ` (${data.damageType})` : ''}`
      : 'Damage: None';
  const heal = data.heal ? `Healing: ${data.heal}` : '';
  const description = data.description || owner.name + "'s active ability.";
  const formula = data.damageFraction
    ? 'Fraction of target maximum HP'
    : scaleText || (data.damage ? 'Flat damage' : 'No damage scaling');
  const targeting = getAbilityCardTargeting(card, data);
  const apCost = card.targetingOverride ? 0 : (card.apCostOverride ?? card.apCost ?? data.apCost);
  const acCost = card.targetingOverride ? 0 : data.acCost;
  const targetText = data.choiceOptions?.length
    ? 'Target: choose an option'
    : data.summonBuilding
    ? 'Target: place the building anywhere on the arena'
    : targeting === 'unit'
    ? `Target: ${data.targetTeam || 'unit'} within ${data.targetRange} units`
    : targeting === 'self'
      ? 'Target: self (click anywhere on the arena)'
      : targeting === 'direction'
        ? data.arcAngle
          ? `Target: ${data.arcAngle}° arc within ${data.range} units`
          : `Target: direction, ${data.hitMode === 'first' ? 'first hit' : 'all hits'}`
        : data.burrowTurns
          ? 'Target: any point on the map'
          : `Target: area, radius ${data.radius}${data.castRange ? `; within ${data.castRange}` : ''}`;
  const duration = data.durationSeconds
    ? `Duration: ${data.durationSeconds} seconds`
    : data.duration ? `Duration: ${data.duration} turn ends` : '';
  el.innerHTML = `<button class="modal-close" id="closeAbilityModal">×</button><small>ABILITY CARD</small><h3>${card.name || data.name}</h3><p>${description}</p><div><span>Owner: ${owner.name}</span><span>AP cost: ${apCost}</span><span>AC cost: ${acCost}</span><span>${targetText}</span>${['area', 'direction'].includes(targeting) ? `<span>Aim precision: ${data.precision ?? 1}</span>` : ''}<span>${damage}</span><span>${heal}</span><span>${duration}</span><span>Scaling: ${formula}</span></div>`;
  el.classList.remove('hidden');
  $('closeAbilityModal').onclick = () => el.classList.add('hidden');
}

const ABILITY_MAX_RANGE_COLOR = '#5cecff';

function abilityMaxRangeRadius(ability, targeting, caster) {
  const maxRange = targeting === 'area'
    ? ability.castRange
    : targeting === 'unit'
      ? (ability.targetRange ?? ability.castRange)
      : targeting === 'direction'
        ? ability.range
        : null;
  if (!Number.isFinite(maxRange)) return null;
  const fromCenter = ability.preview?.rangeFromCenter === true;
  return maxRange + (fromCenter ? 0 : collisionRadiusOf(caster));
}

function drawAbilityRangeLimit(context, center, radius, color = ABILITY_MAX_RANGE_COLOR) {
  context.save();
  context.beginPath();
  context.arc(center.x, center.y, radius, 0, Math.PI * 2);
  context.fillStyle = `${color}12`;
  context.fill();
  context.setLineDash([14, 8]);
  context.lineDashOffset = -performance.now() / 55;
  context.lineWidth = 7;
  context.strokeStyle = '#081018e8';
  context.stroke();
  context.shadowColor = color;
  context.shadowBlur = 14;
  context.lineWidth = 3.5;
  context.strokeStyle = color;
  context.stroke();
  context.shadowBlur = 0;
  context.setLineDash([2, 9]);
  context.lineDashOffset = performance.now() / 80;
  context.lineWidth = 1.5;
  context.strokeStyle = '#ffffffdf';
  context.stroke();
  context.restore();
}

function selectCard(card) {
  if (game.winner !== null) return;
  if (game.isMoving()) return;
  if (game.targetingContinuation && game.targetingContinuation.card !== card)
    cancelTargetingContinuation(game);
  if (redrawMode) {
    if (card.temporaryAction) {
      toast('Temporary actions cannot be discarded');
      return;
    }
    if (card.kind === 'ability') {
      const index = selectedRedraw.indexOf(card);
      if (index >= 0) selectedRedraw.splice(index, 1);
      else if (selectedRedraw.length < 3) selectedRedraw.push(card);
      else toast('Select up to 3 cards');
      renderUI();
    } else toast('Only skill cards can be discarded');
    return;
  }
  selectedCard = card;
  selectedMode = card.kind === 'troop' ? 'deploy' : 'ability';
  aimNoise.reset(performance.now());
  updateTargetingPreview();
  const canUseAbilityCard = activeTroop && activeTroop.team === game.turns.currentTeam &&
    (card.allowAnyAlliedCaster
      ? card.ownerTeam === activeTroop.team
      : activeTroop.stats.id === card.troopId ||
        (activeTroop.isControllableMinion && activeTroop.borrowedAbilityIds?.includes(card.abilityId)));
  if (card.kind === 'ability' && !canUseAbilityCard) {
    toast('Select your matching troop on the battlefield');
    selectedCard = null;
    selectedMode = 'select';
    renderUI();
    return;
  }
  const ability = getAbilityForCard(game.abilities, card);
  if (card.kind === 'ability' && !ability) {
    toast(`Skill data unavailable: ${card.abilityId || card.name || 'unknown skill'}`);
    selectedCard = null;
    selectedMode = 'select';
    renderUI();
    return;
  }
  if ((card.choiceOptions || ability?.choiceOptions)?.length) {
    openAbilityChoice(card, ability);
    return;
  }
  renderUI();
}

function openAbilityChoice(card, ability) {
  if (!ability) {
    toast(`Skill data unavailable: ${card?.abilityId || card?.name || 'unknown skill'}`);
    return;
  }
  const el = $('abilityModal');
  el.style.backgroundImage = card.menuBackgroundUrl ? `url("${card.menuBackgroundUrl}")` : '';
  el.style.backgroundSize = card.menuBackgroundUrl ? 'cover' : '';
  el.style.backgroundPosition = card.menuBackgroundUrl ? 'center' : '';
  el.classList.remove('hero-card-modal', 'academy-modal');
  el.innerHTML = `<button class="modal-close" id="closeAbilityChoice">×</button><small>${card.choicePrompt ? 'CHOOSE SKILLS' : 'CHOOSE AN OPTION'}</small><h3>${ability.name}</h3><p>${card.choicePrompt || ability.description || ''}</p><div class="ability-choice-list"></div>`;
  const choices = el.querySelector('.ability-choice-list');
  for (const option of (card.choiceOptions || ability.choiceOptions)) {
    const button = document.createElement('button');
    button.className = 'ability-choice-option';
    const currentForm = activeTroop?.susanForm || activeTroop?.stats.startingForm;
    if (option.value && option.value === currentForm) {
      button.disabled = true;
      button.classList.add('current-choice');
    }
    const image = option.imageKey ? WEAPON_IMAGES[option.imageKey] : null;
    button.innerHTML = `${image?.src ? `<img src="${image.src}" alt="">` : ''}<span>${option.label}</span>`;
    button.addEventListener('click', () => {
      const choiceTarget = { abilityChoice: option.value };
      if (game.cast(card, activeTroop, activeTroop.x, activeTroop.y, choiceTarget)) {
        if (card.choiceMenuAfterCast && card.choiceOptions?.length) {
          selectedCard = card;
          selectedMode = 'ability';
          openAbilityChoice(card, ability);
        } else {
          el.classList.add('hidden');
          selectedCard = null;
          selectedMode = 'select';
          renderUI();
        }
      } else toast(game.message);
    });
    choices.appendChild(button);
  }
  el.classList.remove('hidden');
  $('closeAbilityChoice').onclick = () => {
    el.classList.add('hidden');
    selectedCard = null;
    selectedMode = 'select';
    renderUI();
  };
}

function basicAttack(target = null) {
  if (game.winner !== null) return;
  if (game.isMoving()) return;
  if (!activeTroop || activeTroop.team !== game.turns.currentTeam) {
    toast('Select one of your troops');
    return;
  }
  if (activeTroop.stunned) {
    toast('Troop is stunned');
    return;
  }
  if (activeTroop.isClone) {
    toast('Clones cannot be controlled');
    return;
  }
  const eligible = game.targetsFor(activeTroop);
  if (target?.isNeutralDragonTarget && !eligible.includes(target)) eligible.push(target);
  if (target?.stats?.isNeutralMonster && !eligible.includes(target)) eligible.push(target);
  activeTroop.validateFocus(eligible);
  if (!activeTroop.focus) activeTroop.updateFocus(eligible);
  const resolvedTarget = target?.team !== undefined ? target : activeTroop.focus;
  const supportAttack = activeTroop.stats.targetPreference === 'allies';
  if (!resolvedTarget || (resolvedTarget.team === activeTroop.team && !supportAttack) || resolvedTarget.hp <= 0 || activeTroop.attackDistanceTo(resolvedTarget) > activeTroop.attackRangeAgainst(resolvedTarget)) {
    toast(supportAttack ? 'No ally in attack range' : 'No enemy in attack range');
    return;
  }
  if (!activeTroop.eligibleTargets(eligible).includes(resolvedTarget)) {
    toast(activeTroop.stats.targetPreference === 'structures'
      ? `${activeTroop.stats.name} prioritizes structures while one is in sight`
      : 'This troop cannot target that unit type');
    return;
  }
  if (activeTroop.ac < activeTroop.stats.attackCost) {
    toast('Not enough AC');
    return;
  }
  const damage = game.attack(activeTroop, resolvedTarget);
  if (damage !== false) {
    const targetName = resolvedTarget.stats?.name || (resolvedTarget.layer ? `${resolvedTarget.layer} turret` : 'base');
    const message = game.applyHeroHook(activeTroop, 'attackLog', targetName, damage) ||
      (supportAttack
        ? `${game.teamName(activeTroop.team)} ${activeTroop.stats.name} restored ${damage} HP to allies`
        : `${game.teamName(activeTroop.team)} ${activeTroop.stats.name} dealt ${damage} ${activeTroop.stats.basicAttack.damageType} damage`);
    game.addEvent(message, activeTroop.team);
    renderUI();
    return true;
  }
  return false;
}
function endTurn() {
  if (game.winner !== null) return;
  if (game.isMoving()) return;
  cancelTargetingContinuation(game);
  game.endTurn();
  activeTroop = null;
  inspectorExpanded = false;
  activeStructure = null;
  activeNeutralDragon = null;
  activeJungleCamp = null;
  activeAura = null;
  window.activeTroop = null;
  selectedCard = null;
  selectedMode = 'select';
  renderUI();
}
function moveSelected(p) {
  if (game.winner !== null) return;
  if (game.isMoving()) return false;
  if (!activeTroop || activeTroop.team !== game.turns.currentTeam) {
    toast('Select one of your troops');
    return false;
  }
  if (activeTroop.stunned) {
    toast('Troop is stunned');
    return false;
  }
  if (game.move(activeTroop, p.x, p.y)) {
    game.addEvent(game.message, activeTroop.team);
    renderUI();
    return true;
  }
  toast(game.message);
  return false;
}
canvas.onmousemove = (e) => {
  hover = fieldPoint(e);
  canvas.style.cursor = macronJobAt(hover) && activeTroop ? 'pointer' : '';
  updateTargetingPreview();
};
canvas.onclick = (e) => {
  if (game.isMoving() || game.winner !== null) return;
  const p = fieldPoint(e);
  hover = p;
  updateTargetingPreview(performance.now());
  if (selectedMode === 'select') {
    const job = macronJobAt(p);
    if (job && activeTroop && activeTroop.team === game.turns.currentTeam) {
      const owner = game.board.troops.find((unit) => unit.id === job.crossingOwnerId && unit.hp > 0);
      if (owner && game.applyHeroHook(owner, 'onJobClicked', activeTroop, job)) {
        toast(`${activeTroop.stats.name} is dashing to the briefcase`);
        renderUI();
        return;
      }
      if (!owner) toast('That briefcase is no longer available');
    }
    const aura = auraAtBoundary(p);
    if (aura) {
      activeAura = aura;
      activeTroop = null;
      activeStructure = null;
      activeNeutralDragon = null;
      activeJungleCamp = null;
      window.activeTroop = null;
      showTroopInspector();
      renderUI();
      return;
    }
  }
  activeAura = null;
  if (selectedMode === 'deploy' && selectedCard) {
    if (game.deploy(selectedCard, aimPoint.x, aimPoint.y)) {
      toast(`${selectedCard.name} deployed`);
      selectedCard = null;
      selectedMode = 'select';
      deploymentPreview = null;
    } else {
      toast(game.message);
      updateTargetingPreview();
    }
  } else if (selectedMode === 'ability' && selectedCard && activeTroop) {
    const castCard = selectedCard;
    const ability = getAbilityForCard(game.abilities, castCard);
    if (!ability) {
      toast(`Skill data unavailable: ${castCard.abilityId || castCard.name || 'unknown skill'}`);
      selectedCard = null;
      selectedMode = 'select';
      deploymentPreview = null;
      renderUI();
      return;
    }
    const targeting = getAbilityCardTargeting(castCard, ability);
    const target = targeting === 'unit' ? abilityTargetAt(p, ability, activeTroop) : null;
    const targetPoint = ['area', 'direction'].includes(targeting) ? aimPoint : p;
    if (game.cast(castCard, activeTroop, targetPoint.x, targetPoint.y, target)) {
      if (game.targetingContinuation?.card === castCard) {
        toast(game.message);
      } else {
        toast(`${castCard.name} cast`);
        if (castCard.choiceMenuAfterCast && castCard.choiceOptions?.length) {
          selectedCard = castCard;
          selectedMode = 'ability';
          openAbilityChoice(castCard, ability);
        } else {
          selectedCard = null;
          selectedMode = 'select';
        }
      }
    } else {
      toast(game.message);
    }
  } else if (selectedMode === 'move') {
    if (moveSelected(p)) selectedMode = 'select';
  } else if (selectedMode === 'attack') {
    const troopTarget = troopAt(p);
    const jungleTarget = !troopTarget && activeTroop ? game.jungleMonsterAt(p) : null;
    const neutralTarget = !troopTarget && activeTroop ? game.neutralDragonAt(p, activeTroop.team) : null;
    const target = troopTarget && (activeTroop?.stats.targetPreference === 'allies'
      ? troopTarget.team === activeTroop.team
      : troopTarget.team !== game.turns.currentTeam)
      ? troopTarget
      : activeTroop?.stats.targetPreference === 'allies' ? null : jungleTarget || neutralTarget || turretAt(p) || baseAt(p);
    if (target && basicAttack(target)) selectedMode = 'select';
    else if (!target) toast('Choose an enemy in attack range');
  } else {
    const troop = troopAt(p);
    if (troop) {
      if (activeTroop !== troop) inspectorExpanded = false;
      if (troop.isDrone) {
        activeTroop = troop;
        activeStructure = null;
        activeNeutralDragon = null;
        activeJungleCamp = null;
        window.activeTroop = troop;
        selectedMode = 'select';
        toast('Drones cannot be controlled');
        showTroopInspector();
        renderUI();
        return;
      }
      if (troop.team === game.turns.currentTeam && troop.isClone) {
        activeTroop = troop;
        activeStructure = null;
        activeNeutralDragon = null;
        activeJungleCamp = null;
        window.activeTroop = troop;
        selectedMode = 'select';
        toast('Clones cannot be controlled');
        showTroopInspector();
        renderUI();
        return;
      }
      activeTroop = troop;
      activeStructure = null;
      activeNeutralDragon = null;
      activeJungleCamp = null;
      window.activeTroop = troop;
      if (troop.team === game.turns.currentTeam) {
        activeTroop.validateFocus(game.targetsFor(activeTroop));
        if (!activeTroop.focus) activeTroop.updateFocus(game.targetsFor(activeTroop));
      }
    } else {
      const camp = jungleCampAt(p);
      if (camp) {
        activeJungleCamp = camp;
        activeTroop = null;
        activeStructure = null;
        activeNeutralDragon = null;
        window.activeTroop = null;
        selectedMode = 'select';
      } else {
        const structure = structureAt(p);
        if (structure) {
          if (activeTroop && activeTroop.team === game.turns.currentTeam && structure.team !== activeTroop.team) {
            if (activeTroop.attackDistanceTo(structure) <= activeTroop.attackRangeAgainst(structure)) activeTroop.focus = structure;
            else toast('Structure is outside attack range');
          }
          activeStructure = structure;
          activeTroop = null;
          activeNeutralDragon = null;
          activeJungleCamp = null;
          window.activeTroop = null;
          selectedMode = 'select';
        } else {
          const dragonTarget = game.neutralDragonAt(p, game.turns.currentTeam);
          if (dragonTarget) {
            activeNeutralDragon = game.neutralDragon;
            activeTroop = null;
            activeStructure = null;
            activeJungleCamp = null;
            window.activeTroop = null;
            selectedMode = 'select';
          }
        }
      }
    }
  }
  showTroopInspector();
  renderUI();
};
canvas.oncontextmenu = (e) => {
  e.preventDefault();
  if (game.isMoving() || game.winner !== null) return;
  const point = fieldPoint(e);
  const troopTarget = troopAt(point);
  const jungleTarget = !troopTarget && activeTroop ? game.jungleMonsterAt(point) : null;
  const neutralTarget = !troopTarget && activeTroop ? game.neutralDragonAt(point, activeTroop.team) : null;
  const support = activeTroop?.stats.targetPreference === 'allies';
  const target = troopTarget && (support
    ? troopTarget.team === activeTroop?.team
    : troopTarget.team !== activeTroop?.team)
    ? troopTarget
    : support ? null : jungleTarget || neutralTarget || turretAt(point) || baseAt(point);
  if (target) basicAttack(target);
  else basicAttack();
};

function drawExtras() {
  const c = renderer.ctx;
  c.save();
  applyArenaTransform(c, game.board.width, game.board.height);
  if (deploymentPreview && selectedCard) {
    const stats = game.stats[selectedCard.troopId];
    const color = deploymentPreview.valid ? '#55aaff' : '#ff4d64';
    const positions = deploymentPreview.positions.length
      ? deploymentPreview.positions
      : [{ x: aimPoint.x, y: aimPoint.y }];
    const previewPositions = deploymentPreview.previewPositions || positions.map((position) => ({
      ...position,
      troopId: selectedCard.troopId,
    }));
    const arenaScale = arenaTransformScale(canvas.width, canvas.height);
    for (const position of previewPositions) {
      const previewStats = game.stats[position.troopId] || stats;
      const size = previewStats?.size ?? 1;
      const icon = UNIT_ICON_IMAGES[position.troopId] || UNIT_ICON_IMAGES[selectedCard.troopId];
      const unitRadius = RADIUS_PER_SIZE;
      c.save();
      c.translate(position.x, position.y);
      c.scale(1 / arenaScale.x, 1 / arenaScale.y);
      c.scale(size, size);
      c.globalAlpha = 0.96;
      c.shadowColor = color;
      c.shadowBlur = 12;
      c.fillStyle = '#10141beF';
      c.strokeStyle = color;
      c.lineWidth = 2.5 / size;
      c.setLineDash(deploymentPreview.valid ? [] : [5 / size, 3 / size]);
      traceUnitCircle(c, unitRadius);
      c.fill();
      c.shadowBlur = 0;
      if (icon?.complete && icon.naturalWidth > 0) {
        c.save();
        traceUnitCircle(c, unitRadius);
        c.clip();
        c.drawImage(icon, -unitRadius, -unitRadius, unitRadius * 2, unitRadius * 2);
        c.restore();
      } else {
        c.fillStyle = color;
        c.font = '900 15px Segoe UI';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(stats?.icon || stats?.name?.[0] || '?', 0, 0);
      }
      c.strokeStyle = color;
      traceUnitCircle(c, unitRadius);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
  }
  for (const source of game.board.troops) {
    if (source.hp <= 0 || !source.channelledTargetId) continue;
    const target = [...game.board.troops, ...game.board.turrets, ...game.board.towers]
      .find((unit) => unit.id === source.channelledTargetId && unit.hp > 0);
    if (!target) continue;
    const color = source.stats.visuals?.attackBeamColor || '#f6a8ff';
    c.save();
    c.strokeStyle = `${color}dd`;
    c.shadowColor = color;
    c.shadowBlur = 12;
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(source.x, source.y); c.lineTo(target.x, target.y); c.stroke();
    c.restore();
    for (const path of source.prismSecondaryRayPaths || []) {
      const secondary = [...game.board.troops, ...game.board.turrets, ...game.board.towers]
        .find((unit) => unit.id === path.targetId && unit.hp > 0);
      if (!secondary) continue;
      c.save();
      c.strokeStyle = `${color}bb`;
      c.shadowColor = color;
      c.shadowBlur = 8;
      c.lineWidth = 3;
      c.setLineDash([6, 4]);
      c.beginPath(); c.moveTo(path.start.x, path.start.y); c.lineTo(secondary.x, secondary.y); c.stroke();
      c.restore();
    }
  }
  const targetingAbility = selectedMode === 'ability' && selectedCard
    ? getAbilityForCard(game.abilities, selectedCard)
    : null;
  if ((selectedMode === 'deploy' && selectedCard || targetingAbility &&
    ['area', 'direction'].includes(getAbilityCardTargeting(selectedCard, targetingAbility))) &&
    Math.hypot(aimPoint.x - hover.x, aimPoint.y - hover.y) > 0.5) {
    c.save();
    c.strokeStyle = '#f4f7ff99';
    c.lineWidth = 1.5;
    c.setLineDash([4, 4]);
    c.beginPath();
    c.moveTo(hover.x, hover.y);
    c.lineTo(aimPoint.x, aimPoint.y);
    c.stroke();
    c.restore();
  }
  if (activeTroop && activeTroop.hp > 0 && !activeTroop.burrowed) {
    if (activeTroop.wanderer?.trajectory) {
      const orbit = activeTroop.wanderer.trajectory;
      c.save();
      c.strokeStyle = activeTroop.stats.id === 'wandering_amnesty' ? '#b8f5ffdd' : '#ff759bdd';
      c.lineWidth = 3;
      c.setLineDash([11, 6]);
      c.shadowColor = c.strokeStyle;
      c.shadowBlur = 10;
      c.beginPath();
      for (let index = 0; index <= 96; index++) {
        const phase = index / 96 * Math.PI * 2;
        const x = orbit.center.x + orbit.majorX * Math.cos(phase) + orbit.minorX * Math.sin(phase);
        const y = orbit.center.y + orbit.majorY * Math.cos(phase) + orbit.minorY * Math.sin(phase);
        if (index === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.closePath();
      c.stroke();
      c.restore();
    }
    c.lineWidth = 3;
    c.setLineDash([9, 5]);
    c.strokeStyle = '#bafaffee';
    c.beginPath();
    c.arc(activeTroop.x, activeTroop.y, activeTroop.sightRange + activeTroop.collisionRadius, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#ffe36bff';
    c.beginPath();
    c.arc(activeTroop.x, activeTroop.y, activeTroop.attackRange + activeTroop.collisionRadius, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    if (activeTroop.stats.isNeutralMonster && activeTroop.camp) {
      c.save();
      c.strokeStyle = '#e8c568aa';
      c.lineWidth = 2;
      c.setLineDash([6, 6]);
      c.beginPath();
      c.arc(activeTroop.camp.x, activeTroop.camp.y, activeTroop.camp.radius, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }
  if (activeJungleCamp) {
    c.save();
    c.strokeStyle = '#e8c568dd';
    c.lineWidth = 3;
    c.setLineDash([10, 7]);
    c.shadowColor = '#e8c568aa';
    c.shadowBlur = 7;
    c.beginPath();
    c.arc(activeJungleCamp.x, activeJungleCamp.y, activeJungleCamp.radius, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  if (activeStructure && activeStructure.hp > 0) {
    c.save();
    c.lineWidth = 4;
    c.setLineDash([10, 5]);
    c.strokeStyle = activeStructure.team === 0 ? '#8ffaff' : '#ff9aa4';
    c.shadowColor = c.strokeStyle;
    c.shadowBlur = 10;
    c.beginPath();
    c.arc(activeStructure.x, activeStructure.y, structureAttackRange(activeStructure), 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  if (activeNeutralDragon?.alive) {
    c.save();
    c.lineWidth = 4;
    c.setLineDash([10, 5]);
    c.strokeStyle = '#ffe36bff';
    c.shadowColor = '#ffe36bff';
    c.shadowBlur = 10;
    c.beginPath();
    c.arc(activeNeutralDragon.x, activeNeutralDragon.y,
      NEUTRAL_DRAGON_STATS.range + activeNeutralDragon.collisionRadius, 0, Math.PI * 2);
    c.stroke();
    c.restore();
    for (const team of [0, 1]) {
      const focus = activeNeutralDragon.focusByTeam[team];
      if (!focus || focus.hp <= 0) continue;
      const color = team === 0 ? '#38e7ef' : '#ff435f';
      c.save();
      c.strokeStyle = color;
      c.fillStyle = `${color}18`;
      c.lineWidth = 4;
      c.shadowColor = color;
      c.shadowBlur = 12;
      c.beginPath();
      c.arc(focus.x, focus.y, collisionRadiusOf(focus) + 7, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.setLineDash([8, 5]);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(activeNeutralDragon.x, activeNeutralDragon.y);
      c.lineTo(focus.x, focus.y);
      c.stroke();
      c.restore();
    }
  }
  for (const terrain of game.board.terrains) {
    c.save();
    if (terrain.type === 'rock') {
      c.fillStyle = '#59616d';
      c.beginPath();
      c.arc(terrain.x, terrain.y, terrain.r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#9aa3ad';
      c.stroke();
    } else {
      c.fillStyle = '#3d4652';
      c.fillRect(terrain.x, terrain.y, terrain.w, terrain.h);
      c.strokeStyle = '#748091';
      c.strokeRect(terrain.x, terrain.y, terrain.w, terrain.h);
    }
    c.restore();
  }
  renderer.drawWandererZones(c, game);
  for (const crossing of game.board.macronCrosswalks || []) {
    if (crossing.expiresAt <= game.turns.turnNumber) continue;
    c.save();
    const dx = crossing.end.x - crossing.start.x;
    const dy = crossing.end.y - crossing.start.y;
    const length = Math.hypot(dx, dy) || 1;
    const normal = { x: -dy / length, y: dx / length };
    c.globalAlpha = 0.38;
    c.strokeStyle = crossing.team === 0 ? '#55e1dd' : '#ff6978';
    c.lineCap = 'round'; c.lineWidth = crossing.width;
    c.beginPath(); c.moveTo(crossing.start.x, crossing.start.y); c.lineTo(crossing.end.x, crossing.end.y); c.stroke();
    c.globalAlpha = 0.65; c.strokeStyle = '#fff5db'; c.lineWidth = 2;
    c.setLineDash([9, 8]); c.beginPath(); c.moveTo(crossing.start.x, crossing.start.y); c.lineTo(crossing.end.x, crossing.end.y); c.stroke(); c.setLineDash([]);
    for (let distance = 10; distance < length - 4; distance += 18) {
      const x = crossing.start.x + dx / length * distance;
      const y = crossing.start.y + dy / length * distance;
      c.globalAlpha = 0.5; c.strokeStyle = '#fff4da'; c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x - normal.x * crossing.width * 0.34, y - normal.y * crossing.width * 0.34);
      c.lineTo(x + normal.x * crossing.width * 0.34, y + normal.y * crossing.width * 0.34);
      c.stroke();
    }
    c.restore();
  }
  for (const job of game.board.macronJobs || []) {
    if (job.expiresAt <= game.turns.turnNumber) continue;
    const hovered = Math.hypot(hover.x - job.x, hover.y - job.y) <= 22;
    c.save(); c.translate(job.x, job.y); c.shadowColor = '#ffc857'; c.shadowBlur = hovered ? 18 : 10;
    c.fillStyle = '#241f2be8'; c.strokeStyle = '#f8cc6b'; c.lineWidth = hovered ? 2 : 1.5;
    c.beginPath(); c.roundRect(-7, -5, 14, 10, 2); c.fill(); c.stroke();
    c.beginPath(); c.roundRect(-3, -8, 6, 4, 1.5); c.stroke();
    c.fillStyle = '#f8cc6b'; c.fillRect(-1, -2, 2, 4); c.restore();
  }
  for (const zone of game.board.boundaryZones || []) {
    if (zone.active === false || !zone.visual) continue;
    c.save(); c.fillStyle = zone.visual.fill || '#d7bcff16'; c.strokeStyle = zone.visual.stroke || '#d8b8ff'; c.lineWidth = zone.visual.lineWidth || 4; c.shadowColor = zone.visual.stroke || '#bd8dff'; c.shadowBlur = 14;
    if (zone.shape === 'hex') {
      c.beginPath();
      for (let index = 0; index < 6; index++) {
        const x = zone.x + Math.cos(index * Math.PI / 3) * zone.radius;
        const y = zone.y + Math.sin(index * Math.PI / 3) * zone.radius;
        if (index) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.closePath(); c.fill(); c.stroke();
    } else { c.beginPath(); c.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2); c.fill(); c.stroke(); }
    const image = renderer.boundaryZoneImages.get(zone.visual.sprite);
    if (image?.complete && image.naturalWidth > 0) c.drawImage(image, zone.x - zone.radius, zone.y - zone.radius, zone.radius * 2, zone.radius * 2);
    c.restore();
  }
  for (const troop of game.board.troops) {
    if (troop.stats.isNeutralMonster || troop.hp <= 0 || troop.burrowed || !troop.isMoving()) continue;
    c.save();
    c.strokeStyle = troop.team === 0 ? '#55e1dd99' : '#ff697899';
    c.lineWidth = 2;
    c.setLineDash([6, 5]);
    c.beginPath();
    c.moveTo(troop.x, troop.y);
    for (const wp of troop.waypoints) {
      c.lineTo(wp.x, wp.y);
    }
    c.stroke();
    const dest = troop.waypoints[troop.waypoints.length - 1];
    if (dest) {
      c.fillStyle = troop.team === 0 ? '#55e1dd55' : '#ff697855';
      c.beginPath();
      c.arc(dest.x, dest.y, 5, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  for (const troop of game.board.troops) {
    if (troop.stats.isNeutralMonster || troop.stats.isMacronBriefcase || troop.hp <= 0 || troop.burrowed) continue;
    renderer.drawTroop(troop);
  }
  renderer.drawWandererCreatures(c, game);
  renderer.drawEffectTethers(c, game);
  for (const troop of game.board.troops) {
    const barrier = troop.effects.find((effect) => effect.type === 'line-barrier' && effect.remainingTurns > 0);
    if (!barrier || troop.hp <= 0) continue;
    const centerX = troop.x + Math.cos(barrier.angle) * (barrier.frontOffset || 0);
    const centerY = troop.y + Math.sin(barrier.angle) * (barrier.frontOffset || 0);
    const perpendicular = barrier.angle + Math.PI / 2;
    const halfLength = barrier.length / 2;
    const start = { x: centerX - Math.cos(perpendicular) * halfLength, y: centerY - Math.sin(perpendicular) * halfLength };
    const end = { x: centerX + Math.cos(perpendicular) * halfLength, y: centerY + Math.sin(perpendicular) * halfLength };
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = '#d5e1e8';
    c.shadowColor = '#e7f3ff';
    c.shadowBlur = 15;
    c.lineWidth = 13;
    c.beginPath();
    c.moveTo(start.x, start.y);
    c.lineTo(end.x, end.y);
    c.stroke();
    c.shadowBlur = 0;
    c.strokeStyle = '#76848d';
    c.lineWidth = 3;
    c.stroke();
    c.restore();
  }
  for (const effect of game.board.areaEffects) {
    if (effect.kind === 'fairy-explosion') continue;
    const fade = Math.max(0, effect.remainingSeconds / effect.duration);
    const color = effect.team === 0 ? '#55e1dd' : '#ff6978';
    c.save();
    const effectSprite = effect.visualKey ? EFFECT_SPRITE_IMAGES[effect.visualKey] : null;
    if (effect.kind === 'milo-water-block' || effect.kind === 'milo-water-block-impact') {
      const frames = EFFECT_SPRITE_FRAMES[effect.framesKey] || [];
      const progress = Math.max(0, Math.min(1, 1 - effect.remainingSeconds / effect.duration));
      const frameIndex = Math.min(frames.length - 1, Math.floor(progress * frames.length));
      const frame = frames[frameIndex];
      const image = frame?.image || frame;
      if (frame && image?.complete && image.naturalWidth > 0) {
        c.globalAlpha = Math.min(1, fade * 1.5);
        const fallProgress = frameIndex < 4 ? frameIndex / 3 : 1;
        const y = effect.y - effect.fallHeight * (1 - fallProgress);
        c.drawImage(image, frame.x, frame.y, frame.width, frame.height,
          effect.x - effect.width / 2, y - effect.height / 2, effect.width, effect.height);
      }
      c.restore();
      continue;
    }
    if (effect.kind === 'milo-hydroplane-flight') {
      const progress = Math.max(0, Math.min(1, 1 - effect.remainingSeconds / effect.duration));
      const dx = effect.end.x - effect.start.x;
      const dy = effect.end.y - effect.start.y;
      const traveled = Math.hypot(dx, dy) * progress;
      const angle = effect.angle;
      const planeX = effect.start.x + dx * progress;
      const planeY = effect.start.y + dy * progress;
      if (traveled > 0) {
        const trailX = effect.start.x + dx * progress / 2;
        const trailY = effect.start.y + dy * progress / 2;
        c.translate(trailX, trailY);
        c.rotate(angle);
        const spray = c.createLinearGradient(0, -effect.width / 2, 0, effect.width / 2);
        spray.addColorStop(0, '#4bd8ff05');
        spray.addColorStop(0.5, '#a7f5ff66');
        spray.addColorStop(1, '#4bd8ff05');
        c.fillStyle = spray;
        c.fillRect(-traveled / 2, -effect.width / 2, traveled, effect.width);
        c.strokeStyle = '#b7f5ff88';
        c.lineWidth = 2;
        c.setLineDash([12, 9]);
        for (const edge of [-effect.width / 2, effect.width / 2]) {
          c.beginPath();
          c.moveTo(-traveled / 2, edge);
          c.lineTo(traveled / 2, edge);
          c.stroke();
        }
        c.setLineDash([]);
      }
      c.restore();
      if (effectSprite?.complete && effectSprite.naturalWidth > 0) {
        c.save();
        c.translate(planeX, planeY);
        c.rotate(angle + Math.PI / 2);
        const span = effect.width;
        const length = span * effectSprite.naturalHeight / effectSprite.naturalWidth;
        c.globalAlpha = Math.min(1, fade * 1.4);
        c.shadowColor = '#82eaff';
        c.shadowBlur = 16;
        c.drawImage(effectSprite, -span / 2, -length / 2, span, length);
        c.restore();
      }
      continue;
    }
    if (effect.kind === 'alice-lightning' && effectSprite?.complete && effectSprite.naturalWidth > 0) {
      c.globalAlpha = Math.min(1, fade * 1.15);
      c.globalCompositeOperation = 'screen';
      const width = effect.visualWidth || effect.radius * 4;
      const height = effect.visualHeight || effect.radius * 6;
      c.drawImage(effectSprite, effect.x - width / 2, effect.y - height + effect.radius, width, height);
      c.restore();
      continue;
    }
    if (effectSprite?.complete && effectSprite.naturalWidth > 0) {
      const presentation = effect.visualPresentation || {};
      const scaleInDuration = Math.max(0, presentation.scaleInDurationSeconds || 0);
      const elapsedSeconds = effect.duration - effect.remainingSeconds;
      const scaleInProgress = scaleInDuration > 0
        ? Math.max(0, Math.min(1, elapsedSeconds / scaleInDuration))
        : 1;
      const easedScaleIn = 1 - (1 - scaleInProgress) ** 3;
      const initialScale = Math.max(0, Math.min(1, presentation.initialScale ?? 1));
      const visualScale = initialScale + (1 - initialScale) * easedScaleIn;
      const visualRadius = effect.radius * visualScale;
      c.globalAlpha = Math.min(1, fade * (presentation.opacity ?? 0.9));
      const diameter = visualRadius * 2;
      const sourceSize = Math.min(effectSprite.naturalWidth, effectSprite.naturalHeight);
      const sourceX = (effectSprite.naturalWidth - sourceSize) / 2;
      const sourceY = (effectSprite.naturalHeight - sourceSize) / 2;
      c.beginPath();
      c.arc(effect.x, effect.y, visualRadius, 0, Math.PI * 2);
      c.clip();
      c.drawImage(
        effectSprite,
        sourceX, sourceY, sourceSize, sourceSize,
        effect.x - visualRadius, effect.y - visualRadius, diameter, diameter,
      );
      c.restore();
      continue;
    }
    if (effect.kind === 'ricochet-path') {
      const points = effect.points || [];
      c.globalAlpha = Math.min(1, fade * 1.4);
      c.strokeStyle = color;
      c.lineWidth = 4;
      c.setLineDash([9, 5]);
      c.beginPath();
      points.forEach((point, index) => index === 0 ? c.moveTo(point.x, point.y) : c.lineTo(point.x, point.y));
      c.stroke();
      c.setLineDash([]);
      const segments = points.slice(1).map((point, index) => ({
        from: points[index], to: point,
        length: Math.hypot(point.x - points[index].x, point.y - points[index].y),
      }));
      let travel = segments.reduce((sum, segment) => sum + segment.length, 0) * (1 - fade);
      let projectile = points[0];
      for (const segment of segments) {
        if (travel <= segment.length) {
          const ratio = segment.length ? travel / segment.length : 1;
          projectile = {
            x: segment.from.x + (segment.to.x - segment.from.x) * ratio,
            y: segment.from.y + (segment.to.y - segment.from.y) * ratio,
          };
          break;
        }
        travel -= segment.length;
        projectile = segment.to;
      }
      c.fillStyle = '#fff3ac';
      c.shadowColor = '#ffd86b';
      c.shadowBlur = 18;
      c.beginPath();
      c.arc(projectile.x, projectile.y, 9, 0, Math.PI * 2);
      c.fill();
      c.restore();
      continue;
    }
    c.globalAlpha = fade * 0.55;
    c.fillStyle = color;
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.beginPath();
    if (effect.kind === 'arc') {
      const half = effect.arcAngle * Math.PI / 360;
      c.moveTo(effect.x, effect.y);
      c.arc(effect.x, effect.y, effect.range, effect.angle - half, effect.angle + half);
      c.closePath();
    } else {
      c.arc(effect.x, effect.y, effect.radius, 0, Math.PI * 2);
    }
    c.fill();
    c.stroke();
    c.restore();
  }
  for (const owner of game.board.troops) {
    const dome = owner.effects.find((effect) => effect.type === 'protective-dome' && effect.remainingAmount > 0);
    if (!dome || owner.hp <= 0) continue;
    c.save();
    c.fillStyle = owner.team === 0 ? '#55e1dd18' : '#ff697818';
    c.strokeStyle = owner.team === 0 ? '#55e1ddaa' : '#ff6978aa';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(owner.x, owner.y, dome.radius, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#eef3f7';
    c.font = 'bold 12px Segoe UI';
    c.textAlign = 'center';
    c.fillText(`DOME ${Math.ceil(dome.remainingAmount)} HP`, owner.x, owner.y - dome.radius - 8);
    c.restore();
  }
  for (const strike of game.board.strikes) {
    if (strike.team !== game.turns.currentTeam) continue;
    const data = game.abilities[strike.abilityId];
    if (!data) continue;
    c.save();
    if (data.targeting === 'direction' && Number.isFinite(strike.angle)) {
      const direction = { x: Math.cos(strike.angle), y: Math.sin(strike.angle) };
      const distances = [];
      if (direction.x > 0) distances.push((game.board.width - strike.x) / direction.x);
      else if (direction.x < 0) distances.push(-strike.x / direction.x);
      if (direction.y > 0) distances.push((game.board.height - strike.y) / direction.y);
      else if (direction.y < 0) distances.push(-strike.y / direction.y);
      const length = Math.max(0, Math.min(...distances.filter((value) => Number.isFinite(value) && value >= 0)));
      const width = data.width || data.lineWidth || 24;
      c.translate(strike.x, strike.y);
      c.rotate(strike.angle);
      c.fillStyle = '#65dfff22';
      c.strokeStyle = '#93eaffbb';
      c.lineWidth = 2;
      c.setLineDash([9, 6]);
      c.fillRect(0, -width / 2, length, width);
      c.strokeRect(0, -width / 2, length, width);
      c.setLineDash([]);
      c.fillStyle = '#e5faff';
      c.font = 'bold 13px Segoe UI';
      c.textAlign = 'left';
      c.fillText(`${data.name} · ${strike.remainingTurns} turn ends`, 8, -width / 2 - 8);
      c.restore();
      continue;
    }
    c.strokeStyle = '#d2a8ffcc';
    c.fillStyle = '#b985ff14';
    c.lineWidth = 3;
    c.setLineDash([8, 6]);
    c.beginPath();
    c.arc(strike.x, strike.y, data.radius, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.setLineDash([4, 5]);
    c.strokeStyle = '#f6e7ffdd';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(strike.x, strike.y, data.centerRadius, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#f0e4ff';
    c.font = 'bold 13px Segoe UI';
    c.textAlign = 'center';
    c.fillText(`SKYFALL · ${strike.remainingTurns} turn ends`, strike.x, strike.y - data.radius - 10);
    c.restore();
  }
  for (const impact of game.board.impacts) {
    const progress = 1 - impact.remainingSeconds / impact.duration;
    c.save();
    if (impact.kind === 'dragon-wave') {
      const alpha = Math.max(0, 1 - progress * 0.82);
      const waveRadius = impact.radius * progress;
      c.globalAlpha = alpha;
      c.fillStyle = `${impact.color}12`;
      c.strokeStyle = `${impact.color}e8`;
      c.lineWidth = 8;
      c.beginPath();
      c.arc(impact.x, impact.y, waveRadius, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = `${impact.color}88`;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(impact.x, impact.y, Math.max(0, waveRadius - 13), 0, Math.PI * 2);
      c.stroke();
      c.font = 'bold 20px Segoe UI';
      c.textAlign = 'center';
      const messageWidth = c.measureText(impact.message).width + 32;
      c.fillStyle = '#080b10d9';
      c.fillRect(game.board.width / 2 - messageWidth / 2, 22, messageWidth, 36);
      c.fillStyle = impact.color;
      c.shadowColor = impact.color;
      c.shadowBlur = 14;
      c.fillText(impact.message, game.board.width / 2, 47);
      c.restore();
      continue;
    }
    if (impact.kind === 'skyfall') {
      const alpha = Math.max(0, 1 - progress);
      const expansion = 0.35 + progress;
      c.fillStyle = `rgba(243, 223, 255, ${0.2 * alpha})`;
      c.strokeStyle = `rgba(226, 189, 255, ${alpha})`;
      c.lineWidth = 5;
      c.beginPath();
      c.arc(impact.x, impact.y, impact.radius * expansion, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = `rgba(255, 245, 205, ${alpha})`;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(impact.x, impact.y, impact.innerRadius * expansion, 0, Math.PI * 2);
      c.stroke();
      if (progress < 0.65) {
        const bombY = impact.y - 150 * (1 - progress / 0.65);
        c.fillStyle = '#f2d8ff';
        c.shadowColor = '#c78aff';
        c.shadowBlur = 24;
        c.beginPath();
        c.arc(impact.x, bombY, 13, 0, Math.PI * 2);
        c.fill();
        c.shadowBlur = 0;
        c.strokeStyle = '#efdfff';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(impact.x, bombY - 20);
        c.lineTo(impact.x, bombY - 44);
        c.stroke();
      }
      c.restore();
      continue;
    }
    if (impact.kind === 'grande-fleur-prismatic-overload') {
      const progress = Math.max(0, Math.min(1, 1 - impact.remainingSeconds / impact.duration));
      const radius = impact.radius * (0.25 + 1.1 * progress);
      c.globalAlpha = 1 - progress * 0.75;
      c.strokeStyle = '#fff6ff';
      c.shadowColor = '#ff8bff';
      c.shadowBlur = 22;
      c.lineWidth = 7 * (1 - progress * 0.6);
      c.beginPath(); c.arc(impact.x, impact.y, radius, 0, Math.PI * 2); c.stroke();
      c.restore();
      continue;
    }
    if (impact.kind === 'grande-fleur-pollen') {
      const progress = Math.max(0, Math.min(1, 1 - impact.remainingSeconds / impact.duration));
      c.globalAlpha = 0.7 * (1 - progress);
      c.fillStyle = '#f5a6ed';
      c.beginPath();
      c.moveTo(impact.x, impact.y);
      c.arc(impact.x, impact.y, impact.radius * (0.3 + progress), impact.angle - Math.PI / 8, impact.angle + Math.PI / 8);
      c.closePath(); c.fill();
      c.restore();
      continue;
    }
    if (impact.kind === 'drone-explosion' || impact.kind === 'momentum-burst') {
      const alpha = Math.max(0, 1 - progress);
      const momentumBurst = impact.kind === 'momentum-burst';
      c.fillStyle = momentumBurst
        ? `rgba(93, 194, 255, ${0.32 * alpha})`
        : `rgba(255, 174, 74, ${0.42 * alpha})`;
      c.strokeStyle = momentumBurst
        ? `rgba(191, 237, 255, ${alpha})`
        : `rgba(255, 229, 164, ${alpha})`;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(impact.x, impact.y, impact.radius * (0.25 + progress), 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
      continue;
    }
    if (impact.kind === 'medhi-ambulance-explosion') {
      const alpha = Math.max(0, 1 - progress);
      const explosion = EFFECT_SPRITE_IMAGES.medhiAmbulanceExplosion;
      if (explosion?.complete && explosion.naturalWidth > 0) {
        const height = impact.radius * 2.6 * (0.55 + progress * 0.45);
        const width = height * explosion.naturalWidth / explosion.naturalHeight;
        c.globalAlpha = alpha;
        c.drawImage(explosion, impact.x - width / 2, impact.y - height / 2, width, height);
      } else {
        c.globalAlpha = alpha;
        c.fillStyle = '#ffb44455';
        c.strokeStyle = '#fff0bd';
        c.lineWidth = 5 * alpha;
        c.beginPath();
        c.arc(impact.x, impact.y, impact.radius * progress, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      c.restore();
      continue;
    }
    c.fillStyle = `rgba(243, 223, 255, ${0.25 * (1 - progress)})`;
    c.strokeStyle = `rgba(226, 189, 255, ${1 - progress})`;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(impact.x, impact.y, impact.radius * Math.max(0.2, progress), 0, Math.PI * 2);
    c.fill();
    c.stroke();
    if (progress < 0.65) {
      const bombY = impact.y - 150 * (1 - progress / 0.65);
      c.fillStyle = '#f2d8ff';
      c.shadowColor = '#c78aff';
      c.shadowBlur = 24;
      c.beginPath();
      c.arc(impact.x, bombY, 13, 0, Math.PI * 2);
      c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = '#efdfff';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(impact.x, bombY - 20);
      c.lineTo(impact.x, bombY - 44);
      c.stroke();
    }
    c.restore();
  }
  for (const turret of game.board.turrets) {
    if (turret.hp <= 0) continue;
    c.save();
    c.translate(turret.x, turret.y);
    const arenaScale = arenaTransformScale(game.board.width, game.board.height);
    c.scale(1 / arenaScale.x, 1 / arenaScale.y);
    const radius = turret.radius;
    const sizeScale = radius / 27;
    const color = turret.team === 0 ? '#55e1dd' : '#ff6978';
    if (!drawStructureSprite(c, turret, radius)) {
      c.fillStyle = color;
      c.shadowColor = color;
      c.shadowBlur = 18;
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#151923';
      c.beginPath();
      c.arc(0, 0, radius * (15 / 27), 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#eef2f7';
      c.fillRect(-18 * sizeScale, -4.5 * sizeScale, 36 * sizeScale, 9 * sizeScale);
    }
    const limits = GAME_PARAMS.presentation.healthBars;
    const gap = Math.min(limits.maximumGap, 4 * Math.sqrt(turret.size));
    const barHeight = Math.min(limits.maximumThickness, 5 * Math.sqrt(turret.size));
    const barWidth = Math.min(limits.maximumLength, radius * 1.7);
    const barY = -radius - gap - barHeight;
    renderer.drawHealthBar(turret, -barWidth / 2, barY, barWidth, barHeight, color);
    c.fillStyle = '#eef3f7';
    c.font = `bold ${11 * Math.sqrt(turret.size)}px Segoe UI`;
    c.textAlign = 'center';
    c.textBaseline = 'bottom';
    c.fillText(String(Math.round(turret.hp)), 0, barY - 3);
    c.restore();
  }
  for (const tower of game.board.towers) {
    if (tower.hp <= 0) continue;
    c.save();
    c.translate(tower.x, tower.y);
    const arenaScale = arenaTransformScale(game.board.width, game.board.height);
    c.scale(1 / arenaScale.x, 1 / arenaScale.y);
    const color = tower.team === 0 ? '#55e1dd' : '#ff6978';
    const radius = tower.radius;
    if (!drawStructureSprite(c, tower, radius)) {
      c.fillStyle = color;
      c.shadowColor = color;
      c.shadowBlur = 22;
      c.fillRect(-radius, -radius, radius * 2, radius * 2);
      c.fillStyle = '#10141b';
      c.fillRect(-radius * 0.75, -radius * 0.75, radius * 1.5, radius * 1.5);
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, -radius * 0.5);
      c.lineTo(radius * 0.5, radius / 3);
      c.lineTo(-radius * 0.5, radius / 3);
      c.closePath();
      c.fill();
      c.shadowBlur = 0;
    }
    const limits = GAME_PARAMS.presentation.healthBars;
    const gap = Math.min(limits.maximumGap, 4 * Math.sqrt(tower.size));
    const barHeight = Math.min(limits.maximumThickness, 5 * Math.sqrt(tower.size));
    const barWidth = Math.min(limits.maximumLength, radius * 1.7);
    const barY = -radius - gap - barHeight;
    renderer.drawHealthBar(tower, -barWidth / 2, barY, barWidth, barHeight, color);
    c.fillStyle = '#eef3f7';
    c.font = `bold ${11 * Math.sqrt(tower.size)}px Segoe UI`;
    c.textAlign = 'center';
    c.textBaseline = 'bottom';
    c.fillText(String(Math.round(tower.hp)), 0, barY - 3);
    c.restore();
  }
  renderer.drawNeutralDragon(game.neutralDragon, game.turns.turnNumber);
  for (const structure of [...game.board.turrets, ...game.board.towers]) {
    if (structure.hp <= 0) continue;
    c.save();
    const emphasizedEnemyTurret = selectedMode === 'deploy' && selectedCard?.kind === 'troop' &&
      game.board.turrets.includes(structure) && structure.team !== game.turns.currentTeam;
    c.strokeStyle = emphasizedEnemyTurret
      ? '#ffe08a'
      : structure.team === 0 ? '#55e1dd55' : '#ff697855';
    c.lineWidth = emphasizedEnemyTurret ? 4 : 2;
    c.setLineDash(emphasizedEnemyTurret ? [8, 5] : [8, 7]);
    if (emphasizedEnemyTurret) {
      c.shadowColor = '#ffad55';
      c.shadowBlur = 12;
    }
    c.beginPath();
    c.arc(structure.x, structure.y, structureAttackRange(structure), 0, Math.PI * 2);
    c.stroke();
    c.shadowBlur = 0;
    c.setLineDash([]);
    c.restore();
  }
  renderer.drawRaykaStormOverlay(c, game, performance.now());
  for (const unit of game.board.troops) {
    const orbit = unit.orbitingField;
    if (!orbit?.active || orbit.visual?.kind !== 'orbit-pair') continue;
    c.save();
    c.strokeStyle = `${orbit.visual.color}bb`;
    c.fillStyle = `${orbit.visual.color}22`;
    c.lineWidth = 3;
    c.setLineDash([12, 8]);
    c.beginPath();
    c.arc(unit.x, unit.y, orbit.radius + orbit.visual.bandWidth / 2, 0, Math.PI * 2);
    c.arc(unit.x, unit.y, Math.max(0, orbit.radius - orbit.visual.bandWidth / 2), 0, Math.PI * 2, true);
    c.fill('evenodd');
    c.stroke();
    c.setLineDash([]);
    for (const angle of [orbit.angle, orbit.angle + Math.PI]) {
      const x = unit.x + Math.cos(angle) * orbit.radius;
      const y = unit.y + Math.sin(angle) * orbit.radius;
      const sprite = orbit.visual.spriteKey ? WEAPON_IMAGES[orbit.visual.spriteKey] : null;
      if (sprite?.complete && sprite.naturalWidth > 0) {
        const size = orbit.visual.spriteSize || orbit.visual.bandWidth * 1.5;
        c.save();
        c.translate(x, y);
        c.rotate(angle + Math.PI / 2);
        c.drawImage(sprite, -size / 2, -size / 2, size, size);
        c.restore();
        continue;
      }
      c.fillStyle = orbit.visual.color;
      c.shadowColor = orbit.visual.color;
      c.shadowBlur = 12;
      c.beginPath();
      c.arc(x, y, Math.max(8, orbit.visual.bandWidth * 0.18), 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#fff5d5';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, Math.max(5, orbit.visual.bandWidth * 0.1), angle, angle + Math.PI * 1.4);
      c.stroke();
    }
    c.restore();
  }
  for (const effect of game.board.areaEffects) {
    if (effect.kind === 'fairy-explosion') renderer.drawWandererExplosion(c, effect);
    else if (effect.kind === 'amnesty-aura-trigger') renderer.drawAmnestyAuraTrigger(c, effect);
  }
  c.restore();

  c.save();
  applyArenaTransform(c, game.board.width, game.board.height);
  for (const projectile of game.board.projectiles) {
    const target = projectile.targetUnit || projectile.targetPoint || projectile.to;
    if (!target) continue;
    const dx = target.x - projectile.from.x;
    const dy = target.y - projectile.from.y;
    const distance = Math.hypot(dx, dy) || 1;
    const sourceUnit = projectile.source || projectile.caster;
    const sourceRadius = sourceUnit?.collisionRadius || sourceUnit?.radius || 0;
    const targetRadius = target.collisionRadius || target.radius || 0;
    const startX = projectile.from.x + dx / distance * sourceRadius;
    const startY = projectile.from.y + dy / distance * sourceRadius;
    const endX = target.x - dx / distance * targetRadius;
    const endY = target.y - dy / distance * targetRadius;
    const x = startX + (endX - startX) * projectile.progress;
    const y = startY + (endY - startY) * projectile.progress;
    c.save();
    const visual = projectile.visual || {};
    const projectileSprite = visual.spriteKey ? WEAPON_IMAGES[visual.spriteKey] : null;
    if (visual.kind === 'directional-energy-wave' && target) {
      const directionX = dx / distance;
      const directionY = dy / distance;
      const elapsed = projectile.elapsedSeconds || 0;
      const chargeDuration = game.abilities[projectile.abilityId]?.chargeDurationSeconds || 0.45;
      const focusDistance = Math.min(distance, 34);
      const focusX = projectile.from.x + directionX * focusDistance;
      const focusY = projectile.from.y + directionY * focusDistance;
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.shadowColor = visual.color || '#ce75ff';
      c.shadowBlur = 12;
      if (elapsed < chargeDuration) {
        const flicker = 0.7 + (Math.sin(performance.now() / 31) + 1) * 0.15;
        c.globalAlpha = flicker;
        c.fillStyle = '#d79aff';
        c.beginPath();
        c.arc(focusX, focusY, 5 + flicker * 3, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#f2ceff';
        c.lineWidth = 2;
        for (let bolt = 0; bolt < 5; bolt++) {
          const angle = performance.now() / 130 + bolt * Math.PI * 2 / 5;
          const outerX = focusX + Math.cos(angle) * (16 + 4 * Math.sin(elapsed * 19 + bolt));
          const outerY = focusY + Math.sin(angle) * (16 + 4 * Math.cos(elapsed * 15 + bolt));
          c.beginPath();
          c.moveTo(outerX, outerY);
          c.lineTo(focusX + Math.cos(angle + 0.28) * 8, focusY + Math.sin(angle + 0.28) * 8);
          c.lineTo(focusX, focusY);
          c.stroke();
        }
        c.strokeStyle = '#c76aff';
        c.globalAlpha = flicker * 0.7;
        c.lineWidth = 1.5;
        for (let strand = 0; strand < 3; strand++) {
          c.beginPath();
          c.moveTo(projectile.from.x, projectile.from.y);
          const bend = Math.sin(elapsed * 25 + strand * 2.2) * 9;
          c.lineTo(projectile.from.x + directionX * focusDistance * 0.45 - directionY * bend,
            projectile.from.y + directionY * focusDistance * 0.45 + directionX * bend);
          c.lineTo(focusX, focusY);
          c.stroke();
        }
      } else if (projectileSprite?.complete && projectileSprite.naturalWidth > 0) {
        const beamLength = Math.max(2, (distance - focusDistance) * projectile.progress);
        const centerX = focusX + directionX * beamLength / 2;
        const centerY = focusY + directionY * beamLength / 2;
        c.globalAlpha = Math.min(1, (elapsed - chargeDuration) / 0.12 + 0.35);
        c.translate(centerX, centerY);
        c.rotate(Math.atan2(directionY, directionX) + Math.PI);
        c.drawImage(projectileSprite, -beamLength / 2, -(visual.beamWidth || 48) / 2,
          beamLength, visual.beamWidth || 48);
      }
      c.restore();
      c.restore();
      continue;
    }
    if (projectileSprite?.complete && projectileSprite.naturalWidth > 0) {
      const size = visual.size || 30;
      c.globalAlpha = 0.96;
      c.drawImage(projectileSprite, x - size / 2, y - size / 2, size, size);
      c.restore();
      continue;
    }
    c.fillStyle = visual.color || (projectile.abilityId ? '#c0afff' : '#ffd875');
    c.shadowColor = visual.color || (projectile.abilityId ? '#a08cff' : '#ffad66');
    c.shadowBlur = 12;
    c.beginPath();
    if (visual.kind === 'balloon') {
      c.ellipse(x, y, visual.radius || 8, (visual.radius || 8) * 1.2, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = visual.highlight || '#fff';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x, y + (visual.radius || 8));
      c.lineTo(x + 2, y + (visual.radius || 8) + 7);
      c.stroke();
      c.beginPath();
      c.arc(x - 2, y - 3, Math.max(1.5, (visual.radius || 8) * 0.2), 0, Math.PI * 2);
      c.fillStyle = visual.highlight || '#fff';
      c.fill();
    } else c.arc(x, y, 7, 0, Math.PI * 2);
    if (visual.kind !== 'balloon') c.fill();
    c.restore();
  }
  c.restore();

  c.save();
  applyArenaTransform(c, game.board.width, game.board.height);
  if (activeTroop && !activeTroop.burrowed && activeTroop.focus) {
    const screenX = activeTroop.focus.x;
    const screenY = activeTroop.focus.y;
    c.save();
    c.strokeStyle = '#f4d35e';
    c.lineWidth = 3;
    c.setLineDash([7, 5]);
    c.beginPath();
    c.arc(screenX, screenY, collisionRadiusOf(activeTroop.focus), 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.restore();
  }
  if (selectedMode === 'ability' && selectedCard && activeTroop) {
    const ability = getAbilityForCard(game.abilities, selectedCard);
    if (!ability) {
      selectedCard = null;
      selectedMode = 'select';
    } else {
    const targeting = getAbilityCardTargeting(selectedCard, ability);
    const maxRangeRadius = abilityMaxRangeRadius(ability, targeting, activeTroop);
    if (maxRangeRadius !== null)
      drawAbilityRangeLimit(c, activeTroop, maxRangeRadius, ability.preview?.rangeColor || ABILITY_MAX_RANGE_COLOR);
    const drawAimMarker = (point, color = ability.preview?.aimPointColor || '#e6f4ff') => {
      if (!point) return;
      c.save();
      c.fillStyle = `${color}22`;
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.setLineDash([4, 3]);
      c.beginPath();
      c.arc(point.x, point.y, ability.preview?.aimPointRadius || GAME_PARAMS.aiming.aimPointIndicatorRadius, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      const crosshairRadius = GAME_PARAMS.aiming.aimPointCrosshairRadius;
      c.moveTo(point.x - crosshairRadius, point.y);
      c.lineTo(point.x + crosshairRadius, point.y);
      c.moveTo(point.x, point.y - crosshairRadius);
      c.lineTo(point.x, point.y + crosshairRadius);
      c.stroke();
      c.restore();
    };
    if (ability.preview?.kind === 'river-wave') {
      const start = game.targetingContinuation?.previewData?.start;
      const river = game.board.river;
      if (!start) {
        c.save();
        c.beginPath();
        c.rect(river.x, 0, river.w, game.board.height);
        c.clip();
        c.fillStyle = `${ability.preview.trajectoryColor || '#83edff'}25`;
        c.beginPath();
        c.arc(activeTroop.x, activeTroop.y, ability.riverCastRange, 0, Math.PI * 2);
        c.fill();
        c.restore();

        c.save();
        c.strokeStyle = ability.preview.rangeColor || ABILITY_MAX_RANGE_COLOR;
        c.lineWidth = 2;
        c.setLineDash([8, 6]);
        c.beginPath();
        c.arc(activeTroop.x, activeTroop.y, ability.riverCastRange, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        c.restore();
        const validStart = aimPoint.x >= river.x && aimPoint.x <= river.x + river.w &&
          aimPoint.y >= 0 && aimPoint.y <= game.board.height &&
          Math.hypot(aimPoint.x - activeTroop.x, aimPoint.y - activeTroop.y) <= ability.riverCastRange;
        drawAimMarker(aimPoint, validStart
          ? (ability.preview.validStartColor || '#77f4cf')
          : (ability.preview.invalidStartColor || '#ff6477'));
      } else {
        drawAimMarker(start, ability.preview.startPointColor || '#bff8ff');
        drawAimMarker(aimPoint, ability.preview.trajectoryColor || '#83edff');
        const angle = Math.atan2(aimPoint.y - start.y, aimPoint.x - start.x);
        const travelDistance = ability.advanceDistancePerTurn * ability.durationTurns;
        const waveLength = ability.waveLength;
        const waveWidth = ability.waveWidth;
        c.save();
        c.translate(start.x, start.y);
        c.rotate(angle);
        c.fillStyle = `${ability.preview.trajectoryColor || '#83edff'}20`;
        c.strokeStyle = ability.preview.trajectoryColor || '#83edff';
        c.lineWidth = 2;
        c.setLineDash([9, 7]);
        c.fillRect(-waveLength / 2, -waveWidth / 2, travelDistance + waveLength, waveWidth);
        c.strokeRect(-waveLength / 2, -waveWidth / 2, travelDistance + waveLength, waveWidth);
        c.setLineDash([]);
        c.fillStyle = `${ability.preview.trajectoryColor || '#83edff'}55`;
        c.fillRect(-waveLength / 2, -waveWidth / 2, waveLength, waveWidth);
        c.strokeRect(-waveLength / 2, -waveWidth / 2, waveLength, waveWidth);
        c.globalAlpha = 0.72;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(travelDistance, 0);
        c.stroke();
        c.beginPath();
        c.moveTo(travelDistance - 14, -8);
        c.lineTo(travelDistance, 0);
        c.lineTo(travelDistance - 14, 8);
        c.stroke();
        c.restore();
      }
    } else if (['two-point-segment', 'two-point-line', 'two-point-lens', 'two-point-infinite-line'].includes(ability.preview?.kind)) {
      const start = game.targetingContinuation?.previewData?.start;
      drawAimMarker(aimPoint);
      if (start) drawAimMarker(start, ability.preview?.startPointColor || '#ffd875');
      if (start) {
        const dx = aimPoint.x - start.x, dy = aimPoint.y - start.y;
        const length = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const valid = Math.hypot(start.x - activeTroop.x, start.y - activeTroop.y) <= ability.castRange &&
          Math.hypot(aimPoint.x - activeTroop.x, aimPoint.y - activeTroop.y) <= ability.castRange;
        if (ability.preview.kind === 'two-point-segment') {
          c.save();
          c.strokeStyle = valid ? (ability.preview.stroke || '#e6c45fdd') : '#ff6477dd';
          c.lineWidth = ability.preview.lineWidth || ability.segmentWidth || 14;
          c.setLineDash([8, 5]);
          c.beginPath();
          const snapped = Math.max(ability.segmentLength, Math.min(ability.maxSegments * ability.segmentLength,
            Math.round(length / ability.segmentLength) * ability.segmentLength));
          const midX = (start.x + aimPoint.x) / 2, midY = (start.y + aimPoint.y) / 2;
          const half = snapped / 2;
          c.moveTo(midX - Math.cos(angle) * half, midY - Math.sin(angle) * half);
          c.lineTo(midX + Math.cos(angle) * half, midY + Math.sin(angle) * half);
          c.stroke(); c.setLineDash([]);
          c.fillStyle = '#fff2bf'; c.font = 'bold 13px Segoe UI'; c.textAlign = 'center';
          c.fillText(`${snapped} · ${Math.round(angle * 180 / Math.PI)}°`, (start.x + aimPoint.x) / 2, (start.y + aimPoint.y) / 2 - 12);
          c.restore();
        } else if (ability.preview.kind === 'two-point-infinite-line') {
          const points = [];
          const add = (x, y) => {
            if (x < 0 || x > c.canvas.width || y < 0 || y > c.canvas.height) return;
            if (!points.some((point) => Math.hypot(point.x - x, point.y - y) < 0.1)) points.push({ x, y });
          };
          const dx = aimPoint.x - start.x, dy = aimPoint.y - start.y;
          if (Math.abs(dx) > 1e-8) {
            for (const x of [0, c.canvas.width]) add(x, start.y + (x - start.x) * dy / dx);
          }
          if (Math.abs(dy) > 1e-8) {
            for (const y of [0, c.canvas.height]) add(start.x + (y - start.y) * dx / dy, y);
          }
          if (points.length >= 2) {
            const first = points[0], last = points.at(-1);
            c.save();
            c.strokeStyle = valid ? (ability.preview.stroke || '#88baffcc') : '#ff6477dd';
            c.shadowColor = ability.preview.glow || '#5d75ff';
            c.shadowBlur = 12;
            c.lineWidth = ability.preview.lineWidth || 7;
            c.setLineDash([8, 7]);
            c.beginPath(); c.moveTo(first.x, first.y); c.lineTo(last.x, last.y); c.stroke();
            c.setLineDash([]);
            c.restore();
          }
        } else if (ability.preview.kind === 'two-point-lens') {
          const lensSprite = EFFECT_SPRITE_IMAGES.grandeFleurLens;
          c.save();
          c.translate(start.x, start.y);
          c.rotate(angle);
          c.globalAlpha = 0.6;
          if (lensSprite?.complete && lensSprite.naturalWidth > 0)
            c.drawImage(lensSprite, -ability.lensWidth / 2, -ability.lensThickness / 2, ability.lensWidth, ability.lensThickness);
          else {
            c.strokeStyle = '#ffe3ff';
            c.lineWidth = ability.lensThickness;
            c.beginPath(); c.moveTo(-ability.lensWidth / 2, 0); c.lineTo(ability.lensWidth / 2, 0); c.stroke();
          }
          c.restore();
        } else {
          drawTariffLine(c, start, aimPoint, ability.borderVisual || ability.preview, { invalid: !valid });
          c.save();
          c.fillStyle = '#fff2bf'; c.font = 'bold 13px Segoe UI'; c.textAlign = 'center';
          c.fillText(`${Math.round(length)} · ${Math.round(angle * 180 / Math.PI)}°`, (start.x + aimPoint.x) / 2, (start.y + aimPoint.y) / 2 - 12);
          c.restore();
        }
      }
    } else if (ability.preview?.kind === 'orbit-radius') {
      const field = activeTroop.orbitingField;
      const pending = activeTroop.pendingTornadoAim;
      const previewRadius = getOrbitRadiusPreview({
        aimPoint,
        origin: activeTroop,
        fixedRadius: pending?.radius,
        currentRadius: field?.radius,
        maxRadius: ability.maxOrbitRadius,
        maxChange: ability.maxRadiusChange || 0,
      });
      const halfBand = (field?.visual?.bandWidth || ability.orbitBandWidth || 0) / 2;
      c.save();
      c.fillStyle = '#d8b85b22';
      c.strokeStyle = '#f5dc82ee';
      c.lineWidth = 3;
      c.setLineDash([9, 6]);
      c.beginPath();
      c.arc(activeTroop.x, activeTroop.y, previewRadius + halfBand, 0, Math.PI * 2);
      c.arc(activeTroop.x, activeTroop.y, Math.max(0, previewRadius - halfBand), 0, Math.PI * 2, true);
      c.fill('evenodd');
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#fff2bf';
      c.font = 'bold 13px Segoe UI';
      c.textAlign = 'center';
      c.fillText(`${Math.round(previewRadius)}`, activeTroop.x, activeTroop.y - previewRadius - halfBand - 8);
      c.restore();
      drawAimMarker(pending ? aimPoint : { x: activeTroop.x + Math.cos(Math.atan2(aimPoint.y - activeTroop.y, aimPoint.x - activeTroop.x)) * previewRadius,
        y: activeTroop.y + Math.sin(Math.atan2(aimPoint.y - activeTroop.y, aimPoint.x - activeTroop.x)) * previewRadius });
    } else if (targeting === 'area') {
      const bondValidation = ability.id === 'susan_bond'
        ? game.applyHeroHook(activeTroop, 'validateAbility', ability, null, selectedCard, aimPoint.x, aimPoint.y)
        : null;
      const bondLandingValid = bondValidation?.valid !== false;
      c.save();
      c.fillStyle = ability.id === 'susan_bond'
        ? (bondLandingValid ? '#64f0aa24' : '#ff697824')
        : '#a08cff20';
      c.strokeStyle = ability.id === 'susan_bond'
        ? (bondLandingValid ? '#70f0aadd' : '#ff6978dd')
        : '#c0afffdd';
      c.lineWidth = 2;
      c.setLineDash([8, 6]);
      c.beginPath();
      c.arc(aimPoint.x, aimPoint.y, ability.radius || (ability.burrowTurns ? 22 : ability.summonBuilding ? 26 : 0), 0, Math.PI * 2);
      c.fill();
      c.stroke();
      drawAimMarker(aimPoint);
      if (ability.id === 'susan_bond') {
        c.strokeStyle = '#d8d0ff99';
        c.setLineDash([4, 7]);
        c.beginPath();
        c.arc(activeTroop.x, activeTroop.y, ability.range + activeTroop.collisionRadius, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    } else if (targeting === 'unit') {
      const target = abilityTargetAt(hover, ability, activeTroop);
      if (target) {
        c.save();
        const targetColor = ability.targetTeam === 'enemy' ? '#ff7486' : '#70f0a8';
        c.strokeStyle = targetColor;
        c.fillStyle = `${targetColor}22`;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(target.x, target.y, collisionRadiusOf(target), 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.restore();
      }
    } else if (targeting === 'direction') {
      c.save();
      c.strokeStyle = '#c0afffbb';
      if (ability.arcAngle) {
        const center = Math.atan2(aimPoint.y - activeTroop.y, aimPoint.x - activeTroop.x);
        const halfArc = ability.arcAngle * Math.PI / 360;
        const rangePadding = ability.preview?.rangeFromCenter ? 0 : activeTroop.collisionRadius;
        const previewRange = Number.isFinite(ability.range) ? ability.range + rangePadding : 0;
        c.fillStyle = '#c0afff22';
        c.beginPath();
        c.moveTo(activeTroop.x, activeTroop.y);
        c.arc(activeTroop.x, activeTroop.y, previewRange, center - halfArc, center + halfArc);
        c.closePath();
        c.fill();
        c.stroke();
      } else if (ability.preview?.extendToArenaEdge && ability.width) {
        const angle = Math.atan2(aimPoint.y - activeTroop.y, aimPoint.x - activeTroop.x);
        const direction = { x: Math.cos(angle), y: Math.sin(angle) };
        const distances = [];
        if (direction.x > 0) distances.push((game.board.width - activeTroop.x) / direction.x);
        else if (direction.x < 0) distances.push(-activeTroop.x / direction.x);
        if (direction.y > 0) distances.push((game.board.height - activeTroop.y) / direction.y);
        else if (direction.y < 0) distances.push(-activeTroop.y / direction.y);
        const length = Math.max(0, Math.min(...distances.filter((value) => Number.isFinite(value) && value >= 0)));
        c.save();
        c.translate(activeTroop.x, activeTroop.y);
        c.rotate(angle);
        c.fillStyle = '#76e5ff22';
        c.strokeStyle = '#9cf0ffbb';
        c.lineWidth = 2;
        c.setLineDash([9, 6]);
        c.fillRect(0, -ability.width / 2, length, ability.width);
        c.strokeRect(0, -ability.width / 2, length, ability.width);
        c.restore();
      } else {
        c.lineWidth = (ability.lineWidth || 24) * 2;
        c.lineCap = 'round';
        const dx = aimPoint.x - activeTroop.x;
        const dy = aimPoint.y - activeTroop.y;
        const distance = Math.hypot(dx, dy);
        const rangePadding = ability.preview?.rangeFromCenter ? 0 : activeTroop.collisionRadius;
        const maxDistance = Number.isFinite(ability.range) ? ability.range + rangePadding : Infinity;
        const scale = distance > maxDistance ? maxDistance / distance : 1;
        c.beginPath();
        c.moveTo(activeTroop.x, activeTroop.y);
        c.lineTo(activeTroop.x + dx * scale, activeTroop.y + dy * scale);
        c.stroke();
      }
      c.restore();
      drawAimMarker(aimPoint);
      const targets = ability.preview?.showTargets === false
        ? []
        : game.directionalAbilityTargets(ability, activeTroop, aimPoint.x, aimPoint.y);
      for (const target of targets) {
        c.save();
        c.strokeStyle = '#70f0a8';
        c.fillStyle = '#70f0a822';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(target.x, target.y, collisionRadiusOf(target), 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.restore();
      }
    } else if (targeting === 'self') {
      const cardCenterFields = ability.preview?.cardCenterFields || [];
      if (cardCenterFields.length) {
        const radius = Number(ability[ability.preview.radiusField]) || ability.preview.radius;
        const centers = cardCenterFields.map((field) => selectedCard[field])
          .filter(Boolean)
          .map((id) => game.board.troops.find((unit) => unit.id === id))
          .filter((unit) => unit && unit.hp > 0);
        for (const center of centers)
          drawAbilityRangeLimit(c, center, radius + collisionRadiusOf(center), ability.preview.rangeColor || ABILITY_MAX_RANGE_COLOR);
      } else {
        c.save();
        c.strokeStyle = '#70f0a8cc';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(activeTroop.x, activeTroop.y, 22, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    }
    }
  }
  c.restore();

  c.save();
  applyArenaTransform(c, game.board.width, game.board.height);
  renderer.drawBoardProjectiles(game);
  renderer.drawAttackAnimations(game);
  renderer.drawDamageNumbers(game);
  c.restore();
}

function updateNeutralHud() {
  const team = game.turns.currentTeam;
  const teamName = team === 0 ? 'BLUE' : 'RED';
  const level = game.players[team].huntLevel;
  const slider = $('huntLevel');
  slider.value = String(level);
  slider.style.setProperty('--hunt-color', team === 0 ? 'var(--cyan)' : 'var(--red)');
  $('huntHeading').textContent = `${teamName} HUNTING STRATEGY`;
  $('huntValue').textContent = level.toFixed(1);
  $('huntAp').textContent = `${game.activePlayer().ap} AP`;
  const dragonIndex = game.neutralDragon?.alive
    ? game.neutralDragon.variantIndex
    : game.neutralDragonNextVariantIndex;
  const upcomingDragon = NEUTRAL_DRAGON_STATS.variants[dragonIndex];
  const dragonStatus = $('dragonSpawnStatus');
  dragonStatus.textContent = game.neutralDragon?.alive
    ? `${game.neutralDragon.variant.name.toUpperCase()} DRAGON · ACTIVE`
    : game.board.centralHazard.phase !== 'dormant'
      ? `NEXT · ${upcomingDragon.name.toUpperCase()} · NEST CLOSING`
      : `NEXT · ${upcomingDragon.name.toUpperCase()} · ${Math.max(0, game.neutralDragonRespawnAt - game.turns.turnNumber)} TURNS`;
  dragonStatus.style.color = upcomingDragon.waveColor;
  const bluePlayer = game.players[0];
  const redPlayer = game.players[1];
  for (const buff of NEUTRAL_DRAGON_STATS.teamBuffs) {
    const button = document.querySelector(`[data-dragon-buff="${buff.id}"]`);
    const blueStacks = bluePlayer.dragonStacks[buff.id];
    const redStacks = redPlayer.dragonStacks[buff.id];
    button.querySelector('.dragon-symbol').textContent = buff.symbol;
    $(`dragonStack-${buff.id}-blue`).textContent = String(blueStacks);
    $(`dragonStack-${buff.id}-red`).textContent = String(redStacks);
    button.setAttribute('aria-label', `${buff.name} permanent stacks: Blue ${blueStacks}, Red ${redStacks}. View buff details.`);
    button.setAttribute('aria-pressed', String(activeDragonBuff === buff.id));
    button.setAttribute('aria-expanded', String(activeDragonBuff === buff.id));
  }
  const details = $('dragonBuffDetails');
  const selectedBuff = NEUTRAL_DRAGON_STATS.teamBuffs.find((buff) => buff.id === activeDragonBuff);
  details.classList.toggle('hidden', !selectedBuff);
  if (selectedBuff) {
    const totalEffect = (stacks) => {
      if (selectedBuff.damagePerStack)
        return `+${Math.round(stacks * selectedBuff.damagePerStack * 100)}% damage`;
      if (selectedBuff.movementSpeedPerStack)
        return `+${Math.round(stacks * selectedBuff.movementSpeedPerStack * 100)}% movement speed (doubled inside enemy turret range)`;
      if (selectedBuff.maxHealthRegenPerStack)
        return `${Math.round(stacks * selectedBuff.maxHealthRegenPerStack * 100)}% max HP restored per turn`;
      return `+${stacks * selectedBuff.armorPerStack} armor and magic resistance`;
    };
    const blueStacks = bluePlayer.dragonStacks[selectedBuff.id];
    const redStacks = redPlayer.dragonStacks[selectedBuff.id];
    $('dragonBuffTitle').textContent = `${selectedBuff.name.toUpperCase()} · BLUE ${blueStacks} / RED ${redStacks}`;
    $('dragonBuffDescription').textContent = `${selectedBuff.description} Blue: ${totalEffect(blueStacks)}. Red: ${totalEffect(redStacks)}. Stacks are permanent.`;
    details.style.setProperty('--dragon-buff-color', selectedBuff.color);
  }
  for (const xpTeam of [0, 1]) {
    const label = xpTeam === 0 ? 'BLUE' : 'RED';
    const xp = game.players[xpTeam].huntXp;
    $(`huntXp${label}`).textContent = `${xp} XP`;
    $(`huntXpFill${label}`).style.width = `${Math.min(100, xp / RESOURCE_STATS.teamXpBarMaximum * 100)}%`;
    $(`huntXpRow${label}`).classList.toggle('active-xp', xpTeam === team);
    $(`huntXpRow${label}`).classList.toggle('hidden', xpTeam !== team);
  }
  $('teamXpHeading').textContent = `${teamName} TEAM XP`;
  slider.disabled = game.winner !== null || game.phase !== 'battle';
}

function renderUI() {
  renderedPhase = game.phase;
  flushGameEvents();
  startMenu.render(game);
  draftPanel.render(game);
  matchSummary.render(game);
  hud.update(game);
  updateNeutralHud();
  draftPanel.update(game);
  bottom.render(game, selectCard, activeTroop, showCardInfo, selectedRedraw, selectedCard, redrawMode);
  updateTargetingPreview();
  renderer.draw(game, hover, selectedMode, selectedCard);
  drawExtras();
  showTroopInspector();
}


$('endTurn').onclick = endTurn;
$('academyButton').onclick = () => academyPanel.open(game);
$('huntLevel').addEventListener('change', () => {
  const team = game.turns.currentTeam;
  if (!game.setHuntLevel(team, Number($('huntLevel').value))) toast(game.message);
  renderUI();
});
for (const button of document.querySelectorAll('[data-dragon-buff]')) {
  button.addEventListener('click', () => {
    const element = button.dataset.dragonBuff;
    activeDragonBuff = activeDragonBuff === element ? null : element;
    updateNeutralHud();
  });
}
const completeSurrender = () => {
  $('surrenderModal').classList.add('hidden');
  if (!game.surrender()) return;
  selectedCard = null;
  selectedMode = 'select';
  deploymentPreview = null;
  activeTroop = null;
  inspectorExpanded = false;
  activeStructure = null;
  activeNeutralDragon = null;
  activeJungleCamp = null;
  activeAura = null;
  window.activeTroop = null;
  redrawMode = false;
  selectedRedraw = [];
  $('redrawModal').classList.add('hidden');
  renderUI();
};
$('surrender').onclick = () => $('surrenderModal').classList.remove('hidden');
$('cancelSurrender').onclick = () => $('surrenderModal').classList.add('hidden');
$('confirmSurrender').onclick = completeSurrender;
$('arenaZoom').oninput = (event) => setArenaZoom(Number(event.target.value));
$('zoomOut').onclick = () => setArenaZoom(Number($('arenaZoom').value) - 10);
$('zoomIn').onclick = () => setArenaZoom(Number($('arenaZoom').value) + 10);
$('zoomReset').onclick = () => setArenaZoom(100);
function setArenaZoom(percent) {
  const value = Math.max(65, Math.min(150, percent));
  const zoom = value / 100;
  const arena = document.querySelector('.arena-layout');
  arena.style.setProperty('--arena-zoom', zoom);
  arena.style.setProperty('--arena-base-width', `${GAME_PARAMS.arena.width}px`);
  arena.style.setProperty('--arena-base-height', `${GAME_PARAMS.arena.height}px`);
  arena.style.setProperty('--arena-aspect-ratio', `${GAME_PARAMS.arena.width} / ${GAME_PARAMS.arena.height}`);
  arena.style.setProperty('--arena-stage-width', `${GAME_PARAMS.arena.width * zoom}px`);
  arena.style.setProperty('--arena-stage-height', `${GAME_PARAMS.arena.height * zoom}px`);
  $('arenaZoom').value = value;
  $('arenaZoomValue').value = `${value}%`;
  $('arenaZoomValue').textContent = `${value}%`;
}
setArenaZoom(100);
$('cancelAction').onclick = () => {
  if (game.isMoving()) return;
  cancelTargetingContinuation(game);
  selectedCard = null;
  selectedMode = 'select';
  deploymentPreview = null;
  redrawMode = false;
  selectedRedraw = [];
  $('redrawModal').classList.add('hidden');
  renderUI();
};

function openRedraw(resource) {
  if (game.isMoving() || game.winner !== null) return;
  const player = game.activePlayer();
  const enough = resource === 'ink'
    ? player.ink >= GAME_PARAMS.economy.redrawCost
    : player.ap >= GAME_PARAMS.economy.redrawCost;
  if (!enough) {
    toast('Not enough resource');
    return;
  }
  redrawMode = true;
  redrawResource = resource;
  selectedRedraw = [];
  const el = $('redrawModal');
  el.classList.remove('hidden');
  el.querySelector('strong').textContent =
    `Discard skills for 100 ${resource === 'ink' ? 'Ink' : 'AP'}`;
  el.querySelector('span').textContent = 'Select up to 3 skill cards';
  renderUI();
}

$('discardAp').onclick = () => openRedraw('ap');
$('discardInk').onclick = () => openRedraw('ink');
$('confirmRedraw').onclick = () => {
  if (game.isMoving()) return;
  if (!selectedRedraw.length) {
    toast('Select at least 1 skill card');
    return;
  }
  if (game.discardAbilities(redrawResource, selectedRedraw)) toast(game.message);
  else toast(game.message);
  selectedRedraw = [];
  redrawMode = false;
  $('redrawModal').classList.add('hidden');
  renderUI();
};
$('cancelRedraw').onclick = () => {
  selectedRedraw = [];
  redrawMode = false;
  $('redrawModal').classList.add('hidden');
  renderUI();
};

document.addEventListener('keydown', (e) => {
  if (!$('surrenderModal').classList.contains('hidden')) {
    if (e.key === 'Escape') $('surrenderModal').classList.add('hidden');
    return;
  }
  if (game.isMoving() || game.winner !== null) return;
  if (e.key === 'Enter' && !redrawMode) endTurn();
  if (e.key === 'Escape') {
    $('abilityModal').classList.add('hidden');
    $('troopInspector').classList.add('hidden');
    $('redrawModal').classList.add('hidden');
    $('surrenderModal').classList.add('hidden');
    redrawMode = false;
    selectedRedraw = [];
    renderUI();
  }
});

let wasMoving = false;
let lastTime = performance.now();
let renderedPhase = game.phase;
let lastDragonInspectorUpdate = 0;

function loop(timestamp = performance.now()) {
  const dt = Math.max(0, Math.min((timestamp - lastTime) / 1000, 0.1));
  lastTime = timestamp;
  updateTargetingPreview(timestamp);

  const isMovingNow = game.isMoving();
  game.update(dt);
  startMenu.render(game);
  if (game.shakeTimer > 0) {
    const amount = 10 * (game.shakeTimer / 2);
    canvas.style.transform = `translate(${(Math.random() - 0.5) * amount}px, ${(Math.random() - 0.5) * amount}px)`;
  } else canvas.style.transform = '';
  flushGameEvents();
  hud.update(game);
  if ((activeNeutralDragon || activeJungleCamp || activeTroop?.stats?.isNeutralMonster) && timestamp - lastDragonInspectorUpdate >= 200) {
    showTroopInspector();
    lastDragonInspectorUpdate = timestamp;
  }
  const draftChanged = draftPanel.update(game);
  if (renderedPhase !== game.phase) {
    renderedPhase = game.phase;
    renderUI();
  }
  else if (draftChanged) bottom.render(game, selectCard, activeTroop, showCardInfo, selectedRedraw, selectedCard, redrawMode);

  renderer.draw(game, hover, selectedMode, selectedCard);
  drawExtras();

  if (!isMovingNow && wasMoving) {
    for (const troop of game.board.troops) {
      troop.validateFocus(game.targetsFor(troop));
      if (!troop.focus) troop.updateFocus(game.targetsFor(troop));
    }
    renderUI();
  }
  wasMoving = isMovingNow;

  requestAnimationFrame(loop);
}
renderUI();
requestAnimationFrame(loop);
