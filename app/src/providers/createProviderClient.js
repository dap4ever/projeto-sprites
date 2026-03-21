'use strict';

const { generateImage: generateGenericLocalImage } = require('./genericLocalClient');
const { checkHealth: checkGenericLocalHealth } = require('./genericLocalClient');
const { checkHealth: checkComfyUiHealth } = require('./comfyUiClient');

function createProviderClient(config) {
  if (config.provider === 'generic-local') {
    return {
      name: 'Local Image Backend',
      async checkHealth() {
        return checkGenericLocalHealth(config.providerUrl);
      },
      async generateImage(payload) {
        return generateGenericLocalImage(config.providerUrl, payload);
      }
    };
  }

  if (config.provider === 'comfyui') {
    return {
      name: 'ComfyUI',
      async checkHealth() {
        return checkComfyUiHealth(config.providerUrl);
      },
      async generateImage() {
        throw new Error('ComfyUI generation is not implemented yet');
      }
    };
  }

  throw new Error(`Unsupported provider: ${config.provider}`);
}

module.exports = {
  createProviderClient
};
