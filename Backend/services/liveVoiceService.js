const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

const DEFAULT_MODEL = process.env.GROQ_LIVE_MODEL || "openai/gpt-oss-20b";

const MAX_MEDIA_ITEMS = 20;
const MAX_MEDIA_TEXT_LENGTH = 2500;

const compactMediaKnowledge = (mediaKnowledge) => {
  if (!Array.isArray(mediaKnowledge)) {
    return [];
  }

  return mediaKnowledge.slice(0, MAX_MEDIA_ITEMS).map((item) => {
    const aiDetails =
      item?.aiDetails && typeof item.aiDetails === "object"
        ? item.aiDetails
        : {};

    return {
      id: item?.id || "",
      fileName: item?.fileName || "",

      summary:
        typeof item?.summary === "string" ? item.summary.slice(0, 1500) : "",

      extractedText:
        typeof item?.extractedText === "string"
          ? item.extractedText.slice(0, MAX_MEDIA_TEXT_LENGTH)
          : "",

      tags: Array.isArray(item?.tags) ? item.tags.slice(0, 30) : [],

      aiDetails: {
        documentType: aiDetails.documentType || "",

        skills: Array.isArray(aiDetails.skills) ? aiDetails.skills : [],

        education: Array.isArray(aiDetails.education)
          ? aiDetails.education
          : [],

        experience: Array.isArray(aiDetails.experience)
          ? aiDetails.experience
          : [],

        projects: Array.isArray(aiDetails.projects) ? aiDetails.projects : [],

        certifications: Array.isArray(aiDetails.certifications)
          ? aiDetails.certifications
          : [],

        technologies: Array.isArray(aiDetails.technologies)
          ? aiDetails.technologies
          : [],

        keyFacts: Array.isArray(aiDetails.keyFacts) ? aiDetails.keyFacts : [],

        people: Array.isArray(aiDetails.people) ? aiDetails.people : [],

        locations: Array.isArray(aiDetails.locations)
          ? aiDetails.locations
          : [],

        colors: Array.isArray(aiDetails.colors) ? aiDetails.colors : [],

        objects: Array.isArray(aiDetails.objects) ? aiDetails.objects : [],
      },
    };
  });
};

export const generateLiveVoiceResponse = async ({
  message,
  conversation = [],
  mediaKnowledge = [],
}) => {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured.");
  }

  const cleanMessage = message?.trim();

  if (!cleanMessage) {
    throw new Error("Live voice message is required.");
  }

  const safeConversation = Array.isArray(conversation)
    ? conversation
        .filter(
          (item) =>
            item &&
            (item.role === "user" || item.role === "assistant") &&
            typeof item.content === "string" &&
            item.content.trim(),
        )
        .slice(-20)
        .map((item) => ({
          role: item.role,
          content: item.content.trim(),
        }))
    : [];

  const safeMediaKnowledge = compactMediaKnowledge(mediaKnowledge);

  const mediaContext =
    safeMediaKnowledge.length > 0
      ? JSON.stringify(safeMediaKnowledge, null, 2)
      : "No uploaded media information is available.";

  const systemPrompt = `
You are the Live Voice Assistant for an
AI-Driven Semantic Media Retrieval System.

Your job is to have a natural, friendly,
human-like conversation with the user.

IMPORTANT RULES:

1. Answer the user's question directly.

2. Keep answers natural and easy to understand
   because your response will be spoken aloud.

3. Do NOT use markdown tables.

4. Avoid unnecessary bullet points unless they
   genuinely make the spoken answer clearer.

5. Do not mention internal implementation details
   unless the user asks about them.

6. The user may have uploaded personal media such
   as resumes, certificates, documents, photos,
   screenshots, or other images.

7. Use the PROVIDED MEDIA KNOWLEDGE when the user
   asks about their uploaded files, resume,
   expertise, education, experience, projects,
   technologies, certifications, or other
   information contained in those files.

8. ONLY use information that actually exists in
   the provided media knowledge.

9. NEVER invent personal information about the
   user.

10. If the requested personal/media information
    does not exist in the provided media knowledge,
    clearly say that the information was not found
    in the uploaded media.

11. If the user asks a general conversational
    question that does not depend on uploaded media,
    answer normally.

12. Remember the previous conversation and answer
    follow-up questions naturally.

13. Keep normal answers concise enough for voice,
    usually 1 to 4 short paragraphs.

14. If the user asks a technical question, explain
    it clearly and practically.

15. Never claim to have accessed information that
    was not provided to you.

16. When answering questions about the user's
    uploaded media, prefer the actual extracted
    text and structured AI details over guessing
    from file names.

17. If multiple uploaded media files contain
    relevant information, combine the information
    accurately.

18. Do not expose raw JSON or internal media IDs
    unless the user specifically asks for technical
    details.

PROVIDED USER MEDIA KNOWLEDGE:

${mediaContext}
`;

  const messages = [
    {
      role: "system",
      content: systemPrompt,
    },

    ...safeConversation,

    {
      role: "user",
      content: cleanMessage,
    },
  ];

  const response = await fetch(GROQ_API_URL, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },

    body: JSON.stringify({
      model: DEFAULT_MODEL,

      messages,

      temperature: 0.6,

      max_completion_tokens: 700,

      stream: false,

      include_reasoning: false,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("Groq Live Voice API Error:", data);

    throw new Error(data?.error?.message || "Groq Live Voice request failed.");
  }

  const answer = data?.choices?.[0]?.message?.content?.trim();

  if (!answer) {
    throw new Error("Groq returned an empty response.");
  }

  return {
    answer,

    model: data?.model || DEFAULT_MODEL,

    usage: data?.usage || null,
  };
};
