type ServerEnv = {
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  openaiApiKey?: string;
  openRouterApiKey?: string;
  langGraphDatabaseUrl?: string;
  langGraphCheckpointSchema: string;
  langGraphTestMode: boolean;
  ragAnalyzeModel: string;
  ragAnswerModel: string;
  ragEmbeddingModel: string;
  ragRerankModel: string;
  ragRerankEnabled: boolean;
  ragFollowUpRewrite: boolean;
  ragRewriteModel: string;
  ragKeywordRelax: boolean;
  ragCompareMaxRefinementRounds: number;
  ragCompareLocalSemantic: boolean;
  ragQwenBaseUrl: string;
  ragQwenModel: string;
  ragQwenReasoning: string;
  ragOpenRouterBaseUrl: string;
  ragOpenRouterModel: string;
  ragClaudeBin: string;
  ragClaudeModel: string;
};

export const DEFAULT_COMPARE_MAX_REFINEMENT_ROUNDS = 2;
export const MAX_COMPARE_MAX_REFINEMENT_ROUNDS = 3;

export function parseComparisonRefinementRounds(value: string | undefined): number {
  if (value === undefined || value.trim() === "") return DEFAULT_COMPARE_MAX_REFINEMENT_ROUNDS;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return DEFAULT_COMPARE_MAX_REFINEMENT_ROUNDS;
  return Math.min(MAX_COMPARE_MAX_REFINEMENT_ROUNDS, Math.max(0, Math.trunc(parsed)));
}

export function getServerEnv(): ServerEnv {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
  }

  if (!supabaseServiceRoleKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  }

  return {
    supabaseUrl,
    supabaseServiceRoleKey,
    openaiApiKey: process.env.OPENAI_API_KEY,
    openRouterApiKey: process.env.OPENROUTER_API_KEY,
    langGraphDatabaseUrl: process.env.LANGGRAPH_DATABASE_URL,
    langGraphCheckpointSchema: process.env.LANGGRAPH_CHECKPOINT_SCHEMA ?? "langgraph",
    langGraphTestMode: process.env.LANGGRAPH_TEST_MODE === "on",
    ragAnalyzeModel: process.env.RAG_ANALYZE_MODEL ?? "gpt-4o-mini",
    ragAnswerModel: process.env.RAG_ANSWER_MODEL ?? "gpt-4o-mini",
    ragEmbeddingModel: process.env.RAG_EMBEDDING_MODEL ?? "text-embedding-3-small",
    ragRerankModel: process.env.RAG_RERANK_MODEL ?? process.env.RAG_ANALYZE_MODEL ?? "gpt-4o-mini",
    ragRerankEnabled: process.env.RAG_RERANK !== "off",
    // Per-retriever rewrite of Ask follow-ups; "off" restores the joined query.
    ragFollowUpRewrite: process.env.RAG_FOLLOWUP_REWRITE !== "off",
    // Its own setting so an expensive reranker model is not silently reused.
    ragRewriteModel: process.env.RAG_REWRITE_MODEL ?? "gpt-4o-mini",
    // Any-term keyword relaxation for rewritten follow-ups. Off by default: on the
    // 2026-11-23 eval it lowered P@8 (0.548 vs 0.570 rewrite alone). "on" to test.
    ragKeywordRelax: process.env.RAG_KEYWORD_RELAX === "on",
    ragCompareMaxRefinementRounds: parseComparisonRefinementRounds(
      process.env.RAG_COMPARE_MAX_REFINEMENT_ROUNDS,
    ),
    // Vector retrieval for Local Qwen comparisons; "off" means strict zero-paid mode.
    ragCompareLocalSemantic: process.env.RAG_COMPARE_LOCAL_SEMANTIC !== "off",
    // Local Qwen served by Ollama's OpenAI-compatible endpoint on the Mac Studio.
    // Local Qwen = Qwen 4 on local.ollama-qwen4 (bd al-8sh, 2026-12-12). Rollback:
    // RAG_QWEN_BASE_URL=http://localhost:11434/v1 RAG_QWEN_MODEL=qwen3.6:35b-mlx RAG_QWEN_REASONING=off
    ragQwenBaseUrl: process.env.RAG_QWEN_BASE_URL ?? "http://127.0.0.1:9352/v1",
    ragQwenModel: process.env.RAG_QWEN_MODEL ?? "qwen4-local",
    // Thinking level for Local Qwen, sent as reasoning_effort: low (default) |
    // medium | high; "off" = not sent (the old model only).
    ragQwenReasoning: ((r) => (r === "off" ? "" : r))((process.env.RAG_QWEN_REASONING ?? "low").trim()),
    ragOpenRouterBaseUrl: process.env.RAG_OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
    ragOpenRouterModel: process.env.RAG_OPENROUTER_MODEL ?? "qwen/qwen3-235b-a22b-2507",
    // Claude Code CLI. Empty model => CLI's own default.
    ragClaudeBin: process.env.RAG_CLAUDE_BIN ?? "claude",
    ragClaudeModel: process.env.RAG_CLAUDE_MODEL ?? "",
  };
}
