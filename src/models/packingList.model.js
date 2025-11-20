const prisma = require('./prismaClient');

module.exports.getAllPackingList = async function getAllPackingList(tripId) {
  return prisma.packingSelection.findMany({
    where: tripId ? { tripId } : {},
    include: {
      Trip: true,                 // capital T
      PackingItemTemplate: true,  // capital P & I & T
      User: true                  // capital U
    }
  });
};

module.exports.addPackingItem = async function addPackingItem(tripId, userId, templateId = null, customName = null) {
  if (!tripId || !userId) throw new Error('tripId and userId are required');

  return prisma.packingSelection.create({
    data: {
      tripId,
      userId,
      templateId,
      customName,
      isChecked: false
    },
    include: {
      trip: true,
      template: true,
      user: true
    }
  });
};

