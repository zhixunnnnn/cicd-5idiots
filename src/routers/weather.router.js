const express = require('express');
const { generateWeatherController, getWeatherController } = require('../controller/weather');

const router = express.Router();

// Generate weather for a trip
// POST /weather/generate/:tripName
router.post('/generate/:tripName', generateWeatherController);

// Get stored weather for a trip
// GET /weather/:tripName
router.get('/:tripName', getWeatherController);

module.exports = router;
