import { ACADEMY_LEVEL_COSTS, ACADEMY_MAX_LEVEL, ACADEMY_UPGRADES } from '../engine/academy.js';
import { UNIT_ICON_URLS } from '../data/unit_icons.js';

export class AcademyPanel {
  constructor(element, onPurchase) {
    this.element = element;
    this.onPurchase = onPurchase;
    this.game = null;
    this.heroId = null;
    this.readOnly = false;
    this.team = null;
  }

  heroCards(team) {
    const player = this.game.players[team];
    const cards = [...player.heroDeck.cards, ...player.heroHand.cards];
    return [...new Map(cards.map((card) => [card.troopId, card])).values()]
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  progress(heroId, team) {
    return this.game.players[team].academyProgress(heroId);
  }

  open(game, heroId = null, { readOnly = false, team = null } = {}) {
    this.game = game;
    this.heroId = heroId;
    this.readOnly = readOnly;
    this.team = team ?? game.turns.currentTeam;
    this.render();
  }

  close() {
    this.element.classList.add('hidden');
    this.element.classList.remove('hero-card-modal', 'academy-modal');
  }

  upgradeRowsMarkup(heroId, team, game = this.game) {
    const progress = game.players[team].academyProgress(heroId);
    return ACADEMY_UPGRADES.map((upgrade) => {
      const owned = progress.upgradeIds.includes(upgrade.id);
      return `<article class="academy-upgrade-row ${owned ? 'owned' : ''}">
        <span class="academy-upgrade-icon">${upgrade.icon}</span>
        <strong>${upgrade.name}</strong>
        <button class="academy-info-button" type="button" data-academy-info="${upgrade.id}" aria-label="Info: ${upgrade.name}">i</button>
        <small>${owned ? 'OWNED' : 'AVAILABLE'}</small>
        <p class="academy-upgrade-description hidden" data-upgrade-description="${upgrade.id}">${upgrade.description}</p>
      </article>`;
    }).join('');
  }

  bindInlineInfo(root = this.element) {
    root.querySelectorAll('[data-academy-info]').forEach((button) => {
      button.onclick = () => {
        const description = root.querySelector(`[data-upgrade-description="${button.dataset.academyInfo}"]`);
        if (!description) return;
        description.classList.toggle('hidden');
        button.setAttribute('aria-expanded', String(!description.classList.contains('hidden')));
      };
    });
  }

  render() {
    const game = this.game;
    if (!game) return;
    const team = this.team ?? game.turns.currentTeam;
    const player = game.players[team];
    this.element.classList.remove('hidden', 'hero-card-modal');
    this.element.classList.add('academy-modal');
    if (!this.heroId) {
      this.element.innerHTML = `<button class="modal-close" data-academy-close aria-label="Close Academy">×</button>
        <small>TEAM PROGRESSION</small><h3>Academy</h3>
        <p>Spend team XP to permanently improve a hero's future deployments. Deployed copies keep their current stats.</p>
        <div class="academy-roster">${this.heroCards(team).map((card) => {
          const progress = this.progress(card.troopId, team);
          const icon = UNIT_ICON_URLS[card.troopId]
            ? `<img src="${UNIT_ICON_URLS[card.troopId]}" alt="">`
            : `<b>${card.name.slice(0, 1)}</b>`;
          return `<button class="academy-hero-card" type="button" data-academy-hero="${card.troopId}">
            ${icon}<strong>${card.name}</strong><small>LEVEL ${progress.level} · ${progress.upgradeIds.length} UPGRADES</small>
          </button>`;
        }).join('')}</div>`;
      this.element.querySelectorAll('[data-academy-hero]').forEach((button) => {
        button.onclick = () => { this.heroId = button.dataset.academyHero; this.render(); };
      });
    } else {
      const hero = game.stats[this.heroId];
      const progress = this.progress(this.heroId, team);
      const cost = ACADEMY_LEVEL_COSTS[progress.level - 1];
      const canLevel = progress.level < ACADEMY_MAX_LEVEL;
      const canBuyThisTurn = game.phase === 'battle' && game.winner === null;
      this.element.innerHTML = `<button class="modal-close" data-academy-close aria-label="Close Academy">×</button>
        ${this.readOnly ? '' : '<button class="academy-back" data-academy-back type="button">← HERO LIST</button>'}
        <small>HERO DEVELOPMENT</small><h3>${hero?.name || this.heroId}</h3>
        <div class="academy-level-line"><b>LEVEL ${progress.level} / ${ACADEMY_MAX_LEVEL}</b><span>${Math.floor(player.huntXp)} XP AVAILABLE</span></div>
        <p>${canLevel ? `Next level: ${progress.level} → ${progress.level + 1} · ${cost} XP` : 'Maximum level reached.'}</p>
        <div class="academy-upgrade-list">${ACADEMY_UPGRADES.map((upgrade) => {
          const owned = progress.upgradeIds.includes(upgrade.id);
          const affordable = canLevel && player.huntXp >= cost && canBuyThisTurn && !owned;
          return `<article class="academy-purchase-row ${owned ? 'owned' : ''}">
            <span class="academy-upgrade-icon">${upgrade.icon}</span>
            <div class="academy-purchase-copy"><strong>${upgrade.name}</strong><small>${owned ? 'ALREADY PURCHASED' : upgrade.description}</small></div>
            <button class="academy-info-button" type="button" data-academy-info="${upgrade.id}" aria-label="Info: ${upgrade.name}" aria-expanded="false">i</button>
            ${this.readOnly ? '' : `<button class="academy-buy-button" type="button" data-academy-buy="${upgrade.id}" ${!affordable ? 'disabled' : ''}>${owned ? 'OWNED' : canLevel ? `BUY · ${cost} XP` : 'MAX LEVEL'}</button>`}
            <p class="academy-upgrade-description hidden" data-upgrade-description="${upgrade.id}">${upgrade.description}</p>
          </article>`;
        }).join('')}</div>`;
      this.element.querySelector('[data-academy-back]')?.addEventListener('click', () => {
        this.heroId = null;
        this.render();
      });
      this.element.querySelectorAll('[data-academy-buy]').forEach((button) => {
        button.onclick = () => this.onPurchase?.(this.heroId, button.dataset.academyBuy);
      });
    }
    this.element.querySelector('[data-academy-close]')?.addEventListener('click', () => this.close());
    this.bindInlineInfo();
  }
}
