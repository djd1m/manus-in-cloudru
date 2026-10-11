#!/bin/sh
set -eu
test -w /workspace
test -w /artifacts
command -v run-agent >/dev/null
command -v claude >/dev/null
printf 'Cloud.ru agent template prerequisites: OK\n'
