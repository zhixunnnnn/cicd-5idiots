const express = require("express");
const createError = require("http-errors");
const path = require('path');

const somethingRouter = require('./routers/Something.router');
const personRouter = require('./routers/Person.router');
const travelDashboardRouter = require('./routers/travelDashboard.router');
const packingListRouter = require('./routers/packingList.router');
const tripRouter = require('./routers/trip.router');
const authRouter = require("./routers/Auth.router");


// --- added: pg + dotenv + pool for Neon ---
const { Pool } = require('pg');
require('dotenv').config({ path: '.env.development' });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
// ------------------------------------------

const app = express();
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));
app.use('/somethings', somethingRouter);
app.use('/persons', personRouter);
app.use('/travel_dashboard', travelDashboardRouter);
app.use('/packingList', packingListRouter);
app.use('/trip', tripRouter);

// Handle favicon requests gracefully (before static middleware)
app.get("/favicon.ico", (req, res) => {
  res.status(204).end();
});
app.use("/auth", authRouter);

// Route for /auth to serve auth.html
app.get("/auth", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "auth.html"));
});

// Route for /home to serve home.html (dashboard)
app.get("/home", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "home.html"));
});

// after pool is defined
app.get('/api/activities', async (req, res) => {
  try {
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
      // tags are just city for now, so "City tags" filter makes sense
      tags: [row.city].filter(Boolean),
      price_level: row.priceEstimate ?? 0,
      halal: false,
      vegan: false,
      wheelchair: false,
      rating: Number(row.rating) || 0,
      img: 'default-activity.jpg',
      description: row.description,
      indoor: row.indoor,
      latitude: row.latitude,
      longitude: row.longitude
    }));

    res.json(mapped);
  } catch (err) {
    console.error('Error fetching activities:', err);
    res.status(500).json({ error: 'Database error' });
  }
});




// 404
app.use((req, res, next) => {
  next(createError(404, `Unknown resource ${req.method} ${req.originalUrl}`));
});

// error handler
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
  console.error(error);
  res
    .status(error.status || 500)
    .json({ error: error.message || "Unknown Server Error!" });
});

module.exports = app;
