'use strict';

function buildFramePrompt(plan, frame) {
  const directionPrompt = getDirectionPrompt(frame.direction);
  const motionPrompt = getMotionPrompt(plan.character.animationType, frame.frameLabel);

  return [
    plan.prompt.positive,
    directionPrompt,
    motionPrompt,
    `frame label ${frame.frameLabel}`,
    `frame index ${frame.frameIndex}`,
    'consistent character identity',
    'consistent weapon placement',
    'consistent outfit silhouette'
  ].join(', ');
}

function getDirectionPrompt(direction) {
  if (direction === 'down') return 'character facing down toward the player';
  if (direction === 'left') return 'character facing left';
  if (direction === 'right') return 'character facing right';
  return 'character facing up, back view';
}

function getMotionPrompt(animationType, frameLabel) {
  if (animationType === 'idle') {
    return frameLabel === 'idle-a'
      ? 'stable idle pose with subtle breathing motion'
      : 'idle variation with minimal body shift';
  }

  if (animationType === 'hurt') {
    return frameLabel === 'hurt-impact'
      ? 'impact pose from taking damage'
      : 'recovery pose after being hit';
  }

  if (frameLabel === 'contact-right') return 'walk contact pose with right-side step emphasis';
  if (frameLabel === 'contact-left') return 'walk contact pose with left-side step emphasis';
  if (frameLabel === 'passing') return 'walk passing pose with centered stride';
  return 'walk passing mirror pose with centered stride';
}

module.exports = {
  buildFramePrompt
};
