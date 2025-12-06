const prisma = require("./prismaClient");
const argon2 = require("argon2");
const crypto = require("crypto");
const {
  ValidationError,
  NotFoundError,
  ConflictError,
  handlePrismaError,
  withErrorHandling,
} = require("../utils/errorHandler");
const {
  EmailValidator,
  StringValidator,
  MeasurementSystemValidator,
  ObjectBuilder,
} = require("../utils/validators");

/**
 * Admin repository - Handles admin operations for user management
 * Follows SOLID principles with centralized error handling
 */

/**
 * Validates pagination parameters
 * @param {number} page - Page number (1-indexed)
 * @param {number} limit - Items per page
 * @returns {Object} Validated pagination object with skip and take
 */
function validatePagination(page = 1, limit = 20) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  return {
    skip: (pageNum - 1) * limitNum,
    take: limitNum,
    page: pageNum,
    limit: limitNum,
  };
}

/**
 * Builds Prisma where clause from filters
 * @param {Object} filters - Filter object with search, role, dateFrom, dateTo
 * @returns {Object} Prisma where clause
 */
function buildUserFilters(filters = {}) {
  const where = {};

  // Search filter (name or email)
  if (filters.search && StringValidator.isNonEmpty(filters.search)) {
    const searchTerm = filters.search.trim();
    where.OR = [
      { name: { contains: searchTerm, mode: "insensitive" } },
      { email: { contains: searchTerm, mode: "insensitive" } },
    ];
  }

  // Role filter
  if (filters.role && ["user", "admin", "premium"].includes(filters.role)) {
    where.userRole = filters.role;
  }

  // Date range filter (registration date)
  if (filters.dateFrom || filters.dateTo) {
    where.createdAt = {};
    if (filters.dateFrom) {
      where.createdAt.gte = new Date(filters.dateFrom);
    }
    if (filters.dateTo) {
      // Add one day to include the entire end date
      const endDate = new Date(filters.dateTo);
      endDate.setHours(23, 59, 59, 999);
      where.createdAt.lte = endDate;
    }
  }

  return where;
}

/**
 * Gets all users with pagination and filters (admin only)
 * @param {Object} options - Options object
 * @param {number} [options.page=1] - Page number (1-indexed)
 * @param {number} [options.limit=20] - Items per page (max 100)
 * @param {Object} [options.filters] - Filter object
 * @param {string} [options.filters.search] - Search term for name or email
 * @param {string} [options.filters.role] - Filter by user role (user, admin, premium)
 * @param {string} [options.filters.dateFrom] - Filter users created from this date (ISO string)
 * @param {string} [options.filters.dateTo] - Filter users created until this date (ISO string)
 * @returns {Promise<Object>} Object with users array, pagination info, and total count
 * @throws {AppError} If validation fails
 */
