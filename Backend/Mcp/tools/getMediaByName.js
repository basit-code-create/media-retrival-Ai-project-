import { z } from "zod";

import { findExactMedia } from "../../services/documentSearchService.js";
import { resolveUserId } from "../config/userContext.js";
import { mediaResult } from "../utils/images.js";
import { log } from "../utils/log.js";
import { errorResult, jsonResult } from "../utils/responses.js";

export const registerGetMediaByName = (server) => {
  server.registerTool(
    "get_media_by_name",
    {
      title: "Get Media By Name",
      description:
        "Fetch EXACTLY ONE media item by exact filename, exact tag, or media ID. " +
        "Use when the user names a specific file ('invoice.png') or tag. " +
        "Do NOT use for vague queries — use search_media instead. " +
        "READ-ONLY. Returns the item with an actual image preview.",
      inputSchema: z.object({
        name: z
          .string()
          .min(1)
          .max(255)
          .optional()
          .describe("Exact or near-exact file name."),
        tag: z
          .string()
          .min(1)
          .max(100)
          .optional()
          .describe("Exact tag to match."),
        id: z
          .string()
          .min(1)
          .max(64)
          .optional()
          .describe("Media document ID, if known."),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
      },
    },
    async ({ name, tag, id }) => {
      try {
        if (!name && !tag && !id) {
          return errorResult("Provide at least one of: name, tag, or id.");
        }

        const userId = await resolveUserId();
        const item = await findExactMedia({ userId, name, tag, id });

        if (!item) {
          return jsonResult({ success: true, found: false });
        }

        const summary = {
          success: true,
          found: true,
          result: {
            id: item._id.toString(),
            originalName: item.originalName || "",
            cloudinaryUrl: item.cloudinaryUrl || "",
            aiSummary: item.aiSummary || item.description || "",
            tags: Array.isArray(item.tags) ? item.tags : [],
          },
        };

        return await mediaResult({
          text: JSON.stringify(summary, null, 2),
          mediaItems: [
            {
              cloudinaryUrl: item.cloudinaryUrl,
              originalName: item.originalName,
            },
          ],
          maxImages: 1,
        });
      } catch (err) {
        log("get_media_by_name error:", err.message);
        return errorResult(err.message || "get_media_by_name failed.");
      }
    },
  );
};