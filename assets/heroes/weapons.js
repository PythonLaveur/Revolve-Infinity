const weaponFiles = {
  chainsaw: 'david_lisnard/david-lisnard-chainsaw.png',
  susanBaseballBat: 'susan/susan-baseball-bat.png',
  susanViolin: 'susan/susan-violin.png',
  susanKatana: 'susan/susan-katana.png',
  susanPaddle: 'susan/susan-paddle.png',
  susanOrigami: 'susan/susan-origami.png',
  eliPillar: 'eli/eli-poteau-ancrage.png',
  claireTornado: 'claire/claire-tornado.png',
  aliceSpear: 'alice/alice-spear.png',
  aliceWings: 'alice/alice-wings.png',
  aliceEnergyBolt: 'alice/alice-energy-bolt.png',
  medhiAmbulance: 'medhi/medhi-ambulance.png',
  medhiAmbulanceWreck: 'medhi/medhi-ambulance-wreck.png',
  trumpEagle: 'trump/trump-eagle.png',
  trumpWallHorizontal: 'trump/trump-wall-segment-horizontal.png',
  trumpWallPlus45: 'trump/trump-wall-segment-plus-45.png',
  trumpWallMinus45: 'trump/trump-wall-segment-minus-45.png',
  trumpWallVertical: 'trump/trump-wall-segment-vertical.png',
  xinyuCrochet: 'xinyu_tang/xinyu-tang-math-missile.png',
  xinyuCrochetAlt: 'xinyu_tang/xinyu-tang-math-missile-alt.png',
  zarovRocket: 'zarov/zarov-rocket.png',
  zarovBanner: 'zarov/zarov-banner.png',
};

export const WEAPON_IMAGES = Object.fromEntries(
  Object.entries(weaponFiles).map(([weaponId, file]) => {
    const image = new Image();
    image.src = new URL(`./${file}`, import.meta.url).href;
    return [weaponId, image];
  }),
);
