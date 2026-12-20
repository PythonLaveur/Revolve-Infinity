const iconFiles = {
  david_lisnard_court_circuit_administratif: 'david-lisnard-court-circuit.png',
  david_lisnard_voici_le_coupable: 'david-lisnard-voici-le-coupable.png',
  david_lisnard_il_se_passe_quelque_chose: 'david-lisnard-transformation.png',
};

export const ABILITY_ICON_URLS = Object.fromEntries(
  Object.entries(iconFiles).map(([abilityId, file]) => [
    abilityId,
    new URL(`./ability-icons/${file}`, import.meta.url).href,
  ]),
);

export const HERO_PASSIVE_ICON_URLS = {
  david_lisnard: new URL('./ability-icons/david-lisnard-passive.png', import.meta.url).href,
};
