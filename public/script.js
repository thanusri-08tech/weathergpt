// ============================================================
// WeatherGPT - script.js
// Open-Meteo Weather + Geocoding API + Gemini Chatbot
// ============================================================

// ---- API ENDPOINTS ----
const GEO_API    = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

// ---- WMO WEATHER CODE MAP ----
// https://open-meteo.com/en/docs#weathervariables
const WMO_CODES = {
  0:  { label: 'Clear Sky',           emoji: '☀️' },
  1:  { label: 'Mainly Clear',        emoji: '🌤️' },
  2:  { label: 'Partly Cloudy',       emoji: '⛅' },
  3:  { label: 'Overcast',            emoji: '☁️' },
  45: { label: 'Foggy',               emoji: '🌫️' },
  48: { label: 'Icy Fog',             emoji: '🌫️' },
  51: { label: 'Light Drizzle',       emoji: '🌦️' },
  53: { label: 'Moderate Drizzle',    emoji: '🌦️' },
  55: { label: 'Dense Drizzle',       emoji: '🌧️' },
  61: { label: 'Slight Rain',         emoji: '🌧️' },
  63: { label: 'Moderate Rain',       emoji: '🌧️' },
  65: { label: 'Heavy Rain',          emoji: '🌧️' },
  71: { label: 'Slight Snow',         emoji: '🌨️' },
  73: { label: 'Moderate Snow',       emoji: '❄️' },
  75: { label: 'Heavy Snow',          emoji: '❄️' },
  77: { label: 'Snow Grains',         emoji: '🌨️' },
  80: { label: 'Slight Showers',      emoji: '🌦️' },
  81: { label: 'Moderate Showers',    emoji: '🌧️' },
  82: { label: 'Violent Showers',     emoji: '⛈️' },
  85: { label: 'Slight Snow Showers', emoji: '🌨️' },
  86: { label: 'Heavy Snow Showers',  emoji: '❄️' },
  95: { label: 'Thunderstorm',        emoji: '⛈️' },
  96: { label: 'Thunderstorm + Hail', emoji: '⛈️' },
  99: { label: 'Thunderstorm + Heavy Hail', emoji: '⛈️' },
};

// ---- STATE ----
let currentWeatherData = null;
let currentCity = '';
let debounceTimer = null;

// ---- DOM ELEMENTS ----
const cityInput         = document.getElementById('cityInput');
const searchBtn         = document.getElementById('searchBtn');
const searchSuggestions = document.getElementById('searchSuggestions');
const loadingSpinner    = document.getElementById('loadingSpinner');
const errorMessage      = document.getElementById('errorMessage');
const errorText         = document.getElementById('errorText');
const weatherDashboard  = document.getElementById('weatherDashboard');
const chatbotToggle     = document.getElementById('chatbotToggle');
const chatbotWindow     = document.getElementById('chatbotWindow');
const closeChatbot      = document.getElementById('closeChatbot');
const chatMessages      = document.getElementById('chatMessages');
const chatInput         = document.getElementById('chatInput');
const sendChatBtn       = document.getElementById('sendChatBtn');

// ---- HEADER CLOCK ----
function updateClock() {
  const now = new Date();
  document.getElementById('headerTime').textContent =
    now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
}
updateClock();
setInterval(updateClock, 1000);

// ---- HINT CITIES ----
document.querySelectorAll('.hint-city').forEach(el => {
  el.addEventListener('click', () => {
    cityInput.value = el.dataset.city;
    fetchWeather(el.dataset.city);
  });
});

// ---- SEARCH EVENT LISTENERS ----
searchBtn.addEventListener('click', () => {
  const city = cityInput.value.trim();
  if (city) fetchWeather(city);
});

cityInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const city = cityInput.value.trim();
    if (city) fetchWeather(city);
    hideSuggestions();
  }
});

cityInput.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  const q = cityInput.value.trim();
  if (q.length >= 2) {
    debounceTimer = setTimeout(() => fetchSuggestions(q), 350);
  } else {
    hideSuggestions();
  }
});

document.addEventListener('click', e => {
  if (!e.target.closest('.search-box') && !e.target.closest('.search-suggestions')) {
    hideSuggestions();
  }
});

