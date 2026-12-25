const iconFiles = {
  ninja: './ninja/icon-7-ninjas.png',
  burrower: './burrower/icon-burrower.png',
  hugo: './hugo/icon-hugo.png',
  kaguya: './kaguya/icon-kaguya.png',
  rayka: './rayka/icon-rayka.png',
  reby: './reby/icon-reby.png',
  rookie: './rookie/icon-rookie.png',
  david_lisnard: './david_lisnard/icon-david-lisnard.png',
  david_lisnard_transformed: './david_lisnard/icon-david-lisnard-transformed.png',
  susan: './susan/icon-susan.png',
  eli: './eli/icon-eli.png',
  eli_automaton_doll_1: './eli/eli-poupee-1.png',
  eli_automaton_doll_2: './eli/eli-poupee-2.png',
  eli_automaton_doll_3: './eli/eli-poupee-3.png',
  eli_automaton_golem: './eli/eli-golem.png',
  macron: './macron/icon-macron.png',
  claire: './claire/icon-claire.png',
  alice: './alice/icon-alice.png',
  medhi: './medhi/icon-medhi.png',
  trump: './trump/icon-trump.png',
  minoa: './minoa/icon-minoa.png',
  xinyu_tang: './xinyu_tang/icon-xinyu-tang.png',
  minato: './minato/icon-minato.png',
  minato_promise_duck: './minato/minato-duck.png',
  milo: './milo/icon-milo.png',
  grande_fleur: './grande_fleur/icon-grande-fleur.png',
  milo_companion: './milo/milo-companion.png',
  amelie: './amelie/icon-amelie.png',
  trump_eagle: './trump/trump-eagle.png',
  zarov: './zarov/icon-zarov.png',
  zarov_iron_bear: './zarov/icon-iron-bear.png',
  zvenko: './zvenko/icon-zvenko.png',
  zvenko_sunflower: './zvenko/zvenko-tournesol.png',
  zvenko_carcass: './zvenko/zvenko-tracteur.png',
  zvenko_fpv_drone: './zvenko/zvenko-drone.png',
};

export const UNIT_ICON_URLS = Object.fromEntries(
  Object.entries(iconFiles).map(([unitId, file]) => [unitId, new URL(file, import.meta.url).href]),
);

export const UNIT_ICON_IMAGES = Object.fromEntries(
  Object.entries(UNIT_ICON_URLS).map(([unitId, src]) => {
    const image = new Image();
    image.src = src;
    return [unitId, image];
  }),
);

export const HERO_SPLASH_URLS = {
  milo: new URL('./milo/splash-milo.png', import.meta.url).href,
  minoa: new URL('./minoa/splash-minoa.png', import.meta.url).href,
  xinyu_tang: new URL('./xinyu_tang/splash-xinyu-tang.png', import.meta.url).href,
  minato: new URL('./minato/splash-minato.png', import.meta.url).href,
  amelie: new URL('./amelie/splash-amelie.png', import.meta.url).href,
  david_lisnard: new URL('./david_lisnard/splash-david-lisnard.png', import.meta.url).href,
  susan: new URL('./susan/splash-susan.png', import.meta.url).href,
  eli: new URL('./eli/splash-eli.png', import.meta.url).href,
  macron: new URL('./macron/splash-macron.png', import.meta.url).href,
  claire: new URL('./claire/splash-claire.png', import.meta.url).href,
  alice: new URL('./alice/splash-alice.png', import.meta.url).href,
  medhi: new URL('./medhi/icon-medhi.png', import.meta.url).href,
  trump: new URL('./trump/splash-trump.png', import.meta.url).href,
  grande_fleur: new URL('./grande_fleur/splash-grande-fleur.png', import.meta.url).href,
  zarov: new URL('./zarov/splash-zarov.png', import.meta.url).href,
  zvenko: new URL('./zvenko/splash-zvenko.png', import.meta.url).href,
};

export const HERO_MENU_BACKGROUND_URLS = {
  zvenko: new URL('./zvenko/zvenko-menu-aide.png', import.meta.url).href,
};
