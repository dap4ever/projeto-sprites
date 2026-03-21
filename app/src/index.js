'use strict';

const { runCli } = require('./cli/runCli');

runCli(process.argv.slice(2)).catch((error) => {
  console.error(`\n[error] ${error.message}`);
  process.exit(1);
});
