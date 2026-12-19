export const AcademySystem = (Base) => class AcademySystem extends Base {
  purchaseAcademyUpgrade(heroId, upgradeId) {
    if (this.phase !== 'battle' || this.winner !== null) return false;
    const team = this.turns.currentTeam;
    const player = this.players[team];
    const result = player.purchaseAcademyUpgrade(heroId, upgradeId);
    if (!result.success) {
      this.message = result.reason === 'not-enough-xp'
        ? `Need ${result.cost} XP for this Academy upgrade`
        : result.reason === 'owned'
          ? 'This hero already owns that upgrade'
          : result.reason === 'max-level'
            ? 'This hero is already level 5'
            : 'That hero or upgrade is not available in your deck';
      return false;
    }
    const hero = this.stats[heroId];
    this.addEvent(
      `${this.teamName(team)} upgraded ${hero?.name || heroId} to level ${result.level} in the Academy.`,
      team,
    );
    return true;
  }
};
