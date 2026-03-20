'use strict';

const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');
const Jimp = require('jimp');

const DEFAULT_API_URLS = ['http://127.0.0.1:7860', 'http://127.0.0.1:7861', 'http://127.0.0.1:7862'];
const DEFAULT_WIDTH = 256;
const DEFAULT_HEIGHT = 256;
const DEFAULT_STEPS = 24;
const DEFAULT_CFG_SCALE = 7.5;
const DEFAULT_SAMPLER = 'Euler';
const DEFAULT_FINAL_SIZE = 64;
const DEFAULT_BG_KEY = { r: 255, g: 0, b: 255 };
const DEFAULT_IMAGE_PROVIDER = 'google';
const DEFAULT_GOOGLE_IMAGE_MODEL = 'gemini-2.5-flash-image';
const API_HINT = 'Start AUTOMATIC1111 / Forge with API enabled (commonly `--api`) or set SD_API_URLS to a reachable `/sdapi/v1` endpoint.';

function getApiUrls() {
  const raw = process.env.SD_API_URLS || process.env.SD_API_URL || '';
  const configuredUrls = String(raw)
    .split(',')
    .map((url) => url.trim().replace(/\/$/, ''))
    .filter(Boolean);

  return [...new Set([...configuredUrls, ...DEFAULT_API_URLS])];
}

function resolveImageProvider(provider) {
  const value = String(provider || process.env.IMAGE_PROVIDER || DEFAULT_IMAGE_PROVIDER).trim().toLowerCase();
  return value === 'sdnext' ? 'sdnext' : 'google';
}

function isGoogleConfigured() {
  return Boolean(String(process.env.GEMINI_API_KEY || '').trim());
}

async function checkStableDiffusionHealth() {
  const urls = getApiUrls();

  for (const baseUrl of urls) {
    try {
      const response = await axios.get(`${baseUrl}/sdapi/v1/options`, { timeout: 10_000 });
      if (response.status >= 200 && response.status < 300) {
        return { ok: true, baseUrl };
      }
    } catch (err) {
      if (err.response) {
        continue;
      }
    }
  }

  return {
    ok: false,
    baseUrl: urls[0],
    error: `Stable Diffusion API unavailable on configured endpoints: ${urls.join(', ')}. ${API_HINT}`,
  };
}

async function checkGoogleImageHealth() {
  if (!isGoogleConfigured()) {
    return {
      ok: false,
      provider: 'google',
      model: process.env.GOOGLE_IMAGE_MODEL || DEFAULT_GOOGLE_IMAGE_MODEL,
      error: 'GEMINI_API_KEY is not configured.',
    };
  }

  return {
    ok: true,
    provider: 'google',
    model: process.env.GOOGLE_IMAGE_MODEL || DEFAULT_GOOGLE_IMAGE_MODEL,
  };
}

async function getProviderStatus() {
  const [google, sdnext] = await Promise.all([
    checkGoogleImageHealth(),
    checkStableDiffusionHealth(),
  ]);

  const selected = resolveImageProvider();
  const current = selected === 'google' ? google : sdnext;

  return {
    ok: Boolean(current?.ok),
    selected,
    google,
    sdnext,
  };
}

async function listStableDiffusionModels() {
  const health = await checkStableDiffusionHealth();
  if (!health.ok) {
    return [];
  }

  try {
    const response = await axios.get(`${health.baseUrl}/sdapi/v1/sd-models`, { timeout: 30_000 });
    const models = Array.isArray(response.data) ? response.data : [];

    return models.map((model) => ({
      title: model?.title || model?.model_name || model?.filename || 'Unknown model',
      value: model?.title || model?.model_name || model?.filename || 'Unknown model',
      name: model?.model_name || model?.title || model?.filename || 'Unknown model',
    }));
  } catch (_error) {
    return [];
  }
}

