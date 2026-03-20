'use strict';
/**
 * setup.js — Auto-setup script
 *
 * Runs automatically before `npm start` and checks / installs all
 * required dependencies. Designed to be idempotent (safe to run many times).
 *
 * Steps:
 *   1. Node.js version check
 *   2. .env file check / creation
 *   3. Python availability check
 *   4. Python package installation (pip)
 *   5. Output directory creation
 *   6. Stable Diffusion API availability verification
 */

const { execSync, execFileSync } = require('child_process');
const path   = require('path');
const fs     = require('fs');
const os     = require('os');

const ROOT    = path.resolve(__dirname, '..');
const ENV_FILE    = path.join(ROOT, '.env');
const ENV_EXAMPLE = path.join(ROOT, '.env.example');
const OUTPUT_DIR  = path.join(ROOT, 'output');
const REQ_FILE    = path.join(ROOT, 'requirements.txt');

const CHECK_ONLY  = process.argv.includes('--check');
const DEFAULT_SD_URLS = ['http://127.0.0.1:7860', 'http://127.0.0.1:7861', 'http://127.0.0.1:7862'];

// ─── Colour helpers ───────────────────────────────────────────────────────────

const c = {
  reset:  '\x1b[0m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  cyan:   '\x1b[36m',
  bold:   '\x1b[1m',
};

const ok   = (msg) => console.log(`${c.green}  ✔${c.reset} ${msg}`);
const warn = (msg) => console.log(`${c.yellow}  ⚠${c.reset} ${msg}`);
const fail = (msg) => console.error(`${c.red}  ✖${c.reset} ${msg}`);
const info = (msg) => console.log(`${c.cyan}  →${c.reset} ${msg}`);

// ─── Checks ───────────────────────────────────────────────────────────────────

function checkNode() {
  const [major] = process.versions.node.split('.').map(Number);
  if (major < 18) {
    fail(`Node.js 18+ required. Current: v${process.versions.node}`);
    process.exit(1);
  }
  ok(`Node.js v${process.versions.node}`);
}

function checkEnvFile() {
  if (fs.existsSync(ENV_FILE)) {
    loadEnvFile(ENV_FILE);
    ok('.env loaded');
  } else {
    if (!CHECK_ONLY) {
      fs.copyFileSync(ENV_EXAMPLE, ENV_FILE);
      warn('.env created from .env.example — review local Stable Diffusion settings if needed.');
    } else {
      fail('.env not found. Copy .env.example to .env.');
    }
  }
}

function loadEnvFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;

    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();

    // Remove optional surrounding quotes
    value = value.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');

    // Do not overwrite already-defined process env vars
    if (!Object.prototype.hasOwnProperty.call(process.env, key)) {
      process.env[key] = value;
    }
  }
}

function checkOutputDir() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    ok('Created ./output directory');
  } else {
    ok('./output directory exists');
  }
}

function checkPython() {
  const candidates = os.platform() === 'win32'
    ? ['python', 'python3']
    : ['python3', 'python'];

  for (const cmd of candidates) {
    try {
      const ver = execSync(`${cmd} --version 2>&1`, { encoding: 'utf8' }).trim();
      if (ver.match(/Python 3\.\d+/)) {
        ok(`Python: ${ver} (${cmd})`);
        return cmd;
      }
    } catch { /* try next */ }
  }

  warn('Python 3 not found. Validation and fixing will be disabled.');
  warn('Install Python 3 from https://www.python.org/downloads/');
  return null;
}

function installPythonPackages(pythonCmd) {
  if (!pythonCmd) return;

  info('Installing Python packages (Pillow, numpy, scipy)…');
  try {
    execFileSync(
      pythonCmd,
      ['-m', 'pip', 'install', '-r', REQ_FILE, '--quiet', '--disable-pip-version-check'],
      { stdio: 'inherit', cwd: ROOT }
    );
    ok('Python packages installed');
  } catch (e) {
    warn(`pip install partially failed: ${e.message}`);
    warn('Try manually: pip install Pillow numpy scipy');
  }
}

function verifyPythonImports(pythonCmd) {
  if (!pythonCmd) return;
  try {
    execFileSync(
      pythonCmd,
      ['-c', 'import PIL; import numpy; import scipy; print("OK")'],
      { stdio: 'pipe', cwd: ROOT }
    );
    ok('Python imports verified (PIL, numpy, scipy)');
  } catch {
    warn('Python packages not importable — re-run `pip install -r requirements.txt`');
  }
}

async function checkStableDiffusionApi() {
  const configured = String(process.env.SD_API_URLS || process.env.SD_API_URL || '')
    .split(',')
    .map((url) => url.trim().replace(/\/$/, ''))
    .filter(Boolean);
  const urls = [...new Set([...configured, ...DEFAULT_SD_URLS])];

  for (const baseUrl of urls) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    try {
      const response = await fetch(`${baseUrl}/sdapi/v1/options`, { signal: controller.signal });
      if (response.ok) {
        ok(`Stable Diffusion API reachable at ${baseUrl}`);
        clearTimeout(timeout);
        return;
      }
    } catch {
      // Try the next configured endpoint.
    } finally {
      clearTimeout(timeout);
    }
  }

  warn(`Stable Diffusion API not reachable on: ${urls.join(', ')}`);
  warn('Start AUTOMATIC1111 / Forge / compatible WebUI before running generation.');
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`\n${c.bold}${c.cyan}═══ Sprite Agent Setup ═══${c.reset}\n`);

  checkNode();
  checkEnvFile();
  checkOutputDir();

  const pythonCmd = checkPython();

  if (!CHECK_ONLY) {
    installPythonPackages(pythonCmd);
    verifyPythonImports(pythonCmd);
    await checkStableDiffusionApi();
  }

  console.log(`\n${c.bold}${c.green}Setup complete!${c.reset}`);

  console.log(`\n${c.green}Ready! Run:${c.reset}`);
  console.log(`   ${c.cyan}node agent/index.js --character wizard${c.reset}\n`);
}

main().catch((error) => {
  fail(error.message || String(error));
  process.exit(1);
});
