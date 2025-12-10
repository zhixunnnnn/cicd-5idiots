// public/map.js

// ===== Mapbox token from window (set in map.html) =====
mapboxgl.accessToken = window.MAPBOX_TOKEN;

// ===== Simple state =====
const appState = {
  map: null,
  activities: [],
  routeSourceId: "route-line",
  routeLayerId: "route-layer",
  startMarker: null,
  endMarker: null,
  activityMarkers: []
};

function getQueryParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

// ===== Initial load =====
window.addEventListener("DOMContentLoaded", async () => {
  showLoadingState();
  try {
    const res = await fetch("/api/activities/map");
    const activities = await res.json();
    if (!Array.isArray(activities)) {
      throw new Error("Invalid activities response");
    }
    appState.activities = activities;
    initMapWithActivities();

    // After map + activities are ready, focus on activityId (if provided)
    const activityIdParam = getQueryParam("activityId");
    if (activityIdParam) {
      const target = activities.find(a => String(a.id) === String(activityIdParam));
      if (target) {
        // Wait until map load handler has run
        appState.map.once("idle", () => {
          // Center on the activity
          appState.map.flyTo({
            center: [target.longitude, target.latitude],
            zoom: 7,
            essential: true
          });
          // Trigger route from airport
          requestRouteFromAirport(target.id);
        });
      }
    }
  } catch (err) {
    console.error(err);
    showMapError(err.message);
  }
});

// ===== Loading UI =====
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

// ===== Map + markers =====
function initMapWithActivities() {
  const activities = appState.activities;
  clearLoadingState();

  appState.map = new mapboxgl.Map({
    container: "map",
    style: "mapbox://styles/mapbox/dark-v11",
    center: [0, 20],
    zoom: 1.5
  });

  appState.map.addControl(new mapboxgl.NavigationControl(), "top-right");

  appState.map.on("load", () => {
    // Route source
    appState.map.addSource(appState.routeSourceId, {
      type: "geojson",
      data: {
        type: "Feature",
        geometry: { type: "LineString", coordinates: [] }
      }
    });

    // Route layer
    appState.map.addLayer({
      id: appState.routeLayerId,
      type: "line",
      source: appState.routeSourceId,
      layout: {
        "line-cap": "round",
        "line-join": "round"
      },
      paint: {
        "line-color": "#22c55e",
        "line-width": 4
      }
    });

    // Activity markers
    activities.forEach(addActivityMarker);

    if (activities.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      activities.forEach(a => bounds.extend([a.longitude, a.latitude]));
      appState.map.fitBounds(bounds, { padding: 60, maxZoom: 5 });
    }
  });
}

function addActivityMarker(a) {
  const el = document.createElement("div");
  el.className = "activity-marker";
  el.style.width = "14px";
  el.style.height = "14px";
  el.style.borderRadius = "999px";
  el.style.background = "#22c55e";
  el.style.boxShadow = "0 0 0 2px rgba(15,23,42,0.7)";

  const marker = new mapboxgl.Marker(el)
    .setLngLat([a.longitude, a.latitude])
    .setPopup(
      new mapboxgl.Popup({ offset: 16 }).setHTML(activityPopupHtml(a))
    )
    .addTo(appState.map);

  appState.activityMarkers.push(marker);
}

function activityPopupHtml(a) {
  return `
    <div style="font-size:12px; line-height:1.4; color:#e5e7eb;">
      <div style="font-size:13px; font-weight:600; color:#121112;">
        ${a.name}
      </div>
      <div style="font-size:11px; color:#2373eb; margin-top:2px;">
        ${a.city || ""}${a.city && a.country ? ", " : ""}${a.country || ""}
      </div>
      <div style="font-size:11px; color:#2373eb; margin-top:4px;">
        Type: <span style="color:#121112; font-weight:500;">${a.type || "N/A"}</span>
        · Rating: <span style="color:#fbbf24; font-weight:500;">${a.rating ?? "N/A"}</span>
      </div>
      <button
        style="
          margin-top:8px;
          width:100%;
          border-radius:6px;
          background:#22c55e;
          color:#020617;
          font-size:11px;
          font-weight:600;
          padding:4px 0;
          border:none;
          cursor:pointer;
        "
        onclick="onRouteFromAirportClick(${a.id})"
      >
        Route from airport
      </button>
    </div>
  `;
}

window.onRouteFromAirportClick = function (id) {
  requestRouteFromAirport(id);
};

