import { UNIT_ICON_URLS } from '../../assets/heroes/icons.js';
import { ABILITY_ICON_URLS } from '../../assets/heroes/ability_icons.js';
import { GAME_PARAMS } from '../../stats/constants/index.js';

function makeCard(card, {
  preview = false,
  activeTroop = null,
  playerTeam = null,
  selectedRedraw = [],
  heroesInPlay = new Set(),
  abilityOwners = [],
  resourceAmount = 0,
  onInfo = null,
  onSelect = null,
  selectedCard = null,
  redrawMode = false,
} = {}) {
  if (!card) return null;
  const el = document.createElement(preview ? 'div' : 'button');
  el.className = `card ${card.kind}${preview ? ' next-card' : ''}`;
  const isTemporaryAction = Boolean(card.temporaryAction);
  const isSelectedCard = !preview && selectedCard === card;
  if (!preview && card.kind === 'ability' && activeTroop?.team === playerTeam && card.troopId === activeTroop.stats.id)
    el.classList.add('highlight-ability');
  if (isTemporaryAction) el.classList.add('temporary-action');
  if (isTemporaryAction && redrawMode) el.classList.add('redraw-protected');
  if (isSelectedCard) el.classList.add('selected-card');
  if (!preview && redrawMode && card.kind === 'ability' && !isTemporaryAction) el.classList.add('redraw-candidate');
  if (!preview && selectedRedraw.includes(card) && !isTemporaryAction) el.classList.add('selected-redraw');
  const cost = card.kind === 'troop' ? card.inkCost : card.apCost;
  const payerEnergy = card.resourcePayerUnitId
    ? abilityOwners.find((unit) => unit.id === card.resourcePayerUnitId)?.energy || 0
    : 0;
  const availableResourceValue = resourceAmount + payerEnergy * (card.energyApValue || 0);
  const heroMissing = !preview && card.kind === 'ability' && !card.allowAnyAlliedCaster && !heroesInPlay.has(card.troopId);
  const matchingReadyHero = card.kind === 'ability' && activeTroop?.team === playerTeam &&
    (card.allowAnyAlliedCaster ? card.ownerTeam === playerTeam : activeTroop.stats.id === card.troopId) &&
    activeTroop.hp > 0 && !activeTroop.stunned && !activeTroop.burrowed &&
    activeTroop.ac >= (card.acCost || 0) && !activeTroop.effects.some((effect) => effect.type === 'silence');
  const playable = card.kind === 'troop'
    ? resourceAmount >= cost
    : !heroMissing && matchingReadyHero && availableResourceValue >= cost;
  if (!preview && playable && (card.kind !== 'ability' || matchingReadyHero)) el.classList.add('playable-card');
  if (!preview) {
    const ratio = cost > 0 ? Math.max(0, Math.min(1, availableResourceValue / cost)) : 1;
    if (ratio < 1) el.classList.add('resource-locked');
    el.style.setProperty('--blocked-portion', `${(1 - ratio) * 100}%`);
  }
  if (heroMissing) el.classList.add('no-hero');
  const cardIconUrl = card.kind === 'troop'
    ? UNIT_ICON_URLS[card.troopId]
    : (card.iconUrl || UNIT_ICON_URLS[card.iconTroopId] || ABILITY_ICON_URLS[card.abilityId]);
  const typeLabel = card.temporaryLabel || (card.kind === 'troop' ? 'HERO' : 'SKILL');
  el.innerHTML = `<div class="card-cost">${card.costDisplayText || cost}</div><div class="card-art" style="--card:${card.color}">${!cardIconUrl ? (card.kind === 'troop' ? card.icon || 'V' : '✦') : ''}</div><div class="card-name">${card.name}</div><div class="card-type">${typeLabel}</div>`;
  if (heroMissing) {
    const cross = document.createElement('span');
    cross.className = 'card-no-hero';
    cross.textContent = '×';
    cross.setAttribute('aria-hidden', 'true');
    el.appendChild(cross);
  }
  const iconUrl = cardIconUrl;
  if (iconUrl) {
    const image = document.createElement('img');
    image.src = iconUrl;
    image.alt = `${card.name} icon`;
    el.querySelector('.card-art').appendChild(image);
  }
  if (!preview) {
    el.onclick = () => onSelect?.(card);
    if (onInfo) {
      const info = document.createElement('span');
      info.className = 'card-info';
      info.textContent = 'i';
      info.setAttribute('role', 'button');
      info.setAttribute('aria-label', `More about ${card.name}`);
      info.tabIndex = 0;
      const openInfo = (e) => {
        e.stopPropagation();
        onInfo(card);
      };
      info.onclick = openInfo;
      info.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openInfo(e);
        }
      };
      el.appendChild(info);
    }
  }
  return el;
}

export class BottomPanel {
  render(game, onSelect, activeTroop = null, onInfo = null, selectedRedraw = [], selectedCard = null, redrawMode = false) {
    const player = game.activePlayer();
    const abilityOwners = game.board.troops
      .filter((troop) => troop.hp > 0 && troop.team === player.team && !troop.isClone && !troop.isSummon &&
        !troop.stats.isBuilding && (troop.isControllableMinion && troop.borrowedAbilityIds?.length ||
          (!troop.isMinion && !troop.stats.isMinion && !troop.stats.isSummon)));
    const heroesInPlay = new Set(abilityOwners
      .map((troop) => troop.stats.id));
    const rows = [
      { hand: player.heroHand, target: 'heroHand', next: 'nextHeroCard', resource: player.ink },
      { hand: player.abilityHand, target: 'abilityHand', next: 'nextAbilityCard', resource: player.ap },
    ];
    for (const { hand, target, next, resource } of rows) {
      const container = document.getElementById(target);
      container.replaceChildren();
      hand.cards.forEach((card) => {
        const el = makeCard(card, {
          activeTroop,
          playerTeam: player.team,
          selectedRedraw,
          heroesInPlay,
          abilityOwners,
          resourceAmount: resource,
          onInfo,
          onSelect,
          selectedCard,
          redrawMode: target === 'abilityHand' && redrawMode,
        });
        container.appendChild(el);
      });
      const preview = makeCard(hand.deck.peek(), { preview: true });
      document.getElementById(next).replaceChildren(...(preview ? [preview] : []));
    }
    this.updateResourceMeters(player.ink, player.ap);
  }
  updateResourceMeters(ink, ap) {
    const meters = [
      { fill: 'inkMeterFill', value: 'inkMeterValue', amount: ink, maximum: GAME_PARAMS.economy.maxInk },
      { fill: 'apMeterFill', value: 'apMeterValue', amount: ap, maximum: GAME_PARAMS.economy.maxAP },
    ];
    for (const item of meters) {
      const fill = document.getElementById(item.fill);
      const value = document.getElementById(item.value);
      const meter = fill?.closest('[role="meter"]');
      if (!fill || !value || !meter) continue;
      const amount = Math.max(0, item.amount);
      fill.style.width = `${Math.min(100, (amount / item.maximum) * 100)}%`;
      value.textContent = String(amount);
      meter.setAttribute('aria-valuemax', String(item.maximum));
      meter.setAttribute('aria-valuenow', String(amount));
    }
  }
}
