const form = document.getElementById('sprite-form');
const result = document.getElementById('result');
const resultView = document.getElementById('result-view');
const emptyState = document.getElementById('empty-state');
const refreshStatusButton = document.getElementById('refresh-status-button');
const backendStatusBadge = document.getElementById('backend-status-badge');
const backendStatusText = document.getElementById('backend-status-text');
const openAiStatusBadge = document.getElementById('openai-status-badge');
const openAiStatusText = document.getElementById('openai-status-text');
const envStatusBadge = document.getElementById('env-status-badge');
const envStatusText = document.getElementById('env-status-text');
const identitySummary = document.getElementById('identity-summary');
const runSummary = document.getElementById('run-summary');
const sheetSummary = document.getElementById('sheet-summary');
const animationSummary = document.getElementById('animation-summary');
const frameLabels = document.getElementById('frame-labels');
const framePlan = document.getElementById('frame-plan');
const raceTraits = document.getElementById('race-traits');
const classTraits = document.getElementById('class-traits');
const structuralRules = document.getElementById('structural-rules');
const styleRules = document.getElementById('style-rules');
const improveOutput = document.getElementById('improve-output');
const baseSpriteOutput = document.getElementById('base-sprite-output');
const previewOutput = document.getElementById('preview-output');
const frameOutput = document.getElementById('frame-output');
const batchOutput = document.getElementById('batch-output');
const sheetOutput = document.getElementById('sheet-output');
const positivePrompt = document.getElementById('positive-prompt');
const negativePrompt = document.getElementById('negative-prompt');
const submitButton = document.getElementById('submit-button');
const baseSpriteButton = document.getElementById('base-sprite-button');
const previewButton = document.getElementById('preview-button');
const frameButton = document.getElementById('frame-button');
const batchButton = document.getElementById('batch-button');
const sheetButton = document.getElementById('sheet-button');
const improveButton = document.getElementById('improve-button');
const fullPipelineButton = document.getElementById('full-pipeline-button');

const latestRun = {
  manifestPath: null,
  outputDir: null,
  plan: null
};

const runScopedFields = [
  form.name,
  form.race,
  form.className,
  form.animationType,
  form.perspective,
  form.frameSize,
  form.request
];

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  await submitAction({
    endpoint: '/api/sprite-plans',
    button: submitButton,
    loadingLabel: 'Creating...',
    idleLabel: 'Create Sprite Plan',
    loadingMessage: 'Saving your sprite plan...'
  });
});

baseSpriteButton.addEventListener('click', async () => {
  await submitAction({
    endpoint: '/api/base-sprites',
    button: baseSpriteButton,
    loadingLabel: 'Generating...',
    idleLabel: 'Generate Base Sprite',
    loadingMessage: 'Generating base sprite reference...'
  });
});

previewButton.addEventListener('click', async () => {
  await submitAction({
    endpoint: '/api/sprite-previews',
    button: previewButton,
    loadingLabel: 'Generating...',
    idleLabel: 'Generate Preview',
    loadingMessage: 'Generating preview image...'
  });
});

frameButton.addEventListener('click', async () => {
  await submitAction({
    endpoint: '/api/frame-previews',
    button: frameButton,
    loadingLabel: 'Generating...',
    idleLabel: 'Generate Frame',
    loadingMessage: 'Generating the selected frame...'
  });
});

batchButton.addEventListener('click', async () => {
  await submitAction({
    endpoint: '/api/animation-batches',
    button: batchButton,
    loadingLabel: 'Generating...',
    idleLabel: 'Generate Animation Batch',
    loadingMessage: 'Generating all frames for the selected animation...'
  });
});

sheetButton.addEventListener('click', async () => {
  await submitAction({
    endpoint: '/api/sprite-sheets',
    button: sheetButton,
    loadingLabel: 'Building...',
    idleLabel: 'Build Sprite Sheet',
    loadingMessage: 'Assembling the sprite sheet from generated frames...'
  });
});

fullPipelineButton.addEventListener('click', async () => {
  await submitAction({
    endpoint: '/api/full-pipelines',
    button: fullPipelineButton,
    loadingLabel: 'Running...',
    idleLabel: 'Run Full Pipeline',
    loadingMessage: 'Running base sprite, animation batch, and sheet export...'
  });
});

improveButton.addEventListener('click', async () => {
  await improvePrompt();
});

refreshStatusButton.addEventListener('click', async () => {
  await refreshServiceStatus();
});

form.animationType.addEventListener('change', () => {
  syncFrameIndexOptions(form.animationType.value);
});

for (const field of runScopedFields) {
  field.addEventListener('change', resetLatestRun);
  field.addEventListener('input', resetLatestRun);
}

syncFrameIndexOptions(form.animationType.value);
refreshServiceStatus();

