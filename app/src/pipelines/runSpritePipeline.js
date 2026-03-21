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
  console.log(`[pipeline] goal: approve the base sprite first, then build frames and export a sprite sheet`);
  console.log('');
  console.log('Planned stages:');
  console.log(`1. Character profile for "${character}"`);
  console.log(`2. Prompt recipe using style "${preset.label}"`);
  console.log('3. Base sprite generation');
  console.log('4. Frame-by-frame generation');
  console.log('5. Validation and repair');
  console.log('6. Sprite sheet export');
  console.log('');
  console.log(`[saved] Plan manifest: ${manifestPath}`);
  console.log('[next] Generate a base sprite before moving on to animation frames.');
}

module.exports = {
  runSpritePipeline
};
