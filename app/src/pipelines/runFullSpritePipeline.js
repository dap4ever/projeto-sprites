'use strict';

const { createSpritePlan } = require('./createSpritePlan');
const { generateBaseSprite } = require('./generateBaseSprite');
const { generateAnimationFrames } = require('./generateAnimationFrames');
const { assembleSpriteSheet } = require('./assembleSpriteSheet');

async function runFullSpritePipeline(input) {
  const planResult = createSpritePlan(input);
  const baseSprite = await generateBaseSprite(planResult);
  const frames = await generateAnimationFrames(planResult);
  const spriteSheet = assembleSpriteSheet(planResult);

  return {
    ...planResult,
    baseSprite,
    frames,
    spriteSheet
  };
}

module.exports = {
  runFullSpritePipeline
};
