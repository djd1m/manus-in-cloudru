import hashlib
import json
import os
from pathlib import Path
import sys
import time

# Fixed code executed through the already owned task/SID handle. Only safe classes,
# IDs/start ticks, and hashes of public executable files leave the guest.
proc_root, wrapper_path, runner_path, cli_link, cli_resolved = map(Path, sys.argv[1:6])
expected_uid = int(sys.argv[6]) if len(sys.argv) == 7 else 0
read_bytes = 0
safe_stage = 'entry_identity'
bound_hit = False
started = time.monotonic()

def read_limited(path, limit):
    global read_bytes, bound_hit
    if time.monotonic() - started > 2.0:
        bound_hit = True
        raise ValueError('sample_time')
    with path.open('rb') as handle:
        data = handle.read(limit + 1)
    read_bytes += len(data)
    if len(data) > limit or read_bytes > 2097152:
        bound_hit = True
        raise ValueError('bounded_input')
    return data

def public_file(path, uid=None):
    info = path.stat()
    if not path.is_file() or info.st_uid != (expected_uid if uid is None else uid) or info.st_mode & 0o022:
        raise ValueError('public_file_identity')

def file_hash(path):
    digest = hashlib.sha256()
    total = 0
    with path.open('rb') as handle:
        while True:
            chunk = handle.read(65536)
            if not chunk:
                break
            total += len(chunk)
            if total > 33554432 or time.monotonic() - started > 2.0:
                raise ValueError('public_hash_bound')
            digest.update(chunk)
    return digest.hexdigest()

def proc_stat(pid):
    text = read_limited(proc_root / str(pid) / 'stat', 4096).decode('ascii')
    fields = text.rsplit(')', 1)[1].strip().split()
    if len(fields) < 20:
        raise ValueError('stat_shape')
    if fields[0] in ('Z', 'X', 'x'):
        raise ValueError('terminal_process')
    return int(fields[1]), int(fields[19]), int(fields[2]), int(fields[3])

def process(pid):
    before = proc_stat(pid)
    raw = read_limited(proc_root / str(pid) / 'cmdline', 65536)
    if not raw.endswith(b'\0') or b'\0\0' in raw:
        raise ValueError('cmdline_shape')
    argv = raw[:-1].split(b'\0')
    executable = os.path.realpath(proc_root / str(pid) / 'exe')
    after = proc_stat(pid)
    if before != after or not argv or before[1] <= 0:
        raise ValueError('process_identity_changed')
    return before, argv, executable

def required_flags(argv):
    for flag in (b'--oneshot', b'--format', b'--toolsets'):
        if argv.count(flag) != 1:
            raise ValueError('native_flags')
    if argv[argv.index(b'--format') + 1] != b'stream-json':
        raise ValueError('native_format')
    if argv[argv.index(b'--toolsets') + 1] != b'terminal,file,skills,manus_web':
        raise ValueError('toolset_mismatch')

def classify(interpreter):
    wrappers = []
    children = []
    nodes = list(proc_root.iterdir())
    if len(nodes) > 1024:
        raise ValueError('proc_cardinality')
    for node in nodes:
        if not node.name.isdecimal():
            continue
        pid = int(node.name)
        try:
            info, argv, exe = process(pid)
            if len(argv) >= 3 and argv[1] == os.fsencode(wrapper_path) and argv[2] == b'chat':
                wrappers.append((pid, info, argv, exe))
            elif len(argv) >= 3 and argv[1].startswith(b'/') and argv[2] == b'chat' \
                    and os.path.realpath(os.fsdecode(argv[1])) == os.path.realpath(cli_resolved):
                children.append((pid, info, argv, exe))
        except (OSError, ValueError, UnicodeError, IndexError):
            continue
    if len(wrappers) != 1 or len(children) != 1:
        raise ValueError('wrapper_child_cardinality')
    wrapper_pid, wrapper_stat, wrapper_argv, wrapper_exe = wrappers[0]
    child_pid, child_stat, child_argv, child_exe = children[0]
    if child_stat[0] != wrapper_pid or child_stat[1] < wrapper_stat[1]:
        raise ValueError('wrapper_child_parentage')
    if child_stat[2] != child_pid or child_stat[3] != child_pid:
        raise ValueError('child_session_group')
    if wrapper_exe != os.path.realpath('/usr/bin/python3'):
        raise ValueError('wrapper_interpreter_mismatch')
    if child_exe != os.path.realpath(interpreter):
        raise ValueError('child_interpreter_mismatch')
    required_flags(wrapper_argv)
    required_flags(child_argv)
    return (wrapper_pid, wrapper_stat[1], child_pid, child_stat[1])

