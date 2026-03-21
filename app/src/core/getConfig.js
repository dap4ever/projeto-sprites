'use strict';

const path = require('path');
const { loadEnvFile } = require('./loadEnvFile');

function getConfig() {
  const appRoot = path.resolve(__dirname, '..', '..');
  const repoRoot = path.resolve(appRoot, '..');
  const envFile = path.join(appRoot, '.env');
  const envExampleFile = path.join(appRoot, '.env.example');

  loadEnvFile(envFile);

  const provider = process.env.ASSET_FORGE_PROVIDER || 'generic-local';
  const providerUrl = normalizeUrl(process.env.ASSET_FORGE_PROVIDER_URL || 'http://127.0.0.1:7860');
  const outputDir = path.resolve(appRoot, process.env.ASSET_FORGE_OUTPUT_DIR || './output');
  const defaultPreset = process.env.PIXEL_FORGE_DEFAULT_PRESET || 'pixel-2d';
  const openAiApiKey = process.env.OPENAI_API_KEY || '';

  return {
    appRoot,
    repoRoot,
    envFile,
    envExampleFile,
    provider,
    providerUrl,
    outputDir,
    defaultPreset,
    openAiApiKey
  };
}

function normalizeUrl(url) {
  return String(url).trim().replace(/\/+$/, '');
}

module.exports = {
  getConfig
};