// ---- FETCH SUGGESTIONS (Geocoding) ----
async function fetchSuggestions(query) {
  try {
    const url = `${GEO_API}?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      showSuggestions(data.results);
    } else {
      hideSuggestions();
    }
  } catch {
    hideSuggestions();
  }
}

function showSuggestions(results) {
  searchSuggestions.innerHTML = results.map(r => `
    <div class="suggestion-item" data-lat="${r.latitude}" data-lon="${r.longitude}" data-name="${r.name}" data-country="${r.country || ''}">
      <i class="fas fa-map-marker-alt"></i>
      <span>${r.name}${r.admin1 ? ', ' + r.admin1 : ''}, ${r.country || ''}</span>
    </div>
  `).join('');
  searchSuggestions.classList.remove('hidden');

  searchSuggestions.querySelectorAll('.suggestion-item').forEach(item => {
    item.addEventListener('click', () => {
      const name = item.dataset.name;
      const country = item.dataset.country;
      cityInput.value = `${name}, ${country}`;
      hideSuggestions();
      fetchWeatherByCoords(
        parseFloat(item.dataset.lat),
        parseFloat(item.dataset.lon),
        name,
        country
      );
    });
  });
}

function hideSuggestions() {
  searchSuggestions.classList.add('hidden');
  searchSuggestions.innerHTML = '';
}

// ---- FETCH WEATHER (by city name string) ----
async function fetchWeather(cityName) {
  showLoading();
  hideError();
  hideSuggestions();
  try {
    const geoUrl = `${GEO_API}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      showError(`City "${cityName}" not found. Please check the spelling and try again.`);
      return;
    }

    const loc = geoData.results[0];
    await fetchWeatherByCoords(loc.latitude, loc.longitude, loc.name, loc.country || '');

  } catch (err) {
    showError('Network error. Please check your internet connection and try again.');
    console.error(err);
  } finally {
    hideLoading();
  }
}

// ---- FETCH WEATHER (by coordinates) ----
async function fetchWeatherByCoords(lat, lon, cityName, country) {
  showLoading();
  hideError();
  try {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current: [
        'temperature_2m','relative_humidity_2m','apparent_temperature',
        'weather_code','wind_speed_10m','precipitation',
        'surface_pressure','visibility'
      ].join(','),
      daily: [
        'weather_code','temperature_2m_max','temperature_2m_min',
        'precipitation_sum','precipitation_probability_max','rain_sum'
      ].join(','),
      hourly: 'precipitation_probability',
      timezone: 'auto',
      forecast_days: 7
    });

    const weatherUrl = `${WEATHER_API}?${params}`;
    const weatherRes = await fetch(weatherUrl);
    const weatherData = await weatherRes.json();

    currentCity = `${cityName}, ${country}`;
    currentWeatherData = weatherData;

    renderWeatherDashboard(weatherData, cityName, country);

  } catch (err) {
    showError('Failed to fetch weather data. Please try again.');
    console.error(err);
  } finally {
    hideLoading();
  }
}

// ---- RENDER DASHBOARD ----
function renderWeatherDashboard(data, cityName, country) {
  const c = data.current;
  const d = data.daily;

  // WMO code
  const wmo = WMO_CODES[c.weather_code] || { label: 'Unknown', emoji: '🌡️' };

  // Current weather
  document.getElementById('cityName').textContent = cityName;
  document.getElementById('cityCountry').textContent = country;
  document.getElementById('weatherDesc').textContent = wmo.label;
  document.getElementById('weatherIconMain').textContent = wmo.emoji;
  document.getElementById('currentTemp').textContent = Math.round(c.temperature_2m);
  document.getElementById('humidity').textContent = `${c.relative_humidity_2m}%`;
  document.getElementById('windSpeed').textContent = `${Math.round(c.wind_speed_10m)} km/h`;
  document.getElementById('feelsLike').textContent = `${Math.round(c.apparent_temperature)}°C`;
  document.getElementById('precipitation').textContent = `${c.precipitation} mm`;
  document.getElementById('visibility').textContent = c.visibility !== undefined
    ? `${(c.visibility / 1000).toFixed(1)} km` : 'N/A';
  document.getElementById('pressure').textContent = c.surface_pressure !== undefined
    ? `${Math.round(c.surface_pressure)} hPa` : 'N/A';

  // Rainfall section
  const todayRainProb = d.precipitation_probability_max[0] ?? 0;
  const todayPrecip   = d.precipitation_sum[0] ?? 0;
  const todayRainSum  = d.rain_sum ? (d.rain_sum[0] ?? 0) : 0;

  document.getElementById('rainProb').textContent = `${todayRainProb}%`;
  document.getElementById('precipTotal').textContent = `${todayPrecip.toFixed(1)} mm`;
  document.getElementById('rainSum').textContent = `${todayRainSum.toFixed(1)} mm`;
  document.getElementById('rainProbBar').style.width = `${todayRainProb}%`;
  document.getElementById('precipBar').style.width = `${Math.min(todayPrecip * 10, 100)}%`;

  // Advisories
  renderAdvisories(c.temperature_2m, c.wind_speed_10m, todayRainProb, todayPrecip, c.weather_code);

  // 7-day forecast
  renderForecast(d);

  // Show dashboard
  weatherDashboard.classList.remove('hidden');
}

