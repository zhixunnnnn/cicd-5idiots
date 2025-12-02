const createError = require('http-errors');
const prisma = require('./prismaClient');
const { getWeatherForTrip } = require('../services/weatherService');

function formatDateRange(startDate, endDate) {
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  return `${fmt.format(startDate)} – ${fmt.format(endDate)}`;
}

function summarizePersonality(profile) {
  if (!profile) {
    return {
      archetype: 'Undefined Traveler',
      summary: 'Add a personality profile to unlock richer insights.',
      highlights: [],
      growthAreas: [],
    };
  }

  const highlights = [];
  const growthAreas = [];

  if (profile.foodieScore > 80) highlights.push('Food-led explorer');
  if (profile.cultureScore > 75) highlights.push('Seeks meaningful cultural stops');
  if (profile.nightOwlScore > 70) highlights.push('Prefers later evenings');
  if (profile.natureScore > 70) highlights.push('Values outdoor escapes');
  if (profile.budgetScore > 70) highlights.push('Keeps spending intentional');

  if (profile.adventurerScore < 50) growthAreas.push('Plan more adventurous detours');
  if (profile.shopaholicScore < 40) growthAreas.push('Schedule lighter retail time');
  if (profile.nightOwlScore > 70) growthAreas.push('Add buffer mornings after late nights');

  const archetype =
    profile.foodieScore > profile.cultureScore ? 'Curious Foodie' : 'Cultural Explorer';

  return {
    archetype,
    summary: `Prefers a ${profile.preferredTripPace} pace with balanced experiences.`,
    highlights,
    growthAreas,
  };
}

function buildFunStats({ distanceKm, stepsSeries, transports }) {
  const stats = [];
  if (distanceKm) {
    stats.push(`You travelled ${distanceKm} km this week.`);
  }

  if (stepsSeries.length) {
    const peak = stepsSeries.reduce((max, entry) => (entry.steps > max.steps ? entry : max), stepsSeries[0]);
    stats.push(`Biggest step day: ${peak.day} with ${peak.steps.toLocaleString()} steps.`);
  }

  if (transports.length) {
    stats.push(`Transport hops logged: ${transports.length}.`);
  }

  return stats;
}

function categorizeNotification(notification) {
  const message = `${notification.title} ${notification.message}`.toLowerCase();
  if (message.includes('delay') || message.includes('strike') || message.includes('rain')) {
    return 'warning';
  }
  return 'info';
}

function sumExpenses(expenses = []) {
  return expenses.reduce((total, expense) => total + Number(expense.amount || 0), 0);
}

function hoursFromMinutes(minutes) {
  return Math.round((minutes / 60) * 10) / 10;
}

module.exports.getTravelDashboard = async function getTravelDashboard(tripName) {
  const trip = await prisma.trip.findFirst({
    where: { tripName },
    include: {
      creator: { include: { personalityProfile: true } },
      destinations: true,
      expenses: true,
      budgetCategories: { include: { expenses: true } },
      transports: true,
      aiLogs: true,
      analyticsEvents: true,
    },
  });

  if (!trip) {
    throw createError(404, 'Trip not found');
  }

  const userId = trip.createdBy;

  const [notifications, savedPlaces] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.savedPlace.findMany({
      where: { userId },
      include: { activity: true },
      orderBy: { addedAt: 'desc' },
      take: 3,
    }),
  ]);

  const stepsEvents = trip.analyticsEvents.filter((event) => event.eventType === 'daily_steps');
  const stepSeries = stepsEvents
    .map((event) => ({
      day: event.eventData.label || event.eventData.day || event.eventData.date,
      steps: event.eventData.steps || 0,
    }))
    .filter((entry) => entry.steps);

  const distanceEvent = trip.analyticsEvents.find(
    (event) => event.eventType === 'distance_travelled'
  );
  const distanceKm = distanceEvent?.eventData?.totalKm || 0;

  // Fetch weather dynamically based on destinations
  let weather = null;
  let weatherMessage = null;
  
  if (trip.destinations && trip.destinations.length > 0) {
    try {
      const weatherResult = await getWeatherForTrip(
        trip.destinations,
        trip.startDate,
        trip.endDate
      );
      weather = weatherResult.weather;
      weatherMessage = weatherResult.message;
    } catch (error) {
      console.error('Failed to fetch weather:', error);
      weatherMessage = 'Unable to fetch weather data at this time';
    }
  } else {
    weatherMessage = 'No destinations added to this trip - add a destination to see weather forecast';
  }

  const tripScoreEvent = trip.analyticsEvents.find((event) => event.eventType === 'trip_score');

  const totalCost = sumExpenses(trip.expenses);
  const travelMinutes = trip.transports.reduce(
    (total, transport) => total + Number(transport.durationMinutes || 0),
    0
  );

  const categoryCosts = trip.budgetCategories.map((category) => ({
    category: category.categoryName,
    allocated: category.allocatedAmount,
    actual: sumExpenses(category.expenses),
  }));

  const insights = trip.aiLogs
    .map((log) => log.responseData?.insight)
    .filter((insight) => typeof insight === 'string' && insight.length);

  const attractions = savedPlaces
    .map((place) => ({
      name: place.activity?.name || 'Saved place',
      reason: place.activity?.description || 'Pinned for this trip.',
    }))
    .filter((item) => item.name);

  return {
    tripMeta: {
      title: trip.tripName,
      dateRange: formatDateRange(trip.startDate, trip.endDate),
      days: Math.max(
        1,
        Math.ceil((trip.endDate.getTime() - trip.startDate.getTime()) / (1000 * 60 * 60 * 24))
      ),
      cities: trip.destinations.map((destination) => destination.city),
    },
    totals: {
      totalCost,
      hoursTraveling: hoursFromMinutes(travelMinutes),
      distanceKm,
    },
    steps: stepSeries,
    categoryCosts,
    weather,
    weatherMessage,
    personality: summarizePersonality(trip.creator.personalityProfile),
    attractions,
    alerts: notifications.map((notification) => ({
      level: categorizeNotification(notification),
      title: notification.title,
      detail: notification.message,
    })),
    insights,
    tripScore: tripScoreEvent?.eventData || null,
    funStats: buildFunStats({ distanceKm, stepsSeries: stepSeries, transports: trip.transports }),
  };
};

