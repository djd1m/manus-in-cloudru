#!/usr/bin/env python3
"""Launch a configured CLI; keep gateway and FM credentials out of config files."""
import json
import os
from pathlib import Path
import secrets
import shutil
import signal
import subprocess
import sys
import time
import urllib.request
from configure import configure


def main():
    runtime = os.environ.get('E2B_AGENT_RUNTIME', '')
    if not runtime:
        runtime = Path('/opt/e2b-agent/runtime').read_text().strip()
    if runtime not in ('codex', 'claude-code', 'opencode', 'hermes'):
        raise ValueError('Unknown image runtime')
    if not os.environ.get('FM_API_KEY'):
        raise ValueError('FM_API_KEY is required at launch')
    target = Path.home() / '.local/share/e2b-agent' / runtime
    env = dict(os.environ)
    identity = {'runtime':runtime, 'model':env.get('FM_MODEL'),
                'base':env.get('FM_BASE_URL','https://foundation-models.api.cloud.ru/v1'),
                'context':env.get('FM_CONTEXT_LENGTH')}
    if target.exists():
        if target.is_symlink() or json.loads((target/'profile.json').read_text()) != identity:
            raise ValueError('Managed runtime profile mismatch')
        env.update(json.loads((target/'runtime-env.json').read_text()))
    else:
        env.update(configure(runtime, target))
        (target/'profile.json').write_text(json.dumps(identity)+'\n')
        (target/'profile.json').chmod(0o600)
    if runtime == 'hermes' and env.get('E2B_SKILLS_DIR'):
        source = Path(env['E2B_SKILLS_DIR']).resolve(strict=True)
        if not source.is_dir() or any(p.is_symlink() for p in source.rglob('*')):
            raise ValueError('Skills must be a supplied directory without symlinks')
        shutil.copytree(source, target / 'skills', dirs_exist_ok=True)
    gateway = None
    cli = None

    def stop(process):
        if process is not None and process.poll() is None:
            os.killpg(process.pid, signal.SIGTERM)
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid, signal.SIGKILL)
                process.wait()

    def cancelled(signum, frame):
        stop(cli)
        stop(gateway)
        raise SystemExit(128 + signum)

    signal.signal(signal.SIGTERM, cancelled)
    signal.signal(signal.SIGINT, cancelled)
    try:
        if runtime == 'claude-code':
            env['ANTHROPIC_AUTH_TOKEN'] = env.pop('FM_API_KEY')
            for name in ('ANTHROPIC_API_KEY', 'CLAUDE_CODE_OAUTH_TOKEN'):
                env.pop(name, None)
        if runtime == 'codex':
            env['FM_GATEWAY_KEY'] = 'sk-' + secrets.token_hex(24)
            gateway = subprocess.Popen(
                ['/opt/fm-gateway/bin/litellm', '--config', str(target / 'gateway.yaml'),
                 '--host', '127.0.0.1', '--port', '4000'],
                env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                start_new_session=True,
            )
            ready = False
            # Bypass inherited proxy for a loopback-only readiness probe.
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            for _ in range(120):
                if gateway.poll() is not None:
                    raise RuntimeError('Gateway exited before readiness')
                try:
                    request = urllib.request.Request('http://127.0.0.1:4000/health/liveliness',
                        headers={'Authorization': 'Bearer ' + env['FM_GATEWAY_KEY']})
                    with opener.open(request, timeout=1) as response:
                        ready = response.status == 200
                    if ready:
                        break
                except OSError:
                    pass
                time.sleep(0.5)
            if not ready:
                raise RuntimeError('Gateway readiness timed out')
            # Only the gateway needs the dedicated FM credential in its env.
            env.pop('FM_API_KEY', None)
        executable = {'claude-code': 'claude'}.get(runtime, runtime)
        cli = subprocess.Popen([executable, *sys.argv[1:]], env=env, start_new_session=True)
        return cli.wait()
    finally:
        stop(cli)
        stop(gateway)


if __name__ == '__main__':
    try:
        result = main()
    except (ValueError, RuntimeError, OSError):
        # Do not render exception values: upstream errors may include secrets.
        print('Agent launch failed; check runtime inputs and gateway readiness.', file=sys.stderr)
        result = 1
    sys.exit(result)
