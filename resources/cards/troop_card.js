export class TroopCard {
  constructor(stats) {
    this.kind = 'troop';
    this.troopId = stats.id;
    this.name = stats.name;
    this.inkCost = stats.inkCost;
    this.color = stats.color;
    this.icon = stats.icon;
  }
}
