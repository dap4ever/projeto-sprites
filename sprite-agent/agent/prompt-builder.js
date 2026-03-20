'use strict';

const CHARACTER_PRESETS = {
  wizard: {
    name: 'Wizard',
    description: 'old wizard with a tall pointed hat, long robe with star motifs, long white beard, magic staff, fantasy hero',
    baseColors: 'blue, gold, white, muted purple',
    silhouette: 'tall narrow silhouette, readable hat, beard, and staff',
    tags: ['wizard', 'magic', 'fantasy'],
  },
  warrior: {
    name: 'Warrior',
    description: 'armored warrior with broad sword, leather straps, shoulder guards, heroic fantasy fighter',
    baseColors: 'steel gray, red, dark brown',
    silhouette: 'broad shoulders, strong stance, readable weapon silhouette',
    tags: ['warrior', 'fighter', 'fantasy'],
  },
  rogue: {
    name: 'Rogue',
    description: 'agile rogue with hood, short cape, leather armor, daggers, stealth fantasy adventurer',
    baseColors: 'dark green, brown, black',
    silhouette: 'slim silhouette, hooded profile, agile posture',
    tags: ['rogue', 'thief', 'fantasy'],
  },
  archer: {
    name: 'Archer',
    description: 'elven archer with long bow, ranger tunic, quiver, athletic fantasy hunter',
    baseColors: 'green, brown, tan',
    silhouette: 'lean silhouette, bow and quiver readable at a glance',
    tags: ['archer', 'ranger', 'fantasy'],
  },
};

const MOTION_STYLES = {
  realistic: {
    label: 'realistic',
    prompt: 'natural body mechanics, grounded weight transfer, readable foot contact',
    frameNotes: ['contact pose', 'passing pose', 'opposite contact pose', 'recovery pose'],
  },
  dynamic: {
    label: 'dynamic',
    prompt: 'strong action arcs, clear body lean, punchy readable poses',
    frameNotes: ['anticipation pose', 'contact pose', 'passing pose', 'recovery pose'],
  },
  cinematic: {
    label: 'cinematic',
    prompt: 'expressive motion, stronger torso twist, dramatic follow-through',
    frameNotes: ['anticipation', 'lead pose', 'impact pose', 'recovery with flair'],
  },
};

const ANIMATION_PRESETS = {
  idle: {
    label: 'idle',
    defaultFrames: 2,
    prompt: 'idle breathing loop, subtle body shift, calm ready stance',
    frameNotes: ['neutral ready pose', 'subtle idle shift'],
  },
  walk: {
    label: 'walk',
    defaultFrames: 4,
    prompt: 'classic four-frame walk cycle, readable steps, gameplay-friendly loop',
    frameNotes: ['contact pose', 'passing pose', 'opposite contact pose', 'recovery pose'],
  },
  run: {
    label: 'run',
    defaultFrames: 4,
    prompt: 'compact four-frame run cycle, stronger lean, faster arm swing, energetic stride',
    frameNotes: ['push-off pose', 'flight pose', 'impact pose', 'recovery pose'],
  },
  hurt: {
    label: 'hurt',
    defaultFrames: 2,
    prompt: 'short hurt reaction, hit recoil, gameplay-readable damage pose',
    frameNotes: ['impact recoil', 'recovery recoil'],
  },
};

const CONCEPT_VARIANTS = [
  {
    id: 1,
    label: 'front-clean',
    prompt: 'front-facing full body sprite, neutral pose, maximum readability',
  },
  {
    id: 2,
    label: 'three-quarter',
    prompt: 'slight 3/4 front angle, clear silhouette, same character design',
  },
  {
    id: 3,
    label: 'heroic-pose',
    prompt: 'confident standing pose, same outfit and same character identity',
  },
  {
    id: 4,
    label: 'simple-blocky',
    prompt: 'simplified sprite shapes, strong color blocking, very readable silhouette',
  },
];

function listPresets() {
  return Object.keys(CHARACTER_PRESETS);
}

function listConceptVariants() {
  return CONCEPT_VARIANTS.map(({ id, label }) => ({ id, label }));
}

function listAnimationPresets() {
  return Object.values(ANIMATION_PRESETS).map(({ label, defaultFrames }) => ({ label, defaultFrames }));
}

function resolveMotionStyle(style) {
  return MOTION_STYLES[String(style || 'dynamic').toLowerCase()] || MOTION_STYLES.dynamic;
}

function resolveAnimationPreset(name) {
  return ANIMATION_PRESETS[String(name || 'walk').toLowerCase()] || ANIMATION_PRESETS.walk;
}

function resolveConceptVariant(variant) {
  const id = Number(variant || 1);
  return CONCEPT_VARIANTS.find((item) => item.id === id) || CONCEPT_VARIANTS[0];
}

