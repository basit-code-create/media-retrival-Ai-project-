import OpenAI from "openai";
import Groq from "groq-sdk";

// ============================================================
// AI PROVIDER ROUTER
// ------------------------------------------------------------
// Tries Groq first, then Gemini, then OpenRouter.
//
// - On a healthy Groq, execution is identical to today.
// - On a retryable Groq failure (429 / 5xx / network), the
//   request is silently retried against the next provider.
// - All providers are OpenAI-compatible, so the response
//   shape is identical (.choices[0].message) and downstream
//   code does not need to change.
//
// Provider availability is decided by the presence of the
// matching API key in .env. Missing keys are skipped silently.
// ============================================================

// ------------------------------------------------------------
// CLIENTS (cached)
// ------------------------------------------------------------

let _groqClient = null;
let _geminiClient = null;
let _openRouterClient = null;

const getGroqClient = () => {
  if (_groqClient) return _groqClient;
  if (!process.env.GROQ_API_KEY) return null;

  _groqClient = new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });

  return _groqClient;
};

// Gemini exposes an OpenAI-compatible endpoint:
//   https://generativelanguage.googleapis.com/v1beta/openai/
// It accepts tools, vision content arrays, and json_object
// response format.
const getGeminiClient = () => {
  if (_geminiClient) return _geminiClient;
  if (!process.env.GEMINI_API_KEY) return null;

  _geminiClient = new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL:
      "https://generativelanguage.googleapis.com/v1beta/openai/",
  });

  return _geminiClient;
};

const getOpenRouterClient = () => {
  if (_openRouterClient) return _openRouterClient;
  if (!process.env.OPENROUTER_API_KEY) return null;

  _openRouterClient = new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "https://your-app.example.com",
      "X-Title": "AI Media Search",
    },
  });

  return _openRouterClient;
};

// ------------------------------------------------------------
// MODEL NAMES
// ------------------------------------------------------------

// Google retired gemini-2.0-flash. Current name is gemini-3.8-flash.
const GEMINI_CHAT_MODEL =
  process.env.GEMINI_CHAT_MODEL || "gemini-2.5-flash";

const GEMINI_VISION_MODEL =
  process.env.GEMINI_VISION_MODEL || "gemini-2.5-flash";

const OPENROUTER_CHAT_MODEL =
  process.env.OPENROUTER_CHAT_MODEL ||
  "openrouter/free";

const OPENROUTER_VISION_MODEL =
  process.env.OPENROUTER_VISION_MODEL ||
  "openrouter/free";

// ------------------------------------------------------------
// RETRYABILITY
// ------------------------------------------------------------

const isRetryableStatus = (status) => {
  if (status === undefined || status === null) return true; // network
  return status === 429 || status >= 500;
};

// ------------------------------------------------------------
// PROVIDER BUILDER
// ------------------------------------------------------------

const buildProviderChain = ({ preferVision, groqModel }) => {
  const chain = [];

  // ---- Groq (primary) ----
  const groq = getGroqClient();
  if (groq) {
    chain.push({
      name: "groq",
      client: groq,
      model: groqModel,
      supportsReasoningEffort: true,
      supportsParallelToolCalls: true,
    });
  }

  // ---- Gemini (fallback 1) ----
  const gemini = getGeminiClient();
  if (gemini) {
    chain.push({
      name: "gemini",
      client: gemini,
      model: preferVision ? GEMINI_VISION_MODEL : GEMINI_CHAT_MODEL,
      supportsReasoningEffort: false,
      supportsParallelToolCalls: false,
    });
  }

  // ---- OpenRouter (fallback 2) ----
  const openRouter = getOpenRouterClient();
  if (openRouter) {
    chain.push({
      name: "openrouter",
      client: openRouter,
      model: preferVision
        ? OPENROUTER_VISION_MODEL
        : OPENROUTER_CHAT_MODEL,
      supportsReasoningEffort: false,
      supportsParallelToolCalls: false,
    });
  }

  return chain;
};

// ------------------------------------------------------------
// REASONING EFFORT (Groq only)
// ------------------------------------------------------------

const reasoningEffortForGroq = (model) => {
  if (typeof model !== "string") return "none";
  return model.startsWith("openai/gpt-oss") ? "low" : "none";
};

