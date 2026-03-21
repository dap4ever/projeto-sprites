'use strict';

const fs = require('fs');
const path = require('path');

function decodeBase64Image(base64) {
  return Buffer.from(base64, 'base64');
}

function saveBase64Png(base64, outputPath) {
  fs.writeFileSync(outputPath, decodeBase64Image(base64));
}

function buildPreviewPayload(plan) {
  return {
    prompt: plan.prompt.positive,
    negative_prompt: plan.prompt.negative,
    width: plan.character.frameSize,
    height: plan.character.frameSize,
    steps: 24,
    cfg_scale: 7,
    sampler_name: 'Euler',
    batch_size: 1,
    n_iter: 1,
    seed: plan.seeds.preview
  };
}

function getPreviewImagePath(runOutputDir) {
  return path.join(runOutputDir, 'preview.png');
}

function getPreviewManifestPath(runOutputDir) {
  return path.join(runOutputDir, 'preview-manifest.json');
}

module.exports = {
  buildPreviewPayload,
  getPreviewManifestPath,
  getPreviewImagePath,
  saveBase64Png
};
