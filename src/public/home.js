// ============================================================================
// HOME PAGE DASHBOARD SCRIPT
// ============================================================================

const apiUrl = ".";

// ============================================================================
// USER PROFILE INITIALIZATION
// ============================================================================

function initializeUserProfile() {
  // For now, use default user data (Avery Tan)
  // In production, this would fetch from /auth/me or similar endpoint
  const userName = document.getElementById("userName");
  const userTimezone = document.getElementById("userTimezone");
  const userAvatar = document.getElementById("userAvatar");

  if (userName) {
    userName.textContent = "Avery Tan";
  }
  if (userTimezone) {
    userTimezone.textContent = "GMT+8";
  }
  if (userAvatar) {
    userAvatar.textContent = "AT";
  }
}

// ============================================================================
// LOAD TRIPS
// ============================================================================

async function loadTrips() {
  try {
    const response = await fetch(`${apiUrl}/trip`);
    if (!response.ok) throw new Error("Failed to fetch trips");
    const trips = await response.json();

    const tripsList = document.getElementById("activeTripsList");
    if (!tripsList) return;

    // Clear placeholder
    tripsList.innerHTML = "";

    if (trips.length === 0) {
      tripsList.innerHTML = `
        <div class="trip-card border border-dashed border-border bg-sheet/50 p-8 text-center col-span-full">
          <i data-lucide="map" class="mx-auto mb-3 h-8 w-8 text-muted"></i>
          <p class="text-sm text-muted">
            No active trips. Start planning your next adventure.
          </p>
          <button
            id="startPlanningBtn"
            class="mt-4 text-xs uppercase tracking-wider text-ink underline hover:no-underline"
          >
            Create First Trip
          </button>
        </div>
      `;
      if (window.lucide?.createIcons) window.lucide.createIcons();
      return;
    }

    // Render trips
    trips.forEach((trip) => {
      const startDate = new Date(trip.startDate);
      const endDate = new Date(trip.endDate);
      const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));

      const tripCard = document.createElement("div");
      tripCard.className =
        "trip-card border border-border bg-sheet p-6 transition hover:-translate-y-1 hover:border-navy/40 hover:shadow-lg";
      tripCard.innerHTML = `
        <div class="mb-4 flex items-start justify-between">
          <div>
            <h3 class="text-lg font-semibold">${escapeHtml(trip.tripName)}</h3>
            <p class="mt-1 text-xs text-muted">
              ${formatDate(startDate)} - ${formatDate(endDate)}
            </p>
          </div>
          <div class="flex h-10 w-10 items-center justify-center border border-border bg-white">
            <i data-lucide="map" class="h-5 w-5"></i>
          </div>
        </div>
        <div class="space-y-2">
          <div class="flex items-center justify-between text-xs">
            <span class="text-muted">Duration</span>
            <span class="font-medium">${days} days</span>
          </div>
          <div class="flex items-center justify-between text-xs">
            <span class="text-muted">Budget</span>
            <span class="font-medium">${trip.currency || "USD"} ${
        trip.budgetTotal || 0
      }</span>
          </div>
        </div>
        <div class="mt-4 flex gap-2">
          <button
            class="flex-1 border border-navy bg-navy px-3 py-2 text-xs uppercase tracking-wider text-white transition hover:bg-navy/90"
            onclick="viewTrip('${trip.id}')"
          >
            View
          </button>
          <button
            class="border border-border px-3 py-2 text-xs uppercase tracking-wider text-ink transition hover:border-navy hover:bg-navy/5"
            onclick="editTrip('${trip.id}')"
          >
            Edit
          </button>
        </div>
      `;
      tripsList.appendChild(tripCard);
    });

    if (window.lucide?.createIcons) window.lucide.createIcons();
    updateTripStats(trips);
  } catch (error) {
    console.error("Error loading trips:", error);
  }
}

