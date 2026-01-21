const { PrismaClient } = require("@prisma/client");
const { Pool } = require("pg");
const { PrismaPg } = require("@prisma/adapter-pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database with schema-accurate data...");

  // -------------------------
  // USERS
  // -------------------------
  const user1 = await prisma.user.upsert({
    where: { email: "zhixun@example.com" },
    update: {},
    create: {
      name: "Zhi Xun",
      email: "zhixun@example.com",
      passwordHash: "hash123",
      userRole: "user",
    },
  });

  const user2 = await prisma.user.upsert({
    where: { email: "daniel@example.com" },
    update: {},
    create: {
      name: "Daniel",
      email: "daniel@example.com",
      passwordHash: "hash456",
      userRole: "user",
    },
  });

  // -------------------------
  // PERSONALITY PROFILE
  // -------------------------
  await prisma.personalityProfile.upsert({
    where: { userId: user1.id },
    update: {},
    create: {
      userId: user1.id,
      adventurerScore: 80,
      foodieScore: 70,
      cultureScore: 75,
      nightOwlScore: 40,
      natureScore: 60,
      shopaholicScore: 50,
      budgetScore: 30,
      preferredTripPace: "packed",
    },
  });

  // -------------------------
  // TRIP
  // -------------------------
  const trip = await prisma.trip.create({
    data: {
      tripName: "Japan Spring Trip",
      createdBy: user1.id,
      startDate: new Date("2026-03-15"),
      endDate: new Date("2026-03-28"),
      budgetTotal: 2500,
      currency: "SGD",
    },
  });

  // -------------------------
  // TRIP MEMBERS
  // -------------------------
  await prisma.tripMember.createMany({
    data: [
      { tripId: trip.id, userId: user1.id, role: "owner" },
      { tripId: trip.id, userId: user2.id, role: "editor" },
    ],
  });

  // -------------------------
  // TRIP DESTINATIONS
  // -------------------------
  await prisma.tripDestination.createMany({
    data: [
      { tripId: trip.id, country: "Japan", city: "Tokyo", orderIndex: 1 },
      { tripId: trip.id, country: "Japan", city: "Kyoto", orderIndex: 2 },
      { tripId: trip.id, country: "Japan", city: "Osaka", orderIndex: 3 },
    ],
  });

  // -------------------------
  // ITINERARY DAYS
  // -------------------------
  const day1 = await prisma.itineraryDay.create({
    data: {
      tripId: trip.id,
      date: new Date("2026-03-15"),
      notes: "Arrival in Tokyo",
    },
  });

  const day2 = await prisma.itineraryDay.create({
    data: {
      tripId: trip.id,
      date: new Date("2026-03-16"),
      notes: "Explore Shibuya & Harajuku",
    },
  });

  // -------------------------
  // ACTIVITIES
  // -------------------------
  const act1 = await prisma.activity.create({
    data: {
      name: "Ichiran Ramen Shibuya",
      type: "food",
      city: "Tokyo",
      country: "Japan",
      priceEstimate: 15,
      indoor: true,
      rating: 4.5,
    },
  });

  const act2 = await prisma.activity.create({
    data: {
      name: "Meiji Shrine",
      type: "culture",
      city: "Tokyo",
      country: "Japan",
      priceEstimate: 0,
      indoor: false,
      rating: 4.8,
    },
  });

  // -------------------------
  // ITINERARY ACTIVITIES
  // -------------------------
  await prisma.itineraryActivity.createMany({
    data: [
      {
        dayId: day2.id,
        activityId: act1.id,
        startTime: new Date("2026-03-16T11:00:00"),
      },
      {
        dayId: day2.id,
        activityId: act2.id,
        startTime: new Date("2026-03-16T14:00:00"),
      },
    ],
  });

  // -------------------------
  // BUDGET CATEGORIES
  // -------------------------
  const foodCat = await prisma.budgetCategory.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      categoryName: "food",
      allocatedAmount: 500,
    },
  });

  const transportCat = await prisma.budgetCategory.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      categoryName: "transport",
      allocatedAmount: 400,
    },
  });

  const stayCat = await prisma.budgetCategory.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      categoryName: "stay",
      allocatedAmount: 600,
    },
  });

  const activitiesCat = await prisma.budgetCategory.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      categoryName: "activities",
      allocatedAmount: 300,
    },
  });

  const shoppingCat = await prisma.budgetCategory.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      categoryName: "shopping",
      allocatedAmount: 200,
    },
  });

  // -------------------------
  // EXPENSES
  // -------------------------
  await prisma.expense.createMany({
    data: [
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: foodCat.id,
        description: "Ichiran lunch",
        amount: 15,
        date: new Date("2026-03-16"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: foodCat.id,
        description: "Dinner at Gonpachi",
        amount: 45,
        date: new Date("2026-03-16"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: foodCat.id,
        description: "Breakfast near hotel",
        amount: 12,
        date: new Date("2026-03-17"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: transportCat.id,
        description: "JR Pass 7-day",
        amount: 280,
        date: new Date("2026-03-15"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: transportCat.id,
        description: "Taxi to hotel",
        amount: 35,
        date: new Date("2026-03-15"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: stayCat.id,
        description: "Hotel night 1",
        amount: 120,
        date: new Date("2026-03-15"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: stayCat.id,
        description: "Hotel night 2",
        amount: 120,
        date: new Date("2026-03-16"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: stayCat.id,
        description: "Hotel night 3",
        amount: 120,
        date: new Date("2026-03-17"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: activitiesCat.id,
        description: "Meiji Shrine entrance",
        amount: 0,
        date: new Date("2026-03-16"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: activitiesCat.id,
        description: "Tokyo Tower ticket",
        amount: 30,
        date: new Date("2026-03-17"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: shoppingCat.id,
        description: "Shibuya shopping",
        amount: 85,
        date: new Date("2026-03-16"),
      },
      {
        tripId: trip.id,
        userId: user1.id,
        categoryId: shoppingCat.id,
        description: "Takeshita Street souvenirs",
        amount: 65,
        date: new Date("2026-03-17"),
      },
    ],
  });

  // -------------------------
  // PACKING ITEM TEMPLATES
  // -------------------------
  await prisma.packingItemTemplate.createMany({
    data: [
      {
        name: "Passport",
        category: "Documents",
        isDefault: true,
      },
      {
        name: "Winter Jacket",
        category: "Clothes",
        isDefault: true,
      },
    ],
  });

  // -------------------------
  // FLIGHT (SKIPPED - Schema mismatch)
  // -------------------------
  // await prisma.flight.create({
  //   data: {
  //     tripId: trip.id,
  //     airline: "Singapore Airlines",
  //     flightNumber: "SQ12",
  //     originAirport: "SIN",
  //     destinationAirport: "HND",
  //     departureTime: new Date("2026-03-15T01:20:00"),
  //     arrivalTime: new Date("2026-03-15T09:00:00"),
  //     status: "scheduled",
  //   },
  // });

  // -------------------------
  // HOTEL + BOOKING
  // -------------------------
  const hotel = await prisma.hotel.create({
    data: {
      name: "Shinjuku Granbell Hotel",
      city: "Tokyo",
      country: "Japan",
      rating: 4.1,
    },
  });

  await prisma.hotelBooking.create({
    data: {
      tripId: trip.id,
      hotelId: hotel.id,
      checkIn: new Date("2026-03-15"),
      checkOut: new Date("2026-03-18"),
      pricePerNight: 120,
      totalCost: 360,
    },
  });

  // -------------------------
  // REMINDER
  // -------------------------
  await prisma.reminder.create({
    data: {
      userId: user1.id,
      tripId: trip.id,
      message: "Check in for flight",
      remindAt: new Date("2026-03-13T09:00:00"),
      status: "pending",
    },
  });

  // -------------------------
  // NOTIFICATION
  // -------------------------
  // Delete existing notifications for this user to avoid duplicates
  await prisma.notification.deleteMany({
    where: { userId: user1.id },
  });

  await prisma.notification.create({
    data: {
      userId: user1.id,
      title: "Weather Alert",
      message: "Heavy rain expected on March 17.",
    },
  });

  // -------------------------
  // ANALYTICS EVENTS - Daily Steps, Distance, Weather
  // -------------------------
  // Delete existing analytics events for this trip to avoid duplicates
  await prisma.analyticsEvent.deleteMany({
    where: { tripId: trip.id },
  });

  // Create fresh analytics events
  await prisma.analyticsEvent.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      eventType: "daily_steps",
      eventData: { day: "March 15", label: "Mar 15", steps: 8500 },
    },
  });

  await prisma.analyticsEvent.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      eventType: "daily_steps",
      eventData: { day: "March 16", label: "Mar 16", steps: 14200 },
    },
  });

  await prisma.analyticsEvent.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      eventType: "daily_steps",
      eventData: { day: "March 17", label: "Mar 17", steps: 11800 },
    },
  });

  await prisma.analyticsEvent.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      eventType: "daily_steps",
      eventData: { day: "March 18", label: "Mar 18", steps: 9300 },
    },
  });

  await prisma.analyticsEvent.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      eventType: "distance_travelled",
      eventData: { totalKm: 125.5 },
    },
  });

  await prisma.analyticsEvent.create({
    data: {
      tripId: trip.id,
      userId: user1.id,
      eventType: "weather_snapshot",
      eventData: {
        current: {
          condition: "Partly Cloudy",
          temperatureC: 18,
          feelsLikeC: 16,
          humidityPercent: 65,
        },
        outlook: [
          { day: "March 17", icon: "🌧️", summary: "Rainy morning, clear afternoon", min: 14, max: 20 },
          { day: "March 18", icon: "☀️", summary: "Sunny and warm", min: 16, max: 22 },
        ],
      },
    },
  });

  // -------------------------
  // SAVED PLACES (Attractions)
  // -------------------------
  // Delete existing saved places for this user to avoid duplicates
  await prisma.savedPlace.deleteMany({
    where: { userId: user1.id },
  });

  await prisma.savedPlace.create({
    data: {
      userId: user1.id,
      activityId: act1.id,
    },
  });

  await prisma.savedPlace.create({
    data: {
      userId: user1.id,
      activityId: act2.id,
    },
  });

  // -------------------------
  // AI RECOMMENDATION LOGS (Insights)
  // -------------------------
  // Delete existing AI logs for this trip to avoid duplicates
  await prisma.aIRecommendationLog.deleteMany({
    where: { tripId: trip.id },
  });

  await prisma.aIRecommendationLog.create({
    data: {
      userId: user1.id,
      tripId: trip.id,
      requestData: { type: "trip_insight" },
      responseData: { insight: "Consider visiting Senso-ji Temple for cultural immersion." },
    },
  });

  await prisma.aIRecommendationLog.create({
    data: {
      userId: user1.id,
      tripId: trip.id,
      requestData: { type: "trip_insight" },
      responseData: { insight: "Budget tip: Use Suica card for convenient transport across all cities." },
    },
  });

  await prisma.aIRecommendationLog.create({
    data: {
      userId: user1.id,
      tripId: trip.id,
      requestData: { type: "trip_insight" },
      responseData: { insight: "Best time to visit gardens: early morning to avoid crowds." },
    },
  });

  // -------------------------
  // TRANSPORT METHODS
  // -------------------------
  await prisma.transportMethod.createMany({
    data: [
      {
        tripId: trip.id,
        mode: "flight",
        cost: 280,
        durationMinutes: 480,
      },
      {
        tripId: trip.id,
        mode: "taxi",
        cost: 35,
        durationMinutes: 30,
      },
      {
        tripId: trip.id,
        mode: "train",
        cost: 15,
        durationMinutes: 45,
      },
      {
        tripId: trip.id,
        mode: "bus",
        cost: 8,
        durationMinutes: 60,
      },
      {
        tripId: trip.id,
        mode: "walk",
        cost: 0,
        durationMinutes: 120,
      },
    ],
  });

  // -------------------------
  // FINLAND FUN TRIP
  // -------------------------
  const finlandTrip = await prisma.trip.create({
    data: {
      tripName: "Finland Fun",
      createdBy: "fb9a5183-5a32-4b6a-abb6-05a130a4441f",
      startDate: new Date("2025-12-15"),
      endDate: new Date("2025-12-22"),
      budgetTotal: 3000,
      currency: "SGD",
    },
  });

  // Finland destinations
  await prisma.tripDestination.createMany({
    data: [
      { tripId: finlandTrip.id, country: "Finland", city: "Helsinki", orderIndex: 1 },
      { tripId: finlandTrip.id, country: "Finland", city: "Rovaniemi", orderIndex: 2 },
    ],
  });

  // -------------------------
  // STEPS DATA
  // -------------------------
  console.log("Adding steps data...");

  // Finland Fun steps (Dec 15-22, 2025)
  await prisma.analyticsEvent.createMany({
    data: [
      {
        tripId: finlandTrip.id,
        userId: user1.id,
        eventType: "daily_steps",
        eventData: { day: "Mon 15", date: "2025-12-15", steps: 8500 },
        createdAt: new Date("2025-12-15T12:00:00Z"),
      },
      {
        tripId: finlandTrip.id,
        userId: user1.id,
        eventType: "daily_steps",
        eventData: { day: "Tue 16", date: "2025-12-16", steps: 12300 },
        createdAt: new Date("2025-12-16T12:00:00Z"),
      },
      {
        tripId: finlandTrip.id,
        userId: user1.id,
        eventType: "daily_steps",
        eventData: { day: "Wed 17", date: "2025-12-17", steps: 14800 },
        createdAt: new Date("2025-12-17T12:00:00Z"),
      },
      {
        tripId: finlandTrip.id,
        userId: user1.id,
        eventType: "daily_steps",
        eventData: { day: "Thu 18", date: "2025-12-18", steps: 9200 },
        createdAt: new Date("2025-12-18T12:00:00Z"),
      },
      {
        tripId: finlandTrip.id,
        userId: user1.id,
        eventType: "daily_steps",
        eventData: { day: "Fri 19", date: "2025-12-19", steps: 11500 },
        createdAt: new Date("2025-12-19T12:00:00Z"),
      },
      {
        tripId: finlandTrip.id,
        userId: user1.id,
        eventType: "daily_steps",
        eventData: { day: "Sat 20", date: "2025-12-20", steps: 13700 },
        createdAt: new Date("2025-12-20T12:00:00Z"),
      },
      {
        tripId: finlandTrip.id,
        userId: user1.id,
        eventType: "daily_steps",
        eventData: { day: "Sun 21", date: "2025-12-21", steps: 7400 },
        createdAt: new Date("2025-12-21T12:00:00Z"),
      },
      {
        tripId: finlandTrip.id,
        userId: user1.id,
        eventType: "daily_steps",
        eventData: { day: "Mon 22", date: "2025-12-22", steps: 6800 },
        createdAt: new Date("2025-12-22T12:00:00Z"),
      },
    ],
  });

  // Check if Japan and Singapore trips exist and add steps
  const japanTrip = await prisma.trip.findFirst({
    where: { tripName: "Japan Autumn Adventure" },
  });

  if (japanTrip) {
    await prisma.analyticsEvent.createMany({
      data: [
        {
          tripId: japanTrip.id,
          userId: japanTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Fri 1", date: "2025-11-01", steps: 9200 },
          createdAt: new Date("2025-11-01T12:00:00Z"),
        },
        {
          tripId: japanTrip.id,
          userId: japanTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Sat 2", date: "2025-11-02", steps: 15800 },
          createdAt: new Date("2025-11-02T12:00:00Z"),
        },
        {
          tripId: japanTrip.id,
          userId: japanTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Sun 3", date: "2025-11-03", steps: 18200 },
          createdAt: new Date("2025-11-03T12:00:00Z"),
        },
        {
          tripId: japanTrip.id,
          userId: japanTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Mon 4", date: "2025-11-04", steps: 16500 },
          createdAt: new Date("2025-11-04T12:00:00Z"),
        },
        {
          tripId: japanTrip.id,
          userId: japanTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Tue 5", date: "2025-11-05", steps: 14300 },
          createdAt: new Date("2025-11-05T12:00:00Z"),
        },
        {
          tripId: japanTrip.id,
          userId: japanTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Wed 6", date: "2025-11-06", steps: 19100 },
          createdAt: new Date("2025-11-06T12:00:00Z"),
        },
        {
          tripId: japanTrip.id,
          userId: japanTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Thu 7", date: "2025-11-07", steps: 17600 },
          createdAt: new Date("2025-11-07T12:00:00Z"),
        },
        {
          tripId: japanTrip.id,
          userId: japanTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Fri 8", date: "2025-11-08", steps: 13900 },
          createdAt: new Date("2025-11-08T12:00:00Z"),
        },
        {
          tripId: japanTrip.id,
          userId: japanTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Sat 9", date: "2025-11-09", steps: 12700 },
          createdAt: new Date("2025-11-09T12:00:00Z"),
        },
        {
          tripId: japanTrip.id,
          userId: japanTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Sun 10", date: "2025-11-10", steps: 8400 },
          createdAt: new Date("2025-11-10T12:00:00Z"),
        },
      ],
    });
  }

  const singaporeTrip = await prisma.trip.findFirst({
    where: { tripName: "Singapore Holiday" },
  });

  if (singaporeTrip) {
    await prisma.analyticsEvent.createMany({
      data: [
        {
          tripId: singaporeTrip.id,
          userId: singaporeTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Sat 14", date: "2025-12-14", steps: 10500 },
          createdAt: new Date("2025-12-14T12:00:00Z"),
        },
        {
          tripId: singaporeTrip.id,
          userId: singaporeTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Sun 15", date: "2025-12-15", steps: 12800 },
          createdAt: new Date("2025-12-15T12:00:00Z"),
        },
        {
          tripId: singaporeTrip.id,
          userId: singaporeTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Mon 16", date: "2025-12-16", steps: 8700 },
          createdAt: new Date("2025-12-16T12:00:00Z"),
        },
        {
          tripId: singaporeTrip.id,
          userId: singaporeTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Tue 17", date: "2025-12-17", steps: 14200 },
          createdAt: new Date("2025-12-17T12:00:00Z"),
        },
        {
          tripId: singaporeTrip.id,
          userId: singaporeTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Wed 18", date: "2025-12-18", steps: 11900 },
          createdAt: new Date("2025-12-18T12:00:00Z"),
        },
        {
          tripId: singaporeTrip.id,
          userId: singaporeTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Thu 19", date: "2025-12-19", steps: 9300 },
          createdAt: new Date("2025-12-19T12:00:00Z"),
        },
        {
          tripId: singaporeTrip.id,
          userId: singaporeTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Fri 20", date: "2025-12-20", steps: 13600 },
          createdAt: new Date("2025-12-20T12:00:00Z"),
        },
        {
          tripId: singaporeTrip.id,
          userId: singaporeTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Sat 21", date: "2025-12-21", steps: 15100 },
          createdAt: new Date("2025-12-21T12:00:00Z"),
        },
        {
          tripId: singaporeTrip.id,
          userId: singaporeTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Sun 22", date: "2025-12-22", steps: 7200 },
          createdAt: new Date("2025-12-22T12:00:00Z"),
        },
        {
          tripId: singaporeTrip.id,
          userId: singaporeTrip.createdBy,
          eventType: "daily_steps",
          eventData: { day: "Mon 23", date: "2025-12-23", steps: 10800 },
          createdAt: new Date("2025-12-23T12:00:00Z"),
        },
      ],
    });
  }

  console.log("🌱 Seed completed successfully!");
  console.log(`  - Japan Spring Trip: ${trip.id}`);
  console.log(`  - Finland Fun: ${finlandTrip.id}`);
  console.log(`  - Steps data added for Finland Fun, Japan Autumn Adventure, and Singapore Holiday`);
}

main()
  .catch((e) => {
    console.error("❌ Seed Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
