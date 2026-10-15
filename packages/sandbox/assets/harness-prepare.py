#!/usr/bin/env python3
"""Keyless managed native preparation. Invoked only inside a fresh sandbox."""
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

PROTECTED = re.compile(r'^(FM_|FM_GATEWAY_|ANTHROPIC_|CLAUDE_|CODEX_|OPENAI_|E2B_|LD_|DYLD_|BASH_ENV$|ENV$|HOME$|PYTHON(PATH|HOME|STARTUP|INSPECT)$|NODE_(OPTIONS|PATH|TLS_REJECT_UNAUTHORIZED|EXTRA_CA_CERTS|REDIRECT_WARNINGS|V8_COVERAGE|REPL_HISTORY|DEBUG)$)')
OPENCODE_PROTECTED = re.compile(r'^(OPENCODE_|XDG_(CONFIG|DATA|CACHE|STATE)_HOME$)')
HERMES_PROTECTED = re.compile(r'^(HERMES_|E2B_SKILLS_DIR$)')
WORK_DIR = Path('/tmp')
IDENTITY = lambda env, runtime: {'runtime': runtime, 'model': env.get('FM_MODEL'),
    'base': env.get('FM_BASE_URL', 'https://foundation-models.api.cloud.ru/v1'),
    'context': env.get('FM_CONTEXT_LENGTH')}


def profile_state(root, runtime):
    state = {}
    protected = [root, root / 'runtime-env.json', root / 'profile.json']
    if runtime == 'codex':
        protected.append(root / 'gateway.yaml')
    if runtime == 'opencode':
        protected.append(root / 'opencode.json')
    for path in protected:
        info = path.lstat()
        relative = str(path.relative_to(root))
        if stat.S_ISDIR(info.st_mode):
            if path != root:
                raise ValueError('Managed identity file is a directory')
            state[relative] = ('directory', info.st_mode & 0o777)
        elif stat.S_ISREG(info.st_mode) and info.st_size <= 1024 * 1024:
            state[relative] = ('file', info.st_mode & 0o777, hashlib.sha256(path.read_bytes()).hexdigest())
        else:
            raise ValueError('Managed identity entry is unsafe')
    return state


def check_native_settings(root, cwd, workspace):
    paths = [root / 'settings.json', root / 'settings.local.json']
    for directory in [workspace, *cwd.parents, cwd]:
        if directory == workspace or workspace in directory.parents:
            paths.extend((directory / '.claude' / 'settings.json', directory / '.claude' / 'settings.local.json'))
    for path in set(paths):
        if not path.exists() and not path.is_symlink():
            continue
        info = path.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_size > 1024 * 1024:
            raise ValueError('Active Claude settings are unsafe')
        settings = json.loads(path.read_text())
        if not isinstance(settings, dict):
            raise ValueError('Active Claude settings must be an object')
        bindings = settings.get('env', {})
        if not isinstance(bindings, dict) or any(PROTECTED.match(key) for key in bindings if isinstance(key, str)):
            raise ValueError('Active Claude settings override managed environment')
        if 'model' in settings or 'apiKeyHelper' in settings:
            raise ValueError('Active Claude settings override managed provider')


def has_unmanaged_mcp_config(root, cwd, workspace):
    """Detect native MCP registrations that strict managed config would ignore."""
    paths = [Path.home() / '.claude.json', root / '.claude.json',
             root / 'settings.json', root / 'settings.local.json']
    for directory in [workspace, *cwd.parents, cwd]:
        if directory == workspace or workspace in directory.parents:
            paths.extend((directory / '.mcp.json', directory / '.claude' / 'settings.json',
                          directory / '.claude' / 'settings.local.json'))
    def has_servers(value):
        if not isinstance(value, dict):
            return False
        if isinstance(value.get('mcpServers'), dict) and bool(value['mcpServers']):
            return True
        projects = value.get('projects')
        return isinstance(projects, dict) and any(has_servers(project) for project in projects.values())
    for path in set(paths):
        if not path.exists() and not path.is_symlink():
            continue
        info = path.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_size > 1024 * 1024:
            raise ValueError('Active MCP configuration is unsafe')
        if has_servers(json.loads(path.read_text())):
            return True
    return False


