const API_BASE = '/api/main_dashboard';
let userCurrency = 'USD';

async function loadTrips() {
  try {
    // Get token from localStorage (if "Remember Me" was checked)
    const token = localStorage.getItem('token');
    
    // Build headers - only add Authorization if token exists in localStorage
    const headers = {};
    if (token && token !== 'null' && token !== 'undefined') {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(API_BASE, {
      headers: headers,
      credentials: 'include' // Important: Send HttpOnly cookies for OAuth users
    });
    
    if (!response.ok) {
      if (response.status === 401) {
        window.location.href = '/auth.html';
        return;
      }
      throw new Error('Failed to fetch trips');
    }
    
    const data = await response.json();
    userCurrency = data.userCurrency || 'USD';
    renderTrips(data.myTrips, data.invitedTrips);
  } catch (error) {
    console.error('Error loading trips:', error);
  }
}

function renderTrips(myTrips, invitedTrips) {
  const myTripsSection = document.getElementById('myTripsSection');
  const myTripsGrid = document.getElementById('myTripsGrid');
  const invitedTripsSection = document.getElementById('invitedTripsSection');
  const invitedTripsGrid = document.getElementById('invitedTripsGrid');
  const emptyState = document.getElementById('emptyState');
  
  const hasTrips = myTrips.length > 0 || invitedTrips.length > 0;
  
  if (!hasTrips) {
    myTripsSection.classList.add('hidden');
    invitedTripsSection.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  // Render My Trips
  if (myTrips.length > 0) {
    myTripsSection.classList.remove('hidden');
    myTripsGrid.innerHTML = renderTripCards(myTrips);
  } else {
    myTripsSection.classList.add('hidden');
  }
  
  // Render Invited Trips
  if (invitedTrips.length > 0) {
    invitedTripsSection.classList.remove('hidden');
    invitedTripsGrid.innerHTML = renderTripCards(invitedTrips);
  } else {
    invitedTripsSection.classList.add('hidden');
  }
  
  lucide.createIcons();
  
  document.querySelectorAll('.trip-card').forEach(card => {
    card.addEventListener('click', () => {
      const tripName = card.dataset.tripName;
      window.location.href = `/travelDashboard.html?tripName=${encodeURIComponent(tripName)}`;
    });
  });
}

function getStatusBadge(status, progress) {
  const statusConfig = {
    PLANNING: { color: 'bg-blue-100 text-blue-800', label: 'Planning' },
    PLANNING_COMPLETE: { color: 'bg-green-100 text-green-800', label: 'Ready' },
    IN_PROGRESS: { color: 'bg-purple-100 text-purple-800', label: 'In Progress' },
    COMPLETED: { color: 'bg-gray-100 text-gray-800', label: 'Completed' },
  };
  
  const config = statusConfig[status] || statusConfig.PLANNING;
  return `<span class="px-2 py-1 text-xs rounded-md ${config.color}">${config.label}</span>`;
}

function renderTripCards(trips) {
  return trips.map(trip => {
    const startDate = new Date(trip.startDate);
    const endDate = new Date(trip.endDate);
    const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
    const dateStr = formatDateRange(startDate, endDate);
    const cities = trip.destinations.map(d => d.city).join(', ');
    
    // Get status badge
    const statusBadge = getStatusBadge(trip.status, trip.planningProgress);
    
    // Calculate trip progress for IN_PROGRESS trips
    let tripProgress = 0;
    if (trip.status === 'IN_PROGRESS') {
      const now = new Date();
      const totalDuration = endDate.getTime() - startDate.getTime();
      const elapsed = now.getTime() - startDate.getTime();
      tripProgress = Math.round((elapsed / totalDuration) * 100);
      tripProgress = Math.max(0, Math.min(100, tripProgress));
    }
    
    return `
      <div class="trip-card border border-border bg-sheet rounded-lg p-6 cursor-pointer" data-trip-name="${trip.tripName}">
        <div class="flex justify-between items-start mb-4">
          <h3 class="text-xl font-semibold">${trip.tripName}</h3>
          <div class="flex items-center gap-2">
            ${statusBadge}
            <span class="text-sm text-muted">${days} days</span>
          </div>
        </div>
        
        ${trip.status === 'IN_PROGRESS' ? `
          <div class="mb-4">
            <div class="flex justify-between text-xs text-muted mb-1">
              <span>Trip Progress</span>
              <span>${tripProgress}%</span>
            </div>
            <div class="w-full bg-canvas rounded-full h-2">
              <div class="bg-navy h-2 rounded-full" style="width: ${tripProgress}%"></div>
            </div>
          </div>
        ` : ''}
        
        <div class="space-y-2 mb-4">
          <div class="flex items-center gap-2 text-sm text-muted">
            <i data-lucide="calendar" class="w-4 h-4"></i>
            <span>${dateStr}</span>
          </div>
          
          <div class="flex items-center gap-2 text-sm text-muted">
            <i data-lucide="map-pin" class="w-4 h-4"></i>
            <span>${cities || 'No destinations'}</span>
          </div>
          
          ${trip.budgetTotal ? `
            <div class="flex items-center gap-2 text-sm text-muted">
              <i data-lucide="wallet" class="w-4 h-4"></i>
              <span>${formatCurrency(trip.budgetTotal, trip.currency)}</span>
            </div>
          ` : ''}
        </div>
        
        <div class="flex flex-wrap gap-2">
          ${trip.destinations.slice(0, 3).map(dest => `
            <span class="px-2 py-1 text-xs bg-canvas rounded-md">${dest.city}</span>
          `).join('')}
          ${trip.destinations.length > 3 ? `
            <span class="px-2 py-1 text-xs bg-canvas rounded-md">+${trip.destinations.length - 3} more</span>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function formatDateRange(start, end) {
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

function formatCurrency(amount, currency) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD'
  }).format(amount);
}

// Modal handling
const modal = document.getElementById('createTripModal');
const createTripBtn = document.getElementById('createTripBtn');
const closeModalBtn = document.getElementById('closeModal');

function openModal() {
  modal.classList.add('active');
  document.querySelector('[name="currency"]').value = userCurrency;
}

function closeModal() {
  modal.classList.remove('active');
  document.getElementById('createTripForm').reset();
  hideError();
  const container = document.getElementById('destinationsContainer');
  container.innerHTML = `
    <div class="destination-entry flex gap-2">
      <input type="text" placeholder="Country" class="destination-country flex-1 px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-navy focus:border-transparent" required>
      <input type="text" placeholder="City" class="destination-city flex-1 px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-navy focus:border-transparent" required>
      <button type="button" class="remove-destination text-red-600 hover:text-red-800 hidden">
        <i data-lucide="trash-2" class="w-5 h-5"></i>
      </button>
    </div>
  `;
}

createTripBtn.addEventListener('click', openModal);
closeModalBtn.addEventListener('click', closeModal);

document.querySelectorAll('.create-trip-trigger').forEach(btn => {
  btn.addEventListener('click', openModal);
});

document.querySelectorAll('.close-modal-trigger').forEach(btn => {
  btn.addEventListener('click', closeModal);
});

modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

// Error handling
function showError(message) {
  const errorAlert = document.getElementById('errorAlert');
  const errorList = document.getElementById('errorList');
  
  // Parse error message - split by commas or semicolons
  const errors = message.split(/[;,]/).map(e => e.trim()).filter(e => e);
  
  errorList.innerHTML = '';
  errors.forEach(error => {
    const li = document.createElement('li');
    li.textContent = error.replace('Invalid destinations: ', '');
    errorList.appendChild(li);
  });
  
  errorAlert.classList.remove('hidden');
  lucide.createIcons();
  
  // Scroll to error
  errorAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideError() {
  document.getElementById('errorAlert').classList.add('hidden');
}

document.getElementById('closeError').addEventListener('click', hideError);

// Add destination
document.getElementById('addDestination').addEventListener('click', () => {
  const container = document.getElementById('destinationsContainer');
  const entry = document.createElement('div');
  entry.className = 'destination-entry flex gap-2';
  entry.innerHTML = `
    <input type="text" placeholder="Country" class="destination-country flex-1 px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-navy focus:border-transparent" required>
    <input type="text" placeholder="City" class="destination-city flex-1 px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-navy focus:border-transparent" required>
    <button type="button" class="remove-destination text-red-600 hover:text-red-800">
      <i data-lucide="trash-2" class="w-5 h-5"></i>
    </button>
  `;
  container.appendChild(entry);
  lucide.createIcons();
  
  entry.querySelector('.remove-destination').addEventListener('click', () => {
    entry.remove();
  });
});

// Form submission
document.getElementById('createTripForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const formData = new FormData(e.target);
  const destinations = [];
  
  document.querySelectorAll('.destination-entry').forEach(entry => {
    const country = entry.querySelector('.destination-country').value.trim();
    const city = entry.querySelector('.destination-city').value.trim();
    if (country && city) {
      destinations.push({ country, city });
    }
  });
  
  if (destinations.length === 0) {
    showError('Please add at least one destination');
    return;
  }
  
  const tripData = {
    tripName: formData.get('tripName'),
    startDate: formData.get('startDate'),
    endDate: formData.get('endDate'),
    budgetTotal: parseFloat(formData.get('budgetTotal')) || 0,
    currency: formData.get('currency'),
    destinations
  };
  
  try {
    // Get token from localStorage (if "Remember Me" was checked)
    const token = localStorage.getItem('token');
    
    // Build headers - always include Content-Type
    const headers = {
      'Content-Type': 'application/json'
    };
    
    // Only add Authorization header if token exists in localStorage
    if (token && token !== 'null' && token !== 'undefined') {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`${API_BASE}/create`, {
      method: 'POST',
      headers: headers,
      credentials: 'include', // Important: Send HttpOnly cookies for OAuth users
      body: JSON.stringify(tripData)
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to create trip');
    }
    
    closeModal();
    loadTrips();
  } catch (error) {
    console.error('Error creating trip:', error);
    showError(error.message || 'Failed to create trip. Please try again.');
  }
});

// Initialize
loadTrips().then(() => {
  lucide.createIcons();
});
