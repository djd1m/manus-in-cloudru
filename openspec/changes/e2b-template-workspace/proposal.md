# Prepare fixed workspace paths in compatible private E2B templates

The existing private Claude Code template exposes `run-agent` and the non-root user, but its `/workspace` and `/artifacts` directories were not writable in the operator's live preflight. Keep the current template selector and agent runtime. Before writing the prompt, the API checks the two fixed paths and, if needed, performs a noninteractive `sudo install -d` limited to those paths. Failure stops the task and destroys its sandbox.

This change does not build a new template or establish live Cloud.ru FM task completion.