// ============================================================================
// LOAD FLIGHTS (Mock data for now)
// ============================================================================

async function loadFlights() {
  try {
    // Mock flight data - in production, this would come from an API
    const mockFlights = [
      {
        id: "1",
        flightNumber: "SQ 231",
        airline: "Singapore Airlines",
        departure: {
          airport: "SIN",
          city: "Singapore",
          time: "2026-03-15T08:30:00",
        },
        arrival: {
          airport: "NRT",
          city: "Tokyo",
          time: "2026-03-15T16:45:00",
        },
        status: "On Time",
        gate: "A12",
      },
      {
        id: "2",
        flightNumber: "JL 62",
        airline: "Japan Airlines",
        departure: {
          airport: "KIX",
          city: "Osaka",
          time: "2026-03-28T14:20:00",
        },
        arrival: {
          airport: "SIN",
          city: "Singapore",
          time: "2026-03-28T20:10:00",
        },
        status: "Scheduled",
        gate: "TBA",
      },
    ];

    const flightsList = document.getElementById("activeFlightsList");
    if (!flightsList) return;

    // Clear placeholder
    flightsList.innerHTML = "";

    if (mockFlights.length === 0) {
      flightsList.innerHTML = `
        <div class="border border-dashed border-border bg-sheet/50 p-8 text-center">
          <i data-lucide="plane" class="mx-auto mb-3 h-8 w-8 text-muted"></i>
          <p class="text-sm text-muted">
            No active flights. Add your flight number to start tracking.
          </p>
          <button
            id="startTrackingBtn"
            class="mt-4 text-xs uppercase tracking-wider text-ink underline hover:no-underline"
          >
            Start Tracking
          </button>
        </div>
      `;
      if (window.lucide?.createIcons) window.lucide.createIcons();
      return;
    }

    // Render flights
    mockFlights.forEach((flight) => {
      const depTime = new Date(flight.departure.time);
      const arrTime = new Date(flight.arrival.time);

      const flightCard = document.createElement("article");
      flightCard.className =
        "group cursor-pointer border border-border bg-sheet p-6 transition hover:-translate-y-1 hover:border-navy/40 hover:shadow-lg";
      flightCard.innerHTML = `
        <div class="mb-4 flex items-start justify-between">
          <div class="flex-1">
            <div class="mb-4 flex items-center gap-3">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center border border-border bg-white">
                <i data-lucide="plane" class="h-5 w-5"></i>
              </div>
              <div>
                <p class="font-mono text-lg font-bold">${escapeHtml(
                  flight.flightNumber
                )}</p>
                <p class="text-xs text-muted">${escapeHtml(flight.airline)}</p>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-6 border-t border-border pt-4">
              <div>
                <p class="text-xs uppercase tracking-[0.3em] text-muted mb-2">Departure</p>
                <p class="font-semibold text-sm">${escapeHtml(
                  flight.departure.airport
                )}</p>
                <p class="text-xs text-muted mt-0.5">${escapeHtml(
                  flight.departure.city
                )}</p>
                <p class="mt-2 text-xs font-mono">${formatTime(depTime)}</p>
              </div>
              <div>
                <p class="text-xs uppercase tracking-[0.3em] text-muted mb-2">Arrival</p>
                <p class="font-semibold text-sm">${escapeHtml(
                  flight.arrival.airport
                )}</p>
                <p class="text-xs text-muted mt-0.5">${escapeHtml(
                  flight.arrival.city
                )}</p>
                <p class="mt-2 text-xs font-mono">${formatTime(arrTime)}</p>
              </div>
            </div>
            <div class="mt-4 flex items-center gap-4 border-t border-border pt-4 text-xs">
              <span class="flex items-center gap-1.5">
                <span class="text-muted">Status:</span>
                <span class="font-medium">${escapeHtml(flight.status)}</span>
              </span>
              <span class="flex items-center gap-1.5">
                <span class="text-muted">Gate:</span>
                <span class="font-medium">${escapeHtml(flight.gate)}</span>
              </span>
            </div>
          </div>
        </div>
        <div class="text-xs uppercase tracking-[0.3em] text-ink/60 group-hover:text-navy">
          View Details →
        </div>
      `;
      flightCard.addEventListener("click", () => viewFlightDetails(flight.id));
      flightsList.appendChild(flightCard);
    });

    if (window.lucide?.createIcons) window.lucide.createIcons();
  } catch (error) {
    console.error("Error loading flights:", error);
  }
}

