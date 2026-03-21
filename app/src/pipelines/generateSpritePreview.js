'use strict';

const { writeJsonFile } = require('../core/writeJsonFile');
const { createProviderClient } = require('../providers/createProviderClient');
const {
  buildPreviewPayload,
  getPreviewImagePath,
  getPreviewManifestPath,
  saveBase64Png
} = require('../providers/generatePreviewImage');

async function generateSpritePreview(planResult) {
  const providerClient = createProviderClient(planResult.config);
  const payload = buildPreviewPayload(planResult.plan);
  const previewImagePath = getPreviewImagePath(planResult.runOutputDir);
  const previewManifestPath = getPreviewManifestPath(planResult.runOutputDir);
  let response;

  try {
    response = await providerClient.generateImage(payload);
  } catch (error) {
    writeFailureManifest({
      planResult,
      payload,
      previewManifestPath,
      error
    });

    if (error.code === 'BACKEND_UNREACHABLE') {
      const friendlyError = new Error(
        `Stable Diffusion local backend is not running at ${planResult.config.providerUrl}. Start it before generating a preview.`
      );
      friendlyError.code = error.code;
      friendlyError.previewManifestPath = previewManifestPath;
      throw friendlyError;
    }

    error.previewManifestPath = previewManifestPath;
    throw error;
  }

  if (!response.images || !response.images.length) {
    const error = new Error('Backend did not return an image');
    writeFailureManifest({
      planResult,
      payload,
      previewManifestPath,
      error
    });
    error.previewManifestPath = previewManifestPath;
    throw error;
  }

  saveBase64Png(response.images[0], previewImagePath);
  writeJsonFile(previewManifestPath, {
    type: 'preview-manifest',
    createdAt: new Date().toISOString(),
    status: 'success',
    provider: {
      id: planResult.config.provider,
      url: planResult.config.providerUrl
    },
    character: {
      name: planResult.plan.character.name,
      race: planResult.plan.character.race,
      className: planResult.plan.character.className,
      animationType: planResult.plan.character.animationType
    },
    payload,
    outputs: {
      previewImagePath,
      planManifestPath: planResult.manifestPath
    }
  });

  return {
    payload,
    previewImagePath,
    previewManifestPath
  };
}

function writeFailureManifest({ planResult, payload, previewManifestPath, error }) {
  writeJsonFile(previewManifestPath, {
    type: 'preview-manifest',
    createdAt: new Date().toISOString(),
    status: 'failed',
    provider: {
      id: planResult.config.provider,
      url: planResult.config.providerUrl
    },
    character: {
      name: planResult.plan.character.name,
      race: planResult.plan.character.race,
      className: planResult.plan.character.className,
      animationType: planResult.plan.character.animationType
    },
    payload,
    outputs: {
      previewImagePath: null,
      planManifestPath: planResult.manifestPath
    },
    error: {
      code: error.code || 'PREVIEW_FAILED',
      message: error.message
    }
  });
}

module.exports = {
  generateSpritePreview
};
