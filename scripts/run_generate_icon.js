const { spawn } = require('child_process');
const electronPath = require('electron');

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

console.log('Spawning electron executable without ELECTRON_RUN_AS_NODE:', electronPath);
const child = spawn(electronPath, ['scripts/generate_icon_runner.js'], {
  stdio: 'inherit',
  env,
});
child.on('close', code => {
  console.log('Electron process exited with code:', code);
  process.exit(code);
});
