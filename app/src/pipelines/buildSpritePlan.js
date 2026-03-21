'use strict';

const { buildAnimationSpec } = require('./buildAnimationSpec');
const { buildFramePlan } = require('./buildFramePlan');
const { createStableSeed } = require('../core/createStableSeed');
const { buildSpritePrompt } = require('../prompts/buildSpritePrompt');

function buildSpritePlan({ character, preset, config, request }) {
  const perspective = character.perspective || preset.defaultPerspective;
  const frameSize = character.frameSize || preset.defaultFrameSize;
  const animationType = character.animationType || 'walk';
  const animationSpec = buildAnimationSpec(animationType, frameSize);
  const sheet = {
    layout: animationSpec.layout,
    directionOrder: animationSpec.directionOrder,
    animations: {
      [animationType]: {
        directions: animationSpec.animation.directions,
        framesPerDirection: animationSpec.animation.framesPerDirection,
        timingFps: animationSpec.animation.timingFps,
        frameLabels: animationSpec.animation.frameLabels
      }
    }
  };
  const prompt = buildSpritePrompt({
    character: {
      ...character,
      perspective,
      frameSize
    },
    preset,
    sheet,
    request
  });
  const framePlan = buildFramePlan({
    character: {
      ...character,
      animationType
    },
    sheet
  });
  const identitySeed = createStableSeed([
    character.name,
    character.race,
    character.className,
    perspective,
    frameSize
  ].join('|'));

  return {
    version: 1,
    type: 'sprite-plan',
    request,
    provider: {
      id: config.provider,
      url: config.providerUrl
    },
    preset: {
      id: preset.id,
      label: preset.label,
      modelFamily: preset.modelFamily,
      recommendedBaseModel: preset.recommendedBaseModel,
      recommendedLora: preset.recommendedLora,
      negativePrompt: preset.negativePrompt
    },
    character: {
      name: character.name,
      race: character.race || 'human',
      className: character.className || 'mage',
      animationType,
      archetype: 'adventurer',
      perspective,
      frameSize,
      prompt: character.prompt || ''
    },
    seeds: {
      identity: identitySeed,
      baseSprite: identitySeed,
      preview: identitySeed,
      animation: identitySeed
    },
    outputs: {
      baseSpriteFileName: 'base-sprite.png',
      previewFileName: 'preview.png',
      spriteSheetFileName: 'sprite-sheet.png'
    },
    sheet,
    framePlan,
    prompt,
    stages: [
      'character-profile',
      'prompt-recipe',
      'base-sprite-generation',
      `${animationType}-generation`,
      'validation',
      'sprite-sheet-export'
    ]
  };
}

module.exports = {
  buildSpritePlan
};
