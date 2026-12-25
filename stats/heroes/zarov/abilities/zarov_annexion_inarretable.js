export const ABILITY = {
  id: 'zarov_annexion_inarretable',
  name: 'Annexion inarrêtable',
  troop: 'zarov',
  apCost: 700,
  acCost: 0,
  targeting: 'self',
  banner: { spawnEveryOwnerTurns: 4, activateAfterOwnerTurns: 6, turretRange: 210, spawnBehindDistance: 42,
    auraRadius: 140, enemyDrainRadius: 70, hpAptMultiplier: 2, healthLossPerEnemyWeight: 5,
    armorBonusFraction: 0.1, activationDurationTurns: 12, tenacityAptMultiplier: 2, immobilizedEnergyGain: 4 },
  bears: { count: 2, castRange: 56, spawnDistance: 42, spreadDegrees: 120, hpFraction: 0.4,
    forceFraction: 0.6, atkFraction: 0.3, aptFraction: 0.2, movementMultiplier: 1.2,
    armorFraction: 0.8, magicResistFraction: 0.5, size: 1, mass: 1.5, attackRange: 28,
    sight: 170, attackCost: 12, initialAC: 12, acPerTurn: 15, attackAtkRatio: 1.2 },
  targetTeam: 'ally',
  targetSelf: true,
  castRange: 70,
  durationTurns: 12,
  iconKey: 'zarov_annexion_inarretable',
  description:
    'Invoque deux ours dans un arc frontal de 120°. Pendant douze tours, Zarov gagne une ténacité égale à deux fois son APT et reçoit 4 énergie quand un contrôle immobilisant lui est appliqué. Tant qu’un ennemi est à portée d’une tourelle adverse, il plante une bannière derrière lui tous les quatre de ses tours. Chaque bannière active après six tours et donne à Zarov et aux alliés proches un bonus d’armure permanent cumulable; toutes ses bannières disparaissent à sa mort.',
};
export default ABILITY;