async function submitAction({ endpoint, button, loadingLabel, idleLabel, loadingMessage }) {
  const payload = buildPayload({
    useExistingRun: endpoint !== '/api/sprite-plans' && endpoint !== '/api/full-pipelines'
  });

  setButtonsDisabled(true);
  button.textContent = loadingLabel;
  emptyState.textContent = loadingMessage;
  emptyState.classList.remove('hidden');
  resultView.classList.add('hidden');

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const data = await response.json();

    if (!response.ok) {
      const error = new Error(data.error || 'Request failed');
      error.baseSpriteManifestPath = data.baseSpriteManifestPath || null;
      error.previewManifestPath = data.previewManifestPath || null;
      error.frameManifestPath = data.frameManifestPath || null;
      error.framesManifestPath = data.framesManifestPath || null;
      error.spriteSheetManifestPath = data.spriteSheetManifestPath || null;
      throw error;
    }

    if (data.manifestPath) {
      latestRun.manifestPath = data.manifestPath;
      latestRun.outputDir = data.outputDir || null;
    }

    if (data.plan) {
      latestRun.plan = data.plan;
    }

    renderPlan(data);
    result.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    renderFailureState(error);
  } finally {
    setButtonsDisabled(false);
    button.textContent = idleLabel;
  }
}

async function improvePrompt() {
  const payload = buildPayload({ useExistingRun: false });

  setButtonsDisabled(true);
  improveButton.textContent = 'Improving...';
  emptyState.textContent = 'Improving your prompt with OpenAI...';
  emptyState.classList.remove('hidden');

  try {
    const response = await fetch('/api/improve-prompt', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to improve prompt');
    }

    form.request.value = data.improved.improved_request;
    renderImproveOutput(data.improved);
    emptyState.textContent = 'Prompt improved. Review it and continue the pipeline.';
    emptyState.classList.remove('hidden');
  } catch (error) {
    emptyState.textContent = buildFriendlyErrorMessage(error.message);
    emptyState.classList.remove('hidden');
  } finally {
    setButtonsDisabled(false);
    improveButton.textContent = 'Improve Prompt';
  }
}

function renderPlan(data) {
  const plan = data.plan || latestRun.plan;

  if (!plan) {
    return;
  }

  latestRun.plan = plan;

  const animationType = plan.character.animationType;
  const animation = plan.sheet.animations[animationType];
  const recipe = plan.prompt.recipe;

  clearContainers([
    identitySummary,
    runSummary,
    sheetSummary,
    animationSummary,
    frameLabels,
    framePlan,
    raceTraits,
    classTraits,
    structuralRules,
    styleRules,
    baseSpriteOutput,
    previewOutput,
    frameOutput,
    batchOutput,
    sheetOutput
  ]);

  appendSummaryLine(identitySummary, 'Name', plan.character.name);
  appendSummaryLine(identitySummary, 'Race', plan.character.race);
  appendSummaryLine(identitySummary, 'Class', plan.character.className);
  appendSummaryLine(identitySummary, 'Animation', plan.character.animationType);
  appendSummaryLine(identitySummary, 'Perspective', plan.character.perspective);
  appendSummaryLine(identitySummary, 'Frame Size', `${plan.character.frameSize}x${plan.character.frameSize}`);

  appendSummaryLine(runSummary, 'Manifest', data.manifestPath || latestRun.manifestPath || 'Not created yet');
  appendSummaryLine(runSummary, 'Output Directory', data.outputDir || latestRun.outputDir || 'Not created yet');
  appendSummaryLine(runSummary, 'Identity Seed', String(plan.seeds.identity));
  appendSummaryLine(runSummary, 'Base Seed', String(plan.seeds.baseSprite));

  appendSummaryLine(sheetSummary, 'Grid', `${plan.sheet.layout.rows}x${plan.sheet.layout.columns}`);
  appendSummaryLine(sheetSummary, 'Directions', plan.sheet.directionOrder.join(', '));
  appendSummaryLine(sheetSummary, 'Padding', `${plan.sheet.layout.padding}px`);
  appendSummaryLine(sheetSummary, 'Frame Width', `${plan.sheet.layout.frameWidth}px`);
  appendSummaryLine(sheetSummary, 'Frame Height', `${plan.sheet.layout.frameHeight}px`);

  appendSummaryLine(animationSummary, 'Type', animationType);
  appendSummaryLine(animationSummary, 'Directions', String(animation.directions));
  appendSummaryLine(animationSummary, 'Frames Per Direction', String(animation.framesPerDirection));
  appendSummaryLine(animationSummary, 'Timing', `${animation.timingFps} FPS`);

  appendTags(frameLabels, animation.frameLabels);
  renderFramePlan(plan.framePlan);
  appendTags(raceTraits, recipe.raceTraits);
  appendTags(classTraits, recipe.classTraits);
  appendTags(structuralRules, recipe.structuralRules);
  appendTags(styleRules, recipe.styleRules);

  renderBaseSpriteOutput(data);
  renderPreviewOutput(data);
  renderFrameOutput(data);
  renderBatchOutput(data);
  renderSheetOutput(data);

  positivePrompt.textContent = plan.prompt.positive;
  negativePrompt.textContent = plan.prompt.negative;
  emptyState.classList.add('hidden');
  resultView.classList.remove('hidden');
}

