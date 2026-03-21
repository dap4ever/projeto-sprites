'use strict';

const OpenAI = require('openai');

function createOpenAiClient(apiKey) {
  if (!apiKey) {
    const error = new Error('OPENAI_API_KEY is missing in app/.env');
    error.code = 'OPENAI_API_KEY_MISSING';
    throw error;
  }

  return new OpenAI({ apiKey });
}

module.exports = {
  createOpenAiClient
};
