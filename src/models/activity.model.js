const { pool } = require('../db');

// Helper: map activity name -> image path in /public/images
function nameToImagePath(name) {
  if (!name) return '/images/activity-placeholder.jpg';

  // "Husky Safari" -> "Husky_Safari.jpg"
  const base = name
    .trim()
    .replace(/\s+/g, '_')           // spaces -> underscores
    .replace(/[^A-Za-z0-9_]/g, ''); // strip non filename-friendly chars

  if (!base) return '/images/activity-placeholder.jpg';

  return `/images/${base}.jpg`;
}

async function getAllActivities() {
  const { rows } = await pool.query(`
    SELECT
      id,
      name,
      type,
      city,
      country,
      "priceEstimate",
      indoor,
      rating,
      description,
      latitude,
      longitude
    FROM "Activity"
    ORDER BY id
  `);

  const mapped = rows.map(row => ({
    id: row.id,
    name: row.name,
    type: row.type,
    region: row.country,
    tags: [row.city].filter(Boolean),
    price_level: row.priceEstimate ?? 0,
    halal: false,
    vegan: false,
    wheelchair: false,
    rating: Number(row.rating) || 0,
    img: nameToImagePath(row.name), // derive image from name
    description: row.description,
    indoor: row.indoor,
    latitude: row.latitude,
    longitude: row.longitude
  }));

  return mapped;
}

module.exports = {
  getAllActivities,
};
