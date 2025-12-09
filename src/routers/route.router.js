// src/routers/route.router.js
const express = require("express");
const { requireAuth } = require("../middleware/auth.middleware");
const { getRouteToActivity } = require("../controller/route.controller");

const router = express.Router();

router.get("/activity/:activityId", requireAuth, getRouteToActivity);

module.exports = router;
