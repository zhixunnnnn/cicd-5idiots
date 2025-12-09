// public/map.js

let map;
let markersLayer;
let currentRouteLayer;

function initMap() {
  map = L.map("map").setView([20, 0], 2); // world view

  L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap contributors © CARTO"
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);
}

async function loadActivities() {
  try {
    const res = await fetch("/api/activities/map");
    const activities = await res.json();

    if (!Array.isArray(activities)) {
      console.error("Invalid activities response", activities);
      return;
    }

    activities.forEach(addActivityMarker);

    if (activities.length > 0) {
      // Fit map to markers
      const bounds = L.latLngBounds(
        activities.map(a => [a.latitude, a.longitude])
      );
      map.fitBounds(bounds.pad(0.2));
    }
  } catch (err) {
    console.error("Failed to load activities", err);
  }
}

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

  const coords = data.route.geometry.coordinates; // [lon, lat] pairs
  const latLngs = coords.map(([lon, lat]) => [lat, lon]);

  currentRouteLayer = L.polyline(latLngs, {
    color: "#22c55e",
    weight: 4
  }).addTo(map);

  const bounds = L.latLngBounds(latLngs);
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
    const { start, activity, route } = data;
  
    info.innerHTML = `
      <div class="space-y-2 text-sm">
        <div>
          <div class="text-xs uppercase tracking-wide text-slate-400 mb-1">
            Destination
          </div>
          <div class="font-semibold text-slate-100">${activity.name}</div>
          <div class="text-xs text-slate-400">
            ${activity.city || ""}${activity.city && activity.country ? ", " : ""}${activity.country || ""}
          </div>
        </div>
  
        <div class="grid grid-cols-2 gap-3 mt-2">
          <div class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2">
            <div class="text-xs text-slate-400">From</div>
            <div class="text-sm text-slate-100">${start.label}</div>
          </div>
          <div class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2">
            <div class="text-xs text-slate-400">Mode</div>
            <div class="text-sm text-slate-100">Driving</div>
          </div>
        </div>
  
        <div class="grid grid-cols-2 gap-3 mt-2">
          <div class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2">
            <div class="text-xs text-slate-400">Distance</div>
            <div class="text-sm text-emerald-400 font-semibold">
              ${formatKm(route.distanceMeters)}
            </div>
          </div>
          <div class="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2">
            <div class="text-xs text-slate-400">Duration</div>
            <div class="text-sm text-emerald-400 font-semibold">
              ${formatMinutes(route.durationSeconds)}
            </div>
          </div>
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
