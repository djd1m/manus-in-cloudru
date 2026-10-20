"""Build a diagnostic copy from the frozen R8C witness; never edit the reference."""
from pathlib import Path

ROOT = Path(__file__).parent
source = (ROOT / 'wrapper-witness.reference.py').read_text()
assert source.count("read_bytes = 0\n") == 1
source = source.replace("read_bytes = 0\n", "read_bytes = 0\nsafe_stage = 'entry_identity'\nbound_hit = False\n", 1)
assert source.count("    global read_bytes\n") == 1
source = source.replace("    global read_bytes\n", "    global read_bytes, bound_hit\n", 1)
source = source.replace("        raise ValueError('sample_time')", "        bound_hit = True\n        raise ValueError('sample_time')", 1)
source = source.replace("        raise ValueError('bounded_input')", "        bound_hit = True\n        raise ValueError('bounded_input')", 1)
assert source.count("    public_file(runner_path, os.getuid())\n") == 1
source = source.replace("    public_file(runner_path, os.getuid())\n", "    safe_stage = 'runner_identity'\n    public_file(runner_path, os.getuid())\n    safe_stage = 'entry_identity'\n", 1)
assert source.count("    runner = read_limited(runner_path, 262144)\n") == 1
source = source.replace("    runner = read_limited(runner_path, 262144)\n", "    safe_stage = 'runner_identity'\n    runner = read_limited(runner_path, 262144)\n", 1)
assert source.count("    first = classify(interpreter)\n") == 1
source = source.replace("    first = classify(interpreter)\n", "    safe_stage = 'process_cardinality'\n    first = classify(interpreter)\n", 1)
assert source.count("    print('{\"state\":\"unavailable\"}')\n") == 1
source = source.replace("except (OSError, ValueError, UnicodeError, IndexError):\n    print('{\"state\":\"unavailable\"}')\n", """except (OSError, ValueError, UnicodeError, IndexError) as error:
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
""", 1)
(ROOT / 'wrapper-witness.diagnostic.py').write_text(source)
