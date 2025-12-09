const express = require("express");
const { requireAuth } = require("../middleware/auth.middleware");
const { prisma } = require("../prismaClient");
const axios = require("axios");

const router = express.Router();

const ORS_API_KEY = process.env.ORS_API_KEY;
const ORS_GEOCODE_URL = "https://api.openrouteservice.org/geocode/search";

const CITY_CENTERS = {
  Tokyo: [139.6917, 35.6895],
  Helsinki: [24.9384, 60.1699],
  Rovaniemi: [25.7240, 66.5030],
  Beijing: [116.4074, 39.9042] // add Beijing
};


// Country name → ISO3 code
const COUNTRY_ISO = {
  Japan: "JPN",
  Finland: "FIN"
};

// Geocode a single activity using ORS
async function geocodeActivity(activity) {
  const name = activity.name || "";
  const city = activity.city || "";
  const country = activity.country || "";

  const textParts = [name, city, country].filter(Boolean);
  const text = textParts.join(", ");

  const params = {
    api_key: ORS_API_KEY,
    text,
    size: 1
  };

  // Country restriction
  const COUNTRY_ISO = {
    Japan: "JPN",
    Finland: "FIN",
    China: "CHN"
  };
  const iso = COUNTRY_ISO[country];
  if (iso) {
    params["boundary.country"] = iso;
  }

  // Bias results near the given city centre
  const center = CITY_CENTERS[city];
  if (center) {
    params.focus_point_lon = center[0];
    params.focus_point_lat = center[1];
  }

  const res = await axios.get(ORS_GEOCODE_URL, { params });
  const features = res.data.features || [];
  if (!features.length) return null;

  const feat = features[0];
  const [lon, lat] = feat.geometry.coordinates;
  return { lat, lon };
}

// POST /api/activities/geocode-missing
router.post("/geocode-missing", requireAuth, async (req, res, next) => {
  try {
    const activities = await prisma.activity.findMany({
      where: {
        OR: [{ latitude: null }, { longitude: null }]
      }
    });

    console.log("Geocode-missing found", activities.length, "activities");
    const seenKey = new Set();
    const updates = [];

    for (const a of activities) {
      console.log(
        "Checking activity",
        a.id,
        a.name,
        a.city,
        a.country,
        a.latitude,
        a.longitude
      );

      const key = `${a.name}|${a.city || ""}|${a.country || ""}`;
      if (seenKey.has(key)) continue;
      seenKey.add(key);
      if (!a.city && !a.country) continue;

      try {
        const coords = await geocodeActivity(a);
        console.log("Geocode result for", a.id, a.name, "=>", coords);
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
        console.error("Failed to geocode activity", a.id, a.name, err.message);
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
