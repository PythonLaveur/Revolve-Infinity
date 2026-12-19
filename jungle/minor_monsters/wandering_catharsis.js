export default {
  onDeath({ system, fairy, killer }) {
    system.createWandererRewardZone(fairy, killer);
  },
  onAllyEntry({ system, zone, unit }) {
    system.explodeForWandererZone(zone, unit);
  },
};
