'use strict';

function buildRunStamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

module.exports = {
  buildRunStamp
};
