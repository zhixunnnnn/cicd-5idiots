const express = require("express");
const { registerUser, loginUser } = require("../models/User.model");
const router = express.Router();

// Helper function to create JWT token
async function createToken(user) {
  // Dynamic import for ESM-only jose package
  const { SignJWT } = await import("jose");

  const secret = new TextEncoder().encode(
    process.env.JWT_SECRET || "your-secret-key-change-in-production"
  );

  const token = await new SignJWT({
    userId: user.id,
    email: user.email,
    userRole: user.userRole,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d") // Token expires in 7 days
    .sign(secret);

  return token;
}

// Register a new user
router.post("/register", (req, res, next) => {
  const { name, email, password } = req.body;

  // Validate required fields
  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ error: "Name, email, and password are required" });
  }

  // Validate password length (minimum 8 characters)
  if (password.length < 8) {
    return res
      .status(400)
      .json({ error: "Password must be at least 8 characters long" });
  }

  registerUser(name, email, password)
    .then((user) => res.status(201).json(user))
    .catch((error) => {
      // Handle unique constraint violation (duplicate email)
      if (error.code === "P2002" && error.meta?.target?.includes("email")) {
        return res.status(409).json({ error: "Email already exists" });
      }
      next(error);
    });
});

// Login a user
router.post("/login", async (req, res, next) => {
  const { email, password } = req.body;

  // Validate required fields
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    // Verify credentials and get user
    const user = await loginUser(email, password);

    // Create JWT token
    const token = await createToken(user);

    // Return user data and token
    res.status(200).json({
      user,
      token,
    });
  } catch (error) {
    // Handle authentication errors
    if (error.statusCode === 401) {
      return res.status(401).json({ error: error.message });
    }
    next(error);
  }
});

module.exports = router;
