const express = require("express");
const { getAllTrip, getUserTrips, createTrip } = require("../models/trip.model");
const { verifyToken } = require("../middleware/auth.middleware");
const router = express.Router();

/**
 * GET /api/trip
 * Gets trips for the authenticated user
 * Requires authentication
 * Follows Single Responsibility Principle: Route handler only responsible for HTTP concerns
 */
router.get("/", verifyToken, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const trips = await getUserTrips(userId);
    res.status(200).json(trips);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/trip/all
 * Gets all trips (admin only - use with caution)
 * Requires authentication
 */
router.get("/all", verifyToken, async (req, res, next) => {
  try {
    // Optional: Add admin role check here
    // if (req.user.userRole !== 'admin') {
    //   return res.status(403).json({ error: 'Forbidden' });
    // }
    const trips = await getAllTrip();
    res.status(200).json(trips);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/trip
 * Creates a new trip and auto-generates weather
 * Requires authentication
 */
router.post("/", verifyToken, async (req, res, next) => {
  try {
    const trip = await createTrip(req.body);
    res.status(201).json(trip);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
