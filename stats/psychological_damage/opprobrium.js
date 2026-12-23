export const OPPROBRIUM = {
  id: 'opprobrium',
  name: 'Opprobre',
  color: '#b845dc',
  iconKey: 'amelieOpprobrium',
  maximumFractionOfMaxHp: 0.5,
  burstDamageFractionOfMaxHp: 0.2,
  burstDamageType: 'magic',
  burstEffect: {
    id: 'humiliation',
    type: 'opprobre-humiliation',
    displayLabel: 'Humiliation publique',
    iconKey: 'amelieHumiliation',
    category: 'debuff',
    remainingTurns: 4,
    flatArmorPenetrationBonus: -150,
    flatMagicPenetrationBonus: -150,
  },
  progressiveDebuff: {
    radius: 112,
    atkReductionPerFullGaugePerOpponent: 0.25,
    aptReductionPerFullGaugePerOpponent: 0.25,
    forceReductionPerFullGaugePerOpponent: 0.35,
    minimumAttributeMultiplier: 0.1,
  },
};

export default OPPROBRIUM;
