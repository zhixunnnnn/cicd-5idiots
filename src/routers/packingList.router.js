const express = require('express');
const { getAllPackingList, addPackingItem } = require('../models/packingList.model'); // <-- import both
const { verifyToken } = require('../middleware/auth.middleware');
const router = express.Router();

// GET packing list for a trip
router.get('/:id', (req, res, next) => {
  const tripId = req.params.id || null;
  console.log("Fetching packing list for tripId:", tripId);
  getAllPackingList(tripId)
    .then((items) => res.status(200).json(items))
    .catch(next);
});

// POST a new packing item
router.post('/', verifyToken,(req, res, next) => {
  const tripId = req.body.tripId;
  const userId = req.user ? req.user.userId : null; // extract from token if available
  const templateId = req.body.templateId || null;
  const customName = req.body.customName || null;
  addPackingItem(tripId, userId, templateId, customName)
    .then((item) => res.status(201).json(item))
    .catch(next);
});

module.exports = router;
