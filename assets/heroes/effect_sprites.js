const effectSpriteFiles = {
  claireBasicAttackExplosion: 'claire-basic-attack-explosion.png',
  claireSkill3Explosion: 'claire-skill-3-explosion.png',
  aliceSkill3Lightning: 'alice-skill-3-lightning.png',
  aliceJudgmentArena: 'alice-judgment-arena.png',
  medhiAmbulanceExplosion: 'medhi-ambulance-explosion.png',
  medhiGoodMoodAura: 'medhi-good-mood-aura.png',
};

export const EFFECT_SPRITE_IMAGES = Object.fromEntries(
  Object.entries(effectSpriteFiles).map(([effectId, file]) => {
    const image = new Image();
    image.src = new URL(`./effects/${file}`, import.meta.url).href;
    return [effectId, image];
  }),
);
