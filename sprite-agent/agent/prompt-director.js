'use strict';

const { enhancePixelPrompt: enhanceWithGemini, isGeminiConfigured } = require('./gemini-enhancer');

function isOpenAIConfigured() {
  return Boolean(String(process.env.OPENAI_API_KEY || '').trim());
}

async function enhancePixelPrompt(input) {
  if (isOpenAIConfigured()) {
    try {
      return await enhanceWithOpenAI(input);
    } catch (_error) {
      // Fall back to Gemini below.
    }
  }

  if (isGeminiConfigured()) {
    return enhanceWithGemini(input);
  }

  return {
    ok: true,
    used: false,
    provider: 'none',
    prompt: String(input?.prompt || '').trim(),
    originalPrompt: String(input?.prompt || '').trim(),
    paletteHint: '',
    notes: [],
  };
}

async function enhanceWithOpenAI(input) {
  const originalPrompt = String(input?.prompt || '').trim();
  const model = String(process.env.OPENAI_TEXT_MODEL || 'gpt-5-nano').trim();
  const apiKey = String(process.env.OPENAI_API_KEY || '').trim();

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'system',
          content: [
            'You improve prompts for pixel art sprite generation.',
            'Return JSON only with keys: enhancedPrompt, paletteHint, notes.',
            'Keep the original subject exactly.',
            'Do not invent a new theme, genre, or item.',
            'Use literal, production-oriented wording.',
            'notes must contain at most 3 short strings.',
          ].join(' '),
        },
        {
          role: 'user',
          content: [
            `Character name: ${String(input?.characterName || 'character')}`,
            `Prompt: ${originalPrompt}`,
            `Target size: ${Number(input?.pixelSize || 64)}x${Number(input?.pixelSize || 64)}`,
            `Color count: about ${Number(input?.colorCount || 8)} colors`,
            `Demographic: ${String(input?.demographic || 'adult')}`,
            `Presentation: ${String(input?.presentation || 'neutral')}`,
          ].join('\n'),
        },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI request failed: ${response.status} ${errorText.slice(0, 300)}`);
  }

  const data = await response.json();
  const rawText = String(data?.choices?.[0]?.message?.content || '').trim();
  const parsed = parseJsonBlock(rawText);

  return {
    ok: true,
    used: true,
    provider: 'openai',
    model,
    prompt: String(parsed?.enhancedPrompt || originalPrompt).trim(),
    originalPrompt,
    paletteHint: String(parsed?.paletteHint || '').trim(),
    notes: Array.isArray(parsed?.notes) ? parsed.notes.map((item) => String(item).trim()).filter(Boolean) : [],
    rawText,
  };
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
  isOpenAIConfigured,
};
