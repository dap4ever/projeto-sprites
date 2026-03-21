'use strict';

const { writeJsonFile } = require('../core/writeJsonFile');
const { createProviderClient } = require('../providers/createProviderClient');
const {
  buildBaseSpritePayload,
  getBaseSpriteImagePath,
  getBaseSpriteManifestPath,
  saveBaseSpritePng
} = require('../providers/generateBaseSpriteImage');

async function generateBaseSprite(planResult) {
  const providerClient = createProviderClient(planResult.config);
  const payload = buildBaseSpritePayload(planResult.plan);
  const baseSpriteImagePath = getBaseSpriteImagePath(planResult.runOutputDir);
  const baseSpriteManifestPath = getBaseSpriteManifestPath(planResult.runOutputDir);
  let response;

  try {
    response = await providerClient.generateImage(payload);
  } catch (error) {
    writeBaseSpriteManifest(baseSpriteManifestPath, planResult, payload, null, error);

    if (error.code === 'BACKEND_UNREACHABLE') {
      const friendlyError = new Error(
        `Stable Diffusion local backend is not running at ${planResult.config.providerUrl}. Start it before generating a base sprite.`
      );
      friendlyError.code = error.code;
      friendlyError.baseSpriteManifestPath = baseSpriteManifestPath;
      throw friendlyError;
    }

    error.baseSpriteManifestPath = baseSpriteManifestPath;
    throw error;
  }

  if (!response.images || !response.images.length) {
    const error = new Error('Backend did not return a base sprite image');
    error.code = 'BASE_SPRITE_IMAGE_MISSING';
    writeBaseSpriteManifest(baseSpriteManifestPath, planResult, payload, null, error);
    error.baseSpriteManifestPath = baseSpriteManifestPath;
    throw error;
  }

  saveBaseSpritePng(response.images[0], baseSpriteImagePath);
  writeBaseSpriteManifest(baseSpriteManifestPath, planResult, payload, baseSpriteImagePath, null);

  return {
    payload,
    baseSpriteImagePath,
    baseSpriteManifestPath
  };
}

function writeBaseSpriteManifest(manifestPath, planResult, payload, imagePath, error) {
  writeJsonFile(manifestPath, {
    type: 'base-sprite-manifest',
    createdAt: new Date().toISOString(),
    status: error ? 'failed' : 'success',
    provider: {
      id: planResult.config.provider,
      url: planResult.config.providerUrl
    },
    character: planResult.plan.character,
    payload,
    outputs: {
      baseSpriteImagePath: imagePath,
      planManifestPath: planResult.manifestPath
    },
    error: error ? {
      code: error.code || 'BASE_SPRITE_FAILED',
      message: error.message
    } : null
  });
}

module.exports = {
  generateBaseSprite
};
