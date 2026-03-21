'use strict';

const fs = require('fs');
const path = require('path');
const { buildBaseSpritePrompt } = require('../prompts/buildBaseSpritePrompt');

function saveBaseSpritePng(base64, outputPath) {
  fs.writeFileSync(outputPath, Buffer.from(base64, 'base64'));
}

function buildBaseSpritePayload(plan) {
  return {
    prompt: buildBaseSpritePrompt(plan),
    negative_prompt: plan.prompt.negative,
    width: plan.character.frameSize,
    height: plan.character.frameSize,
    steps: 28,
    cfg_scale: 7,
    sampler_name: 'Euler',
    batch_size: 1,
    n_iter: 1,
    seed: plan.seeds.baseSprite
  };
}

function getBaseSpriteImagePath(runOutputDir) {
  return path.join(runOutputDir, 'base-sprite.png');
}

function getBaseSpriteManifestPath(runOutputDir) {
  return path.join(runOutputDir, 'base-sprite-manifest.json');
}

module.exports = {
  buildBaseSpritePayload,
  getBaseSpriteImagePath,
  getBaseSpriteManifestPath,
  saveBaseSpritePng
};
