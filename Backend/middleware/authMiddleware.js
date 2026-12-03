// import jwt from "jsonwebtoken";
// import asyncHandler from "express-async-handler";
// import User from "../models/User.js";

// export const protect = asyncHandler(async (req, res, next) => {
//   let token;

//   if (
//     req.headers.authorization &&
//     req.headers.authorization.startsWith("Bearer")
//   ) {
//     try {
//       token = req.headers.authorization.split(" ")[1];

//       const decoded = jwt.verify(token, process.env.JWT_SECRET);

//       req.user = await User.findById(decoded.id).select("-password");

//       if (!req.user) {
//         res.status(401);
//         throw new Error("User account not found");
//       }

//       next();
//     } catch (error) {
//       res.status(401);
//       throw new Error("Not authorized, invalid or expired token");
//     }
//   }

//   if (!token) {
//     res.status(401);
//     throw new Error("Not authorized, no token provided");
//   }
// });




// cached
// Backend/middleware/authMiddleware.js
import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import User from "../models/User.js";
import { withCache } from "../utils/cache.js";

const USER_CACHE_TTL = 60 * 15; // Redis: 15 min
const USER_MEMORY_TTL = 30;     // in-process RAM: 30 s (zero network)

export const protect = asyncHandler(async (req, res, next) => {
  // 1. Header check
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer")) {
    res.status(401);
    throw new Error("Not authorized, no token provided");
  }

  // 2. Verify JWT
  let decoded;
  try {
    const token = authHeader.split(" ")[1];
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    res.status(401);
    throw new Error("Not authorized, invalid or expired token");
  }

  // 3. Load user: RAM -> Redis -> MongoDB (single-flight, fails open)
  let cachedUser;
  try {
    const result = await withCache({
      key: `user:${decoded.id}`,
      ttlSeconds: USER_CACHE_TTL,
      memoryTtlSeconds: USER_MEMORY_TTL,
      producer: async () => {
        const dbUser = await User.findById(decoded.id)
          .select("-password")
          .lean();

        if (!dbUser) return null; // null is never cached

        // Store _id as a string so it survives JSON serialization
        return {
          _id: String(dbUser._id),
          name: dbUser.name,
          email: dbUser.email,
          isEmailVerified: dbUser.isEmailVerified,
        };
      },
    });

    cachedUser = result.value;
  } catch (err) {
    // A real DB failure is a 500, not an auth failure
    console.error("[Auth] User lookup failed:", err.message);
    res.status(500);
    throw new Error("Authentication service temporarily unavailable");
  }

  if (!cachedUser) {
    res.status(401);
    throw new Error("User account not found");
  }

  // 4. Rebuild req.user with a real ObjectId (controllers rely on it)
  req.user = {
    ...cachedUser,
    _id: new mongoose.Types.ObjectId(cachedUser._id),
  };

  next();
});