const { jwtVerify } = require("jose");
const createError = require("http-errors");

/**
 * Middleware to verify JWT token and attach user info to request
 */
async function verifyToken(req, res, next) {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw createError(401, "No token provided");
    }

    const token = authHeader.substring(7); // Remove "Bearer " prefix

    // Verify token
    const secret = new TextEncoder().encode(
      process.env.JWT_SECRET || "your-secret-key-change-in-production"
    );

    const { payload } = await jwtVerify(token, secret);

    // Attach user info to request object
    req.user = {
      userId: payload.userId,
      email: payload.email,
      userRole: payload.userRole,
    };

    next();
  } catch (error) {
    if (error.code === "ERR_JWT_EXPIRED") {
      return next(createError(401, "Token has expired"));
    }
    if (error.code === "ERR_JWT_INVALID") {
      return next(createError(401, "Invalid token"));
    }
    next(createError(401, "Authentication failed"));
  }
}

module.exports = { verifyToken };
