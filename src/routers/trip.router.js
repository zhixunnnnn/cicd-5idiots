const express = require('express');
const { getAllTrip, getTripById, addTrip} = require('../models/trip.model');
const { verifyToken } = require("../middleware/auth.middleware");
const router = express.Router();

router.get('/', verifyToken,(req, res, next) => {
  getAllTrip(req.user.userId)
    .then((trip) => res.status(200).json(trip))
    .catch(next);
});

router.get('/:id', verifyToken,(req, res, next) => {
  const tripId = req.params.id;
  getTripById(tripId)
    .then((trip) => res.status(200).json(trip))
    .catch(next);
});

router.post("/", verifyToken, (req, res, next) => {
  try {
    const userId = req.user.userId; // extract from token
    data = {
      tripName: req.body.tripName,
      startDate: req.body.startDate,
      endDate: req.body.endDate,
      budgetTotal: req.body.budgetTotal,
      currency: req.body.currency,
      createdBy: userId
    }
    addTrip(data)
    .then((newTrip) => res.status(201).json(newTrip))
    .catch(next);
  } catch (err) {
    next(err);
  }
});
module.exports = router;