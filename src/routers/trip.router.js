const express = require('express');
const { getAllTrip, getTripById, addTrip, addTripMember, deleteTripMember, getTripMembers } = require('../models/trip.model');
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

// GET all members in a trip
router.get("/:tripId/members", verifyToken, (req, res, next) => {
  getTripMembers(req.params.tripId)
    .then(members =>{ 
      res.status(200).json(members)
    })
    .catch(next);
});

// ADD a member to a trip
router.post("/:tripId/members", verifyToken, (req, res, next) => {
  try {
    const data = {
      tripId: req.body.tripId,
      userId: req.body.userId,
      role: req.body.role || "member"
    };

    addTripMember(data)
      .then(newMember => res.status(201).json(newMember))
      .catch(next);

  } catch (err) {
    next(err);
  }
});

// DELETE trip member
router.delete("/:id", verifyToken, (req, res, next) => {
  deleteTripMember(req.params.id)
    .then(() => res.status(204).end())
    .catch(next);
});

module.exports = router;
