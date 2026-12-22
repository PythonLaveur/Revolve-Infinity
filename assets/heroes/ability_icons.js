const iconFiles = {
  david_lisnard_court_circuit_administratif: 'david-lisnard-court-circuit.png',
  david_lisnard_voici_le_coupable: 'david-lisnard-voici-le-coupable.png',
  david_lisnard_il_se_passe_quelque_chose: 'david-lisnard-transformation.png',
  susan_new_passion: 'susan-new-passion.png',
  susan_bond: 'susan-bond.png',
  susan_gene_awaken: 'susan-gene-awaken.png',
  macron_crosswalk: 'macron-crosswalk.png',
  macron_job: 'macron-job.png',
  macron_quoi_quil_en_coute: 'macron-quoi-quil-en-coute.png',
  macron_49_3: 'macron-49-3.png',
  eli_doll_invocation: 'eli-invocation-poupee.png',
  eli_nuee_de_tourment: 'eli-nuee-de-tourment.png',
  eli_bouclier_recycle: 'eli-bouclier-recycle.png',
  eli_chef_oeuvre: 'eli-chef-oeuvre.png',
  macron_barrage_republicain: 'macron-barrage-republicain.png',
  claire_surpression: 'claire-surpression.png',
  claire_danse_tornade: 'claire-danse-tornade.png',
  claire_eclats_en_serie: 'claire-eclats-en-serie.png',
  alice_charge: 'alice-charge.png',
  alice_gauntlet: 'alice-gauntlet.png',
  alice_judgment: 'alice-judgment.png',
};

export const ABILITY_ICON_URLS = Object.fromEntries(
  Object.entries(iconFiles).map(([abilityId, file]) => [
    abilityId,
    new URL(`./ability-icons/${file}`, import.meta.url).href,
  ]),
);

export const HERO_PASSIVE_ICON_URLS = {
  david_lisnard: new URL('./ability-icons/david-lisnard-passive.png', import.meta.url).href,
  susan: new URL('./ability-icons/susan-passive.png', import.meta.url).href,
  macron: new URL('./ability-icons/macron-passive.png', import.meta.url).href,
  eli: new URL('./ability-icons/eli-affinite-mecanique.png', import.meta.url).href,
  claire: new URL('./ability-icons/claire-passive.png', import.meta.url).href,
  alice: new URL('./ability-icons/alice-passive.png', import.meta.url).href,
};
