let map;
let markersLayer;
let currentRouteLayer;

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
  el.innerHTML = ""; // Leaflet will take over this div
}

function initMapWithActivities(activities) {
  clearLoadingState();

  map = L.map("map").setView([20, 0], 2);

  L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap contributors © CARTO"
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);

  activities.forEach(addActivityMarker);

  if (activities.length > 0) {
    const bounds = L.latLngBounds(
      activities.map(a => [a.latitude, a.longitude])
    );
    map.fitBounds(bounds.pad(0.2));
  }
}

async function loadActivitiesAndInitMap() {
  showLoadingState();
  try {
    const res = await fetch("/api/activities/map");
    const activities = await res.json();
    if (!Array.isArray(activities)) {
      throw new Error("Invalid activities response");
    }
    initMapWithActivities(activities);
  } catch (err) {
    const el = document.getElementById("map");
    el.innerHTML = `
      <div class="w-full h-full flex items-center justify-center">
        <div class="text-red-400 text-sm">
          Failed to load activities/map: ${err.message}
        </div>
      </div>
    `;
  }
}

window.addEventListener("DOMContentLoaded", () => {
  loadActivitiesAndInitMap();
});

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
        onclick="requestRouteFromAirport(${a.id})"
      >
        Route from airport
      </button>
    </div>
  `;
}

function addActivityMarker(a) {
  const marker = L.marker([a.latitude, a.longitude]);
  marker.addTo(markersLayer);
  marker.bindPopup(activityPopupHtml(a));
}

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

    drawRouteOnMap(data);
    renderRouteInfo(data);
  } catch (err) {
    console.error("Route request failed", err);
    info.textContent = "Route request failed: " + err.message;
  }
}

function drawRouteOnMap(data) {
    if (currentRouteLayer) {
      map.removeLayer(currentRouteLayer);
    }
  
    const layers = [];
  
    const coords = data.route.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
    const line = L.polyline(coords, { color: "#22c55e", weight: 4 });
    layers.push(line);
  
    // airport ✈️
    const startMarker = L.marker([data.start.lat, data.start.lon], {
      icon: airportIcon,
      title: data.start.label
    }).bindTooltip("Airport: " + data.start.label);
    layers.push(startMarker);
  
    // where the route actually ends
    const end = data.routeEnd || {
      type: "activity",
      label: data.activity.name,
      lon: data.activity.lon,
      lat: data.activity.lat
    };
  
    const endMarker = L.marker([end.lat, end.lon], {
      title: end.label
    }).bindTooltip(
      end.type === "city_center"
        ? "Rerouted to nearest drivable point (city centre)"
        : "Activity: " + end.label
    );
    layers.push(endMarker);
  
    // always show the original activity point too
    const activityMarker = L.circleMarker(
      [data.activity.lat, data.activity.lon],
      {
        radius: 4,
        color: "#f97316", // orange
        weight: 2
      }
    ).bindTooltip("Actual activity location (not drivable)");
    layers.push(activityMarker);
  
    currentRouteLayer = L.layerGroup(layers).addTo(map);
  
    const bounds = L.latLngBounds([
      [data.start.lat, data.start.lon],
      [end.lat, end.lon],
      [data.activity.lat, data.activity.lon],
      ...coords
    ]);
    map.fitBounds(bounds.pad(0.3));
  }
  
  

function formatKm(meters) {
  return (meters / 1000).toFixed(1) + " km";
}

function formatMinutes(seconds) {
  return Math.round(seconds / 60) + " min";
}

function renderRouteInfo(data) {
    const info = document.getElementById("route-info");
    if (!info) return;
  
    let totalDistance = 0;
    let totalDuration = 0;
    let details = [];
  
    // Two-leg style (legs.walk / legs.drive)
    if (data.legs) {
      if (data.legs.walk) {
        totalDistance += data.legs.walk.distanceMeters || 0;
        totalDuration += data.legs.walk.durationSeconds || 0;
        details.push(`Walk: activity → city centre`);
      }
      if (data.legs.drive) {
        totalDistance += data.legs.drive.distanceMeters || 0;
        totalDuration += data.legs.drive.durationSeconds || 0;
        details.push(`Drive: city centre → airport`);
      }
    }
    // Single route style
    else if (data.route) {
      totalDistance += data.route.distanceMeters || 0;
      totalDuration += data.route.durationSeconds || 0;
      details.push(`Route: airport ↔ activity`);
    } else {
      info.textContent = "No route data available for this activity.";
      return;
    }

    if (data.reroutedFromNonDrivable) {
        details.push("Activity location is not drivable; rerouted to nearest drivable point (city centre).");
    }
    const distanceLabel = totalDistance
      ? formatKm(totalDistance)
      : "N/A";
    const durationLabel = totalDuration
      ? formatMinutes(totalDuration)
      : "N/A";
  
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
  

window.addEventListener("DOMContentLoaded", () => {
  initMap();
  loadActivities();
});

// Expose function for inline onclick in popup
window.requestRouteFromAirport = requestRouteFromAirport;