// ===== Routing =====
async function requestRouteFromAirport(activityId) {
  const info = document.getElementById("route-info");
  info.textContent = "Loading route...";

  const sizeSelect = document.getElementById("airportSizeSelect");
  const airportSize = sizeSelect ? sizeSelect.value : "all";

  try {
    const res = await fetch(
      `/api/routes/activity/${activityId}?airportSize=${encodeURIComponent(airportSize)}`
    );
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
    const map = appState.map;
    if (!data.route || !data.route.geometry) return;
  
    const geojson = {
      type: "Feature",
      geometry: data.route.geometry
    };
    map.getSource(appState.routeSourceId).setData(geojson);
  
    if (appState.startMarker) appState.startMarker.remove();
    if (appState.endMarker) appState.endMarker.remove();
  
    // Map CSV type -> readable label
    const rawType = data.start.type || "";
    const sizeLabel =
      rawType === "large_airport" ? "Large airport" :
      rawType === "medium_airport" ? "Medium airport" :
      rawType === "small_airport" ? "Small airport" :
      rawType === "heliport" ? "Heliport" :
      rawType || "Unknown";

    appState.startMarker = new mapboxgl.Marker({ color: "#3b82f6" })
      .setLngLat([data.start.lon, data.start.lat])
      .setPopup(
        new mapboxgl.Popup({ offset: 16 }).setHTML(
          `<div style="font-size:12px;color:#0f0f0f;">
             <strong>Airport:</strong> ${data.start.label}<br/>
             <span style="font-size:11px;color:#4b5563;">${sizeLabel}</span>
           </div>`
        )
      )
      .addTo(map);

  // End location (city centre or activity)
  const end =
    data.routeEnd && data.routeEnd.lon != null
      ? data.routeEnd
      : {
          type: "activity",
          label: data.activity.name,
          lon: data.activity.lon,
          lat: data.activity.lat
        };

  appState.endMarker = new mapboxgl.Marker({ color: "#f97316" })
    .setLngLat([end.lon, end.lat])
    .setPopup(
      new mapboxgl.Popup({ offset: 16 }).setHTML(
        `<div style="font-size:12px;color:#0f0f0f;">
           ${
             data.reroutedFromNonDrivable && end.type === "city_center"
               ? "<strong>Nearest drivable point</strong>"
               : "<strong>Activity:</strong> " + end.label
           }
         </div>`
      )
    )
    .addTo(map);

  // Fit bounds around route and endpoints
  const bounds = new mapboxgl.LngLatBounds();
  data.route.geometry.coordinates.forEach(c => bounds.extend(c));
  bounds.extend([data.start.lon, data.start.lat]);
  bounds.extend([end.lon, end.lat]);
  map.fitBounds(bounds, { padding: 60, maxZoom: 10 });
}

// ===== Route info panel =====
function renderRouteInfo(data) {
    const info = document.getElementById("route-info");
    if (!info || !data.route) return;
  
    const distance = data.route.distanceMeters || 0;
    const duration = data.route.durationSeconds || 0;
  
    const details = [];
    if (data.reroutedFromNonDrivable) {
      details.push(
        "Activity location is not directly drivable; route ends at the nearest drivable point (city centre)."
      );
    }
  
    const distanceLabel = (distance / 1000).toFixed(1) + " km";
    const durationLabel = Math.round(duration / 60) + " min";
  
    const fromLabel = data.start ? data.start.label : "Airport";
    const toLabel = data.activity ? data.activity.name : "Activity";
    const cityLabel =
      data.activity && (data.activity.city || data.activity.country)
        ? `${data.activity.city || ""}${
            data.activity.city && data.activity.country ? ", " : ""
          }${data.activity.country || ""}`
        : "";
  
    const rawType = data.start?.type || "";
    const sizeLabel =
      rawType === "large_airport" ? "Large airport" :
      rawType === "medium_airport" ? "Medium airport" :
      rawType === "small_airport" ? "Small airport" :
      rawType === "heliport" ? "Heliport" :
      rawType || "Unknown";
  
    info.innerHTML = `
      <div class="space-y-2 text-sm">
        <div>
          <div class="text-xs uppercase tracking-wide" style="color:#9ca3af;margin-bottom:0.25rem;">
            Destination
          </div>
          <div class="font-semibold" style="color:#f9fafb;">${toLabel}</div>
          <div class="text-xs" style="color:#9ca3af;">${cityLabel}</div>
        </div>
  
        <div class="mt-2 text-xs" style="color:#d1d5db;">
          ${details.join(" · ")}
        </div>
  
        <div class="grid grid-cols-2 gap-3 mt-2">
          <div style="border-radius:0.5rem;background:#020617;border:1px solid #1f2937;padding:0.5rem 0.75rem;">
            <div class="text-xs" style="color:#9ca3af;">Total distance</div>
            <div class="text-sm font-semibold" style="color:#22c55e;">
              ${distanceLabel}
            </div>
          </div>
          <div style="border-radius:0.5rem;background:#020617;border:1px solid #1f2937;padding:0.5rem 0.75rem;">
            <div class="text-xs" style="color:#9ca3af;">Total duration</div>
            <div class="text-sm font-semibold" style="color:#22c55e;">
              ${durationLabel}
            </div>
          </div>
        </div>
  
        <div class="mt-2 text-xs" style="color:#9ca3af;">
          From: <span style="color:#e5e7eb;">${fromLabel}</span>
          <span style="color:#6b7280;"> · ${sizeLabel}</span>
        </div>
      </div>
    `;
  }
