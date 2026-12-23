const iconFiles = {
  ninja: 'Icon 7 ninjas.png',
  burrower: 'Icon Burrower.png',
  hugo: 'Icon hugo.png',
  kaguya: 'Icon Kaguya.png',
  rayka: 'Icon Rayka.png',
  reby: 'Icon Reby.png',
  rookie: 'Icon Rookie.png',
  david_lisnard: 'david-lisnard.png',
  david_lisnard_transformed: 'david-lisnard-transformed.png',
  susan: 'susan.png',
  eli: 'eli.png',
  eli_automaton_doll_1: '../summons/eli-poupee-1.png',
  eli_automaton_doll_2: '../summons/eli-poupee-2.png',
  eli_automaton_doll_3: '../summons/eli-poupee-3.png',
  eli_automaton_golem: '../summons/eli-golem.png',
  macron: 'macron.png',
  claire: 'claire.png',
  alice: 'alice.png',
  medhi: 'medhi.png',
  trump: 'trump.png',
  minoa: 'minoa.png',
  amelie: 'amelie.png',
  trump_eagle: '../summons/trump-eagle.png',
};

export const UNIT_ICON_URLS = Object.fromEntries(
  Object.entries(iconFiles).map(([unitId, file]) => [unitId, new URL(`./icons/${file}`, import.meta.url).href]),
);

export const UNIT_ICON_IMAGES = Object.fromEntries(
  Object.entries(UNIT_ICON_URLS).map(([unitId, src]) => {
    const image = new Image();
    image.src = src;
    return [unitId, image];
  }),
);

export const HERO_SPLASH_URLS = {
  minoa: new URL('./splash/minoa.png', import.meta.url).href,
  amelie: new URL('./splash/amelie.png', import.meta.url).href,
  david_lisnard: new URL('./splash/david-lisnard.png', import.meta.url).href,
  susan: new URL('./splash/susan.png', import.meta.url).href,
  eli: new URL('./splash/eli.png', import.meta.url).href,
  macron: new URL('./splash/macron.png', import.meta.url).href,
  claire: new URL('./splash/claire.png', import.meta.url).href,
  alice: new URL('./splash/alice.png', import.meta.url).href,
  medhi: new URL('./icons/medhi.png', import.meta.url).href,
  trump: new URL('./splash/trump.png', import.meta.url).href,
};
