'use strict';

const fs = require('fs');
const path = require('path');
const { createStableSeed } = require('../core/createStableSeed');
const { buildFramePrompt } = require('../prompts/buildFramePrompt');

function saveFramePng(base64, outputPath) {
  fs.writeFileSync(outputPath, Buffer.from(base64, 'base64'));
}

function buildFramePayload(plan, frame) {
  const frameSeedOffset = createStableSeed([
    plan.character.animationType,
    frame.direction,
    frame.frameIndex,
    frame.frameLabel
  ].join('|'));
  const frameSeed = (plan.seeds.animation + frameSeedOffset) % 2147483647;

  return {
    prompt: buildFramePrompt(plan, frame),
    negative_prompt: plan.prompt.negative,
    width: plan.character.frameSize,
    height: plan.character.frameSize,
    steps: 24,
    cfg_scale: 7,
    sampler_name: 'Euler',
    batch_size: 1,
    n_iter: 1,
    seed: frameSeed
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
