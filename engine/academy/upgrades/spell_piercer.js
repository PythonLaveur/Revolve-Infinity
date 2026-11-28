export const spellPiercer = Object.freeze({
  id: 'spell-piercer',
  name: 'Spell Piercer',
  icon: '➶',
  description: '+10% APT and +30 percentage points of magic penetration.',
  deploymentModifiers: {
    additivePercent: { apt: 0.10 },
    flat: { magicPenPercent: 30 },
  },
});
