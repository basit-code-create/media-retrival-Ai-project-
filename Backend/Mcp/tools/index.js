import { registerCheckAdmissionStatus } from "./checkAdmissionStatus.js";
import { registerGetAdmissionRequirements } from "./getAdmissionRequirements.js";
import { registerGetMediaByName } from "./getMediaByName.js";
import { registerListAdmissionApplications } from "./listAdmissionApplications.js";
import { registerListMedia } from "./listMedia.js";
import { registerLookupHubspotContact } from "./lookupHubspotContact.js";
import { registerPreviewAdmissionApplication } from "./previewAdmissionApplication.js";
import { registerSearchMedia } from "./searchMedia.js";
import { registerSubmitAdmissionApplication } from "./submitAdmissionApplication.js";
import { registerUploadTools } from "./uploadTools.js";
import { registerUpdateAdmissionApplicationStatus } from "./updateAdmissionApplicationStatus.js";
/**
 * Register every MCP tool on the given server instance.
 * Order is not significant for MCP — clients discover tools dynamically.
 */
export const registerAllTools = (server) => {
  // ---- Media / RAG ----------------------------------------
  registerSearchMedia(server); 
  registerListMedia(server);
  registerGetMediaByName(server);



   registerUploadTools(server);  



  // ---- Admission (read-only) ------------------------------
  registerGetAdmissionRequirements(server);
  registerPreviewAdmissionApplication(server);
  registerCheckAdmissionStatus(server);

  // ---- HubSpot contact / admin ----------------------------
  registerLookupHubspotContact(server);
  registerListAdmissionApplications(server);

  // ---- Admission (write) ----------------------------------
  registerSubmitAdmissionApplication(server);

  // ---- Admission (super admin write) ----------------------
  registerUpdateAdmissionApplicationStatus(server);

};