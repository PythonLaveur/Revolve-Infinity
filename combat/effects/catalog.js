import { EFFECT_ICON_URLS } from '../../assets/heroes/effect_icons.js';

export const EFFECT_CATEGORIES = Object.freeze({ BUFF: 'buff', DEBUFF: 'debuff', OTHER: 'other' });
export const CONTROL_EFFECT_TYPES = Object.freeze(['stun', 'airborne', 'knock-up', 'knockup', 'root', 'silence', 'confused', 'blind', 'disarm', 'charm', 'fear']);
export const MOVEMENT_CONTROL_EFFECT_TYPES = Object.freeze(['stun', 'airborne', 'knock-up', 'knockup']);

export const STANDARD_EFFECTS = Object.freeze({
  'move-speed': { label: 'Movement speed', icon: '➤', category: 'other' },
  hoovering: { label: 'Hoovering', icon: '↕', category: 'other' },
  'buff-amplification': { label: 'Vent arrière', icon: '➤', category: 'buff' },
  'momentum-charge': { label: 'Momentum charge', icon: '➤', category: 'buff' },
  'attack-range': { label: 'Attack range', icon: '⌖', category: 'other' },
  'sight-range': { label: 'Sight range', icon: '◉', category: 'other' },
  'ac-generation': { label: 'AC generation', icon: '⚡', category: 'other' },
  'stat-steal': { label: 'Stolen stat', icon: '⇄', category: 'other' },
  'magic-penetration': { label: 'Magic penetration', icon: '✧', category: 'other' },
  'armor-penetration': { label: 'Armor penetration', icon: '⚔', category: 'other' },
  defense: { label: 'Defense', icon: '⬟', category: 'other' },
  shield: { label: 'Shield', icon: '⛨', category: 'buff' },
  stun: { label: 'Stun', icon: '✹', category: 'debuff' },
  root: { label: 'Root', icon: '⊣', category: 'debuff' },
  confused: { label: 'Confusion', icon: '?', category: 'debuff' },
  'grande-fleur-poison': { label: 'Poison prismatique', icon: '✦', iconKey: 'grandeFleurPoison', iconUrl: EFFECT_ICON_URLS.grandeFleurPoison, category: 'debuff' },
  'grande-fleur-radiance': { label: 'Radiance aveuglante', icon: '✧', iconKey: 'grandeFleurPassive', iconUrl: EFFECT_ICON_URLS.grandeFleurPassive, category: 'buff' },
  silence: { label: 'Silence', icon: '⊘', category: 'debuff' },
  blind: { label: 'Blind', icon: '◉', category: 'debuff' },
  bleed: { label: 'Bleed', icon: '🩸', category: 'debuff' },
  fragile: { label: 'Fragile', icon: '◇', category: 'debuff' },
  airborne: { label: 'Airborne', icon: '↑', category: 'debuff' },
  'knock-up': { label: 'Knock up', icon: '↑', category: 'debuff' },
  knockup: { label: 'Knock up', icon: '↑', category: 'debuff' },
  'protective-dome': { label: 'Protective dome', icon: '⬡', category: 'buff' },
  'damage-reflect': { label: 'Damage reflection', icon: '↗', category: 'buff' },
  'hated-enemy': { label: 'H.A.I. · Hated enemy', icon: '⚑', category: 'debuff' },
  'eli-swarm': { label: 'Nuée de tourment', icon: '✥', category: 'debuff' },
  'alice-gauntlet': { label: 'Gauntlet', icon: '⬟', category: 'buff' },
  'armor-reduction-percent': { label: 'Armor reduction', icon: '⬟', category: 'debuff' },
  'basic-attack-damage-type': { label: 'Basic attack damage conversion', icon: '⚔', category: 'buff' },
  disarm: { label: 'Disarm', icon: '⊘', category: 'debuff' },
  charm: { label: 'Charm', icon: '♥', iconKey: 'charm', iconUrl: EFFECT_ICON_URLS.charm, category: 'debuff' },
  fear: { label: 'Fear', icon: '!', iconKey: 'zarovFear', iconUrl: EFFECT_ICON_URLS.zarovFear, category: 'debuff' },
  'psychological-burst': { label: 'Passion burst', icon: '✦', category: 'debuff' },
  'psychological-damage-meter': { label: 'Psychological pressure', icon: '◉', category: 'debuff' },
  'amelie-baffe': { label: 'Baffe', iconKey: 'amelieBaffe', iconUrl: EFFECT_ICON_URLS.amelieBaffe, category: 'debuff' },
  'amelie-proof': { label: 'Preuve', iconKey: 'ameliePreuve', iconUrl: EFFECT_ICON_URLS.ameliePreuve, category: 'debuff' },
  'amelie-impenetrable': { label: 'Impénétrable', iconKey: 'amelieImpenetrable', iconUrl: EFFECT_ICON_URLS.amelieImpenetrable, category: 'buff' },
  'amelie-shared-regeneration': { label: 'Régénération partagée', iconKey: 'amelieImpenetrable', iconUrl: EFFECT_ICON_URLS.amelieImpenetrable, category: 'buff' },
  'opprobre-humiliation': { label: 'Humiliation publique', iconKey: 'amelieHumiliation', iconUrl: EFFECT_ICON_URLS.amelieHumiliation, category: 'debuff' },
});

