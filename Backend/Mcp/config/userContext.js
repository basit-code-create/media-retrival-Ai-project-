import { AsyncLocalStorage } from "async_hooks";
import mongoose from "mongoose";
import User from "../../models/User.js";
import { log } from "../utils/log.js";

// Per-request user context (OAuth HTTP mode ke liye)
export const userContextStorage = new AsyncLocalStorage();

let envResolvedUserId = null;

export const resolveUserId = async () => {
  // 1. Per-request (OAuth HTTP) context — highest priority
  const fromContext = userContextStorage.getStore()?.userId;
  if (fromContext) return String(fromContext);

  // 2. Env-cached (stdio / Claude Desktop ke liye)
  if (envResolvedUserId) return envResolvedUserId;

  const idFromEnv = process.env.MCP_USER_ID?.trim();
  const emailFromEnv = process.env.MCP_USER_EMAIL?.trim().toLowerCase();

  if (idFromEnv && mongoose.Types.ObjectId.isValid(idFromEnv)) {
    envResolvedUserId = idFromEnv;
    log(`User context resolved from MCP_USER_ID: ${envResolvedUserId}`);
    return envResolvedUserId;
  }

  if (emailFromEnv) {
    const user = await User.findOne({ email: emailFromEnv })
      .select("_id")
      .lean();

    if (!user) {
      throw new Error(
        `No user found for MCP_USER_EMAIL="${emailFromEnv}".`,
      );
    }

    envResolvedUserId = user._id.toString();
    log(`User context resolved from MCP_USER_EMAIL: ${envResolvedUserId}`);
    return envResolvedUserId;
  }

  throw new Error(
    "User context is not configured. Set MCP_USER_ID or MCP_USER_EMAIL, " +
      "or authenticate via OAuth.",
  );
};