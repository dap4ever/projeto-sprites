'use strict';

function buildFramePlan({ character, sheet }) {
  const animationType = character.animationType;
  const animation = sheet.animations[animationType];
  const directions = sheet.directionOrder;
  const frames = [];

  for (const direction of directions) {
    for (let index = 0; index < animation.framesPerDirection; index += 1) {
      frames.push({
        animationType,
        direction,
        frameIndex: index,
        frameLabel: animation.frameLabels[index],
        fileName: buildFrameFileName(animationType, direction, index, animation.frameLabels[index])
      });
    }
  }

  return {
    totalFrames: frames.length,
    directions,
    animationType,
    frames
  };
}

function buildFrameFileName(animationType, direction, frameIndex, frameLabel) {
  const safeLabel = String(frameLabel).replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
  return `${animationType}-${direction}-${String(frameIndex).padStart(2, '0')}-${safeLabel}.png`;
}

module.exports = {
  buildFramePlan
};
