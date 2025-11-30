const prisma = require('../models/prismaClient');
const { getWeatherByCity } = require('../services/weatherService');

// Generate and save weather for all trip destinations
// POST /weather/generate/:tripName
async function generateWeatherController(req, res, next) {
  try {
    const { tripName } = req.params;

    // Find the trip with destinations
    const trip = await prisma.trip.findFirst({
      where: { tripName },
      include: { destinations: true },
    });

    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    if (!trip.destinations || trip.destinations.length === 0) {
      return res.status(400).json({ error: 'Trip has no destinations' });
    }

    // Fetch weather for each destination city
    const weatherResults = [];
    for (const destination of trip.destinations) {
      try {
        const weather = await getWeatherByCity(destination.city);
        if (weather) {
          // Delete old weather event for this destination
          await prisma.analyticsEvent.deleteMany({
            where: {
              tripId: trip.id,
              eventType: 'weather_snapshot',
            },
          });

          // Create new weather event
          const analyticsEvent = await prisma.analyticsEvent.create({
            data: {
              tripId: trip.id,
              userId: trip.createdBy,
              eventType: 'weather_snapshot',
              eventData: weather,
            },
          });

          weatherResults.push({
            city: destination.city,
            success: true,
            data: weather,
          });
        } else {
          weatherResults.push({
            city: destination.city,
            success: false,
            error: 'Failed to fetch weather',
          });
        }
      } catch (error) {
        weatherResults.push({
          city: destination.city,
          success: false,
          error: error.message,
        });
      }
    }

    res.json({
      tripName,
      generated: new Date(),
      results: weatherResults,
    });
  } catch (error) {
    next(error);
  }
}

// Get stored weather for a trip
// GET /weather/:tripName
async function getWeatherController(req, res, next) {
  try {
    const { tripName } = req.params;

    const trip = await prisma.trip.findFirst({
      where: { tripName },
      include: {
        analyticsEvents: {
          where: { eventType: 'weather_snapshot' },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const weatherEvent = trip.analyticsEvents[0];
    if (!weatherEvent) {
      return res.status(404).json({ 
        error: 'No weather data available',
        message: 'Run POST /weather/generate/:tripName to generate weather data'
      });
    }

    res.json({
      tripName,
      generatedAt: weatherEvent.createdAt,
      weather: weatherEvent.eventData,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  generateWeatherController,
  getWeatherController,
};
