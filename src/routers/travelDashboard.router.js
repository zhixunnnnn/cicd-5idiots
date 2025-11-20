const express = require('express');
const { getTravelDashboardController } = require('../controller/travelDashboard');

const router = express.Router();

router.get('/:tripName', getTravelDashboardController);

module.exports = router;
