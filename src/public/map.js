// ====== Simple app state ======
const state = {
    map: null,
    markersLayer: null,
    routeLayer: null,
    activities: [],
    selectedActivity: null,
    routeInfo: null // last route response from backend
  };
  
  // ====== Icons ======
  const airportIcon = L.divIcon({
    className: "airport-icon",
    html: "✈️",
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
  
  const activityIcon = L.divIcon({
    className: "activity-icon",
    html: "📍",
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
  
  // ====== State setters ======
  function setActivities(activities) {
    state.activities = activities;
  }
  
  function setSelectedActivity(activity) {
    state.selectedActivity = activity;
  }
  
  function setRouteInfo(routeData) {
    state.routeInfo = routeData;
  }
  
  // ====== Map loading UI ======
  function showLoadingState() {
    const el = document.getElementById("map");
    el.innerHTML = `
      <div class="w-full h-full flex items-center justify-center">
        <div class="text-slate-400 text-sm">Loading activities and map...</div>
      </div>
    `;
  }
  
  function clearLoadingState() {
    const el = document.getElementById("map");
    el.innerHTML = "";
  }
  
  function showMapError(message) {
    const el = document.getElementById("map");
    el.innerHTML = `
      <div class="w-full h-full flex items-center justify-center">
        <div class="text-red-400 text-sm">
          Failed to load map: ${message}
        </div>
      </div>
    `;
  }
  
  // ====== Initial load ======
  async function loadActivitiesAndInitMap() {
    showLoadingState();
    try {
      const res = await fetch("/api/activities/map");
      const activities = await res.json();
      if (!Array.isArray(activities)) {
        throw new Error("Invalid activities response");
      }
  
      setActivities(activities);
      initMapWithActivities();
    } catch (err) {
      console.error("Failed to load activities", err);
      showMapError(err.message);
    }
  }
  
  function initMapWithActivities() {
    clearLoadingState();
  
    state.map = L.map("map").setView([20, 0], 2);
  
    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
      {
        maxZoom: 19,
        attribution: "© OpenStreetMap contributors © CARTO"
      }
    ).addTo(state.map);
  
    state.markersLayer = L.layerGroup().addTo(state.map);
  
    state.activities.forEach(addActivityMarker);
  
    if (state.activities.length > 0) {
      const bounds = L.latLngBounds(
        state.activities.map(a => [a.latitude, a.longitude])
      );
      state.map.fitBounds(bounds.pad(0.2));
    }
  }
  
  // ====== Markers & popups ======
  function activityPopupHtml(a) {
    return `
      <div class="text-sm">
        <div class="font-semibold">${a.name}</div>
        <div class="text-xs text-slate-500">${a.city || ""}, ${a.country || ""}</div>
        <div class="text-xs mt-1 text-slate-400">
          Type: <span class="font-medium text-slate-200">${a.type || "N/A"}</span>
          · Rating: <span class="font-medium text-amber-300">${a.rating ?? "N/A"}</span>
        </div>
        <button
          data-activity-id="${a.id}"
          class="mt-2 px-3 py-1 rounded bg-emerald-500 text-slate-900 text-xs font-semibold hover:bg-emerald-400"
          onclick="onRouteFromAirportClick(${a.id})"
        >
          Route from airport
        </button>
      </div>
    `;
  }
  
  function addActivityMarker(a) {
    const marker = L.marker([a.latitude, a.longitude]);
    marker.addTo(state.markersLayer);
    marker.bindPopup(activityPopupHtml(a));
  }
  
  // Called from popup button
  window.onRouteFromAirportClick = function (id) {
    const activity = state.activities.find(a => a.id === id);
    if (activity) {
      setSelectedActivity(activity);
    }
    requestRouteFromAirport(id);
  };
  
  // ====== Route fetching ======
  async function requestRouteFromAirport(activityId) {
    const info = document.getElementById("route-info");
    info.textContent = "Loading route...";
  
    try {
      const res = await fetch(`/api/routes/activity/${activityId}`);
      const data = await res.json();
  
      if (!res.ok) {
        info.textContent = "Error: " + (data.error || res.statusText);
        return;
      }
  
      setRouteInfo(data);
      drawRouteOnMap();
      renderRouteInfo();
    } catch (err) {
      console.error("Route request failed", err);
      info.textContent = "Route request failed: " + err.message;
    }
  }
  
  // ====== Drawing the route using state ======
  function drawRouteOnMap() {
    const data = state.routeInfo;
    if (!data || !data.route || !data.route.geometry) {
      const info = document.getElementById("route-info");
      if (info) {
        info.textContent = "No route geometry available for this activity.";
      }
      return;
    }
  
    if (state.routeLayer) {
      state.map.removeLayer(state.routeLayer);
    }
  
    const layers = [];
  
    // Route polyline
    const coords = data.route.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
    const line = L.polyline(coords, { color: "#22c55e", weight: 4 });
    layers.push(line);
  
    // Airport marker (✈️)
    if (data.start) {
      const startMarker = L.marker([data.start.lat, data.start.lon], {
        icon: airportIcon,
        title: data.start.label
      }).bindTooltip("Airport: " + data.start.label);
      layers.push(startMarker);
    }
  
    // Where the route actually ends (could be city centre instead of activity)
    const end =
      data.routeEnd && data.routeEnd.lon != null && data.routeEnd.lat != null
        ? data.routeEnd
        : {
            type: "activity",
            label: data.activity ? data.activity.name : "Destination",
            lon: data.activity ? data.activity.lon : coords[coords.length - 1][1],
            lat: data.activity ? data.activity.lat : coords[coords.length - 1][0]
          };
  
    const endMarker = L.marker([end.lat, end.lon], {
      icon: activityIcon,
      title: end.label
    }).bindTooltip(
      data.reroutedFromNonDrivable && end.type === "city_center"
        ? "Rerouted to nearest drivable point (city centre)"
        : "Activity: " + end.label
    );
    layers.push(endMarker);
  
    // Always show the true activity point as a small circle (if we know it)
    if (data.activity) {
      const activityMarker = L.circleMarker(
        [data.activity.lat, data.activity.lon],
        {
          radius: 4,
          color: data.reroutedFromNonDrivable ? "#f97316" : "#22c55e",
          weight: 2
        }
      ).bindTooltip(
        data.reroutedFromNonDrivable
          ? "Actual activity location (not directly drivable)"
          : data.activity.name
      );
      layers.push(activityMarker);
    }
  
    state.routeLayer = L.layerGroup(layers).addTo(state.map);
  
    const boundsPoints = [];
  
    if (data.start) boundsPoints.push([data.start.lat, data.start.lon]);
    boundsPoints.push([end.lat, end.lon]);
    if (data.activity) boundsPoints.push([data.activity.lat, data.activity.lon]);
    boundsPoints.push(...coords);
  
    const bounds = L.latLngBounds(boundsPoints);
    state.map.fitBounds(bounds.pad(0.3));
  }
  
  // ====== Route info panel using state ======
  function formatKm(meters) {
    if (!meters && meters !== 0) return "N/A";
    return (meters / 1000).toFixed(1) + " km";
  }
  
  function formatMinutes(seconds) {
    if (!seconds && seconds !== 0) return "N/A";
    return Math.round(seconds / 60) + " min";
  }
  
  function renderRouteInfo() {
    const data = state.routeInfo;
    const info = document.getElementById("route-info");
    if (!info || !data) return;
  
    let totalDistance = 0;
    let totalDuration = 0;
    const details = [];
  
    if (data.route) {
      totalDistance += data.route.distanceMeters || 0;
      totalDuration += data.route.durationSeconds || 0;
      details.push("Direct route from airport");
    }
  
    if (data.reroutedFromNonDrivable) {
      details.push(
        "Activity location is not directly drivable; route ends at the nearest drivable point (city centre)."
      );
    }
  
    const distanceLabel = formatKm(totalDistance);
    const durationLabel = formatMinutes(totalDuration);
  
    const fromLabel = data.start ? data.start.label : "Airport";
    const toLabel = data.activity ? data.activity.name : "Activity";
    const cityLabel =
      data.activity && (data.activity.city || data.activity.country)
        ? `${data.activity.city || ""}${
            data.activity.city && data.activity.country ? ", " : ""
          }${data.activity.country || ""}`
        : "";
  
    info.innerHTML = `
      <div class="space-y-2 text-sm">
        <div>
          <div class="text-xs uppercase tracking-wide text-slate-400 mb-1">
            Destination
          </div>
          <div class="font-semibold text-slate-100">${toLabel}</div>
          <div class="text-xs text-slate-400">${cityLabel}</div>
        </div>
  
        <div class="mt-2 text-xs text-slate-300">
          ${details.join(" · ")}
        </div>
  
        <div class="grid grid-cols-2 gap-3 mt-2">
          <div class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2">
            <div class="text-xs text-slate-400">Total distance</div>
            <div class="text-sm text-emerald-400 font-semibold">
              ${distanceLabel}
            </div>
          </div>
          <div class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2">
            <div class="text-xs text-slate-400">Total duration</div>
            <div class="text-sm text-emerald-400 font-semibold">
              ${durationLabel}
            </div>
          </div>
        </div>
  
        <div class="mt-2 text-xs text-slate-400">
          From: <span class="text-slate-200">${fromLabel}</span>
        </div>
      </div>
    `;
  }
  
  // ====== Bootstrapping ======
  window.addEventListener("DOMContentLoaded", () => {
    loadActivitiesAndInitMap();
  });
  