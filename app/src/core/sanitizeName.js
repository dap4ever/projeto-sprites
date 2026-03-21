'use strict';

function sanitizeName(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
}

module.exports = {
  sanitizeName
};
