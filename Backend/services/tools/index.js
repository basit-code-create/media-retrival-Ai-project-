// ============================================================
// TOOLS — MAIN BARREL
// ============================================================
//
// Single source of truth for every agent tool definition.
//
// Each tool lives in its own file under ./definitions/ and
// uses a Zod schema from ./schemas/ to build its parameters.
//
// Runtime implementations live in:
//   - ./toolExecutor.js
//   - ./admissionAdminTool.js
//
// Do NOT import the runtime implementations from here.
// ============================================================

import { searchDocumentsTool } from "./definitions/searchDocuments.tool.js";
import { listAllMediaTool } from "./definitions/listAllMedia.tool.js";
import { getAdmissionRequirementsTool } from "./definitions/getAdmissionRequirements.tool.js";
import { getHubSpotContactTool } from "./definitions/getHubspotContact.tool.js";
import { getAllAdmissionApplicationsTool } from "./definitions/getAllAdmissionApplications.tool.js";
import { getSpecificPhotoTool } from "./definitions/getSpecificPhoto.tool.js";
import { previewApplicationTool } from "./definitions/previewApplication.tool.js";
import { applySelfTool } from "./definitions/applySelf.tool.js";

// ------------------------------------------------------------
// ORDER MATTERS — this is the array the LLM sees.
// Keep it identical to the previous order to preserve behavior.
// ------------------------------------------------------------

export const AGENT_TOOLS = [
  searchDocumentsTool,
  listAllMediaTool,
  getAdmissionRequirementsTool,
  previewApplicationTool,
  getHubSpotContactTool,
  applySelfTool,
  getAllAdmissionApplicationsTool,
  getSpecificPhotoTool,
];

// ------------------------------------------------------------
// Individual exports (for tests / direct imports).
// ------------------------------------------------------------

export {
  searchDocumentsTool,
  listAllMediaTool,
  getAdmissionRequirementsTool,
  getHubSpotContactTool,
  getAllAdmissionApplicationsTool,
  getSpecificPhotoTool,
  previewApplicationTool,
  applySelfTool,
};