'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const { getConfig } = require('../core/getConfig');
const { getServiceStatus } = require('../core/getServiceStatus');
const { improveSpritePrompt } = require('../openai/improveSpritePrompt');
const { assembleSpriteSheet } = require('../pipelines/assembleSpriteSheet');
const { createSpritePlan } = require('../pipelines/createSpritePlan');
const { generateAnimationFrames } = require('../pipelines/generateAnimationFrames');
const { generateBaseSprite } = require('../pipelines/generateBaseSprite');
const { generateSingleFrame } = require('../pipelines/generateSingleFrame');
const { generateSpritePreview } = require('../pipelines/generateSpritePreview');
const { loadPlanResult } = require('../pipelines/loadPlanResult');
const { runFullSpritePipeline } = require('../pipelines/runFullSpritePipeline');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.resolve(__dirname, 'public');

function startServer() {
  const server = http.createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && req.url === '/api/health') {
        return sendJson(res, 200, { ok: true });
      }

      if (req.method === 'GET' && req.url === '/api/service-status') {
        const status = await getServiceStatus();
        return sendJson(res, 200, {
          ok: true,
          status
        });
      }

      if (req.method === 'POST' && req.url === '/api/sprite-plans') {
        const body = await readJsonBody(req);
        const result = buildPlanResult(body);

        return sendJson(res, 201, {
          ok: true,
          manifestPath: result.manifestPath,
          outputDir: result.runOutputDir,
          plan: result.plan
        });
      }

      if (req.method === 'POST' && req.url === '/api/sprite-previews') {
        const body = await readJsonBody(req);
        const result = buildPlanResult(body);
        const preview = await generateSpritePreview(result);

        return sendJson(res, 201, {
          ok: true,
          manifestPath: result.manifestPath,
          outputDir: result.runOutputDir,
          previewImagePath: preview.previewImagePath,
          previewManifestPath: preview.previewManifestPath,
          payload: preview.payload,
          plan: result.plan
        });
      }

      if (req.method === 'POST' && req.url === '/api/frame-previews') {
        const body = await readJsonBody(req);
        const result = buildPlanResult(body);
        const frameResult = await generateSingleFrame(result, body.direction, body.frameIndex);

        return sendJson(res, 201, {
          ok: true,
          manifestPath: result.manifestPath,
          outputDir: result.runOutputDir,
          frameImagePath: frameResult.frameImagePath,
          frameManifestPath: frameResult.frameManifestPath,
          frame: frameResult.frame,
          payload: frameResult.payload,
          plan: result.plan
        });
      }

      if (req.method === 'POST' && req.url === '/api/base-sprites') {
        const body = await readJsonBody(req);
        const result = buildPlanResult(body);
        const baseSprite = await generateBaseSprite(result);

        return sendJson(res, 201, {
          ok: true,
          manifestPath: result.manifestPath,
          outputDir: result.runOutputDir,
          baseSpriteImagePath: baseSprite.baseSpriteImagePath,
          baseSpriteManifestPath: baseSprite.baseSpriteManifestPath,
          payload: baseSprite.payload,
          plan: result.plan
        });
      }

      if (req.method === 'POST' && req.url === '/api/animation-batches') {
        const body = await readJsonBody(req);
        const result = buildPlanResult(body);
        const frames = await generateAnimationFrames(result);

        return sendJson(res, 201, {
          ok: true,
          manifestPath: result.manifestPath,
          outputDir: result.runOutputDir,
          framesManifestPath: frames.framesManifestPath,
          generatedFrames: frames.generatedFrames,
          plan: result.plan
        });
      }

      if (req.method === 'POST' && req.url === '/api/sprite-sheets') {
        const body = await readJsonBody(req);
        const result = buildPlanResult(body);
        const spriteSheet = assembleSpriteSheet(result);

        return sendJson(res, 201, {
          ok: true,
          manifestPath: result.manifestPath,
          outputDir: result.runOutputDir,
          spriteSheetPath: spriteSheet.spriteSheetPath,
          spriteSheetManifestPath: spriteSheet.spriteSheetManifestPath,
          plan: result.plan
        });
      }

      if (req.method === 'POST' && req.url === '/api/full-pipelines') {
        const body = await readJsonBody(req);
        const result = await runFullSpritePipeline({
          request: body.request,
          presetId: body.presetId,
          character: {
            name: body.name,
            race: body.race,
            className: body.className,
            animationType: body.animationType,
            perspective: body.perspective,
            frameSize: body.frameSize,
            prompt: body.request
          }
        });

        return sendJson(res, 201, {
          ok: true,
          manifestPath: result.manifestPath,
          outputDir: result.runOutputDir,
          baseSpriteImagePath: result.baseSprite.baseSpriteImagePath,
          baseSpriteManifestPath: result.baseSprite.baseSpriteManifestPath,
          framesManifestPath: result.frames.framesManifestPath,
          generatedFrames: result.frames.generatedFrames,
          spriteSheetPath: result.spriteSheet.spriteSheetPath,
          spriteSheetManifestPath: result.spriteSheet.spriteSheetManifestPath,
          plan: result.plan
        });
      }

      if (req.method === 'POST' && req.url === '/api/improve-prompt') {
        const body = await readJsonBody(req);
        const improved = await improveSpritePrompt({
          config: getConfig(),
          input: {
            name: body.name,
            race: body.race,
            className: body.className,
            animationType: body.animationType,
            perspective: body.perspective,
            frameSize: body.frameSize,
            request: body.request
          }
        });

        return sendJson(res, 200, {
          ok: true,
          improved
        });
      }

      if (req.method === 'GET') {
        return serveStatic(req, res);
      }

      sendJson(res, 404, { ok: false, error: 'Not found' });
    } catch (error) {
      sendJson(res, 500, {
        ok: false,
        error: error.message,
        code: error.code || 'INTERNAL_ERROR',
        baseSpriteManifestPath: error.baseSpriteManifestPath || null,
        previewManifestPath: error.previewManifestPath || null,
        frameManifestPath: error.frameManifestPath || null,
        framesManifestPath: error.framesManifestPath || null,
        spriteSheetManifestPath: error.spriteSheetManifestPath || null
      });
    }
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Close the other server or set PORT to a different value.`);
      process.exit(1);
    }

    console.error(error.message);
    process.exit(1);
  });

  server.listen(PORT, () => {
    console.log(`Web UI running at http://127.0.0.1:${PORT}`);
  });
}

