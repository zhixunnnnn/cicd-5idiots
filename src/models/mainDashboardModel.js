const prisma = require('./prismaClient');

module.exports.getUserTripsAndSettings = async function getUserTripsAndSettings(userId) {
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
  
  return prisma.trip.create({
    data: {
      tripName,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      budgetTotal: budgetTotal || 0,
      currency,
      createdBy: tripData.userId,
      destinations: {
        create: destinations.map((dest, index) => ({
          country: dest.country,
          city: dest.city,
          orderIndex: index
        }))
      }
    },
    include: {
      destinations: true
    }
  });
};
