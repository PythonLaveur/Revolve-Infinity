const effectSpriteFiles = {
  grandeFleurLens: 'grande_fleur/lentille-prismatique.png',
  miloWaterPuddle: 'milo/milo-water-puddle.png',
  miloHydroplane: 'milo/milo-hydroplane.png',
  miloWaterBlockSequence: 'milo/milo-water-block-sequence.png',
  claireBasicAttackExplosion: 'claire/claire-basic-attack-explosion.png',
  claireSkill3Explosion: 'claire/claire-skill-3-explosion.png',
  aliceSkill3Lightning: 'alice/alice-skill-3-lightning.png',
  aliceJudgmentArena: 'alice/alice-judgment-arena.png',
  medhiAmbulanceExplosion: 'medhi/medhi-ambulance-explosion.png',
  medhiGoodMoodAura: 'medhi/medhi-good-mood-aura.png',
  minoaArrow: 'minoa/base-attack-arrow.png',
  xinyuCrochet: 'xinyu_tang/xinyu-tang-math-missile.png',
  xinyuCrochetAlt: 'xinyu_tang/xinyu-tang-math-missile-alt.png',
  xinyuRegressionLine: 'xinyu_tang/xinyu-tang-regression-line-source.png',
  xinyuLlnProjectile: 'xinyu_tang/xinyu-tang-lln-projectile.png',
  amelieBaffeHit: 'amelie/amelie-baffe-hit.png',
  minatoLetter: 'minato/minato-letter.png',
  minatoTsunami: 'minato/minato-tsunami.png',
  zvenkoDrone: 'zvenko/zvenko-drone.png',
  zvenkoSunflower: 'zvenko/zvenko-tournesol.png',
  zvenkoTractor: 'zvenko/zvenko-tracteur.png',
};

export const EFFECT_SPRITE_IMAGES = Object.fromEntries(
  Object.entries(effectSpriteFiles).map(([effectId, file]) => {
    const image = new Image();
    image.src = new URL(`./${file}`, import.meta.url).href;
    return [effectId, image];
  }),
);

const xinyuNormalityStrikeSheet = new Image();
xinyuNormalityStrikeSheet.src = new URL('./xinyu_tang/xinyu-tang-hypothese-normalite-sequence.png', import.meta.url).href;
const xinyuNormalityStrikeFrameSize = 362;
const xinyuNormalityStrikeFrameInset = 1;

export const EFFECT_SPRITE_FRAMES = {
  miloWaterBlock: [],
  xinyuNormalityStrike: Array.from({ length: 12 }, (_, index) => ({
    image: xinyuNormalityStrikeSheet,
    x: (index % 6) * xinyuNormalityStrikeFrameSize + xinyuNormalityStrikeFrameInset,
    y: Math.floor(index / 6) * xinyuNormalityStrikeFrameSize + xinyuNormalityStrikeFrameInset,
    width: xinyuNormalityStrikeFrameSize - xinyuNormalityStrikeFrameInset * 2,
    height: xinyuNormalityStrikeFrameSize - xinyuNormalityStrikeFrameInset * 2,
  })),
  minoaTearStrike: Array.from({ length: 16 }, (_, index) => {
    const image = new Image();
    image.src = new URL(`./minoa/tear-${String(index + 1).padStart(2, '0')}.png`, import.meta.url).href;
    return image;
  }),
};

const miloWaterBlockSheet = EFFECT_SPRITE_IMAGES.miloWaterBlockSequence;
function buildMiloWaterBlockFrames() {
  const columns = 4;
  const rows = 2;
  const frameWidth = miloWaterBlockSheet.naturalWidth / columns;
  const frameHeight = miloWaterBlockSheet.naturalHeight / rows;
  if (!frameWidth || !frameHeight) return;
  EFFECT_SPRITE_FRAMES.miloWaterBlock.splice(0, EFFECT_SPRITE_FRAMES.miloWaterBlock.length,
    ...Array.from({ length: columns * rows }, (_, index) => ({
      image: miloWaterBlockSheet,
      x: (index % columns) * frameWidth,
      y: Math.floor(index / columns) * frameHeight,
      width: frameWidth,
      height: frameHeight,
    })));
}
if (miloWaterBlockSheet.complete) buildMiloWaterBlockFrames();
else if (typeof miloWaterBlockSheet.addEventListener === 'function')
  miloWaterBlockSheet.addEventListener('load', buildMiloWaterBlockFrames, { once: true });