function serveStatic(req, res) {
  const urlPath = req.url === '/' ? '/index.html' : req.url;
  const filePath = path.join(PUBLIC_DIR, sanitizeUrlPath(urlPath));

  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath)) {
    return sendJson(res, 404, { ok: false, error: 'File not found' });
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = getContentType(ext);
  const content = fs.readFileSync(filePath);

  res.writeHead(200, { 'Content-Type': contentType });
  res.end(content);
}

function sanitizeUrlPath(urlPath) {
  return urlPath.replace(/^\/+/, '');
}

function getContentType(ext) {
  if (ext === '.html') return 'text/html; charset=utf-8';
  if (ext === '.css') return 'text/css; charset=utf-8';
  if (ext === '.js') return 'application/javascript; charset=utf-8';
  if (ext === '.json') return 'application/json; charset=utf-8';
  return 'text/plain; charset=utf-8';
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';

    req.on('data', (chunk) => {
      raw += chunk;
    });

    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(new Error('Invalid JSON body'));
      }
    });

    req.on('error', reject);
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data, null, 2));
}

function buildPlanResult(body) {
  if (body.manifestPath) {
    return loadPlanResult(body.manifestPath);
  }

  return createSpritePlan({
    request: body.request,
    presetId: body.presetId,
    character: {
      name: body.name,
      race: body.race,
      className: body.className,
      animationType: body.animationType,
      perspective: body.perspective,
      frameSize: body.frameSize,
      prompt: body.request
    }
  });
}

module.exports = {
  startServer
};
