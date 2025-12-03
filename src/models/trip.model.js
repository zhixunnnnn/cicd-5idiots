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
  return prisma.$transaction(async (tx) => {
    // 1️⃣ Create the trip
    const newTrip = await tx.trip.create({
      data: {
        tripName: data.tripName,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        budgetTotal: data.budgetTotal || 0,
        currency: data.currency || "SGD",
        createdBy: data.createdBy,
      },
    });

    // 2️⃣ Add creator as a TripMember with OWNER role
    await tx.tripMember.create({
      data: {
        tripId: newTrip.id,
        userId: data.createdBy,
        role: "owner",   // 🔥 ensure this matches your TripRole enum
      },
    });

    return newTrip;
  });
};

module.exports.addTripMember = async function addTripMember(data) {
  return prisma.tripMember.create({
    data: {
      tripId: data.tripId,
      userId: data.userId,
      role: data.role || "member"
    }
  });
};

module.exports.deleteTripMember = async function deleteTripMember(id) {
  return prisma.tripMember.delete({
    where: { id }
  });
};

module.exports.getTripMembers = async function getTripMembers(tripId) {
  return prisma.tripMember.findMany({
    where: { tripId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          profilePictureUrl: true   // optional but useful
        }
      }
    }
  });
};
