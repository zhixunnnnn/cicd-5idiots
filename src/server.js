const app = require('./app');
const prisma = require('./models/prismaClient');
const { updateTripState } = require('./services/tripStateManager');

const port = process.env.PORT || 3000;

// Auto-update trip statuses based on dates
async function autoUpdateTripStatuses() {
  try {
    const trips = await prisma.trip.findMany({
      where: {
        status: {
          in: ['PLANNING', 'PLANNING_COMPLETE', 'IN_PROGRESS']
        }
      },
      select: { id: true }
    });

    console.log(`Checking ${trips.length} trips for status updates...`);
    
    for (const trip of trips) {
      await updateTripState(trip.id);
    }
  } catch (error) {
    console.error('Error auto-updating trip statuses:', error);
  }
}

const server = app.listen(port, async () => {
  console.log(`App listening on port ${port}`);
  
  // Auto-update trip statuses on server start
  await autoUpdateTripStatuses();
  
  // Schedule to run every hour
  setInterval(autoUpdateTripStatuses, 60 * 60 * 1000);
});

// Handle unhandled errors
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

server.on('error', (err) => {
  console.error('Server error:', err);
});
