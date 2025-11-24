const express = require("express");
const createError = require("http-errors");

const somethingRouter = require("./routers/Something.router");
const personRouter = require("./routers/Person.router");
const travelDashboardRouter = require("./routers/travelDashboard.router");
const packingListRouter = require("./routers/packingList.router");
const tripRouter = require("./routers/trip.router");
const authRouter = require("./routers/Auth.router");
const userSettingsRouter = require("./routers/UserSettings.router");
const path = require("path");

const app = express();
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));
app.use("/somethings", somethingRouter);
app.use("/persons", personRouter);
app.use("/travel_dashboard", travelDashboardRouter);
app.use("/packingList", packingListRouter);
app.use("/trip", tripRouter);
app.use("/api/user", userSettingsRouter);

// Handle favicon requests gracefully (before static middleware)
app.get("/favicon.ico", (req, res) => {
  res.status(204).end();
});
app.use("/auth", authRouter);

// Route for root path to serve landing page (index.html)
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Route for /auth to serve auth.html
app.get("/auth", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "auth.html"));
});

// Route for /home to serve home.html (dashboard)
app.get("/home", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "home.html"));
});

// Route for /settings to serve settings.html
app.get("/settings", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "settings.html"));
});

app.use((req, res, next) => {
  next(createError(404, `Unknown resource ${req.method} ${req.originalUrl}`));
});

// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
  console.error(error);
  res
    .status(error.status || 500)
    .json({ error: error.message || "Unknown Server Error!" });
});

module.exports = app;