function renderImproveOutput(improved) {
  improveOutput.innerHTML = '';
  appendSummaryLine(improveOutput, 'Improved Request', improved.improved_request || '');

  if (Array.isArray(improved.notes) && improved.notes.length) {
    appendSummaryLine(improveOutput, 'Notes', improved.notes.join(' | '));
  }

  if (Array.isArray(improved.keywords) && improved.keywords.length) {
    appendSummaryLine(improveOutput, 'Keywords', improved.keywords.join(', '));
  }
}

function renderBaseSpriteOutput(data) {
  appendSummaryLine(
    baseSpriteOutput,
    'Base Sprite Image',
    data.baseSpriteImagePath || 'Not generated in this request'
  );
  appendSummaryLine(
    baseSpriteOutput,
    'Base Sprite Manifest',
    data.baseSpriteManifestPath || 'Not generated in this request'
  );
}

function renderPreviewOutput(data) {
  appendSummaryLine(
    previewOutput,
    'Preview Image',
    data.previewImagePath || 'Not generated in this request'
  );
  appendSummaryLine(
    previewOutput,
    'Preview Manifest',
    data.previewManifestPath || 'Not generated in this request'
  );
}

function renderFrameOutput(data) {
  appendSummaryLine(
    frameOutput,
    'Frame Image',
    data.frameImagePath || 'Not generated in this request'
  );
  appendSummaryLine(
    frameOutput,
    'Frame Manifest',
    data.frameManifestPath || 'Not generated in this request'
  );

  if (data.frame) {
    appendSummaryLine(
      frameOutput,
      'Selected Frame',
      `${data.frame.direction} / ${data.frame.frameIndex} / ${data.frame.frameLabel}`
    );
  }
}

function renderBatchOutput(data) {
  appendSummaryLine(
    batchOutput,
    'Frames Manifest',
    data.framesManifestPath || 'Not generated in this request'
  );

  if (Array.isArray(data.generatedFrames) && data.generatedFrames.length) {
    appendSummaryLine(batchOutput, 'Generated Frames', String(data.generatedFrames.length));
    appendSummaryLine(
      batchOutput,
      'First Frame',
      `${data.generatedFrames[0].direction} / ${data.generatedFrames[0].frameLabel}`
    );
  } else {
    appendSummaryLine(batchOutput, 'Generated Frames', 'Not generated in this request');
  }
}

function renderSheetOutput(data) {
  appendSummaryLine(
    sheetOutput,
    'Sprite Sheet',
    data.spriteSheetPath || 'Not generated in this request'
  );
  appendSummaryLine(
    sheetOutput,
    'Sprite Sheet Manifest',
    data.spriteSheetManifestPath || 'Not generated in this request'
  );
}

function renderFramePlan(framePlanData) {
  appendSummaryLine(framePlan, 'Total Frames', String(framePlanData.totalFrames));
  appendSummaryLine(framePlan, 'Directions', framePlanData.directions.join(', '));

  for (const frame of framePlanData.frames) {
    appendSummaryLine(
      framePlan,
      `${frame.direction} ${frame.frameIndex}`,
      `${frame.frameLabel} -> ${frame.fileName}`
    );
  }
}

function renderFailureState(error) {
  if (
    error.baseSpriteManifestPath ||
    error.previewManifestPath ||
    error.frameManifestPath ||
    error.framesManifestPath ||
    error.spriteSheetManifestPath ||
    latestRun.plan
  ) {
    if (latestRun.plan) {
      renderPlan({
        plan: latestRun.plan,
        manifestPath: latestRun.manifestPath,
        outputDir: latestRun.outputDir,
        baseSpriteManifestPath: error.baseSpriteManifestPath || null,
        previewManifestPath: error.previewManifestPath || null,
        frameManifestPath: error.frameManifestPath || null,
        framesManifestPath: error.framesManifestPath || null,
        spriteSheetManifestPath: error.spriteSheetManifestPath || null
      });
    }
    resultView.classList.remove('hidden');
  } else {
    resultView.classList.add('hidden');
  }

  emptyState.textContent = buildFriendlyErrorMessage(error.message);
  emptyState.classList.remove('hidden');
}

