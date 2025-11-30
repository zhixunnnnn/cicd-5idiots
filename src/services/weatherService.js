// Weather Service - uses Open-Meteo API (free, no key needed)
// Can switch to OpenWeatherMap if you want more features

const https = require('https');
const { URL } = require('url');

// Helper to make HTTPS requests
function fetchUrl(urlString) {
  return new Promise((resolve, reject) => {
    try {
      const url = new URL(urlString);
      const options = {
        hostname: url.hostname,
        path: url.pathname + url.search,
        method: 'GET',
        headers: {
          'User-Agent': 'TravelDashboard/1.0'
        }
      };

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            resolve({
              ok: res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode,
              json: async () => JSON.parse(data)
            });
          } catch (e) {
            reject(e);
          }
        });
      });
      req.on('error', reject);
      req.end();
    } catch (e) {
      reject(e);
    }
  });
}

// Geocode city name to coordinates
async function geocodeCity(city) {
  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const response = await fetchUrl(geoUrl);
    if (!response.ok) {
      throw new Error(`Geocoding error: ${response.status}`);
    }
    
    const data = await response.json();
    if (!data.results || data.results.length === 0) {
      throw new Error(`City not found: ${city}`);
    }
    
    return {
      latitude: data.results[0].latitude,
      longitude: data.results[0].longitude,
      name: data.results[0].name
    };
  } catch (error) {
    console.error(`Error geocoding ${city}:`, error.message);
    return null;
  }
}

// Fetch weather by coordinates
async function getWeatherByCoordinates(latitude, longitude, days = 7) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=${days}`;
    
    const response = await fetchUrl(url);
    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }

    const data = await response.json();
    return normalizeWeatherData(data);
  } catch (error) {
    console.error('Error fetching weather:', error.message);
    return null;
  }
}

// Get weather by city name
async function getWeatherByCity(city, country = '') {
  const coords = await geocodeCity(city);
  if (!coords) return null;
  
  const weather = await getWeatherByCoordinates(coords.latitude, coords.longitude);
  if (weather) {
    weather.location = coords.name;
  }
  return weather;
}

// Format weather data to match our trip dashboard structure
function normalizeWeatherData(apiData) {
  if (!apiData.current) return null;

  const current = apiData.current;
  const daily = apiData.daily || {};

  return {
    current: {
      condition: current.weather_description || 'Unknown',
      temperatureC: Math.round(current.temperature_2m),
      feelsLikeC: Math.round(current.temperature_2m), // Open-Meteo doesn't provide feels-like in free tier
      humidityPercent: current.relative_humidity_2m || 0,
    },
    outlook: (daily.time || []).slice(0, 7).map((date, index) => ({
      day: formatDate(new Date(date)),
      icon: getWeatherIcon(daily.weather_code?.[index]),
      summary: getWeatherDescription(daily.weather_code?.[index]),
      min: Math.round(daily.temperature_2m_min?.[index] || 0),
      max: Math.round(daily.temperature_2m_max?.[index] || 0),
    })),
  };
}

// Convert WMO codes to emoji icons
// https://www.open-meteo.com/en/docs
function getWeatherIcon(code) {
  if (!code) return '❓';
  
  const iconMap = {
    0: '☀️',    // Clear sky
    1: '🌤️',   // Mainly clear
    2: '⛅',    // Partly cloudy
    3: '☁️',    // Overcast
    45: '🌫️',  // Foggy
    48: '🌫️',  // Foggy (rime)
    51: '🌧️',  // Drizzle (light)
    53: '🌧️',  // Drizzle (moderate)
    55: '🌧️',  // Drizzle (dense)
    61: '🌧️',  // Rain (slight)
    63: '🌧️',  // Rain (moderate)
    65: '⛈️',  // Rain (heavy)
    71: '❄️',   // Snow (slight)
    73: '❄️',   // Snow (moderate)
    75: '❄️',   // Snow (heavy)
    77: '❄️',   // Snow grains
    80: '🌧️',  // Showers (slight)
    81: '🌧️',  // Showers (moderate)
    82: '⛈️',  // Showers (violent)
    85: '❄️',   // Snow showers (slight)
    86: '❄️',   // Snow showers (heavy)
    95: '⛈️',  // Thunderstorm
    96: '⛈️',  // Thunderstorm with hail
    99: '⛈️',  // Thunderstorm with hail
  };

  return iconMap[code] || '❓';
}

// Convert WMO codes to readable text
function getWeatherDescription(code) {
  if (!code) return 'Unknown conditions';

  const descMap = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Foggy with rime',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight showers',
    81: 'Moderate showers',
    82: 'Violent showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    99: 'Thunderstorm with heavy hail',
  };

  return descMap[code] || 'Unknown conditions';
}

// Format date as "Mon 15", "Tue 16", etc
function formatDate(date) {
  const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric' });
  return fmt.format(date);
}

module.exports = {
  getWeatherByCity,
  getWeatherByCoordinates,
  geocodeCity,
};
