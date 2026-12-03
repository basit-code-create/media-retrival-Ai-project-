// Backend/Mcp/tools/uploadTools.js
//
// MCP tool that lets Claude upload an image the user attached in
// the Claude chat. MCP tools cannot read attached files directly,
// but Claude's code sandbox has the file on disk. So we hand Claude
// a one-time upload URL and it curls the file to us.

import { z } from "zod";

import { resolveUserId } from "../config/userContext.js";
import { createUploadToken } from "../upload/uploadRoutes.js";
import { log } from "../utils/log.js";
import { errorResult, jsonResult } from "../utils/responses.js";

const TOKEN_TTL_MINUTES = 15;
const MAX_UPLOADS_PER_TOKEN = 5;

export const registerUploadTools = (server) => {
  server.registerTool(
    "create_upload_link",
    {
      title: "Create Upload Link",

      description:
        "Use this WHENEVER the user has attached an image in the Claude chat " +
        "and wants it saved to their media gallery (e.g. 'save this to my gallery', " +
        "'add this photo to my library', 'upload this image'). " +
        "\n\n" +
        "HOW THIS WORKS:\n" +
        "MCP tools cannot read the attached file — tool calls are text only. " +
        "But your code sandbox HAS the file on disk (usually under " +
        "/mnt/user-data/uploads/). So this tool returns a one-time upload URL " +
        "and a ready-to-run curl command.\n" +
        "\n" +
        "REQUIRED WORKFLOW:\n" +
        "  1. Call this tool with NO arguments.\n" +
        "  2. Read { uploadUrl, curlCommand } from the JSON response.\n" +
        "  3. In the bash sandbox, run the returned curlCommand EXACTLY, " +
        "     but replace FILE_PATH with the real path of the attached file " +
        "     (list /mnt/user-data/uploads/ if unsure — use the actual file name).\n" +
        "  4. Read the JSON response from curl. If it says success:true, the image " +
        "     was accepted and is being indexed. Tell the user it was uploaded and " +
        "     will be searchable in roughly 10–20 seconds.\n" +
        "  5. ONE FILE PER CURL. If the user attached multiple images, issue one " +
        "     curl per file. The same token allows up to 5 uploads.\n" +
        "\n" +
        "IMPORTANT FAILURE HANDLING:\n" +
        "If bash cannot run, or the network is blocked, DO NOT retry endlessly and " +
        "DO NOT invent a success. Instead, give the user the uploadUrl and tell " +
        "them to open it in a browser to upload the image manually.",

      inputSchema: z.object({}),

      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
      },
    },

    async () => {
      try {
        const userId = await resolveUserId();
        const token = createUploadToken(userId);

        const base = process.env.PUBLIC_BASE_URL;

        if (!base || !/^https:\/\//i.test(base)) {
          return errorResult(
            "PUBLIC_BASE_URL is not configured as a public HTTPS URL. " +
              "Set it in .env (e.g. https://<your-ngrok-domain>).",
          );
        }

        const uploadUrl = `${base.replace(/\/+$/, "")}/mcp-upload/${token}`;

        const curlCommand =
          `curl -sS -X POST ` +
          `-H "ngrok-skip-browser-warning: 1" ` +
          `-F "image=@FILE_PATH" ` +
          `"${uploadUrl}"`;

        return jsonResult({
          success: true,
          uploadUrl,
          curlCommand,
          expiresInMinutes: TOKEN_TTL_MINUTES,
          maxUploads: MAX_UPLOADS_PER_TOKEN,
          note:
            "In the sandbox, replace FILE_PATH with the real attached image path " +
            "(usually under /mnt/user-data/uploads/). One curl per file. " +
            "If bash or network fails, share uploadUrl with the user so they can " +
            "open it in a browser to upload manually.",
        });
      } catch (err) {
        log("create_upload_link error:", err.message);
        return errorResult(
          err.message || "create_upload_link failed.",
        );
      }
    },
  );
};