try:
    if not cli_link.is_symlink() or os.path.realpath(cli_link) != os.path.realpath(cli_resolved):
        raise ValueError('cli_link_mismatch')
    public_file(wrapper_path)
    public_file(cli_resolved)
    safe_stage = 'runner_identity'
    public_file(runner_path, os.getuid())
    safe_stage = 'entry_identity'
    with cli_resolved.open('rb') as entry:
        line = entry.readline(257).rstrip(b'\n')
    if not line.startswith(b'#!/') or len(line) > 256 or b' ' in line:
        raise ValueError('entry_shebang')
    interpreter = Path(os.fsdecode(line[2:]))
    if not interpreter.is_absolute() or not interpreter.is_file():
        raise ValueError('entry_interpreter')
    public_file(interpreter)
    safe_stage = 'runner_identity'
    runner = read_limited(runner_path, 262144)
    if b'/usr/bin/python3 /opt/e2b-agent/run-agent.py chat' not in runner \
            or b'--toolsets terminal,file,skills,manus_web' not in runner:
        raise ValueError('manager_runner_shape')
    safe_stage = 'process_cardinality'
    first = classify(interpreter)
    time.sleep(0.3)
    second = classify(interpreter)
    if time.monotonic() - started > 2.0 or first != second:
        raise ValueError('process_identity_changed')
    print(json.dumps({'state':'complete', 'wrapperPid':first[0], 'wrapperStartTicks':first[1],
                      'childPid':first[2], 'childStartTicks':first[3],
                      'wrapperSha256':file_hash(wrapper_path), 'cliSha256':file_hash(cli_resolved),
                      'interpreterSha256':file_hash(interpreter),
                      'runnerDispatchClass':'product-hermes-wrapper',
                      'nativeFlagsAndBareSelector':True, 'parentageAndSession':True},
                     separators=(',',':')))
except (OSError, ValueError, UnicodeError, IndexError) as error:
    reason = error.args[0] if isinstance(error, ValueError) and error.args else ''
    if reason in ('sample_time', 'bounded_input', 'proc_cardinality',
                  'public_hash_bound', 'process_identity_changed', 'terminal_process'):
        safe_stage = 'observation_bound'
    elif reason == 'wrapper_child_cardinality':
        safe_stage = 'observation_bound' if bound_hit else 'process_cardinality'
    elif reason in ('wrapper_child_parentage', 'child_session_group'):
        safe_stage = 'parent_or_session'
    elif reason in ('wrapper_interpreter_mismatch', 'child_interpreter_mismatch',
                    'native_flags', 'native_format', 'toolset_mismatch',
                    'cmdline_shape', 'stat_shape'):
        safe_stage = 'argv_or_exe'
    elif reason in ('cli_link_mismatch', 'entry_shebang', 'entry_interpreter'):
        safe_stage = 'entry_identity'
    elif reason == 'manager_runner_shape':
        safe_stage = 'runner_identity'
    if safe_stage not in ('runner_identity', 'entry_identity', 'process_cardinality',
                          'argv_or_exe', 'parent_or_session', 'observation_bound'):
        safe_stage = 'observation_bound'
    print(json.dumps({'state':'unavailable','reason':safe_stage}, separators=(',',':')))
    sys.exit(2)
