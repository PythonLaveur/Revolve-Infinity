const weaponFiles = {
  chainsaw: 'david-lisnard-chainsaw.png',
  susanBaseballBat: 'susan-baseball-bat.png',
  susanViolin: 'susan-violin.png',
  susanKatana: 'susan-katana.png',
  susanPaddle: 'susan-paddle.png',
  susanOrigami: 'susan-origami.png',
  eliPillar: 'eli-poteau-ancrage.png',
  claireTornado: 'claire-tornado.png',
  aliceSpear: 'alice-spear.png',
  aliceWings: 'alice-wings.png',
  aliceEnergyBolt: '../ability-icons/alice-energy-bolt.png',
  medhiAmbulance: 'medhi-ambulance.png',
  medhiAmbulanceWreck: 'medhi-ambulance-wreck.png',
  trumpEagle: '../summons/trump-eagle.png',
  trumpWallHorizontal: 'wall-segments/trump-wall-segment-horizontal.png',
  trumpWallPlus45: 'wall-segments/trump-wall-segment-plus-45.png',
  trumpWallMinus45: 'wall-segments/trump-wall-segment-minus-45.png',
  trumpWallVertical: 'wall-segments/trump-wall-segment-vertical.png',
};

export const WEAPON_IMAGES = Object.fromEntries(
  Object.entries(weaponFiles).map(([weaponId, file]) => {
    const image = new Image();
    image.src = new URL(`./props/${file}`, import.meta.url).href;
    return [weaponId, image];
  }),
);