function buildCharacterProfile(characterType, overrides = {}) {
  const key = String(characterType || 'wizard').toLowerCase().trim();
  const preset = CHARACTER_PRESETS[key] || buildGenericPreset(characterType);
  const promptBase = overrides.promptBase || overrides.description || preset.description;
  const baseColors = overrides.baseColors || preset.baseColors;
  const silhouette = overrides.silhouette || preset.silhouette;

  return {
    name: preset.name,
    key,
    size: overrides.size || 64,
    promptBase,
    baseColors,
    silhouette,
    motionStyle: overrides.motionStyle || 'dynamic',
    nDirections: overrides.nDirections || 4,
    frameCount: overrides.frameCount || 4,
    colorCount: overrides.colorCount || 8,
    tags: preset.tags || [key],
    demographic: overrides.demographic || 'adult',
    presentation: overrides.presentation || 'neutral',
  };
}

function buildConceptPrompt(profile, options = {}) {
  const variant = resolveConceptVariant(options.variant || 1);
  const canvasSize = options.canvasSize || 256;
  const reference = options.hasReferenceImage ? 'inspired by the uploaded character reference image' : '';

  return [
    `pixel art sprite of ${profile.promptBase}`,
    variant.prompt,
    `single character only`,
    `full body visible`,
    `centered on canvas`,
    `plain empty background`,
    `retro game sprite`,
    `clean readable silhouette`,
    `clear face, outfit, and main prop`,
    `${profile.demographic} character presentation`,
    `${profile.presentation} styling`,
    reference,
    `clustered pixels`,
    `hard edges`,
    `no anti-aliasing`,
    `limited color palette`,
    `around ${profile.colorCount} main colors`,
    `canvas ${canvasSize}x${canvasSize}`,
    `colors: ${profile.baseColors}`,
    `silhouette: ${profile.silhouette}`,
  ].filter(Boolean).join(', ');
}

function buildFramePrompt(profile, options = {}) {
  const motion = resolveMotionStyle(options.motionStyle || profile.motionStyle);
  const animation = resolveAnimationPreset(options.animationName || 'walk');
  const direction = String(options.direction || 'south').toLowerCase();
  const totalFrames = options.frameCount || animation.defaultFrames;
  const phaseText = buildFramePhaseText(animation, motion, options.frameIndex || 0, totalFrames);
  const variant = resolveConceptVariant(options.variant || 1);
  const canvasSize = options.canvasSize || 256;
  const reference = options.hasReferenceImage ? 'stay faithful to the uploaded character reference image' : '';

  return [
    `pixel art sprite frame of a ${profile.promptBase}`,
    `single character sprite frame`,
    `${animation.label} animation frame`,
    `facing ${direction}`,
    phaseText,
    variant.prompt,
    reference,
    `same character identity across all frames`,
    `consistent face, hairstyle, outfit, colors, and proportions`,
    `retro game sprite`,
    `clean pixel art`,
    `hard edges`,
    `no anti-aliasing`,
    `clustered pixels and clean outlines`,
    `limited color palette with intentional ramps`,
    `around ${profile.colorCount} main colors`,
    `readable hands, boots, and face at small size`,
    `centered full body`,
    `plain solid magenta background`,
    `canvas ${canvasSize}x${canvasSize}`,
    animation.prompt,
    motion.prompt,
    `colors: ${profile.baseColors}`,
    `silhouette: ${profile.silhouette}`,
  ].filter(Boolean).join(', ');
}

function buildNegativePrompt() {
  return [
    'abstract',
    'geometric pattern',
    'poster',
    'ui',
    'hud',
    'panel layout',
    'multiple characters',
    'cropped body',
    'close-up',
    'background scene',
    'environment',
    'blurry',
    'smooth shading',
    'realistic',
    '3d render',
    'soft shadows',
    'painterly',
    'extra limbs',
    'duplicate body parts',
    'inconsistent face',
    'background scenery',
    'text',
    'watermark',
    'low contrast',
    'photorealistic',
    'messy pixels',
    'jagged anatomy',
    'washed out palette',
    'tiny unreadable details',
    'double outline',
    'sprite sheet',
    'texture atlas',
  ].join(', ');
}

function buildFramePhaseText(animation, motion, frameIndex, frameCount) {
  const total = Math.max(1, frameCount);
  const normalized = frameIndex % total;

  if (normalized < animation.frameNotes.length) {
    return animation.frameNotes[normalized];
  }

  return motion.frameNotes[normalized % motion.frameNotes.length];
}

function buildGenericPreset(characterType) {
  const label = String(characterType || 'character');
  return {
    name: label.charAt(0).toUpperCase() + label.slice(1).toLowerCase(),
    description: `${label} fantasy or action-adventure game character`,
    baseColors: 'purposeful retro palette',
    silhouette: 'readable game character silhouette',
    tags: [label.toLowerCase()],
  };
}

module.exports = {
  CHARACTER_PRESETS,
  MOTION_STYLES,
  ANIMATION_PRESETS,
  CONCEPT_VARIANTS,
  buildCharacterProfile,
  buildConceptPrompt,
  buildFramePrompt,
  buildNegativePrompt,
  listAnimationPresets,
  listConceptVariants,
  listPresets,
  resolveAnimationPreset,
  resolveConceptVariant,
  resolveMotionStyle,
};
