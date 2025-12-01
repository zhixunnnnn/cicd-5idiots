const express = require('express');
const { getAllTrip, createTrip } = require('../models/trip.model');
const router = express.Router();

router.get('/', (req, res, next) => {
  console.log('[Trip Router] GET / called');
  getAllTrip()
    .then((trip) => {
      console.log(`[Trip Router] Retrieved ${trip.length} trips`);
      res.status(200).json(trip);
    })
    .catch((err) => {
      console.error('[Trip Router] Error:', err.message);
      next(err);
    });
});

module.exports = router;

// POST /trip - create a new trip and auto-generate weather
router.post('/', async (req, res, next) => {
  try {
    const trip = await createTrip(req.body);
    res.status(201).json(trip);
  } catch (err) {
    next(err);
  }
});