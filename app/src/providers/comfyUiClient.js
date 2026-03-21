'use strict';

async function checkHealth(baseUrl) {
  const checks = [
    `${baseUrl}/system_stats`,
    `${baseUrl}/queue`,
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

module.exports = {
  checkHealth
};
