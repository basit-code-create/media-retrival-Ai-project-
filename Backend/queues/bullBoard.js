// Backend/queues/bullBoard.js
//
// BullMQ Dashboard (Bull Board) — mounted at /admin/queues
//
// Protected by HTTP Basic Auth using ADMIN_USER / ADMIN_PASSWORD
// from .env. If either is missing, the dashboard is DISABLED
// entirely (fails closed — safer than accidentally exposing it).
//
// The dashboard reuses the same Queue instance from mediaQueue.js
// so there is only ONE Redis connection pool per queue.

import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { ExpressAdapter } from "@bull-board/express";

import { getMediaQueue, MEDIA_QUEUE_NAME } from "./mediaQueue.js";

const DASHBOARD_PATH = "/admin/queues";

// ============================================================
// BASIC AUTH
// ============================================================

const buildAuthMiddleware = () => {
  const user = process.env.ADMIN_USER;
  const pass = process.env.ADMIN_PASSWORD;

  if (!user || !pass) {
    return null;
  }

  return (req, res, next) => {
    const header = req.headers.authorization || "";

    if (!header.startsWith("Basic ")) {
      res.set("WWW-Authenticate", 'Basic realm="BullMQ Dashboard"');
      return res.status(401).send("Authentication required.");
    }

    const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
    const separator = decoded.indexOf(":");
    const reqUser = decoded.slice(0, separator);
    const reqPass = decoded.slice(separator + 1);

    if (reqUser === user && reqPass === pass) {
      return next();
    }

    res.set("WWW-Authenticate", 'Basic realm="BullMQ Dashboard"');
    return res.status(401).send("Invalid credentials.");
  };
};

// ============================================================
// MOUNT
// ============================================================

export const mountBullBoard = (app) => {
  const auth = buildAuthMiddleware();

  if (!auth) {
    console.warn(
      "[BullBoard] Disabled — set ADMIN_USER and ADMIN_PASSWORD in .env to enable.",
    );
    return;
  }

  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath(DASHBOARD_PATH);

  createBullBoard({
    queues: [new BullMQAdapter(getMediaQueue())],
    serverAdapter,
  });

  app.use(DASHBOARD_PATH, auth, serverAdapter.getRouter());

  console.log(
    `[BullBoard] Dashboard mounted at ${DASHBOARD_PATH} ` +
      `(queue: ${MEDIA_QUEUE_NAME})`,
  );
};