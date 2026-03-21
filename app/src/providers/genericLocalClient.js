'use strict';

async function checkHealth(baseUrl) {
  const checks = [
    `${baseUrl}/sdapi/v1/options`,
    `${baseUrl}/sdapi/v1/samplers`,
    `${baseUrl}/`
  ];

  for (const url of checks) {
    try {
      const response = await fetch(url, { method: 'GET' });
      if (response.ok) {
        return {
          ok: true,
          url
        };
      }
    } catch {
      // Try the next endpoint.
    }
  }

  return {
    ok: false,
    url: baseUrl
  };
}

async function generateImage(baseUrl, payload) {
  let response;

  try {
    response = await fetch(`${baseUrl}/sdapi/v1/txt2img`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
  } catch {
    const error = new Error(`Local image backend is offline or unreachable at ${baseUrl}`);
    error.code = 'BACKEND_UNREACHABLE';
    throw error;
  }

  if (!response.ok) {
    const message = await response.text();
    const error = new Error(`Generation failed: ${message || response.statusText}`);
    error.code = 'GENERATION_FAILED';
    throw error;
  }

  return response.json();
}

module.exports = {
  checkHealth,
  generateImage
};