def prepare(recipe, result_path, configurator_path='/opt/e2b-agent/configure.py', workspace=Path('/workspace'), runtime='claude-code', managed_web=False):
    import importlib.util
    if os.environ.get('FM_API_KEY'):
        raise ValueError('Preparation must be keyless')
    spec = importlib.util.spec_from_file_location('e2b_configure', configurator_path)
    if spec is None or spec.loader is None:
        raise ValueError('Configurator missing')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    if runtime not in ('claude-code', 'codex', 'opencode', 'hermes'):
        raise ValueError('Unsupported managed runtime')
    profile = Path.home() / '.local/share/e2b-agent' / runtime
    if profile.exists():
        raise ValueError('Profile already exists')
    managed_env = module.configure(runtime, profile)
    if runtime == 'hermes':
        config_path = profile / 'config.yaml'
        config = json.loads(config_path.read_text())
        if int(os.environ.get('FM_CONTEXT_LENGTH', '0')) != 196608:
            raise ValueError('Hermes model context unavailable')
        config['agent'] = {'disabled_toolsets': ['web', 'search']}
        config_path.write_text(json.dumps(config, indent=2) + '\n')
    if runtime == 'opencode':
        config_path = profile / 'opencode.json'
        config = json.loads(config_path.read_text())
        context = int(os.environ.get('FM_CONTEXT_LENGTH', '0'))
        if context != 196608 or config['model'] != 'cloudru_fm/' + os.environ['FM_MODEL']:
            raise ValueError('OpenCode model context unavailable')
        config['provider']['cloudru_fm']['models'][os.environ['FM_MODEL']]['limit'] = {'context': context, 'output': 32000}
        config['shell'] = '/bin/bash'
        config['permission'] = {'bash': 'allow', 'read': 'allow', 'edit': 'allow',
                                'external_directory': {'/workspace/**': 'allow', '/artifacts/**': 'allow'},
                                'webfetch': 'deny', 'websearch': 'deny'}
        config_path.write_text(json.dumps(config, indent=2) + '\n')
        managed_env.update(OPENCODE_DISABLE_EXTERNAL_SKILLS='1', OPENCODE_DISABLE_DEFAULT_PLUGINS='1',
                           OPENCODE_DISABLE_MODELS_FETCH='1')
        (profile / 'runtime-env.json').write_text(json.dumps(managed_env, indent=2) + '\n')
    marker = profile / 'profile.json'
    marker.write_text(json.dumps(IDENTITY(os.environ, runtime)) + '\n')
    marker.chmod(0o600)
    if managed_env != json.loads((profile / 'runtime-env.json').read_text()):
        raise ValueError('Managed environment mismatch')
    managed_profile = profile_state(profile, runtime)
    cwd = Path(recipe['cwd']).resolve(strict=True)
    if cwd != workspace and workspace not in cwd.parents:
        raise ValueError('Working directory outside workspace')
    diagnostics = tempfile.TemporaryDirectory(prefix='manus-recipe-', dir=WORK_DIR)
    try:
        diagnostic_dir = Path(diagnostics.name)
        script = 'set -e\nset -o pipefail\ncd -- ' + json.dumps(str(cwd)) + '\n'
        for index, step in enumerate(recipe['steps']):
            script += '\n' + step + '\n'
            script += '__manus_step_status=$?\n'
            script += 'if [ "$__manus_step_status" -ne 0 ]; then exit "$__manus_step_status"; fi\n'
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
        if profile_state(profile, runtime) != managed_profile:
            raise ValueError('Managed profile changed')
        if runtime == 'claude-code':
            check_native_settings(profile, cwd, workspace)
        step_path = WORK_DIR / 'manus-recipe-step'
        result = {'exitCode': proc.returncode, 'step': int(step_path.read_text()) if step_path.exists() else 0,
                  'log': log, 'truncated': total > 131072}
        if proc.returncode == 0:
            final_cwd = (diagnostic_dir / 'cwd').read_text().strip()
            resolved = Path(final_cwd).resolve(strict=True)
            if resolved != workspace and workspace not in resolved.parents:
                raise ValueError('Final working directory outside workspace')
            if runtime == 'claude-code':
                check_native_settings(profile, resolved, workspace)
            if managed_web and has_unmanaged_mcp_config(profile, resolved, workspace):
                result.update(exitCode=78, reason='unmanaged_mcp_config')
            else:
                raw = (diagnostic_dir / 'env').read_bytes()
                variables = {}
                for item in raw.split(b'\x00'):
                    if b'=' in item:
                        name, value = item.split(b'=', 1)
                        key = name.decode('utf-8', 'replace')
                        if runtime == 'opencode' and OPENCODE_PROTECTED.match(key):
                            if key not in managed_env or value.decode('utf-8', 'replace') != managed_env[key]:
                                raise ValueError('Protected OpenCode environment changed')
                        if runtime == 'hermes' and HERMES_PROTECTED.match(key):
                            if key not in managed_env or value.decode('utf-8', 'replace') != managed_env[key]:
                                raise ValueError('Protected Hermes environment changed')
                        if re.match(r'^[A-Za-z_][A-Za-z0-9_]*$', key) and not PROTECTED.match(key) and not (runtime == 'opencode' and OPENCODE_PROTECTED.match(key)) and not (runtime == 'hermes' and HERMES_PROTECTED.match(key)):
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
        return result['exitCode']
    finally:
        diagnostics.cleanup()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('recipe')
    parser.add_argument('result')
    parser.add_argument('--runtime', choices=['claude-code', 'codex', 'opencode', 'hermes'], default='claude-code')
    parser.add_argument('--managed-web', action='store_true')
    args = parser.parse_args()
    try:
        recipe = json.loads(Path(args.recipe).read_text())
        sys.exit(prepare(recipe, Path(args.result), runtime=args.runtime, managed_web=args.managed_web))
    except (OSError, ValueError, TimeoutError, subprocess.SubprocessError):
        print('Managed preparation failed', file=sys.stderr)
        sys.exit(1)
