const express = require('express');
const { getAllPackingList, addPackingItem } = require('../models/packingList.model'); // <-- import both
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
router.post('/', (req, res, next) => {
  const { tripId, userId, templateId, customName } = req.body;

  addPackingItem(tripId, userId, templateId, customName)
    .then((item) => res.status(201).json(item))
    .catch(next);
});

module.exports = router;
