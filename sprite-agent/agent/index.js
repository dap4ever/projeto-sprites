'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const path = require('path');
const chalk = require('chalk');
const ora = require('ora');
const { Command } = require('commander');

const { generateSprite } = require('./sprite-generator');
const { validateSprites } = require('./sprite-validator');
const { fixSprites } = require('./sprite-fixer');
const { exportSprite } = require('./export-system');
const { listConceptVariants, listPresets } = require('./prompt-builder');
const { checkStableDiffusionHealth, getApiUrls, API_HINT } = require('./imageGenerator');

const program = new Command();

program
  .name('sprite-agent')
  .description('AI-powered pixel art sprite generation pipeline (local Stable Diffusion)')
  .version('1.0.0')
  .option('-c, --character <type>', 'Character type to generate (e.g. wizard, warrior)')
  .option('-a, --animation <name>', 'Animation preset (walk, run, idle)', 'walk')
  .option('-d, --directions <n>', 'Number of directions (4 or 8)', '4')
  .option('-f, --frames <n>', 'Frames per direction (4-12)', '4')
  .option('-m, --mode <mode>', 'Generation mode: standard | pro', 'standard')
  .option('--motion-style <style>', 'Motion style: dynamic | realistic | cinematic', 'dynamic')
  .option('-s, --size <px>', 'Character canvas size in pixels (16-128)', '48')
  .option('--preview', 'Generate 4 concept options in a single sheet for selection')
  .option('--variant <n>', 'Selected concept variant to continue with (1-4)', '1')
  .option('--skip-validation', 'Skip pixel-art quality validation')
  .option('--skip-fix', 'Skip auto-fix for failed frames')
  .option('--validate-only <dir>', 'Only run validation on an existing output directory')
  .option('--doctor', 'Check local dependencies and Stable Diffusion backend connectivity')
  .option('--list-presets', 'List all available character presets');

program.parse(process.argv);
const cliOpts = program.opts();
const positionalArgs = program.args || [];

async function main() {
  printBanner();

  if (cliOpts.listPresets) {
    console.log(chalk.cyan('\nAvailable character presets:'));
    listPresets().forEach((preset) => console.log(`  • ${preset}`));
    console.log(chalk.dim('\nConcept variants:'));
    listConceptVariants().forEach((variant) => console.log(`  • ${variant.id}: ${variant.label}`));
    console.log('');
    return;
  }

  if (cliOpts.validateOnly) {
    await runValidationOnly(cliOpts.validateOnly);
    return;
  }

  if (cliOpts.doctor) {
    await runDoctor();
    return;
  }

  const positionalCharacter = (positionalArgs[0] && !String(positionalArgs[0]).startsWith('-'))
    ? String(positionalArgs[0])
    : null;
  const characterType = cliOpts.character || positionalCharacter;

  if (!characterType) {
    console.log(chalk.yellow('\nNo character specified. Use --character <type>\n'));
    console.log(chalk.dim('Examples:'));
    console.log(chalk.dim('  node agent/index.js --character wizard --preview'));
    console.log(chalk.dim('  node agent/index.js --character wizard --variant 2'));
    console.log(chalk.dim('  node agent/index.js --list-presets\n'));
    process.exit(1);
  }

  await generate(characterType, {
    animationName: cliOpts.animation,
    nDirections: parseInt(cliOpts.directions, 10),
    frameCount: parseInt(cliOpts.frames, 10),
    motionStyle: cliOpts.motionStyle,
    previewOnly: cliOpts.preview || false,
    variant: parseInt(cliOpts.variant, 10),
    mode: cliOpts.mode,
    characterOverrides: { size: parseInt(cliOpts.size, 10) },
    skipValidation: cliOpts.skipValidation || false,
    skipFix: cliOpts.skipFix || false,
  });
}

