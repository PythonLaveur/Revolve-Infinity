const iconFiles = {
  david_lisnard_court_circuit_administratif: 'david_lisnard/david-lisnard-court-circuit.png',
  david_lisnard_voici_le_coupable: 'david_lisnard/david-lisnard-voici-le-coupable.png',
  david_lisnard_il_se_passe_quelque_chose: 'david_lisnard/david-lisnard-transformation.png',
  susan_new_passion: 'susan/susan-new-passion.png',
  susan_bond: 'susan/susan-bond.png',
  susan_gene_awaken: 'susan/susan-gene-awaken.png',
  macron_crosswalk: 'macron/macron-crosswalk.png',
  macron_job: 'macron/macron-job.png',
  macron_quoi_quil_en_coute: 'macron/macron-quoi-quil-en-coute.png',
  macron_49_3: 'macron/macron-49-3.png',
  eli_doll_invocation: 'eli/eli-invocation-poupee.png',
  eli_nuee_de_tourment: 'eli/eli-nuee-de-tourment.png',
  eli_bouclier_recycle: 'eli/eli-bouclier-recycle.png',
  eli_chef_oeuvre: 'eli/eli-chef-oeuvre.png',
  macron_barrage_republicain: 'macron/macron-barrage-republicain.png',
  claire_surpression: 'claire/claire-surpression.png',
  claire_danse_tornade: 'claire/claire-danse-tornade.png',
  claire_eclats_en_serie: 'claire/claire-eclats-en-serie.png',
  alice_charge: 'alice/alice-charge.png',
  alice_gauntlet: 'alice/alice-gauntlet.png',
  alice_judgment: 'alice/alice-judgment.png',
  medhi_tranquillisant: 'medhi/medhi-tranquillisant.png',
  medhi_vanne: 'medhi/medhi-vanne.png',
  medhi_tout_feu_tout_flamme: 'medhi/medhi-tout-feu.png',
  medhi_transfusion: 'medhi/medhi-tout-feu.png',
  trump_tariff_line: 'trump/trump-tariff-line.png',
  trump_build_the_wall: 'trump/trump-build-the-wall.png',
  trump_everyone_has_a_price: 'trump/trump-everyone-has-a-price.png',
  trump_hostile_takeover: 'trump/trump-hostile-takeover.png',
  minoa_larme_de_solitude: 'minoa/minoa-larme-solitude.png',
  minoa_passion_rebelle: 'minoa/minoa-passion-rebelle.png',
  minoa_attraction_toxique: 'minoa/minoa-attraction-toxique.png',
  amelie_selfie_solidaire: 'amelie/amelie-selfie-solidaire.png',
  amelie_taille: 'amelie/amelie-taille.png',
  amelie_vous_etes_filmes: 'amelie/amelie-vous-etes-filmes.png',
};

export const ABILITY_ICON_URLS = Object.fromEntries(
  Object.entries(iconFiles).map(([abilityId, file]) => [abilityId, new URL(`./${file}`, import.meta.url).href]),
);

const passiveFiles = {
  david_lisnard: 'david_lisnard/david-lisnard-passive.png',
  susan: 'susan/susan-passive.png',
  macron: 'macron/macron-passive.png',
  eli: 'eli/eli-affinite-mecanique.png',
  claire: 'claire/claire-passive.png',
  alice: 'alice/alice-passive.png',
  medhi: 'medhi/medhi-passive.png',
  trump: 'trump/trump-passive.png',
  minoa: 'minoa/minoa-passive.png',
  amelie: 'amelie/amelie-passive.png',
};

export const HERO_PASSIVE_ICON_URLS = Object.fromEntries(
  Object.entries(passiveFiles).map(([heroId, file]) => [heroId, new URL(`./${file}`, import.meta.url).href]),
);
