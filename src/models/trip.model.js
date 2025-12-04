const prisma = require('./prismaClient');

/**
 * Gets all trips (admin function - use with caution)
 * @returns {Promise<Array>} Array of all trips
 */
module.exports.getAllTrip = async function getAllTrip() {
  return prisma.trip.findMany();
};

const { getWeatherByCity } = require('../services/weatherService');

module.exports.createTrip = async function createTrip(tripData) {
  // Create the trip and its destinations
  const trip = await prisma.trip.create({
    data: {
      ...tripData,
      destinations: tripData.destinations
        ? { create: tripData.destinations }
        : undefined,
    },
    include: { destinations: true },
  });

  // Fetch weather for all destinations and store as a single consolidated snapshot
  if (trip.destinations && trip.destinations.length > 0) {
    const weatherByCity = {};
    
    // Convert dates to strings (Prisma returns Date objects)
    const startDateStr = trip.startDate instanceof Date 
      ? trip.startDate.toISOString().split('T')[0] 
      : trip.startDate;
    const endDateStr = trip.endDate instanceof Date 
      ? trip.endDate.toISOString().split('T')[0] 
      : trip.endDate;
    
    for (const destination of trip.destinations) {
      try {
        const weather = await getWeatherByCity(
          destination.city, 
          destination.country,
          startDateStr,
          endDateStr
        );
        if (weather) {
          weatherByCity[destination.city] = weather;
        }
      } catch (error) {
        console.error(`Failed to fetch weather for ${destination.city}:`, error.message);
      }
    }

    // Only create weather snapshot if we got weather for at least one destination
    if (Object.keys(weatherByCity).length > 0) {
      await prisma.analyticsEvent.create({
        data: {
          tripId: trip.id,
          userId: trip.createdBy,
          eventType: 'weather_snapshot',
          eventData: weatherByCity,
        },
      });
    }
  }

  return trip;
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