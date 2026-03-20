'use strict';

const path = require('path');
const fse = require('fs-extra');
const Jimp = require('jimp');

const {
  buildCharacterProfile,
  buildConceptPrompt,
  buildFramePrompt,
  buildNegativePrompt,
  listConceptVariants,
  resolveAnimationPreset,
  resolveMotionStyle,
} = require('./prompt-builder');
const { checkStableDiffusionHealth, generateImage, getApiUrls, API_HINT } = require('./imageGenerator');

const DIRECTIONS_4 = ['south', 'west', 'east', 'north'];
const DIRECTIONS_8 = ['south', 'south-west', 'west', 'north-west', 'north', 'north-east', 'east', 'south-east'];

async function generateSprite(characterType, opts = {}) {
  const onStatus = opts.onStatus || (() => {});
  const outputBase = path.resolve(
    opts.outputDir || process.env.OUTPUT_DIR || './output',
    String(characterType || 'wizard').toLowerCase().trim()
  );

  const health = await checkStableDiffusionHealth();
  if (!health.ok) {
    throw new Error(
      `Stable Diffusion API is not reachable at ${health.baseUrl}. ` +
      `Checked: ${getApiUrls().join(', ')}. ` +
      `Details: ${health.error} ` +
      `Hint: ${API_HINT}`
    );
  }

  const nDirections = sanitizeDirections(opts.nDirections || 4);
  const animationName = String(opts.animationName || 'walk').toLowerCase();
  const animationPreset = resolveAnimationPreset(animationName);
  const frameCount = sanitizeFrameCount(opts.frameCount || animationPreset.defaultFrames);
  const motionStyle = resolveMotionStyle(opts.motionStyle || 'dynamic');
  const variant = sanitizeVariant(opts.variant || 1);
  const profile = buildCharacterProfile(characterType, {
    ...opts.characterOverrides,
    nDirections,
    frameCount,
    motionStyle: motionStyle.label,
  });
  const seed = deterministicSeed(profile.key, motionStyle.label, `${profile.name}|${variant}`);
  const frameSize = sanitizePixelSize(opts.frameSize || profile.size || process.env.SPRITE_FRAME_SIZE || '64');
  const canvasSize = sanitizeCanvasSize(opts.canvasSize || resolveCanvasSize(frameSize, process.env.SD_CANVAS_SIZE));
  const steps = parseInt(process.env.SD_STEPS || '24', 10);
  const cfgScale = parseFloat(process.env.SD_CFG_SCALE || '7.5');
  const samplerName = process.env.SD_SAMPLER || 'Euler';

  await fse.ensureDir(outputBase);

  if (opts.previewOnly) {
    return generateConceptPreview(profile, {
      outputBase,
      canvasSize,
      frameSize,
      steps,
      cfgScale,
      samplerName,
      onStatus,
      provider: opts.provider,
      baseModel: opts.baseModel,
    });
  }

  await fse.ensureDir(path.join(outputBase, 'frames'));
  await fse.ensureDir(path.join(outputBase, 'raw'));

  onStatus(`[generator] Generating local sprite set for ${profile.name} using concept ${variant}...`);

  const directions = nDirections === 8 ? DIRECTIONS_8 : DIRECTIONS_4;
  const animPaths = {};
  const stillPaths = {};
  const baseNegativePrompt = buildNegativePrompt();

  for (const direction of directions) {
    animPaths[direction] = [];

    for (let frameIndex = 0; frameIndex < frameCount; frameIndex++) {
      const prompt = buildFramePrompt(profile, {
        direction,
        frameIndex,
        frameCount,
        motionStyle: motionStyle.label,
        animationName,
        variant,
        hasReferenceImage: Boolean(opts.referenceImagePath),
        canvasSize,
        transparentBackground: true,
      });

      const fileName = `${direction}_frame${String(frameIndex).padStart(2, '0')}.png`;
      const outPath = path.join(outputBase, 'frames', fileName);

      onStatus(`[generator] Rendering ${direction} frame ${frameIndex + 1}/${frameCount}...`);
      await generateImage({
        prompt,
        negativePrompt: baseNegativePrompt,
        width: canvasSize,
        height: canvasSize,
        steps,
        seed,
        cfgScale,
        samplerName,
        outPath,
        finalSize: frameSize,
        provider: opts.provider,
        baseModel: opts.baseModel,
      });

      animPaths[direction].push(outPath);

      if (frameIndex === 0) {
        const stillPath = path.join(outputBase, 'raw', `${direction}_still.png`);
        await fse.copy(outPath, stillPath, { overwrite: true });
        stillPaths[direction] = stillPath;
      }
    }
  }

  const manifest = {
    mode: 'animation',
    characterType: profile.key,
    characterId: `sd-${Date.now()}`,
    characterName: profile.name,
    outputDir: outputBase,
    stillPaths,
    animPaths,
    zipPath: null,
    nDirections,
    animationName,
    animationTemplateId: `sd-${animationName}`,
    generatedAt: new Date().toISOString(),
    seed,
    motionStyle: motionStyle.label,
    selectedVariant: variant,
    frameSize,
    canvasSize,
  };

  await fse.writeJson(path.join(outputBase, 'generation-manifest.json'), manifest, { spaces: 2 });
  onStatus('[generator] Local sprite generation complete.');

  return manifest;
}

