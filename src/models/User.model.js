const prisma = require("./prismaClient");
const argon2 = require("argon2");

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
