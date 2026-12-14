# Changelog

Notable changes to this project. Routine fixes and refactors are not listed.

## 2026-12-13

### Added
- Local Qwen answers that are empty, truncated or not valid JSON now page Telegram (once per 12 hours). Reporting uses `agent-library`'s `qwen-quality.py`; `QWEN_QUALITY_SCRIPT` overrides its path and `QWEN_QUALITY_DISABLE=1` turns it off.

## 2026-12-11

### Changed
- Local Qwen now defaults to Qwen 4: model `qwen4-local` at `http://127.0.0.1:9352/v1` (the `local.ollama-qwen4` service), in place of `qwen3.6:35b-mlx` on port 11434. The new `RAG_QWEN_REASONING` variable sets the thinking level (default `low`, `off` sends none). To roll back, set `RAG_QWEN_BASE_URL=http://localhost:11434/v1`, `RAG_QWEN_MODEL=qwen3.6:35b-mlx` and `RAG_QWEN_REASONING=off`.

## 2026-12-03

### Changed
- `deploy.sh` can restart surfaces that run as system LaunchDaemons: it ends the old process, lets launchd start the new one, and fails the deploy if no new process appears within 60 seconds.

## 2026-11-23

### Changed
- Ask follow-ups now give each retriever its own query. Before, every prior
  question was joined into one string for both retrievers, so keyword search
  (which ANDs every stem) matched about one chunk and the vector query blurred
  toward the first topic. A small rewrite call now turns a follow-up into a
  standalone sentence for vector search and a keyword phrase of at most 6 words
  for keyword search. Any rewrite failure, timeout, or off-topic rewrite falls
  back to the old joined query. Keyword matching uses OR semantics, so the
  migration `docs/migrations/2026-11-23-rag-keyword-any.sql` must be applied to
  the database.

## 2026-11-22

### Added
- A retrieval canary pages when vector search stops working. Hybrid search
  falls back to keyword results when the embedding call fails, and
  `/api/health` only counts rows, so a revoked OpenAI key could go unnoticed
  for weeks. The launchd job `local.zencub-rag-retrieval-canary` (every 5
  minutes, script `scripts/deploy/check-retrieval.sh`) calls the new
  loopback-only `/api/health/retrieval` on the `APP_MODE=mcp` surface (port
  3421), which runs a real embedding and vector search, and pages after two
  failures in a row. The endpoint returns 404 in every other app mode. The job
  needs installing like the other launchd jobs in `scripts/deploy/launchd/`.

## 2026-11-20

### Changed
- Local Qwen Instructor Compare runs now do vector retrieval too. They used to
  skip the query embedding to stay zero-paid, which silently made every Local
  Qwen comparison keyword and metadata only. The query embedding (about
  $0.00002 per run, `text-embedding-3-small` to match the stored chunks) means
  these runs now need `OPENAI_API_KEY`; a missing key is reported in the trace.
  Set `RAG_COMPARE_LOCAL_SEMANTIC=off` to restore strict zero-paid mode.

## 2026-08-28

### Added
- MCP retrieval now runs through the app's own `/api/rag/retrieve` pipeline (a
  new loopback-only `APP_MODE=mcp` surface, port 3421) instead of the MCP
  server fusing two separate search endpoints itself, which had been tying
  every rank and skipping rerank, cross-mode diversity, and timestamp
  refinement. See [mcp/README.md](mcp/README.md) and
  [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- The corpus is now classified by content kind (two-pass: a free local model,
  then a paid model verifying only what the first pass excluded), adding an
  `off_topic` class for non-grappling content. `search_transcripts` defaults to
  `filter: "curated"`, which drops `event_coverage`, `no_content` **and**
  `off_topic` videos from retrieval, and keeps unclassified ones because NULL is
  "not looked at yet", not a verdict. `filter: "none"` reproduces what the
  public site returns.

### Fixed
- `get_transcript_window` no longer repeats the overlapping sentence at each
  boundary of a multi-chunk window.

## 2026-08-05

### Added
- Public Instructor Compare app at [instructors.zencub.com](https://instructors.zencub.com): a third deployment surface (`APP_MODE=instructors`, port 3420) running the same checkpointed LangGraph workflow as one question and one button, on gpt-4o-mini pinned server-side, with a five-instructor panel. The workflow runs as a background job and the browser polls the graph trace, so the live progress display is the real execution: retrieval fanning out, one analysis branch per instructor, those branches converging into a synthesis, then each claim verified on its own. Includes same-thread follow-ups that reuse the approved panel out of the checkpoint, shareable `/c/<id>` permalinks for stored runs, and a recent-comparisons strip.
- Per-IP comparison rate limit and a site-wide daily comparison budget (`RAG_INSTRUCTORS_DAILY_BUDGET`, default 500/day), plus a concurrency cap of four in-flight workflows. The per-IP limit now also covers the demo's workflow routes, which previously had the PIN as their only protection against unbounded model spend.

### Fixed
- `LANGGRAPH_TEST_MODE` was inherited as `on` from `.env.local` by the production demo deployment, which left failure injection, checkpoint replay, and note writes reachable to any PIN holder. `serve.sh` now pins it off for every deployed surface.
- The Instructor Compare evidence gate spent its entire refinement budget on every run, re-ranking its way back to the same panel. A round now has to close a gap to earn the next one, which removed a full rerank pass (31 seconds of a measured 114-second run) from the common case.
- Model calls had no timeout, so a hung provider held the request, its checkpoint, and a socket open indefinitely. All OpenAI-compatible clients now come from one factory with an explicit timeout.
- Workflow errors returned raw exception text to the browser, including Supabase messages and table names. They are now logged server-side and reported generically.
- The synthesis step's decision guide came back empty on most gpt-4o-mini runs, because the model returned objects where the parser only accepted strings.

## 2026-08-01

### Added
- Stored quality reviews (Instructor Compare comparisons) can now be printed to PDF from the comparison modal, capturing metrics, quality gates, per-stage model calls, the graph trace, and per-claim verdicts.

## 2026-07-28

### Added
- Public, anonymous search deployment at [search.zencub.com](https://search.zencub.com) (transcript search plus cited Ask, with per-IP rate limits and a site-wide daily ask budget) alongside the existing PIN-gated full demo at [demo.zencub.com](https://demo.zencub.com). Both are served from one codebase; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- A stored research thread can now be resumed and continued from the run explorer, not just viewed.

### Changed
- The assistant now declines off-topic questions instead of answering them from the nearest (but irrelevant) retrieved clips.
- Deploys are now atomic and self-healing: `deploy.sh` builds and restarts both surfaces as one locked step, `/api/health` reports the build's commit and build time, and the `local.zencub-rag-autodeploy` job redeploys automatically whenever the running server drifts from `origin/main`.

## 2026-07-20

### Added
- Self-hosted Langfuse tracing: LangGraph runs are now traced to a self-hosted Langfuse instance, viewable in a new Langfuse tab in the app (latency, cost, node tree).
