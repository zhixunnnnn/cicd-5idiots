const prisma = require('./prismaClient');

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

  // For each destination, fetch and store weather as analyticsEvent
  for (const destination of trip.destinations) {
    const weather = await getWeatherByCity(destination.city);
    if (weather) {
      await prisma.analyticsEvent.create({
        data: {
          tripId: trip.id,
          userId: trip.createdBy,
          eventType: 'weather_snapshot',
          eventData: weather,
        },
      });
    }
  }

  return trip;
};