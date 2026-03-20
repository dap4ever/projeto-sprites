'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const fse = require('fs-extra');

const { generateSprite } = require('../agent/sprite-generator');
const { getProviderStatus, listStableDiffusionModels, resolveImageProvider } = require('../agent/imageGenerator');
const { enhancePixelPrompt, isOpenAIConfigured } = require('../agent/prompt-director');
const { isGeminiConfigured } = require('../agent/gemini-enhancer');
const { listAnimationPresets, listConceptVariants, listPresets } = require('../agent/prompt-builder');

const app = express();
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'output', 'web');
const SESSIONS_DIR = path.join(DATA_DIR, 'sessions');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const PORT = parseInt(process.env.WEB_UI_PORT || '3210', 10);

const upload = multer({ dest: UPLOADS_DIR });

app.use(express.json({ limit: '10mb' }));
app.use('/assets', express.static(path.join(__dirname, 'public')));
app.use('/output', express.static(path.join(ROOT, 'output')));

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/bootstrap', async (_req, res) => {
  const [providerStatus, models] = await Promise.all([
    getProviderStatus(),
    listStableDiffusionModels(),
  ]);
  res.json({
    ok: true,
    backend: providerStatus,
    models,
    imageProvider: providerStatus.selected,
    providers: [
      { value: 'google', label: 'Google Image' },
      { value: 'sdnext', label: 'SD.Next' },
    ],
    openai: {
      configured: isOpenAIConfigured(),
      model: process.env.OPENAI_TEXT_MODEL || 'gpt-5-nano',
    },
    gemini: {
      configured: isGeminiConfigured(),
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    },
    presets: listPresets(),
    variants: listConceptVariants(),
    animations: listAnimationPresets(),
  });
});

