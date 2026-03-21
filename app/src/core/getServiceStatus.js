'use strict';

const fs = require('fs');
const { getConfig } = require('./getConfig');
const { createProviderClient } = require('../providers/createProviderClient');

async function getServiceStatus() {
  const config = getConfig();
  const providerClient = createProviderClient(config);
  const providerHealth = await providerClient.checkHealth();

  return {
    env: {
      exists: fs.existsSync(config.envFile),
      path: config.envFile
    },
    localBackend: {
      name: providerClient.name,
      url: config.providerUrl,
      reachable: providerHealth.ok
    },
    openai: {
      configured: Boolean(config.openAiApiKey),
      mode: config.openAiApiKey ? 'configured' : 'missing_api_key'
    }
  };
}

module.exports = {
  getServiceStatus
};
