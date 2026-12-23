const effectIconFiles = {
  medhiRire: 'medhi-rire.png',
  medhiTasLaRef: 'medhi-tas-la-ref.png',
  medhiDamageReduction: 'medhi-damage-reduction.png',
  trumpCorruption: 'trump-corruption.png',
  macronAtkSteal: 'macron-atk-steal.png',
  macronAptSteal: 'macron-apt-steal.png',
  minoaPsychologicalPassion: 'minoa-psychological-passion.png',
  passionProc: 'passion-proc.png',
  charm: 'charm.png',
  minoaPassionRebelAc: 'minoa-passion-rebelle-ac.png',
  minoaToxicAttractionAlly: 'minoa-attraction-toxique-ally.png',
  amelieBaffe: 'amelie-baffe.png',
  amelieHumiliation: 'amelie-humiliation.png',
  amelieImpenetrable: 'amelie-impenetrable.png',
  amelieOpprobrium: 'amelie-opprobre.png',
  ameliePreuve: 'amelie-preuve.png',
};

export const EFFECT_ICON_URLS = Object.fromEntries(
  Object.entries(effectIconFiles).map(([id, file]) => [id, new URL(`./effect-icons/${file}`, import.meta.url).href]),
);

export const EFFECT_ICON_IMAGES = Object.fromEntries(
  Object.entries(EFFECT_ICON_URLS).map(([id, src]) => {
    if (typeof Image === 'undefined') return [id, null];
    const image = new Image();
    image.src = src;
    return [id, image];
  }),
);