// ============================================================
// ⬇️⬇️⬇️  CHANGE #1 — ADDED (Gemini thought_signature helpers)
// ============================================================
//
// Gemini 3.x requires every functionCall part to carry a
// `thought_signature`. When we fall back to Gemini AFTER a
// Groq tool-call turn, the assistant message has NO signature
// (Groq doesn't produce them). Gemini rejects such requests:
//
//   400 "Function call is missing a thought_signature"
//
// Two-part fix:
//   1. Skip Gemini entirely if tool history exists from another
//      provider (safest — default).
//   2. If GEMINI_ALLOW_TOOL_HISTORY=true, inject Google's
//      documented dummy sentinel "skip_thought_signature_validator"
//      into the FIRST functionCall part of each assistant turn.
//
// Ref: https://ai.google.dev/gemini-api/docs/thought-signatures
// ============================================================

const GEMINI_ALLOW_TOOL_HISTORY =
  process.env.GEMINI_ALLOW_TOOL_HISTORY === "true";

const conversationHasToolHistory = (messages) => {
  if (!Array.isArray(messages)) return false;

  return messages.some(
    (msg) =>
      msg?.role === "assistant" &&
      Array.isArray(msg.tool_calls) &&
      msg.tool_calls.length > 0,
  );
};

const injectGeminiThoughtSignatures = (messages) => {
  if (!Array.isArray(messages)) return messages;

  return messages.map((msg) => {
    // Only assistant messages with tool_calls need patching
    if (
      msg?.role !== "assistant" ||
      !Array.isArray(msg.tool_calls) ||
      msg.tool_calls.length === 0
    ) {
      return msg;
    }

    const patchedToolCalls = msg.tool_calls.map((tc, index) => {
      // Google docs: only the FIRST parallel call needs the signature
      if (index !== 0) return tc;

      return {
        ...tc,
        extra_content: {
          ...(tc?.extra_content || {}),
          google: {
            ...(tc?.extra_content?.google || {}),
            thought_signature: "skip_thought_signature_validator",
          },
        },
      };
    });

    return {
      ...msg,
      tool_calls: patchedToolCalls,
    };
  });
};

// ============================================================
// ⬆️⬆️⬆️  END CHANGE #1
// ============================================================

// ------------------------------------------------------------
// RESPONSE FORMAT ADAPTER
// ------------------------------------------------------------
//
// Groq and OpenRouter fully support OpenAI's
// `response_format: { type: "json_schema", json_schema: { name, strict, schema } }`.
//
// Gemini's OpenAI-compat endpoint does NOT reliably accept
// json_schema. Sending it returns:
//
//   400 INVALID_ARGUMENT: Request contains an invalid argument.
//
// For Gemini, we downgrade to `json_object`, which is universally
// supported. The system prompt already contains the word "JSON",
// which is what Gemini requires for json_object mode.
// ------------------------------------------------------------

const adaptResponseFormatForProvider = (
  providerName,
  responseFormat,
) => {
  if (!responseFormat) return undefined;

  if (providerName === "gemini") {
    if (responseFormat.type === "json_schema") {
      return { type: "json_object" };
    }
    return responseFormat;
  }

  return responseFormat;
};

// ------------------------------------------------------------
// MAIN ROUTER
// ------------------------------------------------------------
//
// Accepts the same arguments the Groq SDK accepts. Tries each
// provider in order until one succeeds. Returns the raw
// response from whichever provider succeeded, plus a
// non-enumerable `__provider` field for debugging.
// ------------------------------------------------------------

