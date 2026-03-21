'use strict';

const { buildAnimationSpec } = require('./buildAnimationSpec');
const { buildFramePlan } = require('./buildFramePlan');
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
    sheet,
    framePlan,
    prompt,
    stages: [
      'character-profile',
      'prompt-recipe',
      `${animationType}-generation`,
      'validation',
      'sprite-sheet-export'
    ]
  };
}

module.exports = {
  buildSpritePlan
};
