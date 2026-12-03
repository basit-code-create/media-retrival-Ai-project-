// Backend/queues/mediaQueue.js

import { Queue } from "bullmq";
import { getRedisConnectionOptions } from "../config/redis.js";

export const MEDIA_QUEUE_NAME = "media-processing";

let mediaQueue = null;

export const getMediaQueue = () => {
  if (mediaQueue) return mediaQueue;

  mediaQueue = new Queue(MEDIA_QUEUE_NAME, {
    connection: getRedisConnectionOptions(),

    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 5_000 },
      removeOnComplete: { age: 3_600, count: 500 },
      removeOnFail: { age: 86_400 },
    },
  });

  mediaQueue.on("error", (err) => {
    console.error("[MediaQueue Error]:", err.message);
  });

  return mediaQueue;
};

/**
 * Enqueue a background AI indexing job for a freshly uploaded media doc.
 *
 * NOTE: BullMQ forbids ":" inside custom job IDs (it's the Redis key
 * separator). We use "media-<id>" instead of "media:<id>".
 */
export const enqueueMediaProcessing = async ({ mediaId }) => {
  const queue = getMediaQueue();

  return queue.add(
    "process-media",
    { mediaId: String(mediaId) },
    { jobId: `media-${mediaId}` },  
  );
};

export const closeMediaQueue = async () => {
  if (mediaQueue) {
    await mediaQueue.close();
    mediaQueue = null;
  }
};