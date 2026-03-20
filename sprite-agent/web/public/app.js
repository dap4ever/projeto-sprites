const state = {
  sessionId: null,
  variant: 1,
};

const backendStatus = document.getElementById('backendStatus');
const conceptForm = document.getElementById('conceptForm');
const conceptBoard = document.getElementById('conceptBoard');
const variantPicker = document.getElementById('variantPicker');
const animationForm = document.getElementById('animationForm');
const generationStatus = document.getElementById('generationStatus');
const outputLinks = document.getElementById('outputLinks');
const generateButton = document.getElementById('generateButton');

bootstrap();

conceptForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  generationStatus.textContent = 'Gerando concepts. Isso pode levar alguns minutos no backend local.';
  outputLinks.innerHTML = '';
  conceptBoard.classList.remove('empty');
  conceptBoard.innerHTML = '<div class="loading-box">Gerando 4 conceitos... aguarde.</div>';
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
    generateButton.disabled = false;
    conceptBoard.innerHTML = `<img src="${data.conceptSheetUrl}?t=${Date.now()}" alt="Concept board" />`;
    renderVariants(data.variants || []);
    generationStatus.textContent = 'Escolha uma variante e gere as animações.';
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
    generationStatus.textContent = 'Escolha pelo menos uma animação.';
    return;
  }

  generationStatus.textContent = 'Gerando animações selecionadas...';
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
      generationStatus.textContent = data.error || 'Falha ao gerar animações.';
      return;
    }

    generationStatus.textContent = 'Geração concluída.';
    outputLinks.innerHTML = data.outputs.map((output) =>
      `<a href="${output.manifestPath}" target="_blank" rel="noreferrer">${output.animationName}: abrir manifest</a>`
    ).join('');
  } catch (error) {
    generationStatus.textContent = `Erro ao gerar animações: ${error.message}`;
  } finally {
    generateButton.disabled = false;
  }
});

async function bootstrap() {
  const response = await fetch('/api/bootstrap');
  const data = await response.json();

  if (!data.backend?.ok) {
    backendStatus.textContent = `Backend offline: ${data.backend?.error || 'desconhecido'}`;
    return;
  }

  backendStatus.textContent = `Backend pronto em ${data.backend.baseUrl}`;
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
