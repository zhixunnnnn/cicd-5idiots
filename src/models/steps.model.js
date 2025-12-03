const prisma = require('./prismaClient');

async function saveSteps(userId, tripName, date, steps) {
  try {
    // First, find the trip
    const trip = await prisma.trip.findFirst({
      where: {
        userId: userId,
        tripName: tripName,
      },
    });

    if (!trip) {
      throw new Error(`Trip '${tripName}' not found for user`);
    }

    // Parse the date string to Date object
    const eventDate = new Date(date);
    if (isNaN(eventDate.getTime())) {
      throw new Error('Invalid date format');
    }

    // Get day of week (0 = Sunday, 6 = Saturday)
    const dayOfWeek = eventDate.getDay();
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = daysOfWeek[dayOfWeek];

    // Check if an analytics event for this date already exists
    const existingEvent = await prisma.analyticsEvent.findFirst({
      where: {
        tripId: trip.tripId,
        eventType: 'daily_steps',
        eventData: {
          path: ['date'],
          equals: date,
        },
      },
    });

    let result;

    if (existingEvent) {
      // Update existing event
      result = await prisma.analyticsEvent.update({
        where: {
          eventId: existingEvent.eventId,
        },
        data: {
          eventData: {
            day: dayName,
            date: date,
            steps: steps,
          },
          timestamp: new Date(),
        },
      });
      console.log('✏️ Updated existing steps event:', result.eventId);
    } else {
      // Create new event
      result = await prisma.analyticsEvent.create({
        data: {
          tripId: trip.tripId,
          eventType: 'daily_steps',
          eventData: {
            day: dayName,
            date: date,
            steps: steps,
          },
          timestamp: new Date(),
        },
      });
      console.log('Created new steps event:', result.eventId);
    }

    return {
      eventId: result.eventId,
      tripId: result.tripId,
      date: date,
      steps: steps,
      day: dayName,
    };
  } catch (error) {
    console.error('Error in saveSteps:', error);
    throw error;
  }
}

module.exports = {
  saveSteps,
};
