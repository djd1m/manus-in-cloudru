# Private Cloud.ru FM agent template

Build this template on the operator's own E2B installation and set the resulting
template ID in `E2B_TEMPLATE_ID`. The old public example ID is intentionally absent.
The API requires an explicit private E2B API URL, management key and either a
sandbox proxy URL or a private domain.

The image installs pinned Claude Code and the `run-agent` Cloud.ru FM wrapper from
the public feasibility research. It provisions `/workspace` and `/artifacts` as
writable by the non-root `user`. The API writes the prompt and `CLAUDE.md` to
`/workspace`, invokes `run-agent` from there, and collects `/artifacts` before
destroying the sandbox. An externally built research alias is compatible only
if it has the same wrapper, writable paths and CLI version. Run `setup.sh` inside
the built sandbox to check those prerequisites.

For an already built compatible template whose `/workspace` or `/artifacts`
directory is missing or owned by root, the API checks both fixed paths before
writing files. It rejects symlinks. If needed, it runs only a noninteractive
`sudo install -d` for these two paths with the sandbox user's UID/GID and mode
`0700`, then rechecks write access. A denied repair fails the task and destroys
its sandbox before the agent starts; this does not alter the template image or
other VM directories. Building a template with writable paths remains preferred.

`FM_API_KEY` and `FM_MODEL` enter each sandbox only at creation. No key is baked
into the image. The default egress allowlist is the FM IPv4 address and DNS
observed in the feasibility study; set `E2B_ALLOWED_OUT_CIDRS` to match the
operator's current network policy and approved destinations. Research/browsing
tasks need suitable egress and tools; this template has not been live-tested in
this repository against a current Cloud.ru deployment.