// ============================================================================
// UPDATE STATS
// ============================================================================

function updateTripStats(trips) {
  const totalTrips = trips.length;
  const activeTrips = trips.filter(
    (trip) => new Date(trip.endDate) >= new Date()
  ).length;
  const totalBudget = trips.reduce(
    (sum, trip) => sum + (trip.budgetTotal || 0),
    0
  );
  const countries = new Set(
    trips.flatMap((trip) => trip.destinations?.map((d) => d.country) || [])
  ).size;

  const statTotalTrips = document.getElementById("statTotalTrips");
  const statActiveTrips = document.getElementById("statActiveTrips");
  const statBudget = document.getElementById("statBudget");
  const statCountries = document.getElementById("statCountries");

  if (statTotalTrips) statTotalTrips.textContent = totalTrips;
  if (statActiveTrips) statActiveTrips.textContent = activeTrips;
  if (statBudget) statBudget.textContent = `$${totalBudget.toLocaleString()}`;
  if (statCountries) statCountries.textContent = countries;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function formatDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatTime(date) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// ============================================================================
// FLIGHT DETAILS MODAL
// ============================================================================

function viewFlightDetails(flightId) {
  const modal = document.getElementById("flightDetailsModal");
  const modalContent = document.getElementById("flightDetailsContent");
  const modalFlightNumber = document.getElementById("modalFlightNumber");

  if (!modal || !modalContent) return;

  // For now, use mock data
  const flight = {
    flightNumber: "SQ 231",
    airline: "Singapore Airlines",
    departure: {
      airport: "SIN",
      city: "Singapore",
      time: "2026-03-15T08:30:00",
    },
    arrival: {
      airport: "NRT",
      city: "Tokyo",
      time: "2026-03-15T16:45:00",
    },
    status: "On Time",
    gate: "A12",
    aircraft: "Boeing 777-300ER",
    duration: "7h 15m",
  };

  if (modalFlightNumber) {
    modalFlightNumber.textContent = flight.flightNumber;
  }

  modalContent.innerHTML = `
    <div class="p-6 space-y-6">
      <div class="grid grid-cols-2 gap-6">
        <div>
          <p class="text-xs uppercase tracking-wider text-muted mb-2">Departure</p>
          <p class="text-2xl font-bold">${escapeHtml(
            flight.departure.airport
          )}</p>
          <p class="text-sm text-muted">${escapeHtml(flight.departure.city)}</p>
          <p class="mt-2 text-sm font-mono">${formatTime(
            new Date(flight.departure.time)
          )}</p>
        </div>
        <div>
          <p class="text-xs uppercase tracking-wider text-muted mb-2">Arrival</p>
          <p class="text-2xl font-bold">${escapeHtml(
            flight.arrival.airport
          )}</p>
          <p class="text-sm text-muted">${escapeHtml(flight.arrival.city)}</p>
          <p class="mt-2 text-sm font-mono">${formatTime(
            new Date(flight.arrival.time)
          )}</p>
        </div>
      </div>
      <div class="border-t border-border pt-6">
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p class="text-xs uppercase tracking-wider text-muted">Status</p>
            <p class="mt-1 font-semibold">${escapeHtml(flight.status)}</p>
          </div>
          <div>
            <p class="text-xs uppercase tracking-wider text-muted">Gate</p>
            <p class="mt-1 font-semibold">${escapeHtml(flight.gate)}</p>
          </div>
          <div>
            <p class="text-xs uppercase tracking-wider text-muted">Aircraft</p>
            <p class="mt-1 font-semibold">${escapeHtml(flight.aircraft)}</p>
          </div>
          <div>
            <p class="text-xs uppercase tracking-wider text-muted">Duration</p>
            <p class="mt-1 font-semibold">${escapeHtml(flight.duration)}</p>
          </div>
        </div>
      </div>
    </div>
  `;

  modal.style.pointerEvents = "auto";
  modal.classList.remove("opacity-0");
  modal.classList.add("opacity-100");

  if (window.lucide?.createIcons) window.lucide.createIcons();
}

function closeFlightModal() {
  const modal = document.getElementById("flightDetailsModal");
  if (!modal) return;

  modal.style.pointerEvents = "none";
  modal.classList.remove("opacity-100");
  modal.classList.add("opacity-0");
}

// ============================================================================
// TRIP ACTIONS
// ============================================================================

function viewTrip(tripId) {
  console.log("View trip:", tripId);
  // Navigate to trip detail page
}

function editTrip(tripId) {
  console.log("Edit trip:", tripId);
  // Navigate to trip edit page
}

// ============================================================================
// SCROLL REVEAL ANIMATIONS
// ============================================================================

function initializeScrollReveal() {
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px",
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
      }
    });
  }, observerOptions);

  document.querySelectorAll(".scroll-reveal").forEach((el) => {
    observer.observe(el);
  });
}

