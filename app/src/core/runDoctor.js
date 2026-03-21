'use strict';

const fs = require('fs');
const { getConfig } = require('./getConfig');
const { createProviderClient } = require('../providers/createProviderClient');

async function runDoctor() {
  const config = getConfig();
  const providerClient = createProviderClient(config);

  const checks = [
    checkNodeVersion(),
    checkProjectFolders(config),
    checkEnvFiles(config),
    checkOutputDirectory(config),
    await checkProviderConnection(config, providerClient)
  ];

  for (const check of checks) {
    console.log(check);
  }
}

function checkNodeVersion() {
  return `[ok] Node detected: ${process.version}`;
}

function checkProjectFolders(config) {
  const docsDir = `${config.repoRoot}\\docs`;
  return fs.existsSync(docsDir)
    ? `[ok] Docs folder found: ${docsDir}`
    : `[warn] Docs folder not found: ${docsDir}`;
}

function checkEnvFiles(config) {
  if (fs.existsSync(config.envFile)) {
    return `[ok] Environment file loaded: ${config.envFile}`;
  }

  if (fs.existsSync(config.envExampleFile)) {
    return `[warn] Missing .env file. Copy ${config.envExampleFile} to ${config.envFile}`;
  }

  return `[warn] Missing environment template: ${config.envExampleFile}`;
}

function checkOutputDirectory(config) {
  if (!fs.existsSync(config.outputDir)) {
    return `[warn] Output directory missing: ${config.outputDir}`;
  }

  return `[ok] Output directory ready: ${config.outputDir}`;
}

async function checkProviderConnection(config, providerClient) {
  const result = await providerClient.checkHealth();

  if (result.ok) {
    return `[ok] ${providerClient.name} reachable at ${result.url}`;
  }

  return `[warn] ${providerClient.name} not reachable at ${config.providerUrl}`;
}

module.exports = {
  runDoctor
};
