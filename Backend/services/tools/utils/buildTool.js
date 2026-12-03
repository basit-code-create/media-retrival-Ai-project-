// ============================================================
// BUILD TOOL
// ============================================================
//
// Wraps a plain OpenAI/Groq-compatible JSON schema into the
// exact tool definition shape the LLM expects.
//
// IMPORTANT:
// Hum Zod se JSON NAHI banate. Kyunke Groq ka `gpt-oss-20b`
// model `zodToJsonSchema` ka output accept nahi karta —
// woh tool call karne ke bajaye "I am sorry" bol deta hai.
//
// Isliye hum definitions folder mein HAND-WRITTEN JSON
// bhejte hain, bilkul waisa hi jaisa purane working
// agentTools.js mein tha.
//
// Zod schemas `schemas/` folder mein rakhe hue hain —
// sirf runtime validation ke liye, LLM ke liye nahi.
// ============================================================

export const buildTool = ({ name, description, parameters }) => {
  if (!name || typeof name !== "string") {
    throw new Error("[buildTool] A tool name is required.");
  }

  if (!description || typeof description !== "string") {
    throw new Error(
      `[buildTool] A description is required for "${name}".`,
    );
  }

  if (!parameters || typeof parameters !== "object") {
    throw new Error(
      `[buildTool] A parameters object is required for "${name}".`,
    );
  }

  return {
    type: "function",
    function: {
      name,
      description,
      parameters,
    },
  };
};