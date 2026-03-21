'use strict';

const path = require('path');
const { spawnSync } = require('child_process');
const { writeJsonFile } = require('../core/writeJsonFile');

function assembleSpriteSheet(planResult) {
  const scriptPath = path.join(planResult.config.appRoot, 'src', 'tools', 'assemble_spritesheet.py');
  const spriteSheetPath = path.join(planResult.runOutputDir, 'sprite-sheet.png');
  const spriteSheetManifestPath = path.join(planResult.runOutputDir, 'sprite-sheet-manifest.json');
  const framePaths = planResult.plan.framePlan.frames.map((frame) =>
    path.join(planResult.runOutputDir, 'frames', frame.fileName)
  );

  const result = spawnSync('python', [
    scriptPath,
    '--output',
    spriteSheetPath,
    '--frame-width',
    String(planResult.plan.sheet.layout.frameWidth),
    '--frame-height',
    String(planResult.plan.sheet.layout.frameHeight),
    '--rows',
    String(planResult.plan.sheet.layout.rows),
    '--columns',
    String(planResult.plan.sheet.layout.columns),
    '--padding',
    String(planResult.plan.sheet.layout.padding),
    '--frames',
    ...framePaths
  ], {
    encoding: 'utf8'
  });

  if (result.status !== 0) {
    const error = new Error((result.stderr || result.stdout || 'Failed to assemble sprite sheet').trim());
    error.code = 'SPRITE_SHEET_ASSEMBLY_FAILED';
    writeSpriteSheetManifest(spriteSheetManifestPath, planResult, spriteSheetPath, framePaths, error);
    error.spriteSheetManifestPath = spriteSheetManifestPath;
    throw error;
  }

  writeSpriteSheetManifest(spriteSheetManifestPath, planResult, spriteSheetPath, framePaths, null);

  return {
    spriteSheetPath,
    spriteSheetManifestPath
  };
}

function writeSpriteSheetManifest(manifestPath, planResult, spriteSheetPath, framePaths, error) {
  writeJsonFile(manifestPath, {
    type: 'sprite-sheet-manifest',
    createdAt: new Date().toISOString(),
    status: error ? 'failed' : 'success',
    character: planResult.plan.character,
    sheet: planResult.plan.sheet,
    outputs: {
      spriteSheetPath: error ? null : spriteSheetPath,
      framePaths
    },
    error: error ? {
      code: error.code || 'SPRITE_SHEET_FAILED',
      message: error.message
    } : null
  });
}

module.exports = {
  assembleSpriteSheet
};
