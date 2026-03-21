'use strict';

const { createOpenAiClient } = require('./createOpenAiClient');

async function improveSpritePrompt({ config, input }) {
  const client = createOpenAiClient(config.openAiApiKey);
  let response;

  try {
    response = await client.responses.create({
      model: 'gpt-5.2',
      instructions: [
        'You are the prompt director for a pixel art sprite generation pipeline.',
        'Your role is to improve user prompts before they are sent to Stable Diffusion.',
        'Focus on top-down RPG readability, true pixel art constraints, dark fantasy mood, and technical clarity.',
        'Use these game references for direction: Halls of Torment, Vampire Survivors, Brotato, Soulstone Survivors, and 20 Minutes Till Dawn.',
        'The final mood should lean darker, with a Diablo-like dark fantasy atmosphere, while preserving readability during gameplay.',
        'Favor strong silhouette, readable weapons, limited palette, hard edges, and survivors-like combat clarity.',
        'Respect the selected animation type explicitly.',
        'If animationType is idle, optimize for stable readable resting poses with subtle motion only.',
        'If animationType is walk, optimize for locomotion readability and cyclical movement.',
        'If animationType is hurt, optimize for impact and recovery poses, not attack poses.',
        'Do not drift into splash art, realism, painterly rendering, blur, gradients, or anti-aliased art.',
        'Return strict JSON only with keys: improved_request, notes, keywords.',
        'notes must be an array of short strings.',
        'keywords must be an array of short strings.',
        'Do not include markdown fences.'
      ].join(' '),
      input: buildImproverInput(input)
    });
  } catch (error) {
    if (error.status === 429) {
      const friendlyError = new Error('OpenAI quota or billing limit reached for prompt improvement');
      friendlyError.code = 'OPENAI_QUOTA';
      throw friendlyError;
    }

    if (error.status === 401) {
      const friendlyError = new Error('OpenAI API key is invalid or unauthorized');
      friendlyError.code = 'OPENAI_AUTH';
      throw friendlyError;
    }

    throw error;
  }

  const text = String(response.output_text || '').trim();

  if (!text) {
    const error = new Error('OpenAI returned an empty response');
    error.code = 'OPENAI_EMPTY_RESPONSE';
    throw error;
  }

  try {
    return JSON.parse(text);
  } catch {
    const error = new Error('OpenAI returned invalid JSON for prompt improvement');
    error.code = 'OPENAI_INVALID_JSON';
    throw error;
  }
}

function buildImproverInput(input) {
  return JSON.stringify({
    goal: 'Improve a user request for a dark fantasy top-down pixel art sprite system',
    references: [
      'Halls of Torment',
      'Vampire Survivors',
      'Brotato',
      'Soulstone Survivors',
      '20 Minutes Till Dawn'
    ],
    moodTarget: 'dark fantasy with Diablo-like atmosphere',
    constraints: {
      animationGuidance: {
        idle: 'stable resting pose, subtle motion, readable idle loop',
        walk: 'cyclical locomotion, clear silhouette while moving',
        hurt: 'impact and recovery frames, damaged reaction, no attack pose'
      },
      style: [
        'true pixel art',
        'top-down RPG perspective',
        'readable silhouette',
        'hard edges',
        'limited color palette',
        'transparent background',
        'survivors-like gameplay readability',
        'dark fantasy visual tone'
      ],
      avoid: [
        'blur',
        'anti-aliasing',
        'smooth shading',
        'gradients',
        'photorealistic rendering',
        'splash art composition',
        'painterly mood'
      ],
      sheet: {
        directions: 4,
        walkFramesPerDirection: 4,
        directionOrder: ['down', 'left', 'right', 'up']
      }
    },
    request: input.request,
    character: {
      name: input.name,
      race: input.race,
      className: input.className,
      animationType: input.animationType,
      perspective: input.perspective,
      frameSize: input.frameSize
    }
  });
}

module.exports = {
  improveSpritePrompt
};
