const express = require("express");
const { requireAdmin } = require("../middleware/auth.middleware");
const { prisma } = require("../prismaClient");
const axios = require("axios");

const router = express.Router();

const ORS_API_KEY = process.env.ORS_API_KEY;
const ORS_GEOCODE_URL = "https://api.openrouteservice.org/geocode/search";

// helper to geocode "name, city, country"
async function geocodeActivity(activity) {
  const parts = [activity.name, activity.city, activity.country].filter(Boolean);
  const text = parts.join(", ");

  const res = await axios.get(ORS_GEOCODE_URL, {
    params: {
      api_key: ORS_API_KEY,
      text,
      size: 1
    }
  });

  const features = res.data.features || [];
  if (!features.length) return null;

  const [lon, lat] = features[0].geometry.coordinates;
  return { lat, lon };
}

// POST /api/activities/geocode-missing
router.post("/geocode-missing", requireAdmin, async (req, res, next) => {
  try {
    // optional: avoid geocoding exact duplicate name+city multiple times
    const activities = await prisma.activity.findMany({
      where: {
        OR: [
          { latitude: null },
          { longitude: null }
        ]
      }
    });

    const seenKey = new Set();
    const updates = [];

    for (const a of activities) {
      const key = `${a.name}|${a.city || ""}|${a.country || ""}`;
      if (seenKey.has(key)) continue;
      seenKey.add(key);

      if (!a.city && !a.country) continue;

      try {
        const coords = await geocodeActivity(a);
        if (!coords) continue;

        const updated = await prisma.activity.update({
          where: { id: a.id },
          data: {
            latitude: coords.lat,
            longitude: coords.lon
          }
        });

        updates.push({
          id: updated.id,
          name: updated.name,
          lat: updated.latitude,
          lon: updated.longitude
        });
      } catch (err) {
        // ignore failures per row, continue with others
        console.error("Failed to geocode activity", a.id, err.message);
      }
    }

    res.json({
      updatedCount: updates.length,
      updated: updates
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
