const axios = require("axios");
const { prisma } = require("../prismaClient");

const ORS_API_KEY = process.env.ORS_API_KEY;
const ORS_BASE = "https://api.openrouteservice.org";
const ORS_GEOCODE_URL = "https://api.openrouteservice.org/geocode/search";

// Country name → ISO3 code
const COUNTRY_ISO = {
  Japan: "JPN",
  Finland: "FIN"
};

const TOKYO_AIRPORTS = [
    {
      name: "Haneda Airport",
      coords: [139.7798, 35.5494]
    },
    {
      name: "Narita Airport",
      coords: [140.3929, 35.7732]
    }
  ];

// City centres (lon, lat) for bias & fallback
const CITY_CENTERS = {
  Tokyo: [139.6917, 35.6895],
  Helsinki: [24.9384, 60.1699],
  Rovaniemi: [25.7240, 66.5030]
};

async function getActivityById(activityId) {
  return prisma.activity.findUnique({
    where: { id: Number(activityId) }
  });
}

// Find an airport near given city/country using ORS geocoder
async function findAirportNearCity(city, country) {
  const countryIso = COUNTRY_ISO[country || ""];

  const parts = ["airport", city, country].filter(Boolean);
  const text = parts.join(", ");

  const params = {
    api_key: ORS_API_KEY,
    text,
    size: 1
  };

  if (countryIso) {
    params["boundary.country"] = countryIso;
  }

  const center = CITY_CENTERS[city || ""];
  if (center) {
    params.focus_point_lon = center[0];
    params.focus_point_lat = center[1];
  }
  
  if (city === "Tokyo" && country === "Japan") {
    return TOKYO_AIRPORTS[0];
  }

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
      throw e;
    }
    throw err;
  }
}

module.exports = {
  getActivityById,
  findAirportNearCity,
  fetchDirections,
  CITY_CENTERS
};
