const prisma = require('./prismaClient');

/**
 * Gets all trips (admin function - use with caution)
 * @returns {Promise<Array>} Array of all trips
 */
module.exports.getAllTrip = async function getAllTrip() {
  return prisma.trip.findMany();
};

/**
 * Gets trips for a specific user
 * Follows Single Responsibility Principle: Only responsible for fetching user's trips
 * @param {string} userId - The user ID to filter trips by
 * @returns {Promise<Array>} Array of trips created by the user
 */
module.exports.getUserTrips = async function getUserTrips(userId) {
  if (!userId) {
    throw new Error('User ID is required');
  }
  
  return prisma.trip.findMany({
    where: {
      createdBy: userId,
    },
    include: {
      destinations: {
        orderBy: {
          orderIndex: 'asc',
        },
      },
    },
    orderBy: {
      startDate: 'desc',
    },
  });
};