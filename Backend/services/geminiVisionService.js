import fetch from "node-fetch";

const MODEL_NAME = "google/gemini-2.0-flash-001"; // Fast and reliable vision model on OpenRouter

/**
 * Analyze Image to extract description and tags using OpenRouter
 */
const analyzeImageWithGemini = async (imageUrl) => {
  try {
    console.log(`[OpenRouter Vision]: Analyzing image...`);

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL_NAME,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "image_url",
                  image_url: { url: imageUrl },
                },
                {
                  type: "text",
                  text: 'Analyze this image in detail. Return a valid JSON object ONLY (no markdown blocks) with two keys: 1. "description": A concise clear description. 2. "tags": An array of 3 to 6 lowercase tags.',
                },
              ],
            },
          ],
        }),
      },
    );

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "{}";
    const cleanedJSON = content
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(cleanedJSON);
    return {
      description: parsed.description || "No description available.",
      tags: parsed.tags || ["image"],
    };
  } catch (error) {
    console.error(`[OpenRouter Vision Error]: ${error.message}`);
    return {
      description: "Uploaded image file.",
      tags: ["image"],
    };
  }
};

/**
 * Rerank search results using OpenRouter intelligence
 */
const rerankMediaResultsWithGemini = async (query, results) => {
  try {
    if (!results || results.length === 0) return results;

    const candidatesSummary = results.map((item, idx) => ({
      index: idx,
      name: item.originalName,
      description: item.description,
      tags: item.tags,
    }));

    const prompt = `User search query: "${query}"
    Candidates: ${JSON.stringify(candidatesSummary)}
    Task: Reorder these items based on relevance to the search query.
    Return a valid JSON array ONLY containing indices (from 0 to ${results.length - 1}) sorted from most to least relevant. Example: [2, 0, 1]`;

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL_NAME,
          messages: [{ role: "user", content: prompt }],
        }),
      },
    );

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "[]";
    const cleanedText = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();
    const sortedIndices = JSON.parse(cleanedText);

    if (Array.isArray(sortedIndices)) {
      const reranked = sortedIndices.map((idx) => results[idx]).filter(Boolean);
      results.forEach((item) => {
        if (!reranked.includes(item)) reranked.push(item);
      });
      return reranked;
    }

    return results;
  } catch (error) {
    console.error(`[OpenRouter Rerank Error]: ${error.message}`);
    return results;
  }
};

// Aliases taaki controller ke functions match karein
const analyzeImageWithOpenRouter = analyzeImageWithGemini;
const rerankMediaResultsWithOpenRouter = rerankMediaResultsWithGemini;

export {
  analyzeImageWithGemini,
  rerankMediaResultsWithGemini,
  analyzeImageWithOpenRouter,
  rerankMediaResultsWithOpenRouter,
};
