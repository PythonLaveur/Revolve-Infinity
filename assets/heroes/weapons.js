const weaponFiles = {
  chainsaw: 'david-lisnard-chainsaw.png',
};

export const WEAPON_IMAGES = Object.fromEntries(
  Object.entries(weaponFiles).map(([weaponId, file]) => {
    const image = new Image();
    image.src = new URL(`./props/${file}`, import.meta.url).href;
    return [weaponId, image];
  }),
);