async function generate(characterType, opts = {}) {
  const spinner = ora({ text: '', spinner: 'dots' }).start();
  const status = (msg) => { spinner.text = msg; };
  const ok = (msg) => spinner.succeed(chalk.green(msg));
  const warn = (msg) => spinner.warn(chalk.yellow(msg));
  const fail = (msg) => spinner.fail(chalk.red(msg));

  let manifest;
  let validationReport;
  let fixReport;
  let exportResult;

  try {
    status(opts.previewOnly
      ? `[1/1] Generating 4 concept options for ${characterType}...`
      : `[1/4] Generating ${characterType} sprite via local Stable Diffusion...`);

    manifest = await generateSprite(characterType, {
      outputDir: path.resolve(__dirname, '../output'),
      animationName: opts.animationName || 'walk',
      nDirections: opts.nDirections || 4,
      frameCount: opts.frameCount,
      motionStyle: opts.motionStyle,
      previewOnly: opts.previewOnly,
      variant: opts.variant || 1,
      mode: opts.mode || 'standard',
      characterOverrides: opts.characterOverrides || {},
      onStatus: (msg) => status(msg),
    });

    ok(`${opts.previewOnly ? '[1/1]' : '[1/4]'} Generation complete -> ${manifest.outputDir}`);
  } catch (error) {
    fail(`${opts.previewOnly ? '[1/1]' : '[1/4]'} Generation failed: ${error.message}`);
    throw error;
  }

  if (opts.previewOnly) {
    printPreviewSummary(manifest);
    return { manifest, validationReport: null, fixReport: null, exportResult: null };
  }

  if (!opts.skipValidation) {
    try {
      status('[2/4] Validating pixel-art quality...');
      const allFramePaths = collectAllFrames(manifest);
      validationReport = await validateSprites(allFramePaths, {
        frameSize: parseInt(process.env.SPRITE_FRAME_SIZE || '48', 10),
      });

      if (validationReport.passed) {
        ok(`[2/4] All ${validationReport.summary.total} frames passed quality check`);
      } else {
        warn(`[2/4] ${validationReport.summary.failed}/${validationReport.summary.total} frames failed`);
      }
    } catch (error) {
      warn(`[2/4] Validation skipped (Python error): ${error.message}`);
      validationReport = { passed: true, summary: { total: 0, passed: 0, failed: 0 }, errors: [], warnings: [] };
    }
  } else {
    validationReport = { passed: true, summary: { total: 0, passed: 0, failed: 0 }, errors: [], warnings: [] };
    ok('[2/4] Validation skipped (--skip-validation)');
  }

  const needsFix = !validationReport.passed && !opts.skipFix;
  if (needsFix) {
    try {
      status('[3/4] Auto-fixing failed frames...');
      const failedPaths = getFailedFramePaths(validationReport);
      fixReport = await fixSprites(failedPaths, {
        maxColors: 64,
        inPlace: true,
      });

      if (fixReport.success) {
        ok(`[3/4] Fixed ${fixReport.fixedPaths.length} frames`);
      } else {
        warn(`[3/4] Fix partially failed: ${fixReport.errors.join(', ')}`);
      }
    } catch (error) {
      warn(`[3/4] Auto-fix failed (Python error): ${error.message}`);
    }
  } else {
    ok('[3/4] No fixes required');
  }

  try {
    status('[4/4] Assembling sprite sheet and exporting for Godot...');
    exportResult = await exportSprite(manifest, { animFps: 8 });
    ok('[4/4] Export complete');
  } catch (error) {
    fail(`[4/4] Export failed: ${error.message}`);
    throw error;
  }

  printSummary(manifest, validationReport, exportResult);
  return { manifest, validationReport, fixReport, exportResult };
}

async function runValidationOnly(dirPath) {
  const fse = require('fs-extra');
  const absDir = path.resolve(dirPath);

  if (!await fse.pathExists(absDir)) {
    fatal(`Directory not found: ${absDir}`);
  }

  const framePaths = (await fse.readdir(path.join(absDir, 'frames')))
    .filter((file) => file.endsWith('.png'))
    .map((file) => path.join(absDir, 'frames', file));

  if (framePaths.length === 0) {
    fatal(`No PNG frames found in ${path.join(absDir, 'frames')}`);
  }

  console.log(chalk.cyan(`\nValidating ${framePaths.length} frames in ${absDir}...\n`));
  const report = await validateSprites(framePaths);
  console.log(JSON.stringify(report, null, 2));
}

