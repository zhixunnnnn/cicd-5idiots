const createError = require('http-errors');
const { getTravelDashboard } = require('../models/travelDashboard.model');

async function getTravelDashboardController(req, res, next) {
  const { tripName } = req.params;

  if (!tripName) {
    return next(createError(400, 'tripName is required'));
  }

  try {
    const dashboard = await getTravelDashboard(tripName);
    return res.json(dashboard);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getTravelDashboardController,
};
