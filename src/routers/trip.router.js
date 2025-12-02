const express = require('express');
const { getAllTrip } = require('../models/trip.model');
const router = express.Router();

router.get('/', (req, res, next) => {
  getAllTrip()
    .then((trip) => res.status(200).json(trip))
    .catch(next);
});

module.exports = router;