export const SEMI_STANDARD_EFFECTS = Object.freeze({
  'jungle-buff': { label: 'Jungle reward', icon: '✦', category: 'buff' },
  'jungle-basic-slow': { label: 'Basic attack slow', icon: '❄', category: 'debuff' },
  'jungle-damage-delay': { label: 'Borrowed time', icon: '◷', category: 'buff' },
  'jungle-delayed-damage': { label: 'Borrowed damage', icon: '⌛', category: 'debuff' },
  'jungle-death-explosion': { label: 'Death explosion', icon: '☠', category: 'buff' },
  'jungle-tenacity': { label: 'Tenacity', icon: '⌁', category: 'buff' },
  'jungle-authenticity': { label: 'Authenticity', icon: '✧', category: 'buff' },
  'jungle-penetration': { label: 'Penetration', icon: '⌖', category: 'buff' },
  'jungle-death-heal': { label: 'Death heal', icon: '✚', category: 'buff' },
});

export function effectMetadata(effectOrType) {
  const type = typeof effectOrType === 'string' ? effectOrType : effectOrType?.type;
  return SEMI_STANDARD_EFFECTS[type] || STANDARD_EFFECTS[type] || { label: String(type || 'Effect').replaceAll('-', ' '), icon: '✦', category: 'other' };
}

export function effectCategory(effect = {}) {
  const explicit = effect.category || effect.tag;
  if (Object.values(EFFECT_CATEGORIES).includes(explicit)) return explicit;
  if (effect.isBuff || effect.isPositive) return EFFECT_CATEGORIES.BUFF;
  if (effect.isNegative || effect.isDebuff || effect.isControl) return EFFECT_CATEGORIES.DEBUFF;
  const metadata = effectMetadata(effect);
  if (metadata.category !== EFFECT_CATEGORIES.OTHER) return metadata.category;
  if (['stun', 'airborne', 'knock-up', 'knockup', 'silence', 'confused', 'blind', 'disarm', 'bleed', 'fragile', 'fear'].includes(effect.type))
    return EFFECT_CATEGORIES.DEBUFF;
  if (['move-speed', 'ac-generation', 'attack-range', 'sight-range'].includes(effect.type) && Number(effect.multiplier) < 1)
    return EFFECT_CATEGORIES.DEBUFF;
  if (['move-speed', 'ac-generation', 'attack-range', 'sight-range'].includes(effect.type) && Number(effect.multiplier) > 1)
    return EFFECT_CATEGORIES.BUFF;
  if (effect.type === 'defense' && (Number(effect.armor) < 0 || Number(effect.magicResist) < 0))
    return EFFECT_CATEGORIES.DEBUFF;
  if (effect.type === 'defense' && (Number(effect.armor) > 0 || Number(effect.magicResist) > 0))
    return EFFECT_CATEGORIES.BUFF;
  if (effect.statModifiers) {
    const values = Object.values(effect.statModifiers).filter(Number.isFinite);
    if (values.length && values.every((value) => value >= 1)) return EFFECT_CATEGORIES.BUFF;
    if (values.some((value) => value < 1)) return EFFECT_CATEGORIES.DEBUFF;
  }
  return metadata.category;
}

export function normalizeEffect(effect = {}) {
  const metadata = effectMetadata(effect);
  const category = effectCategory(effect);
  return {
    ...effect,
    category,
    tag: effect.tag || category,
    icon: effect.icon || metadata.icon,
    iconKey: effect.iconKey || metadata.iconKey,
    iconUrl: effect.iconUrl || metadata.iconUrl,
    displayLabel: effect.displayLabel || metadata.label,
  };
}
