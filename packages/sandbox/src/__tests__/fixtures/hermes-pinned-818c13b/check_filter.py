"""Execute the pinned, unchanged Hermes CLI filter and discovery functions."""

import ast
import contextlib
import hashlib
import json
import pathlib
import re
import sys
import threading
import types
from typing import Dict, List, Optional

HERE = pathlib.Path(__file__).parent
BLOBS = {
    "mcp_startup.py": "b1cbbb39f09b3f668192de17473efd18117db78a",
    "mcp_tool_discovery.py": "84c6c0c6729fe69ec9c488c793226f5cc1730c7f",
}


def pinned_function(filename, name, globals_):
    source = (HERE / filename).read_bytes()
    blob = hashlib.sha1(b"blob " + str(len(source)).encode() + b"\0" + source).hexdigest()
    assert blob == BLOBS[filename], (filename, blob)
    node = next(n for n in ast.parse(source, filename).body if isinstance(n, ast.FunctionDef) and n.name == name)
    exec(compile(ast.Module(body=[node], type_ignores=[]), filename, "exec"), globals_)
    return globals_[name]


payload = json.load(sys.stdin)
argv = payload["argv"]
match = re.search(r"--toolsets\s+([^\s'\"]+)", argv)
assert match, argv
selector = match.group(1)
assert "all" not in selector.split(",") and "*" not in selector.split(",")
servers = payload["config"]["mcp_servers"]
assert "manus_web" in servers and "foreign" in servers

startup = {"_mcp_server_filter": None, "Optional": Optional}
set_filter = pinned_function("mcp_startup.py", "set_mcp_server_filter", startup)
allowed = set_filter(selector)
assert allowed is not None

selected = []
core = types.SimpleNamespace(
    _ensure_mcp_sdk=lambda: True, _lock=threading.Lock(), _servers={},
    _server_connecting={}, _lazy_server_configs={}, _lazy_server_tool_names={},
    _LOCK_UNAVAILABLE=object(),
)
globals_ = {
    "Optional": Optional, "List": List, "Dict": Dict,
    "_owner_secret_scope": contextlib.nullcontext,
    "_config": types.SimpleNamespace(_load_mcp_config=lambda: servers),
    "_core": core,
    "_resolve_server_key": lambda name: name,
    "mcp_server_enabled": lambda cfg: True,
    "_acquire_discovery_lock_with_retry": lambda: None,
    "register_mcp_servers": lambda filtered: selected.extend(filtered) or [],
    "_log_summary": lambda *args, **kwargs: None,
    "logger": types.SimpleNamespace(debug=lambda *args: None),
}
discover = pinned_function("mcp_tool_discovery.py", "discover_mcp_tools", globals_)
discover(allowed_mcp_names=allowed)
print(json.dumps({"selector": selector, "allowed": allowed, "selected": selected}))
