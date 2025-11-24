const prisma = require("./prismaClient");
const argon2 = require("argon2");

/**
 * Registers a new user in the system
 * @param {string} name - User's full name
 * @param {string} email - User's email address (must be unique)
 * @param {string} password - Plain text password to be hashed
 * @returns {Promise<Object>} User object without password hash
 * @throws {Error} If email already exists or validation fails
 */
module.exports.registerUser = async function registerUser(
  name,
  email,
  password
) {
  // Hash the password using argon2
  const passwordHash = await argon2.hash(password);

  // Create the user in the database
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
    },
    // Don't return the password hash in the response
    select: {
      id: true,
      name: true,
      email: true,
      userRole: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return user;
};

/**
 * Authenticates a user by verifying email and password
 * @param {string} email - User's email address
 * @param {string} password - Plain text password to verify
 * @returns {Promise<Object>} User object without password hash
 * @throws {Error} If credentials are invalid
 */
module.exports.loginUser = async function loginUser(email, password) {
  // Find user by email
  const user = await prisma.user.findUnique({
    where: { email },
  });

  // If user doesn't exist, throw error
  if (!user) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  // Verify password using argon2
  const isValidPassword = await argon2.verify(user.passwordHash, password);

  // If password is invalid, throw error
  if (!isValidPassword) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  // Return user data without password hash
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    userRole: user.userRole,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

/**
 * Retrieves user settings by user ID
 * @param {string} userId - UUID of the user
 * @returns {Promise<Object|null>} User settings object or null if not found
 */
module.exports.getUserSettings = async function getUserSettings(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      userRole: true,
      currency: true,
      measurementSystem: true,
      timezone: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return user;
};

/**
 * Updates user profile information (name, email)
 * @param {string} userId - UUID of the user
 * @param {Object} updateData - Object containing fields to update (name, email)
 * @returns {Promise<Object>} Updated user object
 * @throws {Error} If user not found or email already exists
 */
module.exports.updateUserProfile = async function updateUserProfile(
  userId,
  updateData
) {
  const { name, email } = updateData;

  // Build update data object, including fields that are explicitly provided and non-empty
  const updateDataObj = {};

  if (
    name !== undefined &&
    name !== null &&
    typeof name === "string" &&
    name.trim()
  ) {
    updateDataObj.name = name.trim();
  }

  if (
    email !== undefined &&
    email !== null &&
    typeof email === "string" &&
    email.trim()
  ) {
    const trimmedEmail = email.trim();

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      const error = new Error("Invalid email format");
      error.statusCode = 400;
      throw error;
    }

    // Check if email is already taken by another user
    const existingUser = await prisma.user.findUnique({
      where: { email: trimmedEmail },
    });

    if (existingUser && existingUser.id !== userId) {
      const error = new Error("Email already exists");
      error.statusCode = 409;
      throw error;
    }

    updateDataObj.email = trimmedEmail;
  }

  // Ensure at least one field is being updated
  if (Object.keys(updateDataObj).length === 0) {
    const error = new Error("No valid fields to update");
    error.statusCode = 400;
    throw error;
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: updateDataObj,
    select: {
      id: true,
      name: true,
      email: true,
      userRole: true,
      currency: true,
      measurementSystem: true,
      timezone: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return updatedUser;
};

/**
 * Updates user preferences (currency, measurementSystem, timezone)
 * @param {string} userId - UUID of the user
 * @param {Object} preferences - Object containing preference fields
 * @returns {Promise<Object>} Updated user object
 * @throws {Error} If user not found
 */
module.exports.updateUserPreferences = async function updateUserPreferences(
  userId,
  preferences
) {
  const { currency, measurementSystem, timezone } = preferences;

  console.log("[DEBUG] updateUserPreferences called:");
  console.log("  User ID:", userId);
  console.log("  Currency:", currency, "(type:", typeof currency, ")");
  console.log(
    "  Measurement System:",
    measurementSystem,
    "(type:",
    typeof measurementSystem,
    ")"
  );
  console.log("  Timezone:", timezone, "(type:", typeof timezone, ")");

  // Build update data object, including fields that are explicitly provided and non-empty
  const updateDataObj = {};

  if (
    currency !== undefined &&
    currency !== null &&
    typeof currency === "string" &&
    currency.trim()
  ) {
    updateDataObj.currency = currency.trim();
  }

  if (
    measurementSystem !== undefined &&
    measurementSystem !== null &&
    typeof measurementSystem === "string" &&
    measurementSystem.trim()
  ) {
    const trimmedSystem = measurementSystem.trim();
    if (!["metric", "imperial"].includes(trimmedSystem)) {
      const error = new Error(
        "Measurement system must be 'metric' or 'imperial'"
      );
      error.statusCode = 400;
      throw error;
    }
    updateDataObj.measurementSystem = trimmedSystem;
  }

  if (
    timezone !== undefined &&
    timezone !== null &&
    typeof timezone === "string" &&
    timezone.trim()
  ) {
    updateDataObj.timezone = timezone.trim();
    console.log(
      "[DEBUG] Timezone added to updateDataObj:",
      updateDataObj.timezone
    );
  } else {
    console.log("[DEBUG] Timezone NOT added to updateDataObj. Reasons:");
    console.log("  - undefined:", timezone === undefined);
    console.log("  - null:", timezone === null);
    console.log(
      "  - type check:",
      typeof timezone === "string" ? "PASS" : "FAIL"
    );
    console.log(
      "  - trim check:",
      timezone && typeof timezone === "string"
        ? timezone.trim()
          ? "PASS"
          : "FAIL - empty after trim"
        : "N/A"
    );
  }

  console.log(
    "[DEBUG] Final updateDataObj:",
    JSON.stringify(updateDataObj, null, 2)
  );

  // Ensure at least one field is being updated
  if (Object.keys(updateDataObj).length === 0) {
    console.log("[DEBUG] ERROR: No valid preference fields to update");
    const error = new Error("No valid preference fields to update");
    error.statusCode = 400;
    throw error;
  }

  console.log("[DEBUG] Updating database with:", updateDataObj);
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: updateDataObj,
    select: {
      id: true,
      name: true,
      email: true,
      userRole: true,
      currency: true,
      measurementSystem: true,
      timezone: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  console.log(
    "[DEBUG] Database update successful. Updated user timezone:",
    updatedUser.timezone
  );
  return updatedUser;
};

/**
 * Updates user password after verifying current password
 * @param {string} userId - UUID of the user
 * @param {string} currentPassword - Current plain text password
 * @param {string} newPassword - New plain text password to be hashed
 * @returns {Promise<Object>} Updated user object
 * @throws {Error} If current password is incorrect or user not found
 */
module.exports.updateUserPassword = async function updateUserPassword(
  userId,
  currentPassword,
  newPassword
) {
  // Retrieve user with password hash
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      passwordHash: true,
    },
  });

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  // Verify current password
  const isValidPassword = await argon2.verify(
    user.passwordHash,
    currentPassword
  );

  if (!isValidPassword) {
    const error = new Error("Current password is incorrect");
    error.statusCode = 401;
    throw error;
  }

  // Hash new password
  const newPasswordHash = await argon2.hash(newPassword);

  // Update password
  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: newPasswordHash,
    },
  });

  return { success: true };
};

/**
 * Deletes a user account and all associated data
 * @param {string} userId - UUID of the user
 * @returns {Promise<Object>} Success confirmation object
 * @throws {Error} If user not found
 */
module.exports.deleteUser = async function deleteUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  // Prisma will cascade delete all related records
  await prisma.user.delete({
    where: { id: userId },
  });

  return { success: true };
};