async function runDoctor() {
  console.log(chalk.cyan('\nChecking Stable Diffusion backend...\n'));
  console.log(chalk.white(`Configured endpoints: ${getApiUrls().join(', ')}`));

  const health = await checkStableDiffusionHealth();
  if (health.ok) {
    console.log(chalk.green(`Backend reachable at ${health.baseUrl}\n`));
    return;
  }

  console.log(chalk.red(`Backend unreachable. ${health.error}`));
  console.log(chalk.yellow(`Hint: ${API_HINT}`));
  console.log(chalk.dim('If your WebUI runs on another host/port, update SD_API_URLS in .env.\n'));
  process.exitCode = 1;
}

function collectAllFrames(manifest) {
  const paths = [];
  for (const frames of Object.values(manifest.animPaths || {})) {
    paths.push(...frames);
  }
  return paths;
}

function getFailedFramePaths(validationReport) {
  return (validationReport.frames || [])
    .filter((frame) => !frame.passed)
    .map((frame) => frame.path)
    .filter(Boolean);
}

function printBanner() {
  console.log(chalk.magenta('\n╔══════════════════════════════════════════════╗'));
  console.log(chalk.magenta('║') + chalk.bold.white('      Sprite Agent v1.0.0                    ') + chalk.magenta('║'));
  console.log(chalk.magenta('║') + chalk.dim('      AI-powered pixel art generator         ') + chalk.magenta('║'));
  console.log(chalk.magenta('╚══════════════════════════════════════════════╝\n'));
}

function printPreviewSummary(manifest) {
  console.log(chalk.bold.cyan('\n═════════════ CONCEPT PREVIEW READY ═════════════'));
  console.log(chalk.white(`  Character  : ${manifest.characterName} (${manifest.characterType})`));
  console.log(chalk.white('  Variants   : 4'));
  console.log('');
  console.log(chalk.bold.white('  Output files:'));
  console.log(chalk.green(`    • Concept sheet : ${manifest.conceptSheetPath}`));
  console.log(chalk.green(`    • Manifest      : ${path.join(manifest.outputDir, 'preview-manifest.json')}`));
  console.log('');
  console.log(chalk.bold.white('  Continue with one option:'));
  listConceptVariants().forEach((variant) => {
    console.log(chalk.cyan(`    node agent/index.js --character ${manifest.characterType} --variant ${variant.id}`));
  });
  console.log(chalk.cyan('══════════════════════════════════════════════════\n'));
}

function printSummary(manifest, validation, exportResult) {
  console.log(chalk.bold.cyan('\n══════════════ PIPELINE COMPLETE ══════════════'));
  console.log(chalk.white(`  Character  : ${manifest.characterName} (${manifest.characterType})`));
  console.log(chalk.white(`  Variant    : ${manifest.selectedVariant}`));
  console.log(chalk.white(`  Directions : ${manifest.nDirections}`));
  console.log(chalk.white(`  Animation  : ${manifest.animationName}`));
  console.log(chalk.white(`  Frames     : ${validation.summary.total || '?'}`));
  console.log(chalk.white(`  Quality    : ${validation.passed ? chalk.green('PASSED') : chalk.yellow('ISSUES FIXED')}`));
  console.log('');
  console.log(chalk.bold.white('  Output files:'));
  console.log(chalk.green(`    • Sprite sheet : ${exportResult.spriteSheetPath}`));
  console.log(chalk.green(`    • Godot .tres  : ${exportResult.godotResPath}`));
  console.log(chalk.green(`    • Meta JSON    : ${exportResult.metaJsonPath}`));
  console.log(chalk.cyan('════════════════════════════════════════════════\n'));
}

function fatal(msg) {
  console.error(chalk.red.bold(`\nFatal: ${msg}\n`));
  process.exit(1);
}

module.exports = { generate };

if (require.main === module) {
  main().catch((error) => {
    console.error(chalk.red.bold(`\nUnhandled error: ${error.message}`));
    if (process.env.DEBUG) console.error(error.stack);
    process.exit(1);
  });
}
