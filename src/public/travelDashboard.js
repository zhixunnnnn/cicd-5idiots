const apiUrl = '.';

function getTripNameFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('tripName') || '';
}

function updateQueryString(tripName) {
  const params = new URLSearchParams(window.location.search);
  if (tripName) {
    params.set('tripName', tripName);
  } else {
    params.delete('tripName');
  }
  const newUrl = params.toString()
    ? `${window.location.pathname}?${params.toString()}`
    : window.location.pathname;
  window.history.replaceState({}, '', newUrl);
}

function formatCurrency(amount) {
  if (typeof amount !== 'number') {
    return '—';
  }
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = text || '—';
  }
}

function renderCategoryTable(categories) {
  const tbody = document.getElementById('categoryTableBody');
  if (!tbody) return;

  if (!categories || !categories.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="3" class="text-center text-secondary">No data</td>
      </tr>`;
    return;
  }

  tbody.innerHTML = '';
  categories.forEach((category) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td class="text-capitalize">${category.category}</td>
      <td>${formatCurrency(category.actual)}</td>
      <td>${formatCurrency(category.allocated)}</td>
    `;
    tbody.appendChild(row);
  });
}

function renderList(listId, items, emptyText, formatter) {
  const list = document.getElementById(listId);
  if (!list) return;

  if (!items || !items.length) {
    list.innerHTML = `<li class="list-group-item text-secondary">${emptyText}</li>`;
    return;
  }

  list.innerHTML = '';
  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'list-group-item bg-dark text-light border-secondary';
    li.innerHTML = formatter(item);
    list.appendChild(li);
  });
}

function renderBadges(containerId, values) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';

  if (!values || !values.length) {
    container.innerHTML = '<span class="text-secondary small">None</span>';
    return;
  }

  values.forEach((value) => {
    const span = document.createElement('span');
    span.className = 'badge text-bg-primary';
    span.textContent = value;
    container.appendChild(span);
  });
}

function renderWeather(weather) {
  const currentEl = document.getElementById('weatherCurrent');
  const outlookEl = document.getElementById('weatherOutlook');

  if (!weather || !weather.current) {
    if (currentEl) currentEl.textContent = 'No data.';
    if (outlookEl) outlookEl.textContent = '';
    return;
  }

  if (currentEl) {
    const current = weather.current;
    currentEl.textContent = `${current.condition} · ${current.temperatureC}°C (Feels like ${current.feelsLikeC}°C) · Humidity ${current.humidityPercent}%`;
  }

  if (outlookEl) {
    outlookEl.innerHTML = (weather.outlook || [])
      .map(
        (day) =>
          `<div>${day.icon || ''} <strong>${day.day}</strong> · ${day.summary} · ${day.min}° / ${day.max}°</div>`
      )
      .join('');
  }
}

function renderTripScore(score) {
  if (!score) {
    setText('tripScoreValue', '—');
    setText('tripScoreTier', 'No score.');
    renderBadges('tripScoreDrivers', []);
    return;
  }
  setText('tripScoreValue', score.value != null ? score.value : '—');
  setText('tripScoreTier', score.tier ? `${score.tier} tier` : '—');
  renderBadges('tripScoreDrivers', score.drivers || []);
}

function handleDashboardResponse(data) {
  setText('tripTitle', data.tripMeta?.title || 'Unknown Trip');
  const details = data.tripMeta
    ? `${data.tripMeta.dateRange} • ${data.tripMeta.cities.join(', ') || 'No cities'}`
    : '—';
  setText('tripDetails', details);
  setText('totalCost', formatCurrency(data.totals?.totalCost));
  setText('hoursTravelling', data.totals?.hoursTraveling ? `${data.totals.hoursTraveling} h` : '—');
  setText('distanceTravelled', data.totals?.distanceKm ? `${data.totals.distanceKm} km` : '—');
  setText('tripDuration', data.tripMeta?.days ? `${data.tripMeta.days} days` : '—');

  renderCategoryTable(data.categoryCosts);

  renderList(
    'stepsList',
    data.steps,
    'No steps tracked.',
    (entry) => `<strong>${entry.day}:</strong> ${entry.steps.toLocaleString()} steps`
  );

  renderWeather(data.weather);

  if (data.personality) {
    setText('personalitySummary', `${data.personality.archetype} · ${data.personality.summary}`);
    renderBadges('personalityHighlights', data.personality.highlights);
    renderBadges('personalityGrowth', data.personality.growthAreas);
  } else {
    setText('personalitySummary', 'No profile.');
    renderBadges('personalityHighlights', []);
    renderBadges('personalityGrowth', []);
  }

  renderList(
    'insightsList',
    data.insights,
    'None available.',
    (insight) => `<span>${insight}</span>`
  );

  renderList(
    'alertsList',
    data.alerts,
    'No alerts.',
    (alert) => `<strong class="text-uppercase">${alert.level}</strong> · ${alert.title} – ${alert.detail}`
  );

  renderList(
    'funStatsList',
    data.funStats,
    'No fun stats yet.',
    (stat) => `<span>${stat}</span>`
  );

  renderTripScore(data.tripScore);

  renderList(
    'attractionsList',
    data.attractions,
    'No recommendations yet.',
    (attraction) => `<strong>${attraction.name}</strong><br /><small>${attraction.reason}</small>`
  );
}

function loadDashboard(tripName) {
  if (!tripName) {
    alert('Please enter a trip name.');
    return;
  }

  // Encode trip name for URL (handles spaces and special characters)
  const encodedTripName = encodeURIComponent(tripName);
  fetch(`${apiUrl}/travel_dashboard/${encodedTripName}`)
    .then((response) => {
      if (!response.ok) {
        throw new Error('Failed to fetch dashboard data.');
      }
      return response.json();
    })
    .then((data) => {
      handleDashboardResponse(data);
    })
    .catch((error) => {
      console.error(error);
      alert('Unable to load dashboard. Please check the trip name and try again.');
    });
}

document.addEventListener('DOMContentLoaded', () => {
  const tripForm = document.getElementById('tripForm');
  const tripNameInput = document.getElementById('tripNameInput');
  const initialTripName = getTripNameFromQuery();

  if (tripNameInput && initialTripName) {
    tripNameInput.value = decodeURIComponent(initialTripName);
    loadDashboard(initialTripName);
  }

  if (tripForm) {
    tripForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const tripName = tripNameInput ? tripNameInput.value.trim() : '';
      if (tripName) {
        updateQueryString(tripName);
        loadDashboard(tripName);
      } else {
        alert('Please enter a trip name.');
      }
    });
  }
});
