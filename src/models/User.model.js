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

  // Check if email is being updated and if it already exists
  if (email) {
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser && existingUser.id !== userId) {
      const error = new Error("Email already exists");
      error.statusCode = 409;
      throw error;
    }
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(name && { name }),
      ...(email && { email }),
    },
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

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(currency && { currency }),
      ...(measurementSystem && { measurementSystem }),
      ...(timezone && { timezone }),
    },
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
