'use strict';

function getPlannedFrame(framePlan, direction, frameIndex) {
  const numericIndex = Number(frameIndex);

  const frame = framePlan.frames.find((item) => (
    item.direction === direction && item.frameIndex === numericIndex
  ));

  if (!frame) {
    const error = new Error(`Frame not found for direction "${direction}" and frameIndex "${frameIndex}"`);
    error.code = 'FRAME_NOT_FOUND';
    throw error;
  }

  return frame;
}

module.exports = {
  getPlannedFrame
};
