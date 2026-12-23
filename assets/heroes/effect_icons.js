const effectIconFiles = {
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
  amelieBaffe: 'amelie/amelie-baffe.png',
  amelieHumiliation: 'amelie/amelie-humiliation.png',
  amelieImpenetrable: 'amelie/amelie-impenetrable.png',
  amelieOpprobrium: 'amelie/amelie-opprobre.png',
  ameliePreuve: 'amelie/amelie-preuve.png',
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
