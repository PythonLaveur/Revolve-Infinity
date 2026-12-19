export const overchargeCore = Object.freeze({
  id: 'overcharge-core',
  name: 'Overcharge Core',
  icon: '⟡',
  description: '+10% APT. Passive: +15% APT multiplicatively, calculated after additive upgrades and temporary stat effects.',
  deploymentModifiers: {
    additivePercent: { apt: 0.10 },
  },
  getDerivedAttributeModifiers(snapshot) {
    return { additive: {}, multiplicative: { apt: 1.15 } };
  },
});
