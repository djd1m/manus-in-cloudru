import { spawn } from 'node:child_process';

const [workspace, script] = process.argv.slice(2);
if (!workspace || !script) throw new Error('Usage: run-workspace.mjs <workspace> <script>');

const child = spawn('npm', ['run', script, '-w', workspace], { stdio: 'inherit', env: process.env });
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => child.kill(signal));
}
child.once('exit', (code, signal) => {
  process.exitCode = signal ? 128 + (signal === 'SIGINT' ? 2 : 15) : (code ?? 1);
});
