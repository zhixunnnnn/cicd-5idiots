const prisma = require('./prismaClient');

module.exports.getAllTrip = async function getAllTrip(user_id) {
  return prisma.trip.findMany({
    where: { createdBy: user_id }
  });
};

module.exports.getTripById = async function getAllTrip(tripId) {
  return prisma.trip.findMany({
    where: { id: tripId}
  });
};

module.exports.addTrip = async function addTrip(data) {
  return prisma.trip.create({
    data: {
      tripName: data.tripName,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      budgetTotal: data.budgetTotal || 0,
      currency: data.currency || "SGD",
      createdBy: data.createdBy,  // userId
    }
  });
};