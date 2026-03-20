'use strict';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta';

function isGeminiConfigured() {
  return Boolean(String(process.env.GEMINI_API_KEY || '').trim());
}

async function enhancePixelPrompt(input) {
  const originalPrompt = String(input?.prompt || '').trim();
  const characterName = String(input?.characterName || 'character').trim() || 'character';
  const pixelSize = Number(input?.pixelSize || 64);
  const colorCount = Number(input?.colorCount || 8);

  if (!originalPrompt) {
    return {
      ok: false,
      used: false,
      prompt: '',
      originalPrompt: '',
      reason: 'empty_prompt',
    };
  }

  if (!isGeminiConfigured()) {
    return {
      ok: true,
      used: false,
      prompt: originalPrompt,
      originalPrompt,
      reason: 'gemini_not_configured',
    };
  }

  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  const model = String(process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const response = await fetch(`${GEMINI_API_URL}/models/${model}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: buildPromptRequest({
                characterName,
                originalPrompt,
                pixelSize,
                colorCount,
                demographic: input?.demographic,
                presentation: input?.presentation,
              }),
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${errorText.slice(0, 300)}`);
  }

  const data = await response.json();
  const rawText = extractTextResponse(data);
  const parsed = parseJsonBlock(rawText);
  const enhancedPrompt = String(parsed?.enhancedPrompt || '').trim() || originalPrompt;

  return {
    ok: true,
    used: true,
    model,
    prompt: enhancedPrompt,
    originalPrompt,
    paletteHint: String(parsed?.paletteHint || '').trim(),
    notes: Array.isArray(parsed?.notes) ? parsed.notes.map((item) => String(item).trim()).filter(Boolean) : [],
    rawText,
  };
}

function buildPromptRequest(input) {
  return [
    'You are helping a local pixel art generator produce clearer prompts for retro game sprites.',
    'Return valid JSON only, with keys: enhancedPrompt, paletteHint, notes.',
    'enhancedPrompt must be one sentence, concise, literal, and optimized for pixel art sprite generation.',
    'paletteHint must be a short palette suggestion.',
    'notes must be an array with up to 3 short production notes.',
    'Do not include markdown fences.',
    `Character name: ${input.characterName}`,
    `User prompt: ${input.originalPrompt}`,
    `Target sprite size: ${input.pixelSize}x${input.pixelSize}`,
    `Target color count: about ${input.colorCount} colors`,
    `Demographic: ${String(input.demographic || 'adult')}`,
    `Presentation: ${String(input.presentation || 'neutral')}`,
    'Preserve the original subject exactly. Do not invent a new genre, role, object, or setting.',
    'Avoid poetic wording, cinematic language, or exaggerated embellishment.',
    'Keep the final prompt suitable for a single readable character sprite with strong silhouette and retro game clarity.',
  ].join('\n');
}

function extractTextResponse(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) {
    return '';
  }

  return parts
    .map((part) => String(part?.text || ''))
    .join('\n')
    .trim();
}

function parseJsonBlock(text) {
  const raw = String(text || '').trim();
  if (!raw) return {};

  try {
    return JSON.parse(raw);
  } catch (_error) {
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1));
      } catch (_innerError) {
        return {};
      }
    }
  }

  return {};
}

module.exports = {
  enhancePixelPrompt,
  isGeminiConfigured,
};
