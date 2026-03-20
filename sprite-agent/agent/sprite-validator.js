'use strict';

/**
 * sprite-validator.js
 *
 * Bridges Node.js → Python for pixel-art quality validation.
 *
 * Spawns python/validate_sprite.py with the paths of frames to check
 * and parses the JSON report it writes to stdout.
 */

const { execFile } = require('child_process');
const path         = require('path');
const os           = require('os');

const PYTHON_SCRIPT = path.resolve(__dirname, '../python/validate_sprite.py');

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * @typedef {object} ValidationReport
 * @property {boolean}  passed            – True if ALL frames passed
 * @property {object[]} frames            – Per-frame results
 * @property {string[]} errors            – List of human-readable failures
 * @property {string[]} warnings          – Non-fatal issues
 * @property {object}   summary
 * @property {number}   summary.total     – Total frames checked
 * @property {number}   summary.passed    – Frames that passed
 * @property {number}   summary.failed    – Frames that failed
 */

/**
 * Validate a set of sprite frame images for pixel-art quality.
 *
 * @param {string[]} framePaths   – Absolute paths to PNG files
 * @param {object}  [opts]
 * @param {number}  [opts.frameSize]       – Expected frame size (default 48)
 * @param {number}  [opts.maxColors]       – Maximum palette size (default 64)
 * @param {number}  [opts.minSharpness]    – Minimum edge sharpness (0–100, default 60)
 * @returns {Promise<ValidationReport>}
 */
async function validateSprites(framePaths, opts = {}) {
  if (!framePaths || framePaths.length === 0) {
    return emptyReport('No frames provided for validation');
  }

  const args = buildArgs(framePaths, opts);

  const rawOutput = await runPython(PYTHON_SCRIPT, args);
  return parseReport(rawOutput);
}

// ─── Internals ────────────────────────────────────────────────────────────────

function buildArgs(framePaths, opts) {
  const args = [];

  if (opts.frameSize)    args.push('--frame-size',    String(opts.frameSize));
  if (opts.maxColors)    args.push('--max-colors',    String(opts.maxColors));
  if (opts.minSharpness) args.push('--min-sharpness', String(opts.minSharpness));

  // Paths come last
  args.push(...framePaths);
  return args;
}

/**
 * Run a Python script and return its stdout as a string.
 * Uses the system Python (python3 first, then python).
 */
function runPython(scriptPath, args) {
  return new Promise((resolve, reject) => {
    const pythonCmd = os.platform() === 'win32' ? 'python' : 'python3';

    execFile(pythonCmd, [scriptPath, ...args], { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        // Try fallback python command on failure
        execFile('python', [scriptPath, ...args], { maxBuffer: 10 * 1024 * 1024 }, (err2, stdout2, stderr2) => {
          if (err2) {
            reject(new Error(
              `Python validation failed.\nstderr: ${stderr2 || stderr}\nerror: ${err2.message}`
            ));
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

/**
 * Parse the JSON validation report from Python stdout.
 * Falls back to a failure report if parsing fails.
 */
function parseReport(rawOutput) {
  try {
    const lines = rawOutput.split('\n');
    // Find the last line that starts with '{' (the JSON block)
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      if (line.startsWith('{')) {
        return JSON.parse(line);
      }
    }
    return emptyReport('Python script produced no valid JSON output');
  } catch (e) {
    return emptyReport(`Could not parse validation report: ${e.message}`);
  }
}

function emptyReport(errorMsg) {
  return {
    passed:   false,
    frames:   [],
    errors:   [errorMsg],
    warnings: [],
    summary:  { total: 0, passed: 0, failed: 0 },
  };
}

module.exports = { validateSprites };
