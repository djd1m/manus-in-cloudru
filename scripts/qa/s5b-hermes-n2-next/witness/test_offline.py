"""Synthetic, network-free comparison of frozen and diagnostic witnesses."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).parent
REFERENCE = ROOT / 'wrapper-witness.reference.py'
DIAGNOSTIC = ROOT / 'wrapper-witness.diagnostic.py'
SENTINEL = b'SECRET_PROMPT_TOKEN_DO_NOT_EMIT'
FLAGS = [b'--oneshot', b'--format', b'stream-json', b'--toolsets', b'terminal,file,skills,manus_web']
REASONS = {'runner_identity', 'entry_identity', 'process_cardinality',
           'argv_or_exe', 'parent_or_session', 'observation_bound'}


def stat(pid, ppid, pgrp, sid, start, state='S'):
    fields = [state, str(ppid), str(pgrp), str(sid)] + ['0'] * 15 + [str(start)]
    return f'{pid} (synthetic (process)) ' + ' '.join(fields) + '\n'


def cmdline(*args):
    return b'\0'.join(args) + b'\0'


def fixture(root):
    proc = root / 'proc'; proc.mkdir()
    wrapper = root / 'run-agent.py'; wrapper.write_text('public synthetic wrapper\n')
    runner = root / 'run-hermes.sh'
    runner.write_bytes(b'exec /usr/bin/python3 /opt/e2b-agent/run-agent.py chat --toolsets terminal,file,skills,manus_web\n')
    interpreter = root / 'python'; interpreter.write_bytes(b'public synthetic interpreter\n')
    entry = root / 'hermes-entry'; entry.write_bytes(b'#!' + os.fsencode(interpreter) + b'\npublic entry\n')
    link = root / 'hermes'; link.symlink_to(entry)

    def row(pid, argv, ppid, pgrp, sid, start, exe):
        folder = proc / str(pid); folder.mkdir()
        (folder / 'stat').write_text(stat(pid, ppid, pgrp, sid, start))
        (folder / 'cmdline').write_bytes(cmdline(*argv))
        (folder / 'exe').symlink_to(exe)
        return folder

    parent = row(101, [b'/usr/bin/python3', os.fsencode(wrapper), b'chat', b'-q', SENTINEL] + FLAGS,
                 10, 10, 10, 100, '/usr/bin/python3')
    child = row(102, [os.fsencode(interpreter), os.fsencode(link), b'chat', b'-q', SENTINEL] + FLAGS,
                101, 102, 102, 101, interpreter)
    return {'proc': proc, 'wrapper': wrapper, 'runner': runner,
            'interpreter': interpreter, 'entry': entry, 'link': link,
            'parent': parent, 'child': child}


def invoke(script, f, runner_override=None):
    args = [sys.executable, str(script), str(f['proc']), str(f['wrapper']),
            str(runner_override or f['runner']), str(f['link']), str(f['entry']), str(os.getuid())]
    result = subprocess.run(args, capture_output=True, timeout=8)
    assert SENTINEL not in result.stdout + result.stderr
    assert result.stderr == b'', result.stderr[:200]
    return result


def pair(label, mutate=None, expected=None, runner_override=None):
    with tempfile.TemporaryDirectory() as temp:
        f = fixture(Path(temp))
        if mutate:
            mutate(f)
        runner = runner_override(f) if runner_override else None
        original, diagnostic = invoke(REFERENCE, f, runner), invoke(DIAGNOSTIC, f, runner)
        if expected is None:
            assert original.returncode == diagnostic.returncode == 0, label
            assert original.stdout == diagnostic.stdout, label
            assert json.loads(original.stdout)['state'] == 'complete', label
        else:
            assert original.returncode == diagnostic.returncode == 2, label
            assert original.stdout == b'{"state":"unavailable"}\n', label
            data = json.loads(diagnostic.stdout)
            assert set(data) == {'state', 'reason'} and data == {'state': 'unavailable', 'reason': expected}, (label, data)
            assert expected in REASONS


pair('valid symlink/interpreter')
pair('runner mode', lambda f: f['runner'].chmod(0o777), 'runner_identity')
if os.getuid() != 0:
    # /usr/bin/python3 is public and root-owned; reject before reading its content.
    pair('runner uid', expected='runner_identity', runner_override=lambda f: Path('/usr/bin/python3'))
pair('entry link', lambda f: (f['link'].unlink(), f['link'].symlink_to(f['interpreter'])), 'entry_identity')
pair('child exe', lambda f: (f['child'].joinpath('exe').unlink(), f['child'].joinpath('exe').symlink_to('/usr/bin/python3')), 'argv_or_exe')
pair('wrapper flags', lambda f: f['parent'].joinpath('cmdline').write_bytes(cmdline(
    b'/usr/bin/python3', os.fsencode(f['wrapper']), b'chat', b'-q', SENTINEL,
    b'--oneshot', b'--format', b'json', b'--toolsets', b'terminal,file,skills,manus_web')), 'argv_or_exe')
pair('child argv', lambda f: f['child'].joinpath('cmdline').write_bytes(cmdline(
    os.fsencode(f['interpreter']), b'/tmp/other-cli', b'chat', b'-q', SENTINEL, *FLAGS)), 'process_cardinality')
pair('parent', lambda f: f['child'].joinpath('stat').write_text(stat(102, 44, 102, 102, 101)), 'parent_or_session')
pair('group', lambda f: f['child'].joinpath('stat').write_text(stat(102, 101, 44, 102, 101)), 'parent_or_session')
pair('session', lambda f: f['child'].joinpath('stat').write_text(stat(102, 101, 102, 44, 101)), 'parent_or_session')
pair('fast exit', lambda f: shutil.rmtree(f['child']), 'process_cardinality')


def race(label, change, expected):
    import threading
    import time
    with tempfile.TemporaryDirectory() as temp:
        f = fixture(Path(temp))
        for script in (REFERENCE, DIAGNOSTIC):
            original_stat = (f['child'] / 'stat').read_text()
            def alter():
                time.sleep(0.12)
                change(f)
            thread = threading.Thread(target=alter)
            thread.start()
            result = invoke(script, f)
            thread.join()
            (f['child'] / 'stat').write_text(original_stat)
            assert result.returncode == 2, label
            data = json.loads(result.stdout)
            if script == REFERENCE:
                assert data == {'state': 'unavailable'}, label
            else:
                assert data == {'state': 'unavailable', 'reason': expected}, (label, data)


race('PID reuse between samples',
     lambda f: (f['child'] / 'stat').write_text(stat(102, 101, 102, 102, 201)),
     'observation_bound')


def aggregate_bound(f):
    for pid in range(200, 234):
        folder = f['proc'] / str(pid); folder.mkdir()
        (folder / 'stat').write_text(stat(pid, 1, pid, pid, 200 + pid))
        (folder / 'cmdline').write_bytes(b'x' * 65535 + b'\0')
        (folder / 'exe').symlink_to('/usr/bin/python3')


pair('2 MiB aggregate cap', aggregate_bound, 'observation_bound')


with tempfile.TemporaryDirectory() as temp:
    f = fixture(Path(temp))
    # Test-only copies make the existing inter-sample delay exceed the existing
    # two-second acceptance bound; neither packaged witness is modified.
    for script in (REFERENCE, DIAGNOSTIC):
        copied = Path(temp) / (script.stem + '.slow.py')
        content = script.read_text()
        assert content.count('time.sleep(0.3)') == 1
        copied.write_text(content.replace('time.sleep(0.3)', 'time.sleep(2.05)', 1))
        outcome = invoke(copied, f)
        assert outcome.returncode == 2
        if script == REFERENCE:
            assert outcome.stdout == b'{"state":"unavailable"}\n'
        else:
            assert json.loads(outcome.stdout) == {'state':'unavailable','reason':'observation_bound'}

print('GO-false paired offline witness diagnostic fixtures PASS')
