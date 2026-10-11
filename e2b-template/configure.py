#!/usr/bin/env python3
"""Generate non-secret provider config in a fresh directory inside a sandbox."""
import argparse
import json
import os
from pathlib import Path


def configure(runtime, target):
    model = os.environ.get('FM_MODEL', '')
    if not model or any(ord(c) < 32 for c in model):
        raise ValueError('FM_MODEL must be a non-empty model ID')
    base = os.environ.get('FM_BASE_URL', 'https://foundation-models.api.cloud.ru/v1')
    # A different gateway needs its own explicit profile and network review.
    if base.rstrip('/') != 'https://foundation-models.api.cloud.ru/v1':
        raise ValueError('This profile accepts only the published Cloud.ru FM endpoint')
    context = None
    if runtime == 'hermes':
        context = int(os.environ.get('FM_CONTEXT_LENGTH', '0'))
        if context < 64000:
            raise ValueError('Set FM_CONTEXT_LENGTH from the actual model catalog (at least 64000)')
    if runtime not in ('codex', 'claude-code', 'opencode', 'hermes'):
        raise ValueError('Unknown runtime')
    target.mkdir(mode=0o700, parents=True, exist_ok=False)
    env = {}
    if runtime == 'opencode':
        config = {
            '$schema': 'https://opencode.ai/config.json',
            'model': 'cloudru_fm/' + model,
            'provider': {'cloudru_fm': {
                'npm': '@ai-sdk/openai-compatible',
                'name': 'Cloud.ru FM',
                'options': {'baseURL': base, 'apiKey': '{env:FM_API_KEY}'},
                'models': {model: {'name': model}},
            }},
        }
        path = target / 'opencode.json'
        path.write_text(json.dumps(config, indent=2) + '\n')
        env['OPENCODE_CONFIG'] = str(path)
    elif runtime == 'hermes':
        config = {
            'providers': {'cloudru_fm': {
                'api': base, 'key_env': 'FM_API_KEY',
                'transport': 'chat_completions', 'context_length': context,
                'discover_models': False,
            }},
            'model': {'provider': 'custom:cloudru_fm', 'default': model},
            'terminal': {'backend': 'local'},
        }
        # JSON is valid YAML; avoid another dependency in the configurator.
        (target / 'config.yaml').write_text(json.dumps(config, indent=2) + '\n')
        env['HERMES_HOME'] = str(target)
    elif runtime == 'claude-code':
        env.update(ANTHROPIC_BASE_URL=base.rstrip('/')[:-3],
                   ANTHROPIC_MODEL=model,
                   ANTHROPIC_DEFAULT_HAIKU_MODEL=model,
                   ANTHROPIC_DEFAULT_SONNET_MODEL=model,
                   ANTHROPIC_DEFAULT_OPUS_MODEL=model,
                   CLAUDE_CONFIG_DIR=str(target),
                   CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC='1')
    elif runtime == 'codex':
        gateway = {
            'model_list': [{'model_name': 'fm-agent', 'litellm_params': {
                'model': 'openai/' + model, 'api_base': base,
                'api_key': 'os.environ/FM_API_KEY',
                'use_chat_completions_api': True,
            }}],
            'general_settings': {'master_key': 'os.environ/FM_GATEWAY_KEY'},
        }
        (target / 'gateway.yaml').write_text(json.dumps(gateway, indent=2) + '\n')
        if runtime == 'codex':
            (target / 'config.toml').write_text(
                'model = "fm-agent"\nmodel_provider = "cloudru_fm"\n'
                '[model_providers.cloudru_fm]\nname = "Cloud.ru FM via local gateway"\n'
                'base_url = "http://127.0.0.1:4000/v1"\nenv_key = "FM_GATEWAY_KEY"\n'
                'wire_api = "responses"\nrequires_openai_auth = false\n'
                'supports_websockets = false\n'
            )
            env['CODEX_HOME'] = str(target)
    else:
        raise ValueError('Unknown runtime')
    (target / 'runtime-env.json').write_text(json.dumps(env, indent=2) + '\n')
    for path in target.iterdir():
        path.chmod(0o600)
    return env


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('runtime', choices=['codex', 'claude-code', 'opencode', 'hermes'])
    parser.add_argument('target', type=Path)
    args = parser.parse_args()
    try:
        configure(args.runtime, args.target)
    except (ValueError, FileExistsError):
        parser.exit(2, 'Configuration refused: check runtime, model, context and fresh target.\n')
    print(json.dumps({'runtime': args.runtime, 'config_created': True, 'contains_api_key': False}))
