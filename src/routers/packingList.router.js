const express = require('express');
const { getAllPackingItem } = require('../models/packingList.model');
const router = express.Router();

router.get('/', (req, res, next) => {
  const id = req.query.id ? String(req.query.id) : undefined;

  getAllPackingItem(id)
    .then((items) => res.status(200).json(items))
    .catch(next);
});

router.post('/', (req, res, next) => {
  const { tripId, name, category } = req.body;
  
  addPackingItem(tripId, name, category)
    .then(item => res.status(201).json(item))
    .catch(next);
});

module.exports = router;