// ============================================================================
// NAVBAR SCROLL DETECTION
// ============================================================================

function handleNavbarScroll() {
  const header = document.getElementById("mainHeader");
  if (!header) return;

  const scrollThreshold = 20;
  const scrollY = window.scrollY || window.pageYOffset;

  if (scrollY > scrollThreshold) {
    header.classList.add("scrolled");
  } else {
    header.classList.remove("scrolled");
  }
}

// ============================================================================
// USER DROPDOWN
// ============================================================================

function initializeUserDropdown() {
  const userChip = document.getElementById("userChip");
  const userDropdown = document.getElementById("userDropdown");
  const userDropdownBackdrop = document.getElementById("userDropdownBackdrop");

  if (userChip && userDropdown) {
    userChip.addEventListener("click", (e) => {
      e.stopPropagation();
      const isVisible = !userDropdown.classList.contains("invisible");

      if (isVisible) {
        userDropdown.classList.add("invisible", "opacity-0");
        if (userDropdownBackdrop) userDropdownBackdrop.classList.add("hidden");
      } else {
        userDropdown.classList.remove("invisible", "opacity-0");
        if (userDropdownBackdrop)
          userDropdownBackdrop.classList.remove("hidden");
      }
    });

    if (userDropdownBackdrop) {
      userDropdownBackdrop.addEventListener("click", () => {
        userDropdown.classList.add("invisible", "opacity-0");
        userDropdownBackdrop.classList.add("hidden");
      });
    }
  }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
  // Initialize user profile
  initializeUserProfile();

  // Load data
  loadTrips();
  loadFlights();

  // Initialize UI
  initializeScrollReveal();
  initializeUserDropdown();

  // Navbar scroll detection
  let scrollTimeout;
  window.addEventListener("scroll", () => {
    if (scrollTimeout) {
      cancelAnimationFrame(scrollTimeout);
    }
    scrollTimeout = requestAnimationFrame(handleNavbarScroll);
  });
  handleNavbarScroll();

  // Flight modal close button
  const closeModalBtn = document.getElementById("closeFlightModal");
  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", closeFlightModal);
  }

  // Close modal on backdrop click
  const modal = document.getElementById("flightDetailsModal");
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeFlightModal();
      }
    });
  }

  // Initialize Lucide icons
  if (window.lucide?.createIcons) {
    window.lucide.createIcons();
  }
});
