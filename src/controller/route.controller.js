const {
    getActivityById,
    findAirportNearCity,
    fetchDirections,
    CITY_CENTERS
  } = require("../models/route.model");
  
  // Try from airport; if "routable point" error, fall back to city centre
  async function fetchDirectionsWithCityFallback({ city, airport, to, profile }) {
    try {
      const route = await fetchDirections({
        from: airport.coords,
        to,
        profile
      });
  
      return {
        startLabel: airport.name,
        startCoords: airport.coords,
        route
      };
    } catch (err) {
      if (err.status && err.message && err.message.includes("routable point")) {
        const center = CITY_CENTERS[city || ""];
        if (!center) {
          throw err;
        }
  
        const route = await fetchDirections({
          from: center,
          to,
          profile
        });
  
        return {
          startLabel: `${city} City Centre`,
          startCoords: center,
          route
        };
      }
  
      throw err;
    }
  }
  
  async function getRouteToActivity(req, res, next) {
    try {
      const activityId = req.params.activityId;
      const { mode = "driving" } = req.query;
  
      const activity = await getActivityById(activityId);
      if (!activity) {
        return res.status(404).json({ error: "Activity not found" });
      }
  
      if (activity.latitude == null || activity.longitude == null) {
        return res.status(400).json({ error: "Activity has no coordinates" });
      }
  
      if (!activity.city && !activity.country) {
        return res
          .status(400)
          .json({ error: "Activity has no city/country; cannot find airport" });
      }
  
      const to = [activity.longitude, activity.latitude];
  
      const airport = await findAirportNearCity(activity.city, activity.country);
  
      if (!airport) {
        const center = CITY_CENTERS[activity.city || ""];
        if (!center) {
          return res
            .status(400)
            .json({ error: "Could not find airport or city centre for this activity" });
        }
  
        let route;
        try {
          route = await fetchDirections({
            from: center,
            to,
            profile: mode
          });
        } catch (err) {
          if (err.status) {
            return res.status(err.status).json({ error: err.message });
          }
          throw err;
        }
  
        return res.json({
          start: {
            label: `${activity.city} City Centre`,
            lon: center[0],
            lat: center[1]
          },
          activity: {
            id: activity.id,
            name: activity.name,
            city: activity.city,
            country: activity.country,
            lon: to[0],
            lat: to[1]
          },
          route
        });
      }
  
      let result;
      try {
        result = await fetchDirectionsWithCityFallback({
          city: activity.city,
          airport,
          to,
          profile: mode
        });
      } catch (err) {
        if (err.status) {
          return res.status(err.status).json({ error: err.message });
        }
        throw err;
      }
  
      res.json({
        start: {
          label: result.startLabel,
          lon: result.startCoords[0],
          lat: result.startCoords[1]
        },
        activity: {
          id: activity.id,
          name: activity.name,
          city: activity.city,
          country: activity.country,
          lon: to[0],
          lat: to[1]
        },
        route: result.route
      });
    } catch (err) {
      next(err);
    }
  }
  
  module.exports = {
    getRouteToActivity
  };
  