'use strict';

const { ensureDir } = require('../core/ensureDir');
const { writeJsonFile } = require('../core/writeJsonFile');
const { createProviderClient } = require('../providers/createProviderClient');
const {
  buildFramePayload,
  getFrameImagePath,
  getFrameManifestPath,
  getFrameOutputDir,
  saveFramePng
} = require('../providers/generateFrameImage');
const { getPlannedFrame } = require('./getPlannedFrame');

async function generateSingleFrame(planResult, direction, frameIndex) {
  const providerClient = createProviderClient(planResult.config);
  const frame = getPlannedFrame(planResult.plan.framePlan, direction, frameIndex);
  const payload = buildFramePayload(planResult.plan, frame);
  const frameOutputDir = getFrameOutputDir(planResult.runOutputDir);
  const frameImagePath = getFrameImagePath(planResult.runOutputDir, frame.fileName);
  const frameManifestPath = getFrameManifestPath(planResult.runOutputDir, frame);

  ensureDir(frameOutputDir);

  let response;

  try {
    response = await providerClient.generateImage(payload);
  } catch (error) {
    writeFrameManifest(frameManifestPath, planResult, frame, payload, null, error);

    if (error.code === 'BACKEND_UNREACHABLE') {
      const friendlyError = new Error(
        `Stable Diffusion local backend is not running at ${planResult.config.providerUrl}. Start it before generating a frame.`
      );
      friendlyError.code = error.code;
      friendlyError.frameManifestPath = frameManifestPath;
      throw friendlyError;
    }

    error.frameManifestPath = frameManifestPath;
    throw error;
  }

  if (!response.images || !response.images.length) {
    const error = new Error('Backend did not return an image for the selected frame');
    error.code = 'FRAME_IMAGE_MISSING';
    writeFrameManifest(frameManifestPath, planResult, frame, payload, null, error);
    error.frameManifestPath = frameManifestPath;
    throw error;
  }

  saveFramePng(response.images[0], frameImagePath);
  writeFrameManifest(frameManifestPath, planResult, frame, payload, frameImagePath, null);

  return {
    frame,
    payload,
    frameImagePath,
    frameManifestPath
  };
}

function writeFrameManifest(frameManifestPath, planResult, frame, payload, frameImagePath, error) {
  writeJsonFile(frameManifestPath, {
    type: 'frame-manifest',
    createdAt: new Date().toISOString(),
    status: error ? 'failed' : 'success',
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
    frame,
    payload,
    outputs: {
      frameImagePath,
      planManifestPath: planResult.manifestPath
    },
    error: error ? {
      code: error.code || 'FRAME_GENERATION_FAILED',
      message: error.message
    } : null
  });
}

module.exports = {
  generateSingleFrame
};
