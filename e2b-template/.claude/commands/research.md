# /research — Parallel Research Mode

## Argument
$ARGUMENTS — research topic

## Steps
1. Decompose topic into 3-5 subtopics
2. Spawn parallel Task workers (one per subtopic) using @researcher agent
3. Each worker saves findings to /workspace/research/
4. After all workers complete, synthesize into /artifacts/report.md
5. Include: /artifacts/sources.md with all URLs and confidence ratings
