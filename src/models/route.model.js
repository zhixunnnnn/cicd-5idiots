const axios = require("axios");
const { prisma } = require("../prismaClient");

const ORS_API_KEY = process.env.ORS_API_KEY;
const ORS_BASE = "https://api.openrouteservice.org";

// If you want to expand later, you can store airports in DB instead
const CITY_AIRPORTS = {
  Tokyo: { name: "Haneda Airport", coords: [139.7798, 35.5494] },
  Helsinki: { name: "Helsinki Airport", coords: [24.9633, 60.3172] },
  Rovaniemi: { name: "Rovaniemi Airport", coords: [25.8304, 66.5648] }
};

function getDefaultAirportForCity(city) {
  if (!city) return null;
  return CITY_AIRPORTS[city] || null;
}

async function getActivityById(activityId) {
  return prisma.activity.findUnique({
    where: { id: Number(activityId) }
  });
}

async function fetchDirections({ from, to, profile = "driving" }) {
  const url = `${ORS_BASE}/v2/directions/driving-car/geojson`;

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
    geometry: feature.geometry // GeoJSON LineString
  };
}

module.exports = {
  getActivityById,
  getDefaultAirportForCity,
  fetchDirections
};
