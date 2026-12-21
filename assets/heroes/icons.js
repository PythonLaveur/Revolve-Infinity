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
  macron: 'macron.png',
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
  david_lisnard: new URL('./splash/david-lisnard.png', import.meta.url).href,
  susan: new URL('./splash/susan.png', import.meta.url).href,
  macron: new URL('./splash/macron.png', import.meta.url).href,
};
