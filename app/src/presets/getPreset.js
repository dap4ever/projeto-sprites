'use strict';

const presets = {
  'pixel-2d': {
    id: 'pixel-2d',
    label: 'Pixel 2D Starter',
    modelFamily: 'sdxl',
    recommendedBaseModel: 'SDXL 1.0',
    recommendedLora: 'pixel-art top-down',
    outputKind: 'sprite',
    defaultFrameSize: 64,
    defaultPerspective: 'top-down',
    positivePrompt: [
      'pixel art character sprite',
      'top-down rpg perspective',
      'dark fantasy game art',
      'clean silhouette',
      'readable outfit and weapon',
      'true pixel art',
      'hard edges',
      'limited color palette',
      'game-ready sprite'
    ],
    negativePrompt: [
      'photorealistic',
      'blurry',
      'painterly',
      '3d render',
      'soft shading',
      'complex background',
      'anti-aliasing',
      'gradients',
      'inconsistent proportions'
    ]
  }
};

function getPreset(id) {
  const preset = presets[id];

  if (!preset) {
    throw new Error(`Unknown preset: ${id}`);
  }

  return preset;
}

module.exports = {
  getPreset
};
