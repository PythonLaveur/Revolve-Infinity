export const arcaneConduit = Object.freeze({
  id: 'arcane-conduit',
  name: 'Arcane Conduit',
  icon: '✧',
  description: '+10% APT and +5% movement. Passive: gain armor equal to 100% of effective APT.',
  deploymentModifiers: {
    additivePercent: { apt: 0.10, movement: 0.05 },
  },
  getDerivedAttributeModifiers(snapshot) {
    return { additive: { armor: snapshot.apt } };
  },
});
