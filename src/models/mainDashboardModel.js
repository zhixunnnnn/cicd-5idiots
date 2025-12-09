const prisma = require('./prismaClient');
const { geocodeCity } = require('../services/weatherService');

module.exports.getUserTripsAndSettings = async function getUserTripsAndSettings(userId) {
  console.log('=== Main Dashboard Query Debug ===');
  console.log('Fetching trips for userId:', userId);
  
  const [trips, user] = await Promise.all([
    prisma.trip.findMany({
      where: { createdBy: userId },
      include: {
        destinations: true
      },
      orderBy: { startDate: 'desc' }
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { currency: true }
    })
  ]);

  console.log('Found trips count:', trips.length);
  console.log('Trip creators:', trips.map(t => ({ name: t.tripName, createdBy: t.createdBy })));
  console.log('===================================');

  // Sort destinations by orderIndex manually
  trips.forEach(trip => {
    if (trip.destinations) {
      trip.destinations.sort((a, b) => a.orderIndex - b.orderIndex);
    }
  });

  return {
    trips,
    userCurrency: user?.currency || 'USD'
  };
};

module.exports.createTrip = async function createTrip(tripData) {
  const { tripName, startDate, endDate, budgetTotal, currency, destinations } = tripData;
  
  // Validate all destinations exist
  const validationErrors = [];
  const validatedDestinations = [];
  
  for (let i = 0; i < destinations.length; i++) {
    const dest = destinations[i];
    try {
      // First try to validate with country
      const coords = await geocodeCity(dest.city, dest.country);
      
      if (!coords) {
        // City not found in specified country - check if city exists at all
        const cityExists = await geocodeCity(dest.city);
        if (!cityExists) {
          validationErrors.push(`City "${dest.city}" not found`);
        } else {
          validationErrors.push(`City "${dest.city}" not found in "${dest.country}". It exists in ${cityExists.country}`);
        }
      } else {
        validatedDestinations.push({
          country: dest.country,
          city: dest.city,
          orderIndex: i
        });
      }
    } catch (error) {
      validationErrors.push(`Unable to verify city "${dest.city}"`);
    }
  }
  
  // If any validation errors, throw error
  if (validationErrors.length > 0) {
    const error = new Error(`Invalid destinations: ${validationErrors.join(', ')}`);
    error.status = 400;
    throw error;
  }
  
  return prisma.trip.create({
    data: {
      tripName,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      budgetTotal: budgetTotal || 0,
      currency,
      createdBy: tripData.userId,
      destinations: {
        create: validatedDestinations
      }
    },
    include: {
      destinations: true
    }
  });
};
