'use strict';

const { classTraits, raceTraits } = require('./promptRecipeData');

function buildSpritePrompt({ character, preset, sheet, request }) {
  const race = character.race || 'human';
  const className = character.className || 'mage';
  const animationType = character.animationType || 'walk';
  const frameSize = character.frameSize || preset.defaultFrameSize;
  const perspective = character.perspective || preset.defaultPerspective;
  const racePromptTraits = raceTraits[race] || [];
  const classPromptTraits = classTraits[className] || [];
  const animation = sheet.animations[animationType];
  const positiveParts = [
    `pixel art sprite sheet of a ${race} ${className} character`,
    `${animationType} animation only`,
    `${perspective} rpg perspective`,
    'retro dark fantasy style',
    'readable gameplay silhouette',
    'inspired by vampire survivors readability',
    'inspired by dota-like character identity',
    `${animation.directions} directions`,
    `${animation.framesPerDirection} ${animationType} frames per direction`,
    `${sheet.layout.rows}x${sheet.layout.columns} sprite sheet grid`,
    `${frameSize}x${frameSize} frame size`,
    `${sheet.layout.padding}px padding between frames`,
    'transparent background',
    ...racePromptTraits,
    ...classPromptTraits,
    ...preset.positivePrompt
  ];

  if (request) {
    positiveParts.push(`custom request: ${request}`);
  }

  return {
    recipe: {
      race,
      className,
      animationType,
      raceTraits: racePromptTraits,
      classTraits: classPromptTraits,
      structuralRules: [
        `${sheet.layout.rows}x${sheet.layout.columns} grid`,
        `${animation.directions} directions`,
        `${animation.framesPerDirection} ${animationType} frames per direction`,
        `${frameSize}x${frameSize} frame size`,
        `${sheet.layout.padding}px padding`
      ],
      styleRules: [
        'vampire survivors readability',
        'dota-like character identity',
        'true pixel art',
        'limited color palette',
        'hard edges'
      ]
    },
    positive: positiveParts.join(', '),
    negative: preset.negativePrompt.join(', ')
  };
}

module.exports = {
  buildSpritePrompt
};