function syncFrameIndexOptions(animationType) {
  const frameSelect = form.frameIndex;
  const maxIndex = animationType === 'walk' ? 3 : 1;
  const currentValue = Number(frameSelect.value || 0);

  frameSelect.innerHTML = '';

  for (let index = 0; index <= maxIndex; index += 1) {
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = String(index);
    frameSelect.appendChild(option);
  }

  frameSelect.value = String(Math.min(currentValue, maxIndex));
}

function buildPayload({ useExistingRun }) {
  return {
    manifestPath: useExistingRun ? latestRun.manifestPath : null,
    name: form.name.value.trim(),
    race: form.race.value,
    className: form.className.value,
    animationType: form.animationType.value,
    direction: form.direction.value,
    frameIndex: Number(form.frameIndex.value),
    perspective: form.perspective.value,
    frameSize: Number(form.frameSize.value),
    request: form.request.value.trim()
  };
}

function resetLatestRun() {
  latestRun.manifestPath = null;
  latestRun.outputDir = null;
  latestRun.plan = null;
}

function appendSummaryLine(container, label, value) {
  const row = document.createElement('div');
  row.className = 'summary-line';
  row.innerHTML = `<span class="summary-label">${label}</span><span>${value}</span>`;
  container.appendChild(row);
}

function appendTags(container, values) {
  for (const value of values) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = value;
    container.appendChild(tag);
  }
}

function clearContainers(containers) {
  for (const container of containers) {
    container.innerHTML = '';
  }
}

function setButtonsDisabled(isDisabled) {
  submitButton.disabled = isDisabled;
  baseSpriteButton.disabled = isDisabled;
  previewButton.disabled = isDisabled;
  frameButton.disabled = isDisabled;
  batchButton.disabled = isDisabled;
  sheetButton.disabled = isDisabled;
  improveButton.disabled = isDisabled;
  fullPipelineButton.disabled = isDisabled;
}

function buildFriendlyErrorMessage(message) {
  if (message.includes('OPENAI_API_KEY is missing')) {
    return 'OpenAI API key is missing in app/.env. Add OPENAI_API_KEY before using Improve Prompt.';
  }

  if (message.includes('OpenAI quota or billing limit reached')) {
    return 'OpenAI respondeu que a cota ou o billing dessa chave foi atingido. Verifique usage e billing no painel antes de usar Improve Prompt.';
  }

  if (message.includes('OpenAI API key is invalid or unauthorized')) {
    return 'A chave da OpenAI foi rejeitada. Confira OPENAI_API_KEY no app/.env.';
  }

  if (message.includes('Stable Diffusion local backend is not running')) {
    return `${message} Example expected URL: http://127.0.0.1:7860`;
  }

  if (message.includes('Missing frame file')) {
    return 'Ainda faltam frames gerados para montar a sprite sheet final.';
  }

  return `Error: ${message}`;
}

async function refreshServiceStatus() {
  refreshStatusButton.disabled = true;
  refreshStatusButton.textContent = 'Refreshing...';

  try {
    const response = await fetch('/api/service-status');
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to refresh service status');
    }

    renderServiceStatus(data.status);
  } catch (error) {
    backendStatusBadge.textContent = 'Unknown';
    backendStatusBadge.className = 'status-badge status-warn';
    backendStatusText.textContent = error.message;
  } finally {
    refreshStatusButton.disabled = false;
    refreshStatusButton.textContent = 'Refresh Status';
  }
}

function renderServiceStatus(status) {
  applyStatus(
    backendStatusBadge,
    backendStatusText,
    status.localBackend.reachable,
    status.localBackend.reachable ? 'Online' : 'Offline',
    status.localBackend.reachable
      ? `${status.localBackend.name} is reachable at ${status.localBackend.url}.`
      : `${status.localBackend.name} is not reachable at ${status.localBackend.url}.`
  );

  applyStatus(
    openAiStatusBadge,
    openAiStatusText,
    status.openai.configured,
    status.openai.configured ? 'Configured' : 'Missing Key',
    status.openai.configured
      ? 'OPENAI_API_KEY is configured for Improve Prompt.'
      : 'OPENAI_API_KEY is missing in app/.env.'
  );

  applyStatus(
    envStatusBadge,
    envStatusText,
    status.env.exists,
    status.env.exists ? 'Found' : 'Missing',
    status.env.exists
      ? `.env found at ${status.env.path}`
      : `.env not found. Create it from app/.env.example`
  );
}

function applyStatus(badge, textNode, isOk, label, description) {
  badge.textContent = label;
  badge.className = `status-badge ${isOk ? 'status-ok' : 'status-warn'}`;
  textNode.textContent = description;
}