async function generateImage(options) {
  const provider = resolveImageProvider(options.provider);
  if (provider === 'sdnext') {
    return generateImageWithSdNext(options);
  }

  return generateImageWithGoogle(options);
}

async function generateImageWithGoogle(options) {
  const {
    prompt,
    width = DEFAULT_WIDTH,
    height = DEFAULT_HEIGHT,
    outPath,
    finalSize = DEFAULT_FINAL_SIZE,
    backgroundKeyColor = DEFAULT_BG_KEY,
    removeBackground = true,
  } = options;

  if (!prompt) {
    throw new Error('generateImage requires a prompt');
  }

  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is required for the Google image provider.');
  }

  const model = String(process.env.GOOGLE_IMAGE_MODEL || DEFAULT_GOOGLE_IMAGE_MODEL).trim();
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: [
                prompt,
                `target canvas ${width}x${height}`,
                'single final image',
              ].join(', '),
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Google image generation failed: ${response.status} ${errorText.slice(0, 300)}`);
  }

  const data = await response.json();
  const imageBase64 = extractGoogleImage(data);
  if (!imageBase64) {
    throw new Error('Google image response did not include image data.');
  }

  const image = await Jimp.read(Buffer.from(imageBase64, 'base64'));

  if (finalSize && finalSize !== image.bitmap.width) {
    image.resize(finalSize, finalSize, Jimp.RESIZE_NEAREST_NEIGHBOR);
  }

  if (removeBackground) {
    await removeBackgroundKey(image, backgroundKeyColor, 55);
  }

  if (outPath) {
    await fs.ensureDir(path.dirname(outPath));
    await image.writeAsync(outPath);
    return outPath;
  }

  return image;
}

function extractGoogleImage(data) {
  const candidates = Array.isArray(data?.candidates) ? data.candidates : [];
  for (const candidate of candidates) {
    const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
    for (const part of parts) {
      const inlineData = part?.inlineData || part?.inline_data;
      if (inlineData?.data) {
        return inlineData.data;
      }
    }
  }

  return null;
}

async function generateImageWithSdNext(options) {
  const {
    prompt,
    negativePrompt = '',
    width = DEFAULT_WIDTH,
    height = DEFAULT_HEIGHT,
    steps = DEFAULT_STEPS,
    seed = -1,
    cfgScale = DEFAULT_CFG_SCALE,
    samplerName = DEFAULT_SAMPLER,
    outPath,
    finalSize = DEFAULT_FINAL_SIZE,
    backgroundKeyColor = DEFAULT_BG_KEY,
    removeBackground = true,
  } = options;

  if (!prompt) {
    throw new Error('generateImage requires a prompt');
  }

  let lastError;
  for (const baseUrl of getApiUrls()) {
    try {
      await ensureCheckpointSelected(baseUrl, options.baseModel);

      const response = await postTxt2Img(baseUrl, {
        prompt,
        negativePrompt,
        width,
        height,
        steps,
        seed,
        cfgScale,
        samplerName,
      });

      const imageBase64 = response.data?.images?.[0];
      if (!imageBase64) {
        throw new Error('Stable Diffusion response did not include an image');
      }

      const rawBuffer = Buffer.from(imageBase64, 'base64');
      const image = await Jimp.read(rawBuffer);

      if (finalSize && finalSize !== image.bitmap.width) {
        image.resize(finalSize, finalSize, Jimp.RESIZE_NEAREST_NEIGHBOR);
      }

      if (removeBackground) {
        await removeBackgroundKey(image, backgroundKeyColor, 55);
      }

      if (outPath) {
        await fs.ensureDir(path.dirname(outPath));
        await image.writeAsync(outPath);
        return outPath;
      }

      return image;
    } catch (err) {
      lastError = err;
      if (!err.code || err.code !== 'ECONNREFUSED') {
        throw err;
      }
    }
  }

  throw new Error(`Stable Diffusion API is not reachable on any configured port. Last error: ${lastError?.message || 'unknown'}`);
}

async function ensureCheckpointSelected(baseUrl, requestedModel) {
  const [optionsResponse, modelsResponse] = await Promise.all([
    axios.get(`${baseUrl}/sdapi/v1/options`, { timeout: 30000 }),
    axios.get(`${baseUrl}/sdapi/v1/sd-models`, { timeout: 30000 }),
  ]);

  const availableModels = Array.isArray(modelsResponse.data) ? modelsResponse.data : [];
  if (availableModels.length === 0) {
    throw new Error('Stable Diffusion backend has no models available. Add a checkpoint to the backend before generating.');
  }

  const currentCheckpoint = String(optionsResponse.data?.sd_model_checkpoint || '').trim();
  const desiredModel = resolveDesiredModel(availableModels, requestedModel);
  const selectedModel = availableModels.find((model) =>
    model?.title === currentCheckpoint ||
    model?.model_name === currentCheckpoint ||
    model?.filename === currentCheckpoint
  );

  if (selectedModel && (!desiredModel || selectedModel.title === desiredModel.title)) {
    return;
  }

  await axios.post(
    `${baseUrl}/sdapi/v1/options`,
    { sd_model_checkpoint: desiredModel?.title || availableModels[0].title || availableModels[0].model_name || availableModels[0].filename },
    { timeout: 30000 }
  );
}

function resolveDesiredModel(models, requestedModel) {
  const target = String(requestedModel || '').trim().toLowerCase();
  if (!target) return null;

  return models.find((model) => {
    const candidates = [
      model?.title,
      model?.model_name,
      model?.filename,
    ].filter(Boolean).map((value) => String(value).toLowerCase());

    return candidates.some((candidate) => candidate === target || candidate.includes(target));
  }) || null;
}

async function postTxt2Img(baseUrl, params) {
  const primaryPayload = buildTxt2ImgPayload(params, params.samplerName);

  try {
    return await axios.post(`${baseUrl}/sdapi/v1/txt2img`, primaryPayload, {
      timeout: 300000,
    });
  } catch (err) {
    const detail = String(err.response?.data?.detail || err.response?.data?.errors || err.message || '');
    const shouldRetryWithEuler =
      err.response?.status === 404 &&
      /sampler not found/i.test(detail) &&
      params.samplerName &&
      params.samplerName !== 'Euler';

    if (!shouldRetryWithEuler) {
      throw err;
    }

    const fallbackPayload = buildTxt2ImgPayload(params, 'Euler');
    return axios.post(`${baseUrl}/sdapi/v1/txt2img`, fallbackPayload, {
      timeout: 300000,
    });
  }
}

function buildTxt2ImgPayload(params, sampler) {
  return {
    prompt: params.prompt,
    negative_prompt: params.negativePrompt,
    width: params.width,
    height: params.height,
    steps: params.steps,
    seed: params.seed,
    cfg_scale: params.cfgScale,
    sampler_name: sampler,
    batch_size: 1,
    n_iter: 1,
  };
}

async function removeBackgroundKey(image, keyColor, tolerance = 55) {
  const { r, g, b } = keyColor;
  const { width, height, data } = image.bitmap;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = image.getPixelIndex(x, y);
      const pr = data[idx + 0];
      const pg = data[idx + 1];
      const pb = data[idx + 2];
      const distance = colorDistance(pr, pg, pb, r, g, b);
      if (distance <= tolerance) {
        data[idx + 3] = 0;
      }
    }
  }
}

function colorDistance(r1, g1, b1, r2, g2, b2) {
  return Math.sqrt(
    (r1 - r2) * (r1 - r2) +
    (g1 - g2) * (g1 - g2) +
    (b1 - b2) * (b1 - b2)
  );
}

module.exports = {
  getApiUrls,
  API_HINT,
  resolveImageProvider,
  checkStableDiffusionHealth,
  checkGoogleImageHealth,
  getProviderStatus,
  listStableDiffusionModels,
  generateImage,
};
