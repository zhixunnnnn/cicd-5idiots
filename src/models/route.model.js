const axios = require("axios");
const { prisma } = require("../prismaClient");

const ORS_API_KEY = process.env.ORS_API_KEY;
const ORS_BASE = "https://api.openrouteservice.org";
const ORS_GEOCODE_URL = "https://api.openrouteservice.org/geocode/search";



const SPECIAL_ACTIVITY_STARTS = {
// key: activity id or name; example by name:
"Great Wall of China|Beijing|China": [116.565, 40.431] // [lon, lat] near road
};

// City centres (lon, lat) for bias & fallback
const CITY_CENTERS = {
    Tokyo: [139.6917, 35.6895],
    Helsinki: [24.9384, 60.1699],
    Rovaniemi: [25.7240, 66.5030],
    Beijing: [116.4074, 39.9042]
  };
  
async function getActivityById(activityId) {
  return prisma.activity.findUnique({
    where: { id: Number(activityId) }
  });
}

// Find an airport near given city/country using ORS geocoder
async function findAirportNearCity(city, country) {
    // Explicit choice for Tokyo
    if (city === "Tokyo" && country === "Japan") {
      return {
        name: "Haneda Airport",
        coords: [139.7798, 35.5494]
      };
    }
  
    // Explicit choice for Beijing
    if (city === "Beijing" && country === "China") {
      return {
        name: "Beijing Capital International Airport",
        coords: [116.5846, 40.0801]
      };
    }
  
    // Fall back to ORS geocode search
    const parts = ["airport", city, country].filter(Boolean);
    const text = parts.join(", ");
  
    const params = {
      api_key: ORS_API_KEY,
      text,
      size: 1
    };
  
    const res = await axios.get(ORS_GEOCODE_URL, { params });
    const features = res.data.features || [];
    if (!features.length) return null;
  
    const feat = features[0];
    const [lon, lat] = feat.geometry.coordinates;
    const name =
      (feat.properties && (feat.properties.name || feat.properties.label)) ||
      `${city || "Nearest"} Airport`;
  
    return {
      name,
      coords: [lon, lat]
    };
  }

// ORS Directions: from -> to
async function fetchDirections({ from, to, profile = "driving" }) {
    const url = `${ORS_BASE}/v2/directions/driving-car/geojson`;
  
    try {
      const response = await axios.post(
        url,
        { coordinates: [from, to] },
        {
          headers: {
            Authorization: ORS_API_KEY,
            "Content-Type": "application/json"
          }
        }
      );
  
      const feature = response.data.features[0];
      const summary = feature.properties.summary;
  
      return {
        distanceMeters: summary.distance,
        durationSeconds: summary.duration,
        geometry: feature.geometry
      };
    } catch (err) {
      if (err.response && err.response.data && err.response.data.error) {
        const msg = err.response.data.error.message || "Routing failed";
        const e = new Error(msg);
        e.status = err.response.status || 500;
        e.rawCode = err.response.data.error.code;
        throw e;
      }
      throw err;
    }
  }

  
module.exports = {
  getActivityById,
  findAirportNearCity,
  fetchDirections,
  CITY_CENTERS,
  SPECIAL_ACTIVITY_STARTS
};