async function generateConceptPreview(profile, opts = {}) {
  const { outputBase, canvasSize, frameSize, steps, cfgScale, samplerName, onStatus } = opts;
  const previewDir = path.join(outputBase, 'preview');
  const variants = listConceptVariants();
  const negativePrompt = buildNegativePrompt();

  await fse.ensureDir(previewDir);

  const generated = [];
  for (const variant of variants) {
    const outPath = path.join(previewDir, `variant-${variant.id}.png`);
    onStatus(`[generator] Rendering concept ${variant.id}/4 (${variant.label})...`);

    await generateImage({
      prompt: buildConceptPrompt(profile, {
        variant: variant.id,
        canvasSize,
        hasReferenceImage: Boolean(opts.referenceImagePath),
      }),
      // For now the uploaded reference influences prompt wording; image-conditioned generation can be added next.
      negativePrompt,
      width: canvasSize,
      height: canvasSize,
      steps: Math.min(12, Math.max(8, steps)),
      seed: deterministicSeed(profile.key, 'preview', `${profile.name}|${variant.id}`),
      cfgScale,
      samplerName,
      outPath,
      finalSize: frameSize,
      provider: opts.provider,
      baseModel: opts.baseModel,
      removeBackground: false,
    });

    generated.push({ ...variant, path: outPath });
  }

  const conceptSheetPath = path.join(outputBase, 'concept-sheet.png');
  await buildConceptSheet(generated, conceptSheetPath, frameSize);

  const manifest = {
    mode: 'preview',
    characterType: profile.key,
    characterId: `sd-preview-${Date.now()}`,
    characterName: profile.name,
    outputDir: outputBase,
    conceptSheetPath,
    previewVariants: generated,
    generatedAt: new Date().toISOString(),
    frameSize,
    canvasSize,
  };

  await fse.writeJson(path.join(outputBase, 'preview-manifest.json'), manifest, { spaces: 2 });
  onStatus('[generator] Concept preview complete.');
  return manifest;
}

async function buildConceptSheet(variants, outPath, frameSize) {
  const gutter = 8;
  const sheet = new Jimp((frameSize * variants.length) + (gutter * (variants.length - 1)), frameSize, 0x00000000);

  for (let i = 0; i < variants.length; i++) {
    const image = await Jimp.read(variants[i].path);
    sheet.composite(image, i * (frameSize + gutter), 0);
  }

  await sheet.writeAsync(outPath);
}

function sanitizeDirections(value) {
  return value === 8 ? 8 : 4;
}

function sanitizeFrameCount(value) {
  const n = Number(value || 4);
  if (!Number.isFinite(n)) return 4;
  return Math.max(4, Math.min(12, Math.round(n)));
}

function sanitizeVariant(value) {
  const n = Number(value || 1);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(4, Math.round(n)));
}

function sanitizePixelSize(value) {
  const n = Number(value || 64);
  if (!Number.isFinite(n)) return 64;
  if (n <= 32) return 32;
  if (n <= 64) return 64;
  return 128;
}

function sanitizeCanvasSize(value) {
  const n = Number(value || 256);
  if (!Number.isFinite(n)) return 256;
  return Math.max(128, Math.min(1024, Math.round(n)));
}

function resolveCanvasSize(frameSize, fallback) {
  const configured = Number(fallback || 0);
  if (Number.isFinite(configured) && configured >= frameSize) {
    return configured;
  }

  return Math.max(256, frameSize * 4);
}

function deterministicSeed(characterKey, motionStyle, name) {
  const text = `${characterKey}|${motionStyle}|${name}`;
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return (hash >>> 1) || 1;
}

module.exports = { generateSprite };
