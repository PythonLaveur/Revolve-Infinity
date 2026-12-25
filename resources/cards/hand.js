import { GAME_PARAMS } from '../../stats/constants/index.js';

export class Hand {
  constructor(deck, size = 0) {
    this.cards = [];
    this.deck = deck;
    this.size = size;
    this.fill();
  }
  regularCardCount() {
    return this.cards.reduce((count, card) => count + (card.temporaryAction ? 0 : 1), 0);
  }
  fill() {
    while (this.regularCardCount() < this.size) {
      const card = this.deck.draw();
      if (!card) break;
      this.cards.push(card);
    }
  }
  drawReplacement() {
    if (this.regularCardCount() >= this.size) return null;
    const card = this.deck.draw();
    if (card) this.cards.push(card);
    return card;
  }
  addTemporary(card) {
    if (!card || card.kind !== 'ability') throw new Error('Temporary hand actions must be ability cards.');
    const temporaryCard = { ...card, temporaryAction: true };
    this.cards.push(temporaryCard);
    return temporaryCard;
  }
  removeTemporaryByAbilityIds(abilityIds) {
    const ids = new Set(abilityIds);
    const before = this.cards.length;
    this.cards = this.cards.filter((card) => !card.temporaryAction || !ids.has(card.abilityId));
    return before - this.cards.length;
  }
  removeTemporary(predicate) {
    const before = this.cards.length;
    this.cards = this.cards.filter((card) => !card.temporaryAction || !predicate(card));
    return before - this.cards.length;
  }
  removeTemporaryBoundToGroup(groupId) {
    if (groupId === null || groupId === undefined) return 0;
    return this.removeTemporary((card) => card.expiresWithGroupId === groupId);
  }
  removeTemporaryBoundToUnit(unitId) {
    if (unitId === null || unitId === undefined) return 0;
    return this.removeTemporary((card) => card.expiresWithUnitId === unitId ||
      (Array.isArray(card.expiresWithUnitIds) && card.expiresWithUnitIds.includes(unitId)));
  }
  expireTemporaryActions(turnNumber) {
    const before = this.cards.length;
    this.cards = this.cards.filter((card) =>
      !card.temporaryAction || !Number.isFinite(card.expiresAtTurn) || card.expiresAtTurn > turnNumber,
    );
    return before - this.cards.length;
  }
  play(card) {
    const i = this.cards.indexOf(card);
    if (i < 0) return false;
    this.cards.splice(i, 1);
    if (!card.temporaryAction) {
      this.drawReplacement();
      this.deck.recycle(card);
    }
    return true;
  }
  discardSelected(cards, maxCount = GAME_PARAMS.hands.redrawMax) {
    let count = 0;
    for (const card of cards) {
      if (card && !card.temporaryAction && this.cards.includes(card) && count < maxCount) {
        if (this.play(card)) count++;
      }
    }
    return count;
  }
}
