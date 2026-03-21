'use strict';

const { formatBanner } = require('../core/formatBanner');
const { runDoctor } = require('../core/runDoctor');
const { createSpritePlan } = require('../pipelines/createSpritePlan');
const { assembleSpriteSheet } = require('../pipelines/assembleSpriteSheet');
const { generateAnimationFrames } = require('../pipelines/generateAnimationFrames');
const { generateBaseSprite } = require('../pipelines/generateBaseSprite');
const { runFullSpritePipeline } = require('../pipelines/runFullSpritePipeline');
const { runSpritePipeline } = require('../pipelines/runSpritePipeline');
const { startServer } = require('../web/server');

async function runCli(args) {
  console.log(formatBanner());

  const [command = 'help', ...rest] = args;

  if (command === 'doctor') {
    await runDoctor();
    return;
  }

  if (command === 'sprite') {
    await runSpritePipeline(rest);
    return;
  }

  if (command === 'sprite:create') {
    await runSpritePipeline(rest);
    return;
  }

  if (command === 'sprite:base') {
    const planResult = createSpritePlan({
      character: {
        name: rest[0]
      }
    });
    const result = await generateBaseSprite(planResult);
    console.log(`[saved] Plan manifest: ${planResult.manifestPath}`);
    console.log(`[saved] Base sprite: ${result.baseSpriteImagePath}`);
    console.log(`[saved] Base sprite manifest: ${result.baseSpriteManifestPath}`);
    return;
  }

  if (command === 'sprite:frames') {
    const planResult = createSpritePlan({
      character: {
        name: rest[0]
      }
    });
    const result = await generateAnimationFrames(planResult);
    console.log(`[saved] Plan manifest: ${planResult.manifestPath}`);
    console.log(`[saved] Frames manifest: ${result.framesManifestPath}`);
    console.log(`[saved] Generated frames: ${result.generatedFrames.length}`);
    return;
  }

  if (command === 'sprite:sheet') {
    const planResult = createSpritePlan({
      character: {
        name: rest[0]
      }
    });
    const result = assembleSpriteSheet(planResult);
    console.log(`[saved] Plan manifest: ${planResult.manifestPath}`);
    console.log(`[saved] Sprite sheet: ${result.spriteSheetPath}`);
    console.log(`[saved] Sprite sheet manifest: ${result.spriteSheetManifestPath}`);
    return;
  }

  if (command === 'sprite:run') {
    const result = await runFullSpritePipeline({
      character: {
        name: rest[0]
      }
    });
    console.log(`[saved] Plan manifest: ${result.manifestPath}`);
    console.log(`[saved] Base sprite: ${result.baseSprite.baseSpriteImagePath}`);
    console.log(`[saved] Frames manifest: ${result.frames.framesManifestPath}`);
    console.log(`[saved] Sprite sheet: ${result.spriteSheet.spriteSheetPath}`);
    return;
  }

  if (command === 'web') {
    startServer();
    return;
  }

  printHelp();
}

function printHelp() {
  console.log('Commands:');
  console.log('  doctor               Check local environment');
  console.log('  sprite <character>   Create a sprite generation plan');
  console.log('  sprite:create <character>  Create a sprite generation plan');
  console.log('  sprite:base <character>    Generate a base sprite reference');
  console.log('  sprite:frames <character>  Generate all frames for the selected animation');
  console.log('  sprite:sheet <character>   Build the sprite sheet from generated frames');
  console.log('  sprite:run <character>     Run the full pipeline end-to-end');
  console.log('  web                  Start the browser UI');
}

module.exports = {
  runCli
};
