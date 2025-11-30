const express = require('express');
const { getAllTrip, getTripById } = require('../models/trip.model');
const router = express.Router();

router.get('/', (req, res, next) => {
  getAllTrip()
    .then((trip) => res.status(200).json(trip))
    .catch(next);
});

router.get('/:id', (req, res, next) => {
  const tripId = req.params.id;
  getTripById(tripId)
    .then((trip) => res.status(200).json(trip))
    .catch(next);
});

module.exports = router;