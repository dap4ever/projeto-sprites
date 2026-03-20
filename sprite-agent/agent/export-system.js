'use strict';

/**
 * export-system.js
 *
 * Assembles individual frame PNGs into:
 *   1. A combined sprite PNG         – all directions × all frames in a grid
 *   2. A Godot SpriteFrames .tres    – ready to drag into AnimatedSprite2D
 *   3. A meta.json                   – full manifest for any custom tool
 *
 * Layout: one ROW per direction, one COLUMN per frame.
 *
 *   south  [ f0 f1 f2 f3 ]
 *   west   [ f0 f1 f2 f3 ]
 *   east   [ f0 f1 f2 f3 ]
 *   north  [ f0 f1 f2 f3 ]
 */

const path  = require('path');
const fse   = require('fs-extra');
const Jimp  = require('jimp');

// ─── Direction order (matches RPG Maker / Godot convention) ──────────────────

const DIRECTION_ORDER = ['south', 'west', 'east', 'north',
                         'south-west', 'south-east', 'north-west', 'north-east'];

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * @typedef {object} ExportResult
 * @property {string}   spriteSheetPath   – Full path to assembled PNG
 * @property {string}   godotResPath      – Full path to .tres Godot resource
 * @property {string}   metaJsonPath      – Full path to meta.json
 * @property {object}   sheetMeta
 * @property {number}   sheetMeta.frameW
 * @property {number}   sheetMeta.frameH
 * @property {number}   sheetMeta.rows
 * @property {number}   sheetMeta.cols
 * @property {string[]} sheetMeta.directions
 */

/**
 * Export a full sprite sheet for the given generation manifest.
 *
 * @param {import('./sprite-generator').GenerationManifest} manifest
 * @param {object} [opts]
 * @param {number}  [opts.animFps]       – Animation frames per second for Godot (default: 8)
 * @param {boolean} [opts.includeStills] – Include still direction frames in sheet (default: false)
 * @returns {Promise<ExportResult>}
 */
async function exportSprite(manifest, opts = {}) {
  const { outputDir, characterType, animPaths, stillPaths, animationName } = manifest;
  const animFps       = opts.animFps       || 8;
  const includeStills = opts.includeStills || false;

  // ── Determine which directions and frames we have ─────────────────────────
  const directions = sortDirections(Object.keys(animPaths));
  if (directions.length === 0) {
    throw new Error('exportSprite: no animation frames found in manifest');
  }

  // ── Load first frame to determine frame dimensions ────────────────────────
  const firstFramePath = animPaths[directions[0]][0];
  const sample = await Jimp.read(firstFramePath);
  const frameW = sample.getWidth();
  const frameH = sample.getHeight();

  const maxFrames = Math.max(...directions.map((d) => (animPaths[d] || []).length));
  const cols      = maxFrames;
  const rows      = directions.length;

  const sheetW = frameW * cols;
  const sheetH = frameH * rows;

  // ── Assemble sprite sheet ─────────────────────────────────────────────────
  const sheet = new Jimp(sheetW, sheetH, 0x00000000); // transparent canvas

  for (let row = 0; row < directions.length; row++) {
    const dir    = directions[row];
    const frames = animPaths[dir] || [];

    for (let col = 0; col < frames.length; col++) {
      const frame  = await Jimp.read(frames[col]);
      sheet.composite(frame, col * frameW, row * frameH);
    }
  }

  // ── Save sprite sheet ─────────────────────────────────────────────────────
  const spriteSheetPath = path.join(outputDir, 'sprite.png');
  await sheet.writeAsync(spriteSheetPath);

  // ── Build meta ────────────────────────────────────────────────────────────
  const sheetMeta = {
    frameW,
    frameH,
    rows,
    cols,
    directions,
    animationName,
    animFps,
  };

  // ── Generate meta.json ────────────────────────────────────────────────────
  const metaJson = buildMetaJson(manifest, sheetMeta, spriteSheetPath);
  const metaJsonPath = path.join(outputDir, 'meta.json');
  await fse.writeJson(metaJsonPath, metaJson, { spaces: 2 });

  // ── Generate Godot .tres ──────────────────────────────────────────────────
  const godotRes   = buildGodotSpriteFrames(manifest, sheetMeta, spriteSheetPath);
  const godotResPath = path.join(outputDir, `${characterType}_sprite_frames.tres`);
  await fse.writeFile(godotResPath, godotRes, 'utf8');

  return { spriteSheetPath, godotResPath, metaJsonPath, sheetMeta };
}

