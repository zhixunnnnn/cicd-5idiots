const express = require('express');
const { getAllPackingItem } = require('../models/packingList.model');
const router = express.Router();

router.get('/', (req, res, next) => {
  const id = req.query.id ? String(req.query.id) : undefined;

  getAllPackingItem(id)
    .then((items) => res.status(200).json(items))
    .catch(next);
});


module.exports = router;