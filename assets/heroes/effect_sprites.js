const effectSpriteFiles = {
  claireBasicAttackExplosion: 'claire/claire-basic-attack-explosion.png',
  claireSkill3Explosion: 'claire/claire-skill-3-explosion.png',
  aliceSkill3Lightning: 'alice/alice-skill-3-lightning.png',
  aliceJudgmentArena: 'alice/alice-judgment-arena.png',
  medhiAmbulanceExplosion: 'medhi/medhi-ambulance-explosion.png',
  medhiGoodMoodAura: 'medhi/medhi-good-mood-aura.png',
  minoaArrow: 'minoa/base-attack-arrow.png',
  amelieBaffeHit: 'amelie/amelie-baffe-hit.png',
};

export const EFFECT_SPRITE_IMAGES = Object.fromEntries(
  Object.entries(effectSpriteFiles).map(([effectId, file]) => {
    const image = new Image();
    image.src = new URL(`./${file}`, import.meta.url).href;
    return [effectId, image];
  }),
);

export const EFFECT_SPRITE_FRAMES = {
  minoaTearStrike: Array.from({ length: 16 }, (_, index) => {
    const image = new Image();
    image.src = new URL(`./minoa/tear-${String(index + 1).padStart(2, '0')}.png`, import.meta.url).href;
    return image;
  }),
};
