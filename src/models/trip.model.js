const prisma = require('./prismaClient');

module.exports.getAllTrip = async function getAllTrip() {
  return prisma.trip.findMany();
};