// ─── Godot SpriteFrames resource builder ─────────────────────────────────────

/**
 * Generates a Godot 4 SpriteFrames .tres resource.
 *
 * The resource references the sprite_sheet.png with direct region_rect
 * values for each frame. Drop it onto an AnimatedSprite2D node.
 */
function buildGodotSpriteFrames(manifest, sheetMeta, sheetRelPath) {
  const { directions, frameW, frameH, animFps, animationName } = sheetMeta;
  const { characterType, animPaths } = manifest;

  // Use a Godot-friendly relative path from res://
  const resPath = `res://assets/characters/${characterType}/sprite.png`;

  const lines = [
    '[gd_resource type="SpriteFrames" format=3]',
    '',
    '[ext_resource type="Texture2D" path="' + resPath + '" id="1_spritesheet"]',
    '',
    '[resource]',
    'animations = [',
  ];

  for (let row = 0; row < directions.length; row++) {
    const dir      = directions[row];
    const frames   = animPaths[dir] || [];
    const animName = `${animationName}_${dir}`.replace(/-/g, '_');

    lines.push(`{`);
    lines.push(`"frames": [`);

    for (let col = 0; col < frames.length; col++) {
      const x = col * frameW;
      const y = row * frameH;

      lines.push(`{`);
      lines.push(`"duration": 1.0,`);
      lines.push(`"texture": SubResource("frame_${row}_${col}"),`);
      lines.push(`},`);
    }

    lines.push(`],`);
    lines.push(`"loop": true,`);
    lines.push(`"name": &"${animName}",`);
    lines.push(`"speed": ${animFps}.0`);
    lines.push(`},`);
  }

  lines.push(']');
  lines.push('');

  // Sub-resources for atlas textures
  const subResLines = [];
  for (let row = 0; row < directions.length; row++) {
    const dir    = directions[row];
    const frames = animPaths[dir] || [];

    for (let col = 0; col < frames.length; col++) {
      const x = col * frameW;
      const y = row * frameH;

      subResLines.push(`[sub_resource type="AtlasTexture" id="frame_${row}_${col}"]`);
      subResLines.push(`atlas = ExtResource("1_spritesheet")`);
      subResLines.push(`region = Rect2(${x}, ${y}, ${frameW}, ${frameH})`);
      subResLines.push('');
    }
  }

  // Insert sub-resources before [resource]
  const resourceIdx = lines.indexOf('[resource]');
  lines.splice(resourceIdx, 0, ...subResLines);

  return lines.join('\n');
}

// ─── meta.json builder ────────────────────────────────────────────────────────

function buildMetaJson(manifest, sheetMeta, spriteSheetPath) {
  const { characterType, characterId, characterName, outputDir, animPaths, generatedAt } = manifest;
  const { directions, frameW, frameH, rows, cols, animFps, animationName } = sheetMeta;

  const animations = {};
  for (let row = 0; row < directions.length; row++) {
    const dir    = directions[row];
    const frames = animPaths[dir] || [];
    animations[dir] = {
      row,
      frameCount:  frames.length,
      frameWidth:  frameW,
      frameHeight: frameH,
    };
  }

  return {
    character: {
      type:   characterType,
      id:     characterId,
      name:   characterName,
    },
    spriteSheet: {
      file:        path.basename(spriteSheetPath),
      width:       frameW * cols,
      height:      frameH * rows,
      frameWidth:  frameW,
      frameHeight: frameH,
      rows,
      cols,
    },
    animations,
    animation: {
      name: animationName,
      fps:  animFps,
    },
    godot: {
      animatedSprite2D: true,
      resourceFile:     `${characterType}_sprite_frames.tres`,
    },
    generatedAt,
    generator: 'sprite-agent stable-diffusion v1.0.0',
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sortDirections(dirs) {
  return [...dirs].sort((a, b) => {
    const ai = DIRECTION_ORDER.indexOf(a);
    const bi = DIRECTION_ORDER.indexOf(b);
    const ai2 = ai === -1 ? 99 : ai;
    const bi2 = bi === -1 ? 99 : bi;
    return ai2 - bi2;
  });
}

module.exports = { exportSprite };
