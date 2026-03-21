'use strict';

const fs = require('fs');
const path = require('path');

function saveFramePng(base64, outputPath) {
  fs.writeFileSync(outputPath, Buffer.from(base64, 'base64'));
}

function buildFramePayload(plan, frame) {
  return {
    prompt: [
      plan.prompt.positive,
      `direction ${frame.direction}`,
      `frame label ${frame.frameLabel}`,
      `frame index ${frame.frameIndex}`
    ].join(', '),
    negative_prompt: plan.prompt.negative,
    width: plan.character.frameSize,
    height: plan.character.frameSize,
    steps: 24,
    cfg_scale: 7,
    sampler_name: 'Euler',
    batch_size: 1,
    n_iter: 1
  };
}

function getFrameOutputDir(runOutputDir) {
  return path.join(runOutputDir, 'frames');
}

function getFrameImagePath(runOutputDir, fileName) {
  return path.join(getFrameOutputDir(runOutputDir), fileName);
}

function getFrameManifestPath(runOutputDir, frame) {
  return path.join(getFrameOutputDir(runOutputDir), `${frame.fileName}.json`);
}

module.exports = {
  buildFramePayload,
  getFrameImagePath,
  getFrameManifestPath,
  getFrameOutputDir,
  saveFramePng
};