app.post('/api/concepts', upload.single('referenceImage'), async (req, res) => {
  try {
    await ensureDirs();

    const sessionId = createId();
    const sessionDir = path.join(SESSIONS_DIR, sessionId);
    await fse.ensureDir(sessionDir);

    const form = normalizeForm(req.body, req.file);
    const promptGuide = await enhancePixelPrompt({
      prompt: form.description,
      characterName: form.characterName,
      pixelSize: form.pixelSize,
      colorCount: form.colorCount,
      demographic: form.demographic,
      presentation: form.presentation,
    });
    const previewOutputDir = path.join(sessionDir, 'preview');

    const manifest = await generateSprite(form.characterName, {
      outputDir: previewOutputDir,
      previewOnly: true,
      variant: 1,
      referenceImagePath: form.referenceImagePath,
      characterOverrides: {
        description: promptGuide.prompt,
        demographic: form.demographic,
        presentation: form.presentation,
        size: form.pixelSize,
        colorCount: form.colorCount,
        promptBase: promptGuide.prompt,
        baseColors: promptGuide.paletteHint || undefined,
      },
      frameSize: form.pixelSize,
      canvasSize: form.canvasSize,
      provider: form.imageProvider,
      baseModel: form.baseModel,
    });

    const session = {
      id: sessionId,
      createdAt: new Date().toISOString(),
      form: {
        ...form,
        originalDescription: form.description,
        description: promptGuide.prompt,
      },
      promptGuide,
      previewManifest: manifest,
    };
    await writeSession(sessionId, session);

    res.json({
      ok: true,
      sessionId,
      conceptSheetUrl: toOutputUrl(manifest.conceptSheetPath),
      variants: manifest.previewVariants,
      promptGuide,
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.post('/api/generate', async (req, res) => {
  try {
    await ensureDirs();

    const { sessionId, variant, animations } = req.body || {};
    if (!sessionId) {
      return res.status(400).json({ ok: false, error: 'sessionId is required' });
    }

    const session = await readSession(sessionId);
    if (!session) {
      return res.status(404).json({ ok: false, error: 'Session not found' });
    }

    const selectedAnimations = Array.isArray(animations) && animations.length > 0
      ? animations
      : [{ name: 'walk', frames: 4 }];

    const outputs = [];
    for (const animation of selectedAnimations) {
      const animationName = String(animation.name || 'walk').toLowerCase();
      const frames = Number(animation.frames || 4);
      const outputDir = path.join(SESSIONS_DIR, sessionId, animationName);

      const manifest = await generateSprite(session.form.characterName, {
        outputDir,
        animationName,
        frameCount: frames,
        nDirections: 4,
        motionStyle: animationName === 'hurt' ? 'cinematic' : 'dynamic',
        variant: Number(variant || 1),
        referenceImagePath: session.form.referenceImagePath,
        characterOverrides: {
          description: session.form.description,
          demographic: session.form.demographic,
          presentation: session.form.presentation,
          size: session.form.pixelSize,
          colorCount: session.form.colorCount,
          promptBase: session.form.description,
          baseColors: session.promptGuide?.paletteHint || undefined,
        },
        frameSize: session.form.pixelSize,
        canvasSize: session.form.canvasSize,
        provider: session.form.imageProvider,
        baseModel: session.form.baseModel,
      });

      outputs.push({
        animationName,
        outputDir,
        manifestPath: toOutputUrl(path.join(manifest.outputDir, 'generation-manifest.json')),
        framesDir: toOutputUrl(path.join(manifest.outputDir, 'frames')),
      });
    }

    session.lastGeneration = {
      variant: Number(variant || 1),
      animations: selectedAnimations,
      outputs,
      generatedAt: new Date().toISOString(),
    };
    await writeSession(sessionId, session);

    res.json({ ok: true, outputs });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.listen(PORT, async () => {
  await ensureDirs();
  console.log(`Sprite UI available at http://127.0.0.1:${PORT}`);
});

function normalizeForm(body, file) {
  const rawDescription = String(body.description || body.characterName || body.character || 'wizard').trim();
  const description = rawDescription
    .replace(/\s+/g, ' ')
    .slice(0, 220);
  const pixelSize = sanitizePixelSize(body.pixelSize || body.size || '64');

  return {
    characterName: String(body.characterName || body.character || 'wizard').trim(),
    description,
    demographic: String(body.demographic || 'adult').trim(),
    presentation: String(body.presentation || 'neutral').trim(),
    imageProvider: resolveImageProvider(body.imageProvider),
    pixelSize,
    colorCount: sanitizeColorCount(body.colorCount || '8'),
    baseModel: String(body.baseModel || '').trim(),
    canvasSize: Math.max(256, pixelSize * 4),
    referenceImagePath: file ? file.path : null,
  };
}

function sanitizePixelSize(value) {
  const n = Number(value || 64);
  if (!Number.isFinite(n)) return 64;
  if (n <= 32) return 32;
  if (n <= 64) return 64;
  return 128;
}

function sanitizeColorCount(value) {
  const n = Number(value || 8);
  if (!Number.isFinite(n)) return 8;
  return Math.max(2, Math.min(32, Math.round(n)));
}

async function ensureDirs() {
  await Promise.all([
    fse.ensureDir(DATA_DIR),
    fse.ensureDir(SESSIONS_DIR),
    fse.ensureDir(UPLOADS_DIR),
  ]);
}

function createId() {
  return crypto.randomBytes(8).toString('hex');
}

async function writeSession(sessionId, data) {
  const filePath = path.join(SESSIONS_DIR, sessionId, 'session.json');
  await fse.writeJson(filePath, data, { spaces: 2 });
}

async function readSession(sessionId) {
  const filePath = path.join(SESSIONS_DIR, sessionId, 'session.json');
  if (!await fse.pathExists(filePath)) return null;
  return fse.readJson(filePath);
}

function toOutputUrl(filePath) {
  const relativePath = path.relative(path.join(ROOT, 'output'), filePath).replace(/\\/g, '/');
  return `/output/${relativePath}`;
}
