const {
  getActivityById,
  findAirportNearCity,
  fetchDirections,
  CITY_CENTERS
} = require("../models/route.model");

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

    const activityPoint = [activity.longitude, activity.latitude];

    const airport = await findAirportNearCity(activity.city, activity.country);
    if (!airport) {
      return res
        .status(400)
        .json({ error: "Could not find airport near this city" });
    }

    let route;
    let reroutedFromCityCenter = false;
    let cityCenterPoint = null;

    try {
      // 1) Try direct route from airport to activity
      route = await fetchDirections({
        from: airport.coords,
        to: activityPoint,
        profile: mode
      });
    } catch (err) {
      // 2) If ORS complains about "routable point", fall back to city centre
      const msg = err.message || "";
      if (msg.includes("routable point")) {
        const center = CITY_CENTERS[activity.city || ""];
        if (!center) {
          return res.status(400).json({
            error:
              "Activity location is not on a drivable network and no city centre fallback is configured."
          });
        }

        try {
          route = await fetchDirections({
            from: airport.coords,
            to: center,
            profile: mode
          });
          reroutedFromCityCenter = true;
          cityCenterPoint = center;
        } catch (inner) {
          if (inner.status) {
            return res.status(inner.status).json({ error: inner.message });
          }
          throw inner;
        }
      } else if (err.status) {
        return res.status(err.status).json({ error: err.message });
      } else {
        throw err;
      }
    }

    res.json({
      start: {
        label: airport.name,
        lon: airport.coords[0],
        lat: airport.coords[1]
      },
      activity: {
        id: activity.id,
        name: activity.name,
        city: activity.city,
        country: activity.country,
        lon: activityPoint[0],
        lat: activityPoint[1]
      },
      // if rerouted, include where we actually ended the route
      routeEnd: reroutedFromCityCenter
        ? {
            type: "city_center",
            label: `${activity.city} City Centre`,
            lon: cityCenterPoint[0],
            lat: cityCenterPoint[1]
          }
        : {
            type: "activity",
            label: activity.name,
            lon: activityPoint[0],
            lat: activityPoint[1]
          },
      route,
      reroutedFromNonDrivable: reroutedFromCityCenter
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRouteToActivity
};
