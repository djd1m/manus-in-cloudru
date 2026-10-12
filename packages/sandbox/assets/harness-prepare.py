#!/usr/bin/env python3
"""Keyless, managed Claude preparation. Invoked only inside a fresh sandbox."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import selectors
import time
import signal
import hashlib
import stat
import tempfile

PROTECTED = re.compile(r'^(FM_|ANTHROPIC_|CLAUDE_|E2B_|BASH_ENV$|ENV$|PYTHON|NODE_|LD_|DYLD_|HOME$)')
PROFILE = Path.home() / '.local/share/e2b-agent/claude-code'
WORK_DIR = Path('/tmp')
IDENTITY = lambda env: {'runtime': 'claude-code', 'model': env.get('FM_MODEL'),
    'base': env.get('FM_BASE_URL', 'https://foundation-models.api.cloud.ru/v1'),
    'context': env.get('FM_CONTEXT_LENGTH')}


def profile_state(root):
    state = {}
    for path in [root, *sorted(root.rglob('*'))]:
        info = path.lstat()
        relative = str(path.relative_to(root))
        if stat.S_ISDIR(info.st_mode):
            if path == root:
                state[relative] = ('directory', info.st_mode & 0o777)
        elif stat.S_ISREG(info.st_mode) and info.st_size <= 1024 * 1024:
            if path.name in ('runtime-env.json', 'profile.json') and path.parent == root:
                state[relative] = ('file', info.st_mode & 0o777, hashlib.sha256(path.read_bytes()).hexdigest())
        else:
            raise ValueError('Managed profile contains an unsafe entry')
    return state


def prepare(recipe, result_path, configurator_path='/opt/e2b-agent/configure.py', workspace=Path('/workspace')):
    import importlib.util
    if os.environ.get('FM_API_KEY'):
        raise ValueError('Preparation must be keyless')
    spec = importlib.util.spec_from_file_location('e2b_configure', configurator_path)
    if spec is None or spec.loader is None:
        raise ValueError('Configurator missing')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    if PROFILE.exists():
        raise ValueError('Profile already exists')
    managed_env = module.configure('claude-code', PROFILE)
    marker = PROFILE / 'profile.json'
    marker.write_text(json.dumps(IDENTITY(os.environ)) + '\n')
    marker.chmod(0o600)
    if managed_env != json.loads((PROFILE / 'runtime-env.json').read_text()):
        raise ValueError('Managed environment mismatch')
    managed_profile = profile_state(PROFILE)
    cwd = Path(recipe['cwd']).resolve(strict=True)
    if cwd != workspace and workspace not in cwd.parents:
        raise ValueError('Working directory outside workspace')
    diagnostics = tempfile.TemporaryDirectory(prefix='manus-recipe-', dir=WORK_DIR)
    try:
        diagnostic_dir = Path(diagnostics.name)
        script = 'set -e\nset -o pipefail\ncd -- ' + json.dumps(str(cwd)) + '\n'
        for index, step in enumerate(recipe['steps']):
            script += '\n' + step + '\n'
            script += f'printf "%d\\n" {index + 1} > ' + json.dumps(str(WORK_DIR / 'manus-recipe-step')) + '\n'
        script += 'pwd -P > ' + json.dumps(str(diagnostic_dir / 'cwd')) + '\n'
        script += 'env -0 > ' + json.dumps(str(diagnostic_dir / 'env')) + '\n'
        command = WORK_DIR / 'manus-recipe.sh'
        command.write_text(script)
        command.chmod(0o700)
        env = {key: value for key, value in os.environ.items() if key not in ('BASH_ENV', 'ENV')}
        env.update(managed_env)
        with subprocess.Popen(['/bin/bash', str(command)], cwd=cwd, env=env,
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, start_new_session=True) as proc:
            buffer = bytearray()
            total = 0
            selector = selectors.DefaultSelector()
            selector.register(proc.stdout, selectors.EVENT_READ)
            limit = time.monotonic() + recipe['timeoutMs'] / 1000
            log_file = (WORK_DIR / 'manus-recipe-log').open('wb')
            while proc.poll() is None or selector.get_map():
                if time.monotonic() >= limit:
                    os.killpg(proc.pid, signal.SIGKILL)
                    proc.wait()
                    raise TimeoutError('Recipe timed out')
                if not selector.get_map():
                    try:
                        proc.wait(timeout=min(0.5, max(0.01, limit - time.monotonic())))
                    except subprocess.TimeoutExpired:
                        pass
                    continue
                for key, _ in selector.select(min(0.5, max(0.01, limit - time.monotonic()))):
                    chunk = os.read(key.fd, 8192)
                    if not chunk:
                        selector.unregister(key.fileobj)
                        break
                    total += len(chunk)
                    if len(buffer) < 131072:
                        kept = chunk[:131072 - len(buffer)]
                        buffer.extend(kept)
                        log_file.write(kept)
                        log_file.flush()
            proc.wait()
            log_file.close()
        output = bytes(buffer)
        log = output.decode('utf-8', 'replace')
        if profile_state(PROFILE) != managed_profile:
            raise ValueError('Managed profile changed')
        step_path = WORK_DIR / 'manus-recipe-step'
        result = {'exitCode': proc.returncode, 'step': int(step_path.read_text()) if step_path.exists() else 0,
                  'log': log, 'truncated': total > 131072}
        if proc.returncode == 0:
            final_cwd = (diagnostic_dir / 'cwd').read_text().strip()
            resolved = Path(final_cwd).resolve(strict=True)
            if resolved != workspace and workspace not in resolved.parents:
                raise ValueError('Final working directory outside workspace')
            raw = (diagnostic_dir / 'env').read_bytes()
            variables = {}
            for item in raw.split(b'\x00'):
                if b'=' in item:
                    name, value = item.split(b'=', 1)
                    key = name.decode('utf-8', 'replace')
                    if re.match(r'^[A-Za-z_][A-Za-z0-9_]*$', key) and not PROTECTED.match(key):
                        variables[key] = value.decode('utf-8', 'replace')
            if len(json.dumps(variables).encode()) > 65536:
                raise ValueError('Exported environment too large')
            result.update(cwd=str(resolved), env=variables)
        serialized = json.dumps(result, ensure_ascii=False)
        if len(serialized.encode('utf-8')) > 180000:
            original_log = result['log']
            low, high = 0, len(original_log)
            result['truncated'] = True
            while low < high:
                middle = (low + high + 1) // 2
                result['log'] = original_log[:middle]
                if len(json.dumps(result, ensure_ascii=False).encode('utf-8')) <= 180000:
                    low = middle
                else:
                    high = middle - 1
            result['log'] = original_log[:low]
            serialized = json.dumps(result, ensure_ascii=False)
        result_path.write_text(serialized)
        result_path.chmod(0o600)
        return proc.returncode
    finally:
        diagnostics.cleanup()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('recipe')
    parser.add_argument('result')
    args = parser.parse_args()
    try:
        recipe = json.loads(Path(args.recipe).read_text())
        sys.exit(prepare(recipe, Path(args.result)))
    except (OSError, ValueError, TimeoutError, subprocess.SubprocessError):
        print('Managed preparation failed', file=sys.stderr)
        sys.exit(1)
