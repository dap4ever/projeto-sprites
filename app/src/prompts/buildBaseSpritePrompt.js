'use strict';

function buildBaseSpritePrompt(plan) {
  return [
    `single pixel art character of a ${plan.character.race} ${plan.character.className}`,
    `${plan.character.perspective} fantasy action-rpg perspective`,
    'neutral standing pose',
    'base design reference for later animation',
    'dark fantasy mood',
    'diablo-like atmosphere',
    'readable silhouette for survivors-like gameplay',
    'true pixel art',
    'hard edges',
    'limited color palette',
    'clean outline',
    'transparent background',
    'full character visible',
    plan.character.prompt ? `custom request: ${plan.character.prompt}` : null
  ].filter(Boolean).join(', ');
}

module.exports = {
  buildBaseSpritePrompt
};
