'use strict';

function buildAnimationSpec(animationType, frameSize) {
  const base = {
    directionOrder: ['down', 'left', 'right', 'up'],
    layout: {
      frameWidth: frameSize,
      frameHeight: frameSize,
      padding: 6
    }
  };

  if (animationType === 'idle') {
    return {
      ...base,
      type: 'idle',
      layout: {
        ...base.layout,
        rows: 4,
        columns: 2,
        totalFrames: 8
      },
      animation: {
        name: 'idle',
        directions: 4,
        framesPerDirection: 2,
        timingFps: 6,
        frameLabels: ['idle-a', 'idle-b']
      }
    };
  }

  if (animationType === 'hurt') {
    return {
      ...base,
      type: 'hurt',
      layout: {
        ...base.layout,
        rows: 4,
        columns: 2,
        totalFrames: 8
      },
      animation: {
        name: 'hurt',
        directions: 4,
        framesPerDirection: 2,
        timingFps: 8,
        frameLabels: ['hurt-impact', 'hurt-recover']
      }
    };
  }

  return {
    ...base,
    type: 'walk',
    layout: {
      ...base.layout,
      rows: 4,
      columns: 4,
      totalFrames: 16
    },
    animation: {
      name: 'walk',
      directions: 4,
      framesPerDirection: 4,
      timingFps: 8,
      frameLabels: ['contact-right', 'passing', 'contact-left', 'passing-mirror']
    }
  };
}

module.exports = {
  buildAnimationSpec
};
