const prisma = require('./prismaClient');

module.exports.getAllTrip = async function getAllTrip() {
  return prisma.trip.findMany();
};

module.exports.getTripById = async function getAllTrip(tripId) {
  return prisma.trip.findMany({
    where: { id: tripId}
  });
};