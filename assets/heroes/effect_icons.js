const effectIconFiles = {
  grandeFleurPassive: 'grande_fleur/passive-grande-fleur.png',
  grandeFleurPoison: 'grande_fleur/grande-fleur-spray-colore.png',
  grandeFleurConfusion: 'grande_fleur/confusion.png',
  miloWaterBomb: 'milo/milo-bombe-a-eau.png',
  miloCompanionAura: 'milo/milo-companion-aura.png',
  miloStandByMe: 'milo/milo-stand-by-me.png',
  medhiRire: 'medhi/medhi-rire.png',
  medhiTasLaRef: 'medhi/medhi-tas-la-ref.png',
  medhiDamageReduction: 'medhi/medhi-damage-reduction.png',
  trumpCorruption: 'trump/trump-corruption.png',
  macronAtkSteal: 'macron/macron-atk-steal.png',
  macronAptSteal: 'macron/macron-apt-steal.png',
  minoaPsychologicalPassion: 'minoa/minoa-psychological-passion.png',
  passionProc: 'shared/passion-proc.png',
  charm: 'shared/charm.png',
  minoaPassionRebelAc: 'minoa/minoa-passion-rebelle-ac.png',
  minoaToxicAttractionAlly: 'minoa/minoa-attraction-toxique-ally.png',
  xinyuRiskManagement: 'xinyu_tang/xinyu-tang-risk-management.png',
  xinyuNormality: 'xinyu_tang/xinyu-tang-normality-field.png',
  xinyuRegressionLine: 'xinyu_tang/xinyu-tang-regression-line-effect.png',
  amelieBaffe: 'amelie/amelie-baffe.png',
  amelieHumiliation: 'amelie/amelie-humiliation.png',
  amelieImpenetrable: 'amelie/amelie-impenetrable.png',
  amelieOpprobrium: 'amelie/amelie-opprobre.png',
  ameliePreuve: 'amelie/amelie-preuve.png',
  minatoPromiseShield: 'minato/minato-promise-shield.png',
  zarovFear: 'zarov/zarov-fear.png',
  zarovVodka: 'zarov/zarov-vodka-effect.png',
  zarovBanner: 'zarov/zarov-banner.png',
  zvenkoSeeds: 'zvenko/zvenko-graines.png',
  zvenkoArmorTemporary: 'zvenko/zvenko-armure-temporaire.png',
  zvenkoArmorPermanent: 'zvenko/zvenko-armure-permanente.png',
};

export const EFFECT_ICON_URLS = Object.fromEntries(
  Object.entries(effectIconFiles).map(([id, file]) => [id, new URL(`./${file}`, import.meta.url).href]),
);

export const EFFECT_ICON_IMAGES = Object.fromEntries(
  Object.entries(EFFECT_ICON_URLS).map(([id, src]) => {
    if (typeof Image === 'undefined') return [id, null];
    const image = new Image();
    image.src = src;
    return [id, image];
  }),
);
