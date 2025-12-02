const express = require('express');
const createError = require('http-errors');
const path = require('path');

const somethingRouter = require('./routers/Something.router');
const personRouter = require('./routers/Person.router');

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

// --- added: places API for explore page ---
app.get('/api/places', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM places ORDER BY id');
    res.json(rows);
  } catch (err) {
    console.error('Error fetching places:', err);
    res.status(500).json({ error: 'Database error' });
  }
});
// ------------------------------------------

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
    .json({ error: error.message || 'Unknown Server Error!' });
});

module.exports = app;
