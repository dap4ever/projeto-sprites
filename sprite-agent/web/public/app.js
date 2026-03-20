const state = {
  sessionId: null,
  variant: 1,
  imageProvider: 'google',
};

const backendStatus = document.getElementById('backendStatus');
const aiStatus = document.getElementById('aiStatus');
const conceptForm = document.getElementById('conceptForm');
const conceptBoard = document.getElementById('conceptBoard');
const variantPicker = document.getElementById('variantPicker');
const animationForm = document.getElementById('animationForm');
const generationStatus = document.getElementById('generationStatus');
const outputLinks = document.getElementById('outputLinks');
const generateButton = document.getElementById('generateButton');
const baseModelSelect = document.getElementById('baseModelSelect');
const imageProviderSelect = document.getElementById('imageProviderSelect');
const promptGuide = document.getElementById('promptGuide');

bootstrap();

imageProviderSelect.addEventListener('change', syncProviderUi);

conceptForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  generationStatus.textContent = 'Gerando concepts. Isso pode levar alguns minutos.';
  outputLinks.innerHTML = '';
  conceptBoard.classList.remove('empty');
  conceptBoard.innerHTML = '<div class="loading-box">Gerando 4 conceitos... aguarde.</div>';
  promptGuide.hidden = true;
  promptGuide.innerHTML = '';
  conceptForm.querySelector('button[type="submit"]').disabled = true;

  const formData = new FormData(conceptForm);
  try {
    const response = await fetch('/api/concepts', {
      method: 'POST',
      body: formData,
    });
    const data = await response.json();

    if (!data.ok) {
      generationStatus.textContent = data.error || 'Falha ao gerar concepts.';
      conceptBoard.innerHTML = '<div class="loading-box">Falha ao gerar preview.</div>';
      return;
    }

    state.sessionId = data.sessionId;
    state.variant = 1;
    state.imageProvider = imageProviderSelect.value;
    generateButton.disabled = false;
    conceptBoard.innerHTML = `<img src="${data.conceptSheetUrl}?t=${Date.now()}" alt="Concept board" />`;
    renderVariants(data.variants || []);
    renderPromptGuide(data.promptGuide);
    generationStatus.textContent = 'Escolha uma variante e gere as animacoes.';
  } catch (error) {
    generationStatus.textContent = `Erro ao gerar concepts: ${error.message}`;
    conceptBoard.innerHTML = '<div class="loading-box">Erro ao conectar com o servidor.</div>';
  } finally {
    conceptForm.querySelector('button[type="submit"]').disabled = false;
  }
});

animationForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!state.sessionId) return;

  const selected = [...animationForm.querySelectorAll('input[name="animation"]:checked')]
    .map((checkbox) => ({
      name: checkbox.value,
      frames: Number(animationForm.querySelector(`[name="${checkbox.value}Frames"]`).value),
    }));

  if (selected.length === 0) {
    generationStatus.textContent = 'Escolha pelo menos uma animacao.';
    return;
  }

  generationStatus.textContent = 'Gerando animacoes selecionadas...';
  outputLinks.innerHTML = '';
  generateButton.disabled = true;

  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: state.sessionId,
        variant: state.variant,
        animations: selected,
      }),
    });
    const data = await response.json();

    if (!data.ok) {
      generationStatus.textContent = data.error || 'Falha ao gerar animacoes.';
      return;
    }

    generationStatus.textContent = 'Geracao concluida.';
    outputLinks.innerHTML = data.outputs.map((output) =>
      `<a href="${output.manifestPath}" target="_blank" rel="noreferrer">${output.animationName}: abrir manifest</a>`
    ).join('');
  } catch (error) {
    generationStatus.textContent = `Erro ao gerar animacoes: ${error.message}`;
  } finally {
    generateButton.disabled = false;
  }
});

async function bootstrap() {
  const response = await fetch('/api/bootstrap');
  const data = await response.json();

  state.imageProvider = data.imageProvider || 'google';
  imageProviderSelect.value = state.imageProvider;
  renderModelOptions(data.models || []);
  syncProviderUi();

  if (!data.backend?.ok) {
    backendStatus.textContent = `Provider indisponivel: ${data.backend?.selected || 'desconhecido'}`;
  } else {
    backendStatus.textContent = buildBackendStatus(data.backend);
  }

  aiStatus.textContent = buildAiStatus(data);
}

function buildBackendStatus(backend) {
  const selected = backend?.selected || 'google';
  if (selected === 'google') {
    return `Google Image pronto (${backend.google?.model || 'modelo padrao'}).`;
  }

  return backend.sdnext?.ok
    ? `SD.Next pronto em ${backend.sdnext.baseUrl}`
    : `SD.Next offline: ${backend.sdnext?.error || 'desconhecido'}`;
}

function buildAiStatus(data) {
  const parts = [];

  if (data.openai?.configured) {
    parts.push(`OpenAI ativo para direcao de prompt (${data.openai.model}).`);
  } else if (data.gemini?.configured) {
    parts.push(`Gemini ativo para direcao de prompt (${data.gemini.model}).`);
  } else {
    parts.push('Nenhum diretor de prompt ativo. O prompt sera usado quase cru.');
  }

  if (data.backend?.google?.ok) {
    parts.push(`Google image disponivel (${data.backend.google.model}).`);
  }

  if (data.backend?.sdnext?.ok) {
    parts.push(`SD.Next disponivel em ${data.backend.sdnext.baseUrl}.`);
  }

  return parts.join(' ');
}

function syncProviderUi() {
  const isSdNext = imageProviderSelect.value === 'sdnext';
  baseModelSelect.disabled = !isSdNext;
  if (!isSdNext) {
    baseModelSelect.value = '';
  }
}

function renderVariants(variants) {
  variantPicker.innerHTML = variants.map((variant) => `
    <button
      type="button"
      class="variant-chip ${variant.id === state.variant ? 'active' : ''}"
      data-variant="${variant.id}"
    >
      ${variant.id}. ${variant.label}
    </button>
  `).join('');

  variantPicker.querySelectorAll('.variant-chip').forEach((button) => {
    button.addEventListener('click', () => {
      state.variant = Number(button.dataset.variant);
      renderVariants(variants);
      generationStatus.textContent = `Variante ${state.variant} selecionada.`;
    });
  });
}

function renderModelOptions(models) {
  baseModelSelect.innerHTML = [
    '<option value="">Automatico</option>',
    ...models.map((model) => `<option value="${escapeHtml(model.value)}">${escapeHtml(model.title)}</option>`),
  ].join('');
}

function renderPromptGuide(guide) {
  if (!guide || !guide.prompt) {
    promptGuide.hidden = true;
    promptGuide.innerHTML = '';
    return;
  }

  const notes = Array.isArray(guide.notes) && guide.notes.length > 0
    ? `<div class="prompt-guide-notes">${guide.notes.map((note) => `<span>${escapeHtml(note)}</span>`).join('')}</div>`
    : '';

  const sourceLabel = guide.provider === 'openai'
    ? 'Prompt refinado pelo OpenAI'
    : guide.provider === 'gemini' || guide.used
      ? 'Prompt refinado pelo Gemini'
      : 'Prompt usado';

  promptGuide.hidden = false;
  promptGuide.innerHTML = `
    <strong>${sourceLabel}</strong>
    <p>${escapeHtml(guide.prompt)}</p>
    ${guide.paletteHint ? `<p>Paleta sugerida: ${escapeHtml(guide.paletteHint)}</p>` : ''}
    ${notes}
  `;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
