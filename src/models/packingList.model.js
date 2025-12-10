const prisma = require('./prismaClient');

module.exports.getAllPackingList = async function getAllPackingList(tripId, userId) {
  return prisma.packingSelection.findMany({
    where: {
      tripId: tripId,
      userId: userId
    },
    include:{
      template: true
    }
  });
};

module.exports.getSpecificUser = async function getSpecificUser(userId) {
    if (!userId) return null; // 👈 ADD THIS SAFEGUARD
  return prisma.user.findMany({
    where: {
      id: userId
    }
  });
};

module.exports.addPackingItem = async function addPackingItem(
  tripId,
  userId,
  templateId,
  customName
) {
  if (!tripId || !userId) throw new Error("tripId and userId are required");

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
      user: true,
      template: true
    }
  });
};

module.exports.deletePackingItem = async function deletePackingItem(
  itemId,
  userId) {
  const item = await prisma.packingSelection.findUnique({
    where: { id: itemId },
  });

  if (!item) throw new Error("Packing item not found");

  if (item.userId !== userId) throw new Error("Unauthorized");

  // Delete the item
  await prisma.packingSelection.delete({
    where: { id: itemId },
  });

  return; // success
};

module.exports.updatePackingItem = async function updatePackingItem(id, userId, data) {
  const existing = await prisma.packingSelection.findUnique({ where: { id } });
  if (!existing) throw new Error("Item not found");
  if (existing.userId !== userId) throw new Error("Not authorized");

  return prisma.packingSelection.update({
    where: { id },
    data
  });
};



