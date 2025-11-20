const prisma = require('./prismaClient');

module.exports.getAllPackingItem = async function getAllPackingItem(tripId) {
  if (tripId) {
    return prisma.packingItem.findMany({
      where: {
        tripId: tripId
      }
    });
  }

  return prisma.packingItem.findMany();
};

