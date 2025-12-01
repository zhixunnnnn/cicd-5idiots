const apiUrl = '.';

// Chart instances (created on DOMContentLoaded)
let stepsChart = null;
let categoryChart = null;

// keep a copy of the last full category data so checkboxes can filter the chart
let categoryDataFull = [];

function initCharts() {
  // create empty charts if canvas exists
  const stepsCtx = document.getElementById('stepsChart')?.getContext('2d');
  if (stepsCtx && !stepsChart && window.Chart) {
    stepsChart = new Chart(stepsCtx, {
      type: 'line',
      data: { labels: [], datasets: [{ label: 'Steps', data: [], borderColor: '#38bdf8', backgroundColor: 'rgba(56,189,248,0.12)', fill: true }] },
      options: { responsive: true, maintainAspectRatio: false, scales: { x: { ticks: { color: '#cbd5e1' } }, y: { ticks: { color: '#cbd5e1' } } } },
    });
  }

  const catCtx = document.getElementById('categoryChart')?.getContext('2d');
  if (catCtx && !categoryChart && window.Chart) {
    categoryChart = new Chart(catCtx, {
      type: 'doughnut',
      data: { labels: [], datasets: [{ label: 'Spending', data: [], backgroundColor: [] }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#cbd5e1' } } } },
    });
  }
}

function updateCharts(data) {
  // Steps chart (line)
  if (stepsChart && Array.isArray(data.steps)) {
    const labels = data.steps.map((s) => s.day);
    const values = data.steps.map((s) => Number(s.steps) || 0);
    stepsChart.data.labels = labels;
    stepsChart.data.datasets[0].data = values;
    stepsChart.update();
  }

  // Category chart (doughnut) - show actual spending per category
  if (categoryChart && Array.isArray(data.categoryCosts)) {
    const labels = data.categoryCosts.map((c) => c.category);
    const values = data.categoryCosts.map((c) => Number(c.actual) || 0);
    // store a full copy for filtering
    categoryDataFull = data.categoryCosts.map((c, i) => ({
      category: c.category,
      value: Number(c.actual) || 0,
      color: `hsl(${(i * 47) % 360} 80% 60% / 0.9)`,
    }));
    const palette = categoryDataFull.map((c) => c.color);
    categoryChart.data.labels = labels;
    categoryChart.data.datasets[0].data = values;
    categoryChart.data.datasets[0].backgroundColor = palette;
    categoryChart.update();
  }
}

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
        <td colspan="4" class="text-center text-secondary">No data</td>
      </tr>`;
    return;
  }

  tbody.innerHTML = '';
  categories.forEach((category) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><input type="checkbox" class="cat-checkbox" data-category="${category.category}" checked></td>
      <td class="text-capitalize">${category.category}</td>
      <td>${formatCurrency(category.actual)}</td>
      <td>${formatCurrency(category.allocated)}</td>
    `;
    tbody.appendChild(row);
    // wire checkbox to update chart filter
    const checkbox = row.querySelector('.cat-checkbox');
    if (checkbox) {
      checkbox.addEventListener('change', () => {
        updateCategoryChartSelection();
        // when any checkbox toggled, ensure selectAll checkbox updates
        const all = Array.from(document.querySelectorAll('.cat-checkbox'));
        const selectAll = document.getElementById('categorySelectAll');
        if (selectAll) selectAll.checked = all.every((c) => c.checked);
      });
    }
  });
  // ensure selectAll reflects current state (all checked by default)
  const selectAll = document.getElementById('categorySelectAll');
  if (selectAll) selectAll.checked = true;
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

// Filter categoryChart to only show checked categories
function updateCategoryChartSelection() {
  if (!categoryChart || !categoryDataFull || !categoryDataFull.length) return;
  const checked = Array.from(document.querySelectorAll('.cat-checkbox')).filter((cb) => cb.checked).map((cb) => cb.getAttribute('data-category'));
  const filtered = categoryDataFull.filter((c) => checked.includes(c.category));
  categoryChart.data.labels = filtered.map((c) => c.category);
  categoryChart.data.datasets[0].data = filtered.map((c) => c.value);
  categoryChart.data.datasets[0].backgroundColor = filtered.map((c) => c.color);
  categoryChart.update();
}

function renderWeather(weather, weatherMessage = null) {
  const currentEl = document.getElementById('weatherCurrent');
  const outlookEl = document.getElementById('weatherOutlook');

  // Show message if weather is unavailable or partial
  if (weatherMessage) {
    const messageHtml = `<div style="color: #fbbf24; margin-bottom: 0.75rem; padding: 0.5rem; background: rgba(251, 191, 36, 0.1); border-radius: 0.375rem; font-size: 0.875rem;">⚠️ ${weatherMessage}</div>`;
    if (currentEl) {
      currentEl.innerHTML = messageHtml;
    }
    if (!weather || !weather.current) {
      if (outlookEl) outlookEl.textContent = '';
      return;
    }
  }

  if (!weather || !weather.current) {
    if (currentEl) currentEl.textContent = 'No data.';
    if (outlookEl) outlookEl.textContent = '';
    return;
  }

  if (currentEl) {
    const current = weather.current;
    let html = `${current.condition} · ${current.temperatureC}°C (Feels like ${current.feelsLikeC}°C) · Humidity ${current.humidityPercent}%`;
    if (weatherMessage) {
      html = `<div style="color: #fbbf24; margin-bottom: 0.5rem; font-size: 0.875rem;">⚠️ ${weatherMessage}</div>` + html;
    }
    currentEl.innerHTML = html;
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

  renderWeather(data.weather, data.weatherMessage);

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

  renderList(
    'attractionsList',
    data.attractions,
    'No recommendations yet.',
    (attraction) => `<strong>${attraction.name}</strong><br /><small>${attraction.reason}</small>`
  );

  // update charts with the received data
  try {
    updateCharts(data);
  } catch (err) {
    // non-fatal: chart updates should not block the dashboard
    console.warn('Chart update failed', err);
  }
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

  initCharts();
  // wire up select-all checkbox for category filters
  const selectAll = document.getElementById('categorySelectAll');
  if (selectAll) {
    selectAll.addEventListener('change', (e) => {
      const all = Array.from(document.querySelectorAll('.cat-checkbox'));
      all.forEach((cb) => { cb.checked = e.target.checked; });
      updateCategoryChartSelection();
    });
  }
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