// ---- ADVISORIES ----
function renderAdvisories(temp, wind, rainProb, precip, wmoCode) {
  const container = document.getElementById('advisoryCards');
  const advisories = [];

  // Temperature
  if (temp >= 42) {
    advisories.push({ icon: '🔥', title: 'Extreme Heat Alert', desc: `Temperature is ${Math.round(temp)}°C. Avoid outdoor exposure. Stay hydrated and use cooling measures.`, type: 'danger' });
  } else if (temp >= 36) {
    advisories.push({ icon: '☀️', title: 'High Temperature Advisory', desc: `Temperature is ${Math.round(temp)}°C. Limit outdoor activity during peak hours (11am–4pm). Stay hydrated.`, type: 'warning' });
  } else if (temp <= 5) {
    advisories.push({ icon: '🥶', title: 'Cold Weather Advisory', desc: `Temperature is ${Math.round(temp)}°C. Wear warm layers. Hypothermia risk in prolonged exposure.`, type: 'warning' });
  } else {
    advisories.push({ icon: '🌡️', title: 'Comfortable Temperature', desc: `Temperature is ${Math.round(temp)}°C. Conditions are comfortable for outdoor activities.`, type: 'safe' });
  }

  // Wind
  if (wind >= 90) {
    advisories.push({ icon: '🌪️', title: 'Dangerous Wind Alert', desc: `Wind speed is ${Math.round(wind)} km/h. Extremely dangerous. Avoid all outdoor activity. Secure loose objects.`, type: 'danger' });
  } else if (wind >= 50) {
    advisories.push({ icon: '💨', title: 'Strong Wind Advisory', desc: `Wind speed is ${Math.round(wind)} km/h. Secure outdoor items. Driving may be affected. Use caution.`, type: 'warning' });
  } else if (wind >= 30) {
    advisories.push({ icon: '🌬️', title: 'Moderate Wind Notice', desc: `Wind speed is ${Math.round(wind)} km/h. Breezy conditions. Hold onto hats and light items.`, type: 'warning' });
  } else {
    advisories.push({ icon: '🍃', title: 'Calm Wind Conditions', desc: `Wind speed is ${Math.round(wind)} km/h. Calm and comfortable.`, type: 'safe' });
  }

  // Rainfall
  const isThunder = [95, 96, 99].includes(wmoCode);
  if (isThunder) {
    advisories.push({ icon: '⛈️', title: 'Thunderstorm Alert', desc: `Thunderstorm conditions detected. Stay indoors. Avoid open areas, trees, and electrical equipment.`, type: 'danger' });
  } else if (rainProb >= 80 || precip >= 15) {
    advisories.push({ icon: '🌧️', title: 'Heavy Rainfall Advisory', desc: `Rain probability: ${rainProb}%. Expected precipitation: ${precip.toFixed(1)} mm. Carry an umbrella. Watch for waterlogging.`, type: 'danger' });
  } else if (rainProb >= 50) {
    advisories.push({ icon: '☔', title: 'Moderate Rain Expected', desc: `Rain probability: ${rainProb}%. Carry an umbrella. Roads may be slippery.`, type: 'warning' });
  } else {
    advisories.push({ icon: '🌈', title: 'No Significant Rainfall', desc: `Rain probability: ${rainProb}%. Dry conditions expected.`, type: 'safe' });
  }

  container.innerHTML = advisories.map(a => `
    <div class="advisory-card ${a.type}">
      <div class="advisory-icon">${a.icon}</div>
      <div>
        <div class="advisory-title">${a.title}</div>
        <div class="advisory-desc">${a.desc}</div>
      </div>
    </div>
  `).join('');
}

