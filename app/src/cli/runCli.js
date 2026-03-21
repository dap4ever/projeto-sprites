'use strict';

const { formatBanner } = require('../core/formatBanner');
const { runDoctor } = require('../core/runDoctor');
const { runSpritePipeline } = require('../pipelines/runSpritePipeline');
const { startServer } = require('../web/server');

async function runCli(args) {
  console.log(formatBanner());

  const [command = 'help', ...rest] = args;

  if (command === 'doctor') {
    await runDoctor();
    return;
  }

  if (command === 'sprite') {
    await runSpritePipeline(rest);
    return;
  }

  if (command === 'sprite:create') {
    await runSpritePipeline(rest);
    return;
  }

  if (command === 'web') {
    startServer();
    return;
  }

  printHelp();
}

function printHelp() {
  console.log('Commands:');
  console.log('  doctor               Check local environment');
  console.log('  sprite <character>   Create a sprite generation plan');
  console.log('  sprite:create <character>  Create a sprite generation plan');
  console.log('  web                  Start the browser UI');
}

module.exports = {
  runCli
};
