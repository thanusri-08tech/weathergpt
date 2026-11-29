# WeatherGPT - AI Weather Assistant

> **SIH Reference:** SIH26068

A beautiful, fully-functional AI-powered weather dashboard built with **HTML, CSS, and Vanilla JavaScript**. It fetches real-time weather data from the free **Open-Meteo API** and includes an **AI chatbot** powered by **Google Gemini** (via a secure Netlify Function).

---

## Live Features

- **City Search** - Search any city worldwide with live autocomplete suggestions
- **Current Weather** - Temperature, humidity, wind speed, feels-like, visibility, pressure
- **7-Day Forecast** - Full week forecast with icons, high/low temperatures, and rain %
- **Rainfall Data** - Rain probability, precipitation totals, and progress bars
- **Weather Advisories** - Smart alerts for extreme heat, strong winds, and heavy rain
- **AI Chatbot** - Ask questions about the weather (requires Gemini API key after deployment)
- **Responsive Design** - Works perfectly on mobile and desktop

---

## Project Structure

```
WeatherGPT/
├── public/
│   ├── index.html          # Main HTML page
│   ├── style.css           # All styles (blue gradient theme)
│   └── script.js           # Weather logic, API calls, chatbot
├── netlify/
│   └── functions/
│       └── ask-gemini.mjs  # Secure Gemini AI backend function
├── netlify.toml             # Netlify configuration
├── .gitignore               # Excludes secrets and junk files
└── README.md                # This file
```

---

## Technology Stack

| Component      | Technology |
|----------------|-----------|
| Frontend       | HTML5, CSS3, Vanilla JavaScript |
| Weather API    | [Open-Meteo](https://open-meteo.com/) (free, no API key) |
| Geocoding API  | [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) (free) |
| AI Backend     | Google Gemini 1.5 Flash (free tier) |
| Backend Proxy  | Netlify Functions (serverless) |
| Hosting        | Netlify |

---

## How to Run Locally (Simple Steps)

You do NOT need Node.js or any server for the weather dashboard. Just open the HTML file!

### Step 1: Open the Project

1. Download or clone this repository
2. Navigate to the `public/` folder
3. Double-click `index.html` - it will open in your browser!

The weather search, 7-day forecast, rainfall info, and advisories all work immediately.

> **Note:** The AI chatbot will show a "not configured" message locally. It only works after Netlify deployment with the API key added.

---

## How to Deploy on Netlify (Free Hosting)

### Step 1: Push to GitHub (already done!)

Your project is already on GitHub at: https://github.com/thanusri-08tech/weathergpt

### Step 2: Import to Netlify

1. Go to **https://app.netlify.com** and sign up / log in (free)
2. Click **"Add new site"** → **"Import an existing project"**
3. Click **"GitHub"** and authorize Netlify to access your GitHub
4. Find and select your **weathergpt** repository
5. Netlify will automatically detect the settings from `netlify.toml`:
   - **Build command:** *(leave empty)*
   - **Publish directory:** `public`
6. Click **"Deploy site"**

Your site will be live in about 1 minute!

### Step 3: Add Gemini API Key (to enable the AI chatbot)

1. Get a **free** Gemini API key from: https://aistudio.google.com/app/apikey
2. In Netlify, go to your site → **Site configuration** → **Environment variables**
3. Click **"Add a variable"**
4. Set:
   - **Key:** `GEMINI_API_KEY`
   - **Value:** *(paste your Gemini key here)*
5. Click **Save**
6. Go to **Deploys** → Click **"Trigger deploy"** → **"Deploy site"**
7. The AI chatbot will now be fully active!

---

## Important Notes

- **No API key is needed** for the weather dashboard (Open-Meteo is completely free)
- **Never share your Gemini API key** in chat, email, or anywhere public
- **The `.gitignore` file** ensures API keys and secrets are never uploaded to GitHub
- **Weather advisories** are informational estimates — not official government warnings

---

## Weather API Credits

This project uses the following free, open-source APIs:

- **Open-Meteo Weather API** - https://open-meteo.com/
  - Free weather data, no API key required
  - Based on open-source numerical weather models
- **Open-Meteo Geocoding API** - https://open-meteo.com/en/docs/geocoding-api
  - Free city search and coordinates lookup

---

## Future Improvements

- [ ] Add temperature unit toggle (Celsius / Fahrenheit)
- [ ] Add UV index display
- [ ] Add sunrise/sunset times
- [ ] Add air quality index (AQI)
- [ ] Add hourly forecast chart
- [ ] Add dark/light mode toggle
- [ ] Add multi-language support

---

## License

This project is created for educational purposes as part of SIH26068.

**Data Attribution:** Weather data provided by Open-Meteo (open-source, CC BY 4.0).