// ---- 7-DAY FORECAST ----
function renderForecast(daily) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const grid = document.getElementById('forecastGrid');

  grid.innerHTML = daily.time.map((dateStr, i) => {
    const date  = new Date(dateStr + 'T00:00:00');
    const day   = i === 0 ? 'Today' : days[date.getDay()];
    const wmo   = WMO_CODES[daily.weather_code[i]] || { label: 'Unknown', emoji: '🌡️' };
    const high  = Math.round(daily.temperature_2m_max[i]);
    const low   = Math.round(daily.temperature_2m_min[i]);
    const rain  = daily.precipitation_probability_max[i] ?? 0;
    const delay = i * 0.05;

    return `
      <div class="forecast-card${i === 0 ? ' today' : ''}" style="animation-delay:${delay}s">
        <div class="forecast-day">${day}</div>
        <div class="forecast-icon">${wmo.emoji}</div>
        <div class="forecast-high">${high}°</div>
        <div class="forecast-low">${low}°</div>
        <div class="forecast-rain">💧 ${rain}%</div>
      </div>
    `;
  }).join('');
}

// ---- UI HELPERS ----
function showLoading() { loadingSpinner.classList.remove('hidden'); weatherDashboard.classList.add('hidden'); }
function hideLoading()  { loadingSpinner.classList.add('hidden'); }
function showError(msg) { errorText.textContent = msg; errorMessage.classList.remove('hidden'); }
function hideError()    { errorMessage.classList.add('hidden'); }

// ============================================================
// CHATBOT
// ============================================================
chatbotToggle.addEventListener('click', () => {
  chatbotWindow.classList.toggle('hidden');
  chatbotToggle.style.transform = chatbotWindow.classList.contains('hidden') ? '' : 'scale(0.9)';
});

closeChatbot.addEventListener('click', () => {
  chatbotWindow.classList.add('hidden');
  chatbotToggle.style.transform = '';
});

sendChatBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') sendMessage();
});

function appendUserMessage(text) {
  chatMessages.innerHTML += `
    <div class="user-message">
      <div class="message-bubble">${escapeHtml(text)}</div>
    </div>
  `;
  scrollChatToBottom();
}

function appendBotMessage(html) {
  chatMessages.innerHTML += `
    <div class="bot-message">
      <div class="bot-avatar"><i class="fas fa-robot"></i></div>
      <div class="message-bubble">${html}</div>
    </div>
  `;
  scrollChatToBottom();
}

function showTyping() {
  const id = 'typing-' + Date.now();
  chatMessages.innerHTML += `
    <div class="bot-message" id="${id}">
      <div class="bot-avatar"><i class="fas fa-robot"></i></div>
      <div class="message-bubble"><div class="typing-bubble"><span></span><span></span><span></span></div></div>
    </div>
  `;
  scrollChatToBottom();
  return id;
}

function removeTyping(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function scrollChatToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;
  chatInput.value = '';
  appendUserMessage(text);

  const typingId = showTyping();

  try {
    // Build a context summary from current weather
    let weatherContext = '';
    if (currentWeatherData && currentCity) {
      const c = currentWeatherData.current;
      const d = currentWeatherData.daily;
      const wmo = WMO_CODES[c.weather_code] || { label: 'Unknown', emoji: '🌡️' };
      weatherContext = `
City: ${currentCity}
Current Conditions: ${wmo.label} ${wmo.emoji}
Temperature: ${Math.round(c.temperature_2m)}°C (feels like ${Math.round(c.apparent_temperature)}°C)
Humidity: ${c.relative_humidity_2m}%
Wind Speed: ${Math.round(c.wind_speed_10m)} km/h
Precipitation: ${c.precipitation} mm
Today's Rain Probability: ${d.precipitation_probability_max[0]}%
7-Day Max Temps: ${d.temperature_2m_max.map(t => Math.round(t) + '°C').join(', ')}
      `.trim();
    } else {
      weatherContext = 'No city has been searched yet.';
    }

    // Call the Netlify Function (backend proxy to Gemini)
    const response = await fetch('/.netlify/functions/ask-gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: text, weatherContext })
    });

    const result = await response.json();
    removeTyping(typingId);

    if (response.ok && result.answer) {
      // Convert markdown-style bold (**text**) to HTML <strong>
      const html = result.answer
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
      appendBotMessage(html);
    } else if (result.error) {
      appendBotMessage(`<p>⚙️ ${escapeHtml(result.error)}</p>`);
    } else {
      appendBotMessage('<p>Sorry, I could not get a response. Please try again.</p>');
    }

  } catch (err) {
    removeTyping(typingId);
    // Friendly offline / not configured message
    if (!currentWeatherData) {
      appendBotMessage('<p>🔍 Please search for a city first so I can answer weather questions!</p>');
    } else {
      appendBotMessage(`<p>⚙️ The AI assistant is not yet configured. Please add your <strong>GEMINI_API_KEY</strong> in Netlify Environment Variables and redeploy.<br><br>The weather dashboard is fully functional without the AI key!</p>`);
    }
    console.warn('Chatbot error:', err);
  }
}
