'use strict';

const { createSpritePlan } = require('./createSpritePlan');

async function runSpritePipeline(args) {
  const character = args[0];

  if (!character) {
    throw new Error('Provide a character name. Example: npm run sprite -- wizard');
  }

  const { config, preset, manifestPath, runOutputDir } = createSpritePlan({
    character: {
      name: character
    }
  });

  console.log(`[pipeline] character: ${character}`);
  console.log(`[pipeline] preset: ${preset.id}`);
  console.log(`[pipeline] provider: ${config.provider} (${config.providerUrl})`);
  console.log(`[pipeline] output: ${runOutputDir}`);
  console.log(`[pipeline] model family: ${preset.modelFamily}`);
  console.log(`[pipeline] recommended base model: ${preset.recommendedBaseModel}`);
  console.log(`[pipeline] recommended lora: ${preset.recommendedLora}`);
  console.log(`[pipeline] goal: build consistent frames before assembling a sprite sheet`);
  console.log('');
  console.log('Planned stages:');
  console.log(`1. Character profile for "${character}"`);
  console.log(`2. Prompt recipe using style "${preset.label}"`);
  console.log('3. Frame-by-frame generation');
  console.log('4. Validation and repair');
  console.log('5. Sprite sheet export');
  console.log('');
  console.log(`[saved] Plan manifest: ${manifestPath}`);
  console.log('[next] Sprint 1 is preparing local provider integration for pixel art generation.');
}

module.exports = {
  runSpritePipeline
};
