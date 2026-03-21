'use strict';

const path = require('path');
const { ensureDir } = require('../core/ensureDir');
const { writeJsonFile } = require('../core/writeJsonFile');
const { generateSingleFrame } = require('./generateSingleFrame');

async function generateAnimationFrames(planResult) {
  const framesDir = path.join(planResult.runOutputDir, 'frames');
  const manifestPath = path.join(planResult.runOutputDir, 'frames-manifest.json');
  const generated = [];

  ensureDir(framesDir);

  try {
    for (const frame of planResult.plan.framePlan.frames) {
      const result = await generateSingleFrame(planResult, frame.direction, frame.frameIndex);
      generated.push({
        direction: frame.direction,
        frameIndex: frame.frameIndex,
        frameLabel: frame.frameLabel,
        frameImagePath: result.frameImagePath,
        frameManifestPath: result.frameManifestPath
      });
    }
  } catch (error) {
    writeBatchManifest(manifestPath, planResult, generated, error);
    error.framesManifestPath = manifestPath;
    throw error;
  }

  writeBatchManifest(manifestPath, planResult, generated, null);

  return {
    framesManifestPath: manifestPath,
    generatedFrames: generated
  };
}

function writeBatchManifest(manifestPath, planResult, generatedFrames, error) {
  writeJsonFile(manifestPath, {
    type: 'frames-manifest',
    createdAt: new Date().toISOString(),
    status: error ? 'failed' : 'success',
    character: planResult.plan.character,
    outputs: {
      totalExpectedFrames: planResult.plan.framePlan.totalFrames,
      generatedCount: generatedFrames.length,
      generatedFrames
    },
    error: error ? {
      code: error.code || 'FRAME_BATCH_FAILED',
      message: error.message,
      frameManifestPath: error.frameManifestPath || null
    } : null
  });
}

module.exports = {
  generateAnimationFrames
};