export const routeChatCompletion = async ({
  messages,
  tools,
  tool_choice,
  temperature = 0,
  max_tokens,
  response_format,
  groqModel,
  preferVision = false,
  parallel_tool_calls = true,
}) => {
  const chain = buildProviderChain({ preferVision, groqModel });

  if (chain.length === 0) {
    throw new Error(
      "No AI provider is configured. Set at least one of GROQ_API_KEY, GEMINI_API_KEY, or OPENROUTER_API_KEY.",
    );
  }

  const errors = [];

  // ============================================================
  // ⬇️⬇️⬇️  CHANGE #2 — ADDED (compute once, used in loop)
  // ============================================================
  const hasToolHistory = conversationHasToolHistory(messages);
  // ============================================================
  // ⬆️⬆️⬆️  END CHANGE #2
  // ============================================================

  for (const provider of chain) {
    // ============================================================
    // ⬇️⬇️⬇️  CHANGE #3 — ADDED (Gemini safety gate)
    // ============================================================
    // Gemini can't continue a conversation whose tool calls
    // were generated by another provider (missing
    // thought_signature). Skip Gemini in that case — unless
    // GEMINI_ALLOW_TOOL_HISTORY=true.
    // ============================================================
    if (
      provider.name === "gemini" &&
      hasToolHistory &&
      !GEMINI_ALLOW_TOOL_HISTORY
    ) {
      console.warn(
        "[AI Router] Skipping Gemini — conversation has tool history from another provider (thought_signature mismatch).",
      );

      errors.push({
        provider: "gemini",
        status: "skipped",
        message:
          "Skipped: tool history from another provider lacks Gemini thought_signature.",
      });

      continue;
    }
    // ============================================================
    // ⬆️⬆️⬆️  END CHANGE #3
    // ============================================================

    // ============================================================
    // ⬇️⬇️⬇️  CHANGE #4 — MODIFIED (apply bypass if opt-in)
    // ============================================================
    const providerMessages =
      provider.name === "gemini" && hasToolHistory
        ? injectGeminiThoughtSignatures(messages)
        : messages;

    const params = {
      model: provider.model,
      messages: providerMessages,   // 👈 was `messages`
      temperature,
    };
    // ============================================================
    // ⬆️⬆️⬆️  END CHANGE #4
    // ============================================================

    // ------------------------------------------------------------------
    // TOKEN LIMIT PARAM — PROVIDER-SPECIFIC NAME
    // ------------------------------------------------------------------
    //
    // Groq SDK accepts `max_completion_tokens` (current preferred name).
    // Gemini's OpenAI-compat endpoint REJECTS the request with a 400 when
    // both `max_tokens` and `max_completion_tokens` are set:
    //
    //   "max_tokens and max_completion_tokens cannot both be set"
    //
    // OpenRouter also expects `max_tokens`.
    //
    // So we send ONLY ONE, per provider.
    // ------------------------------------------------------------------
    if (typeof max_tokens === "number") {
      if (provider.name === "groq") {
        params.max_completion_tokens = max_tokens;
      } else {
        params.max_tokens = max_tokens;
      }
    }

    if (Array.isArray(tools) && tools.length > 0) {
      params.tools = tools;

      if (tool_choice) {
        params.tool_choice = tool_choice;
      }

      if (
        provider.supportsParallelToolCalls &&
        parallel_tool_calls
      ) {
        params.parallel_tool_calls = true;
      }
    }

    // ------------------------------------------------------------------
    // RESPONSE FORMAT — provider-adapted
    // ------------------------------------------------------------------
    const adaptedResponseFormat = adaptResponseFormatForProvider(
      provider.name,
      response_format,
    );

    if (adaptedResponseFormat) {
      params.response_format = adaptedResponseFormat;
    }

    if (provider.supportsReasoningEffort) {
      params.reasoning_effort = reasoningEffortForGroq(
        provider.model,
      );
    }

    try {
      console.log(
        `[AI Router] Trying ${provider.name} / ${provider.model}...`,
      );

      const response =
        await provider.client.chat.completions.create(params);

      console.log(
        `[AI Router] ${provider.name} responded OK`,
      );

      // Attach provider name for optional debugging
      try {
        Object.defineProperty(response, "__provider", {
          value: provider.name,
          enumerable: false,
        });
      } catch {
        // Ignore — some SDK response objects may be frozen
      }

      return response;
    } catch (error) {
      const status =
        error?.status ||
        error?.response?.status ||
        undefined;

      if (!isRetryableStatus(status)) {
        console.error(
          `[AI Router] ${provider.name} failed with non-retryable status ${status} — rethrowing`,
        );

        console.error(
          `[AI Router] ${provider.name} error body:`,
          error?.error || error?.response?.data || error?.message,
        );

        throw error;
      }

      console.warn(
        `[AI Router] ${provider.name} failed (status=${status}): ${error?.message}`,
      );

      errors.push({
        provider: provider.name,
        status,
        message: error?.message,
      });

      // Continue to next provider
    }
  }

  console.error(
    `[AI Router] All providers failed:`,
    JSON.stringify(errors, null, 2),
  );

  const err = new Error(
    "All AI providers are temporarily unavailable. Please try again in a moment.",
  );
  err.providerErrors = errors;
  throw err;
};

// ------------------------------------------------------------
// PROVIDER STATUS (for diagnostics / health endpoint)
// ------------------------------------------------------------

export const getAvailableProviders = () => {
  const providers = [];

  if (process.env.GROQ_API_KEY) providers.push("groq");
  if (process.env.GEMINI_API_KEY) providers.push("gemini");
  if (process.env.OPENROUTER_API_KEY)
    providers.push("openrouter");

  return providers;
};