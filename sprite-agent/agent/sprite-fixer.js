'use strict';

/**
 * sprite-fixer.js
 *
 * Bridges Node.js → Python for pixel-art sprite repair.
 *
 * Spawns python/fix_sprite.py which applies:
 *   • Color quantization (reduce to ≤ maxColors palette)
 *   • Edge sharpening (nearest-neighbour, no sub-pixel anti-aliasing)
 *   • Dimension snapping to nearest power-of-2 grid
 *   • Alpha channel cleanup
 */

const { execFile } = require('child_process');
const path         = require('path');
const os           = require('os');

const PYTHON_SCRIPT = path.resolve(__dirname, '../python/fix_sprite.py');

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * @typedef {object} FixReport
 * @property {boolean}  success
 * @property {string[]} fixedPaths   – Absolute paths of corrected files (may overwrite originals)
 * @property {string[]} changes      – Human-readable list of what was fixed
 * @property {string[]} errors       – Any non-fatal errors
 */

/**
 * Apply pixel-art quality fixes to a list of frame images.
 *
 * @param {string[]} framePaths   – Absolute paths to PNG files to fix
 * @param {object}  [opts]
 * @param {number}  [opts.maxColors]     – Target palette size (default 64)
 * @param {number}  [opts.frameSize]     – Target frame size in px (default: auto-detect)
 * @param {boolean} [opts.dither]        – Use ordered dithering for quantization (default false)
 * @param {boolean} [opts.inPlace]       – Overwrite originals (default true)
 * @param {string}  [opts.outDir]        – Alternative output dir (only used if inPlace=false)
 * @returns {Promise<FixReport>}
 */
async function fixSprites(framePaths, opts = {}) {
  if (!framePaths || framePaths.length === 0) {
    return { success: true, fixedPaths: [], changes: [], errors: ['No frames to fix'] };
  }

  const args = buildArgs(framePaths, opts);
  const rawOutput = await runPython(PYTHON_SCRIPT, args);
  return parseReport(rawOutput, framePaths);
}

// ─── Internals ────────────────────────────────────────────────────────────────

function buildArgs(framePaths, opts) {
  const args = [];

  if (opts.maxColors !== undefined) args.push('--max-colors',  String(opts.maxColors));
  if (opts.frameSize !== undefined) args.push('--frame-size',  String(opts.frameSize));
  if (opts.dither)                  args.push('--dither');
  if (opts.outDir)                  args.push('--out-dir', opts.outDir);
  if (opts.inPlace === false)       args.push('--no-in-place');

  args.push(...framePaths);
  return args;
}

function runPython(scriptPath, args) {
  return new Promise((resolve, reject) => {
    const pythonCmd = os.platform() === 'win32' ? 'python' : 'python3';

    execFile(pythonCmd, [scriptPath, ...args], { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        execFile('python', [scriptPath, ...args], { maxBuffer: 10 * 1024 * 1024 }, (err2, stdout2, stderr2) => {
          if (err2) {
            reject(new Error(`Sprite fixer failed.\nstderr: ${stderr2 || stderr}\nerror: ${err2.message}`));
          } else {
            resolve(stdout2);
          }
        });
      } else {
        resolve(stdout);
      }
    });
  });
}

function parseReport(rawOutput, originalPaths) {
  try {
    const lines = rawOutput.split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      if (line.startsWith('{')) {
        return JSON.parse(line);
      }
    }
  } catch { /* fall through */ }

  // Fallback: assume all paths were fixed in-place
  return {
    success:    true,
    fixedPaths: [...originalPaths],
    changes:    ['Applied via Python fix_sprite.py (plain output)'],
    errors:     [],
  };
}

module.exports = { fixSprites };
