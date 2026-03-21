'use strict';

const fs = require('fs');
const path = require('path');
const { getConfig } = require('../core/getConfig');
const { getPreset } = require('../presets/getPreset');

function loadPlanResult(manifestPath) {
  if (!manifestPath) {
    throw new Error('manifestPath is required to load an existing sprite plan');
  }

  const resolvedManifestPath = path.resolve(manifestPath);

  if (!fs.existsSync(resolvedManifestPath)) {
    throw new Error(`Sprite plan manifest not found: ${resolvedManifestPath}`);
  }

  const plan = JSON.parse(fs.readFileSync(resolvedManifestPath, 'utf8'));
  const config = getConfig();
  const preset = getPreset(plan.preset.id);

  return {
    plan,
    preset,
    config,
    manifestPath: resolvedManifestPath,
    runOutputDir: path.dirname(resolvedManifestPath)
  };
}

module.exports = {
  loadPlanResult
};
