'use strict';

const path = require('path');
const { buildRunStamp } = require('../core/buildRunStamp');
const { ensureDir } = require('../core/ensureDir');
const { getConfig } = require('../core/getConfig');
const { sanitizeName } = require('../core/sanitizeName');
const { writeJsonFile } = require('../core/writeJsonFile');
const { buildSpritePlan } = require('./buildSpritePlan');
const { getPreset } = require('../presets/getPreset');

function createSpritePlan(input) {
  const config = getConfig();
  const character = normalizeCharacter(input.character);
  const presetId = input.presetId || config.defaultPreset;
  const preset = getPreset(presetId);
  const runStamp = buildRunStamp();
  const characterOutputDir = path.join(config.outputDir, sanitizeName(character.name));
  const runOutputDir = path.join(characterOutputDir, runStamp);
  const manifestPath = path.join(runOutputDir, 'sprite-plan.json');

  ensureDir(config.outputDir);
  ensureDir(characterOutputDir);
  ensureDir(runOutputDir);

  const plan = buildSpritePlan({
    character,
    preset,
    config,
    request: input.request || ''
  });

  writeJsonFile(manifestPath, plan);

  return {
    plan,
    preset,
    config,
    manifestPath,
    runOutputDir
  };
}

function normalizeCharacter(character) {
  if (typeof character === 'string') {
    return {
      name: character
    };
  }

  return {
    name: character?.name || 'unknown',
    race: character?.race || 'human',
    className: character?.className || 'mage',
    animationType: character?.animationType || 'walk',
    perspective: character?.perspective || 'top-down',
    frameSize: Number(character?.frameSize || 64),
    prompt: character?.prompt || ''
  };
}

module.exports = {
  createSpritePlan
};