module.exports.getAllUsers = withErrorHandling(
  async function getAllUsers(options = {}) {
    const { page = 1, limit = 20, filters = {} } = options;
    const pagination = validatePagination(page, limit);
    const where = buildUserFilters(filters);

    // Get total count for pagination
    const total = await prisma.user.count({ where });

    // Get users with pagination
    const users = await prisma.user.findMany({
      where,
      skip: pagination.skip,
      take: pagination.take,
      select: {
        id: true,
        name: true,
        email: true,
        userRole: true,
        authProvider: true,
        profilePictureUrl: true,
        createdAt: true,
        updatedAt: true,
        lastActiveAt: true,
        isOnline: true,
        _count: {
          select: {
            tripsCreated: true,
            quizResponses: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return {
      users,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    };
  },
  { operation: "get all users", entity: "admin" }
);

/**
 * Gets detailed user information by ID (admin only)
 * @param {string} userId - UUID of the user
 * @returns {Promise<Object>} Detailed user object with related data
 * @throws {AppError} If user not found
 */
module.exports.getUserById = withErrorHandling(
  async function getUserById(userId) {
    if (!userId || typeof userId !== "string") {
      throw ValidationError.invalidInput("User ID is required");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        userRole: true,
        authProvider: true,
        providerId: true,
        providerEmail: true,
        profilePictureUrl: true,
        timezone: true,
        currency: true,
        measurementSystem: true,
        createdAt: true,
        updatedAt: true,
        lastActiveAt: true,
        isOnline: true,
        userPreferences: {
          select: {
            emailNotifications: true,
            flightAlerts: true,
            tripReminders: true,
            groupActivityNotifications: true,
            marketingEmails: true,
            profileVisibility: true,
            activityStatusVisible: true,
            allowDataAnalytics: true,
          },
        },
        personalityProfile: {
          select: {
            id: true,
            personaId: true,
            personaMatchConfidence: true,
            preferredTripPace: true,
            lastQuizCompletedAt: true,
          },
        },
        _count: {
          select: {
            tripsCreated: true,
            tripMemberships: true,
            quizResponses: true,
            flights: true,
            diaryEntries: true,
          },
        },
      },
    });

    if (!user) {
      throw NotFoundError.user();
    }

    return user;
  },
  { operation: "get user by ID", entity: "admin" }
);

/**
 * Updates user information by admin (admin override)
 * @param {string} userId - UUID of the user to update
 * @param {Object} updateData - Object containing fields to update
 * @param {string} [updateData.name] - User's name
 * @param {string} [updateData.email] - User's email
 * @param {string} [updateData.userRole] - User role (user, admin, premium)
 * @param {string} [updateData.currency] - User's currency preference
 * @param {string} [updateData.measurementSystem] - Measurement system (metric, imperial)
 * @param {string} [updateData.timezone] - User's timezone
 * @returns {Promise<Object>} Updated user object
 * @throws {AppError} If user not found, email already exists, or validation fails
 */
module.exports.updateUserByAdmin = withErrorHandling(
  async function updateUserByAdmin(userId, updateData) {
    if (!userId || typeof userId !== "string") {
      throw ValidationError.invalidInput("User ID is required");
    }

    const { name, email, userRole, currency, measurementSystem, timezone } = updateData;

    // Get current user to check existence
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        authProvider: true,
      },
    });

    if (!currentUser) {
      throw NotFoundError.user();
    }

    // Build update data object
    const updateDataObj = {};

    // Validate and add name if provided
    ObjectBuilder.addStringField(updateDataObj, "name", name);

    // Validate and add email if provided
    if (email !== undefined && email !== null && StringValidator.isNonEmpty(email)) {
      const trimmedEmail = email.trim();
      EmailValidator.validate(trimmedEmail);

      // Check if email is already taken by another user
      const existingUser = await prisma.user.findUnique({
        where: { email: EmailValidator.sanitize(trimmedEmail) },
      });

      if (existingUser && existingUser.id !== userId) {
        throw ConflictError.emailExists();
      }

      updateDataObj.email = EmailValidator.sanitize(trimmedEmail);
    }

    // Validate and add userRole if provided
    if (userRole !== undefined && userRole !== null) {
      if (!["user", "admin", "premium"].includes(userRole)) {
        throw ValidationError.invalidInput("Invalid user role. Must be 'user', 'admin', or 'premium'");
      }
      updateDataObj.userRole = userRole;
    }

    // Validate and add currency if provided
    ObjectBuilder.addStringField(updateDataObj, "currency", currency);

    // Validate and add measurement system if provided
    if (measurementSystem !== undefined && measurementSystem !== null && StringValidator.isNonEmpty(measurementSystem)) {
      const validatedSystem = MeasurementSystemValidator.validate(measurementSystem);
      updateDataObj.measurementSystem = validatedSystem;
    }

    // Validate and add timezone if provided
    ObjectBuilder.addStringField(updateDataObj, "timezone", timezone);

    // Ensure at least one field is being updated
    ObjectBuilder.ensureNotEmpty(updateDataObj, "update fields");

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateDataObj,
      select: {
        id: true,
        name: true,
        email: true,
        userRole: true,
        authProvider: true,
        currency: true,
        measurementSystem: true,
        timezone: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return updatedUser;
  },
  { operation: "update user by admin", entity: "admin" }
);

/**
 * Deletes a user account by admin (admin override)
 * @param {string} userId - UUID of the user to delete
 * @returns {Promise<Object>} Success confirmation object
 * @throws {AppError} If user not found
 */
module.exports.deleteUserByAdmin = withErrorHandling(
  async function deleteUserByAdmin(userId) {
    if (!userId || typeof userId !== "string") {
      throw ValidationError.invalidInput("User ID is required");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
      },
    });

    if (!user) {
      throw NotFoundError.user();
    }

    // Prisma will cascade delete all related records
    await prisma.user.delete({
      where: { id: userId },
    });

    return { success: true, deletedUser: { id: user.id, email: user.email } };
  },
  { operation: "delete user by admin", entity: "admin" }
);

/**
 * Generates a secure random password
 * @param {number} length - Password length (default 12)
 * @returns {string} Generated password
 */
function generateSecurePassword(length = 12) {
  // Generate random bytes and convert to base64
  // Remove special characters that might cause issues in URLs/form fields
  const buffer = crypto.randomBytes(length);
  const password = buffer
    .toString("base64")
    .replace(/[+/=]/g, "")
    .slice(0, length);

  // Ensure password has at least one lowercase, one uppercase, one number
  // This is a simple approach - could be enhanced
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  if (hasLower && hasUpper && hasNumber) {
    return password;
  }

  // If doesn't meet requirements, regenerate
  return generateSecurePassword(length);
}

/**
 * Resets a user's password and returns the temporary password (admin only)
 * @param {string} userId - UUID of the user
 * @returns {Promise<Object>} Object with success status and temporary password
 * @throws {AppError} If user not found or user is OAuth-only
 */
module.exports.resetUserPassword = withErrorHandling(
  async function resetUserPassword(userId) {
    if (!userId || typeof userId !== "string") {
      throw ValidationError.invalidInput("User ID is required");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        authProvider: true,
        passwordHash: true,
      },
    });

    if (!user) {
      throw NotFoundError.user();
    }

    // Check if user is OAuth-only (no password set)
    if (user.authProvider !== "email" && !user.passwordHash) {
      throw ValidationError.invalidInput("Cannot reset password for OAuth-only user. OAuth users do not have passwords.");
    }

    // Generate secure temporary password
    const tempPassword = generateSecurePassword(12);

    // Hash the new password
    const passwordHash = await argon2.hash(tempPassword);

    // Update user's password
    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
      },
    });

    // Return temporary password (frontend should display this securely)
    return {
      success: true,
      temporaryPassword: tempPassword,
      userId: user.id,
      email: user.email,
      message: "Password reset successfully. User must change password on next login.",
    };
  },
  { operation: "reset user password", entity: "admin" }
);

