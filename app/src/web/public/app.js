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
const sheetSummary = document.getElementById('sheet-summary');
const animationSummary = document.getElementById('animation-summary');
const frameLabels = document.getElementById('frame-labels');
const framePlan = document.getElementById('frame-plan');
const raceTraits = document.getElementById('race-traits');
const classTraits = document.getElementById('class-traits');
const structuralRules = document.getElementById('structural-rules');
const styleRules = document.getElementById('style-rules');
const improveOutput = document.getElementById('improve-output');
const previewOutput = document.getElementById('preview-output');
const frameOutput = document.getElementById('frame-output');
const positivePrompt = document.getElementById('positive-prompt');
const negativePrompt = document.getElementById('negative-prompt');
const submitButton = document.getElementById('submit-button');
const previewButton = document.getElementById('preview-button');
const frameButton = document.getElementById('frame-button');
const improveButton = document.getElementById('improve-button');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  await submitPlan('/api/sprite-plans', 'Create Sprite Plan', submitButton);
});

previewButton.addEventListener('click', async () => {
  await submitPlan('/api/sprite-previews', 'Generate Preview', previewButton);
});

frameButton.addEventListener('click', async () => {
  await submitPlan('/api/frame-previews', 'Generate Frame', frameButton);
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

syncFrameIndexOptions(form.animationType.value);
refreshServiceStatus();

async function submitPlan(endpoint, defaultLabel, button) {
  const payload = buildPayload();

  submitButton.disabled = true;
  previewButton.disabled = true;
  frameButton.disabled = true;
  improveButton.disabled = true;
  button.textContent = endpoint === '/api/sprite-plans' ? 'Creating...' : 'Generating...';
  emptyState.textContent = 'Saving your sprite plan...';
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
      const error = new Error(data.error || 'Failed to create sprite plan');
      error.previewManifestPath = data.previewManifestPath || null;
      error.frameManifestPath = data.frameManifestPath || null;
      throw error;
    }

    renderPlan(data);
    result.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    renderPreviewOutput({
      previewImagePath: null,
      previewManifestPath: error.previewManifestPath || null,
      outputDir: null
    });
    renderFrameOutput({
      frameImagePath: null,
      frameManifestPath: error.frameManifestPath || null,
      frame: null
    });
    emptyState.textContent = buildFriendlyErrorMessage(error.message);
    emptyState.classList.remove('hidden');
    if (error.previewManifestPath || error.frameManifestPath) {
      resultView.classList.remove('hidden');
    } else {
      resultView.classList.add('hidden');
    }
  } finally {
    submitButton.disabled = false;
    previewButton.disabled = false;
    frameButton.disabled = false;
    improveButton.disabled = false;
    submitButton.textContent = 'Create Sprite Plan';
    previewButton.textContent = 'Generate Preview';
    frameButton.textContent = 'Generate Frame';
  }
}

async function improvePrompt() {
  const payload = buildPayload();

  submitButton.disabled = true;
  previewButton.disabled = true;
  frameButton.disabled = true;
  improveButton.disabled = true;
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
    emptyState.textContent = 'Prompt improved. Review it and then create the sprite plan.';
  } catch (error) {
    emptyState.textContent = buildFriendlyErrorMessage(error.message);
  } finally {
    submitButton.disabled = false;
    previewButton.disabled = false;
    frameButton.disabled = false;
    improveButton.disabled = false;
    improveButton.textContent = 'Improve Prompt';
  }
}

function renderPlan(data) {
  const plan = data.plan;
  const animationType = plan.character.animationType;
  const animation = plan.sheet.animations[animationType];
  const recipe = plan.prompt.recipe;

  identitySummary.innerHTML = '';
  sheetSummary.innerHTML = '';
  animationSummary.innerHTML = '';
  frameLabels.innerHTML = '';
  framePlan.innerHTML = '';
  raceTraits.innerHTML = '';
  classTraits.innerHTML = '';
  structuralRules.innerHTML = '';
  styleRules.innerHTML = '';
  previewOutput.innerHTML = '';
  frameOutput.innerHTML = '';

  appendSummaryLine(identitySummary, 'Name', plan.character.name);
  appendSummaryLine(identitySummary, 'Race', plan.character.race);
  appendSummaryLine(identitySummary, 'Class', plan.character.className);
  appendSummaryLine(identitySummary, 'Animation', plan.character.animationType);
  appendSummaryLine(identitySummary, 'Perspective', plan.character.perspective);
  appendSummaryLine(identitySummary, 'Frame Size', `${plan.character.frameSize}x${plan.character.frameSize}`);

  appendSummaryLine(sheetSummary, 'Grid', `${plan.sheet.layout.rows}x${plan.sheet.layout.columns}`);
  appendSummaryLine(sheetSummary, 'Directions', plan.sheet.directionOrder.join(', '));
  appendSummaryLine(sheetSummary, 'Animation', plan.character.animationType);
  appendSummaryLine(sheetSummary, 'Frames', `${animation.framesPerDirection} per direction`);
  appendSummaryLine(sheetSummary, 'Padding', `${plan.sheet.layout.padding}px`);
  appendSummaryLine(sheetSummary, 'Timing', `${animation.timingFps} FPS`);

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

  renderPreviewOutput(data);
  renderFrameOutput(data);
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

function renderPreviewOutput(data) {
  if (!previewOutput) {
    return;
  }

  previewOutput.innerHTML = '';

  if (data.previewImagePath) {
    appendSummaryLine(previewOutput, 'Preview Image', data.previewImagePath);
  } else {
    appendSummaryLine(previewOutput, 'Preview Image', 'Not generated in this request');
  }

  if (data.previewManifestPath) {
    appendSummaryLine(previewOutput, 'Preview Manifest', data.previewManifestPath);
  } else {
    appendSummaryLine(previewOutput, 'Preview Manifest', 'Not generated in this request');
  }

  if (data.outputDir) {
    appendSummaryLine(previewOutput, 'Output Directory', data.outputDir);
  }
}

function renderFrameOutput(data) {
  if (!frameOutput) {
    return;
  }

  frameOutput.innerHTML = '';

  if (data.frameImagePath) {
    appendSummaryLine(frameOutput, 'Frame Image', data.frameImagePath);
  } else {
    appendSummaryLine(frameOutput, 'Frame Image', 'Not generated in this request');
  }

  if (data.frameManifestPath) {
    appendSummaryLine(frameOutput, 'Frame Manifest', data.frameManifestPath);
  } else {
    appendSummaryLine(frameOutput, 'Frame Manifest', 'Not generated in this request');
  }

  if (data.frame) {
    appendSummaryLine(
      frameOutput,
      'Selected Frame',
      `${data.frame.direction} / ${data.frame.frameIndex} / ${data.frame.frameLabel}`
    );
  }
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

function buildPayload() {
  return {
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
