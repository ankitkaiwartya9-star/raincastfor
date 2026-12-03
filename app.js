/**
 * RainCast — Weather Forecast, Rain Prediction, Past 30-Day Rain Analysis,
 * and Chhattisgarh Detailed Rain Recognition Controller.
 */
(function (global) {
  "use strict";

  const STORAGE_KEYS = {
    city: "raincast_city_v2",
    tempUnit: "raincast_temp_unit_v1",
    rainUnit: "raincast_rain_unit_v1",
    theme: "raincast_theme_v1"
  };

  const state = {
    city: loadSavedJSON(STORAGE_KEYS.city, global.ChhattisgarhData.DEFAULT_CG_CITY),
    tempUnit: loadSavedString(STORAGE_KEYS.tempUnit, "C"),
    rainUnit: loadSavedString(STORAGE_KEYS.rainUnit, "mm"),
    theme: loadSavedString(STORAGE_KEYS.theme, "dark"),
    chartHours: 12,
    cgZoneFilter: "all",
    weatherData: null,
    past30Data: null,
    cgDistrictStats: [],
    searchResults: [],
    activeSearchIdx: -1
  };

  const dom = {};
  let rainChart = null;
  let pastMonthChart = null;
  let radarMap = null;
  let searchDebounceId = null;

  function loadSavedString(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch {
      return fallback;
    }
  }

  function loadSavedJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function savePref(key, value) {
    try {
      localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
    } catch {
      // Ignore storage restrictions
    }
  }

  function cacheDom() {
    dom.citySearchInput = document.getElementById("citySearchInput");
    dom.searchResults = document.getElementById("searchResults");
    dom.cgQuickBtn = document.getElementById("cgQuickBtn");
    dom.gpsLocationBtn = document.getElementById("gpsLocationBtn");
    dom.unitCBtn = document.getElementById("unitCBtn");
    dom.unitFBtn = document.getElementById("unitFBtn");
    dom.unitMmBtn = document.getElementById("unitMmBtn");
    dom.unitInBtn = document.getElementById("unitInBtn");
    dom.themeToggleBtn = document.getElementById("themeToggleBtn");
    dom.themeToggleLabel = document.getElementById("themeToggleLabel");
    dom.statusBanner = document.getElementById("statusBanner");

    dom.locationTitle = document.getElementById("locationTitle");
    dom.cgRegionBadge = document.getElementById("cgRegionBadge");
    dom.localDateTime = document.getElementById("localDateTime");
    dom.currentTemp = document.getElementById("currentTemp");
    dom.conditionText = document.getElementById("conditionText");
    dom.feelsLikeTemp = document.getElementById("feelsLikeTemp");
    dom.currentWeatherIcon = document.getElementById("currentWeatherIcon");
    dom.highLowVal = document.getElementById("highLowVal");
    dom.windVal = document.getElementById("windVal");
    dom.humidityVal = document.getElementById("humidityVal");
    dom.forecastUpdatedTag = document.getElementById("forecastUpdatedTag");

    dom.hourlyStrip = document.getElementById("hourlyStrip");
    dom.hourlyPrevBtn = document.getElementById("hourlyPrevBtn");
    dom.hourlyNextBtn = document.getElementById("hourlyNextBtn");
    dom.dailyForecastList = document.getElementById("dailyForecastList");

    dom.rainAlertPill = document.getElementById("rainAlertPill");
    dom.rainAlertBadgeText = document.getElementById("rainAlertBadgeText");
    dom.rainAlertSubtext = document.getElementById("rainAlertSubtext");
    dom.expectedRainfallVal = document.getElementById("expectedRainfallVal");
    dom.peakRainWindowVal = document.getElementById("peakRainWindowVal");

    dom.range12Btn = document.getElementById("range12Btn");
    dom.range24Btn = document.getElementById("range24Btn");
    dom.rainChartCanvas = document.getElementById("rainChartCanvas");
    dom.chartTooltip = document.getElementById("chartTooltip");

    dom.weeklyRainBadge = document.getElementById("weeklyRainBadge");
    dom.weeklyRainGrid = document.getElementById("weeklyRainGrid");

    dom.radarMap = document.getElementById("radarMap");
    dom.radarEmptyOverlay = document.getElementById("radarEmptyOverlay");
    dom.radarPlayBtn = document.getElementById("radarPlayBtn");
    dom.radarPlayIcon = document.getElementById("radarPlayIcon");
    dom.radarPauseIcon = document.getElementById("radarPauseIcon");
    dom.radarFrameTime = document.getElementById("radarFrameTime");
    dom.radarOffsetLabel = document.getElementById("radarOffsetLabel");
    dom.radarScrubber = document.getElementById("radarScrubber");
    dom.radarStatusBadge = document.getElementById("radarStatusBadge");

    // Past 30-Day Analysis
    dom.pastMonthLocationTag = document.getElementById("pastMonthLocationTag");
    dom.pastMonthRangeSub = document.getElementById("pastMonthRangeSub");
    dom.pastMonthTrendBadge = document.getElementById("pastMonthTrendBadge");
    dom.past30TotalVal = document.getElementById("past30TotalVal");
    dom.past30DailyAvgVal = document.getElementById("past30DailyAvgVal");
    dom.past30RainyDaysVal = document.getElementById("past30RainyDaysVal");
    dom.past30SeveritySub = document.getElementById("past30SeveritySub");
    dom.past30PeakDayVal = document.getElementById("past30PeakDayVal");
    dom.past30PeakDateVal = document.getElementById("past30PeakDateVal");
    dom.past30DryStreakVal = document.getElementById("past30DryStreakVal");
    dom.past30CompareSub = document.getElementById("past30CompareSub");
    dom.pastMonthChartCanvas = document.getElementById("pastMonthChartCanvas");
    dom.pastChartTooltip = document.getElementById("pastChartTooltip");

    // Chhattisgarh Recognition & Detailed Analysis
    dom.focusCgRadarBtn = document.getElementById("focusCgRadarBtn");
    dom.cgStateAvg30Val = document.getElementById("cgStateAvg30Val");
    dom.cgWettestDistrictVal = document.getElementById("cgWettestDistrictVal");
    dom.cgDriestDistrictVal = document.getElementById("cgDriestDistrictVal");
    dom.cgRainLeaderVal = document.getElementById("cgRainLeaderVal");
    dom.cgPatternSummary = document.getElementById("cgPatternSummary");
    dom.cgZonesGrid = document.getElementById("cgZonesGrid");
    dom.cgDistrictsGrid = document.getElementById("cgDistrictsGrid");
  }

  function applyTheme(theme) {
    state.theme = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    dom.themeToggleLabel.textContent = state.theme === "light" ? "Light" : "Dark";
    savePref(STORAGE_KEYS.theme, state.theme);

    if (radarMap) radarMap.setTheme(state.theme);
    if (rainChart && state.weatherData) renderRainChart();
    if (pastMonthChart && state.past30Data) renderPastMonthAnalysis();
  }

  function syncUnitButtons() {
    dom.unitCBtn.classList.toggle("active", state.tempUnit === "C");
    dom.unitFBtn.classList.toggle("active", state.tempUnit === "F");
    dom.unitMmBtn.classList.toggle("active", state.rainUnit === "mm");
    dom.unitInBtn.classList.toggle("active", state.rainUnit === "in");
  }

  function formatTemp(celsius, includeUnit = false) {
    const val = state.tempUnit === "F" ? (celsius * 9) / 5 + 32 : celsius;
    const rounded = Math.round(val);
    return includeUnit ? `${rounded}°${state.tempUnit}` : `${rounded}°`;
  }

  function formatWind(kmh) {
    if (state.tempUnit === "F") {
      return `${Math.round(kmh * 0.621371)} mph`;
    }
    return `${Math.round(kmh)} km/h`;
  }

  function formatRainAmount(mm, highPrecision = false) {
    if (state.rainUnit === "in") {
      const inches = mm / 25.4;
      const decimals = highPrecision ? 2 : inches >= 1 ? 1 : 2;
      return `${inches.toFixed(decimals)} in`;
    }
    return `${mm.toFixed(1)} mm`;
  }

  function formatCityTitle(city) {
    if (!city.countryCode) return city.name;
    return `${city.name}, ${city.countryCode}`;
  }

  function showStatus(msg, isError = false) {
    dom.statusBanner.textContent = msg;
    dom.statusBanner.classList.toggle("error", isError);
    dom.statusBanner.classList.remove("hidden");
  }

  function hideStatus() {
    dom.statusBanner.classList.add("hidden");
  }

  function parseIsoDateLocal(isoDateStr) {
    const [y, m, d] = isoDateStr.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  }

  function formatHourLabel(isoHourStr, isFirst) {
    if (isFirst) return { full: "Now", short: "Now" };
    const hourNum = Number(isoHourStr.slice(11, 13));
    const suffix = hourNum >= 12 ? "PM" : "AM";
    const h12 = hourNum % 12 || 12;
    return { full: `${h12} ${suffix}`, short: `${h12}${suffix[0]}` };
  }

  function formatMinuteTime(isoStr) {
    const [h, m] = isoStr.slice(11, 16).split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
  }

  function getCityLocalTimeDisplay(timezone) {
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        weekday: "long",
        hour: "numeric",
        minute: "2-digit"
      }).format(new Date());
    } catch {
      return new Date().toLocaleString([], { weekday: "long", hour: "numeric", minute: "2-digit" });
    }
  }

  function updateCityRecognitionBadge() {
    const inCg = global.ChhattisgarhData.isCityInChhattisgarh(state.city);
    if (inCg) {
      const zone = global.ChhattisgarhData.getZoneForCity(state.city);
      dom.cgRegionBadge.textContent = `Chhattisgarh • ${zone}`;
      dom.cgRegionBadge.classList.remove("hidden");
    } else {
      dom.cgRegionBadge.classList.add("hidden");
    }
  }

  async function loadCityWeather(city) {
    state.city = city;
    savePref(STORAGE_KEYS.city, city);
    dom.locationTitle.textContent = formatCityTitle(city);
    dom.citySearchInput.value = formatCityTitle(city);
    dom.forecastUpdatedTag.textContent = "Updating...";
    updateCityRecognitionBadge();
    hideStatus();

    const zoomLevel = global.ChhattisgarhData.isCityInChhattisgarh(city) ? 7 : 7;
    radarMap.initMap(city.latitude, city.longitude, state.theme, zoomLevel);
    radarMap.loadRadarFrames();

    const forecastParams = new URLSearchParams({
      latitude: city.latitude.toFixed(4),
      longitude: city.longitude.toFixed(4),
      current:
        "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,precipitation,rain,is_day",
      minutely_15: "precipitation,rain",
      forecast_minutely_15: "24",
      hourly: "temperature_2m,weather_code,precipitation_probability,precipitation,rain",
      forecast_hours: "36",
      daily:
        "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,precipitation_hours",
      forecast_days: "7",
      timezone: "auto"
    });

    const pastParams = new URLSearchParams({
      latitude: city.latitude.toFixed(4),
      longitude: city.longitude.toFixed(4),
      daily: "precipitation_sum,precipitation_hours,precipitation_probability_max",
      past_days: "30",
      forecast_days: "7",
      timezone: "auto"
    });

    try {
      const [forecastRes, pastRes] = await Promise.all([
        fetch(`https://api.open-meteo.com/v1/forecast?${forecastParams.toString()}`),
        fetch(`https://api.open-meteo.com/v1/forecast?${pastParams.toString()}`)
      ]);
      if (!forecastRes.ok) throw new Error(`Weather API responded ${forecastRes.status}`);
      if (!pastRes.ok) throw new Error(`Past 30-day API responded ${pastRes.status}`);

      const [forecastData, pastData] = await Promise.all([forecastRes.json(), pastRes.json()]);
      state.weatherData = forecastData;
      state.past30Data = pastData;

      radarMap.setTimezone(forecastData.timezone);
      renderAll();
      dom.forecastUpdatedTag.textContent = "Live";
    } catch (err) {
      dom.forecastUpdatedTag.textContent = "Error";
      showStatus(
        `Unable to fetch live weather for ${city.name}. Please check connection and try again.`,
        true
      );
    }
  }

  function renderAll() {
    if (state.weatherData) {
      renderHero();
      renderHourly();
      renderDailyForecast();
      renderRainAlert();
      renderRainChart();
      renderWeeklyEarlyRain();
    }
    if (state.past30Data) {
      renderPastMonthAnalysis();
    }
    if (state.cgDistrictStats.length) {
      renderChhattisgarhSection();
      syncRadarDistrictMarkers();
    }
  }

  function renderHero() {
    const { current, daily, timezone } = state.weatherData;
    dom.locationTitle.textContent = formatCityTitle(state.city);
    updateCityRecognitionBadge();
    dom.localDateTime.textContent = getCityLocalTimeDisplay(timezone);
    dom.currentTemp.textContent = formatTemp(current.temperature_2m, true);
    dom.conditionText.textContent = global.WeatherIcons.getWeatherDescription(current.weather_code);
    dom.feelsLikeTemp.textContent = `Feels like ${formatTemp(current.apparent_temperature)}`;
    dom.currentWeatherIcon.innerHTML = global.WeatherIcons.getWeatherIconSVG(
      current.weather_code,
      current.is_day
    );
    dom.highLowVal.textContent = `${formatTemp(daily.temperature_2m_max[0])} / ${formatTemp(
      daily.temperature_2m_min[0]
    )}`;
    dom.windVal.textContent = formatWind(current.wind_speed_10m);
    dom.humidityVal.textContent = `${Math.round(current.relative_humidity_2m)}%`;
  }

  function getCurrentHourStartIndex(hourlyTimes, currentTimeIso) {
    const targetPrefix = currentTimeIso.slice(0, 13);
    const exactIdx = hourlyTimes.findIndex((t) => t.startsWith(targetPrefix));
    return exactIdx >= 0 ? exactIdx : 0;
  }

  function renderHourly() {
    const { hourly, current } = state.weatherData;
    const startIdx = getCurrentHourStartIndex(hourly.time, current.time);
    const endIdx = Math.min(startIdx + 24, hourly.time.length);

    const fragment = document.createDocumentFragment();
    for (let i = startIdx; i < endIdx; i += 1) {
      const isNow = i === startIdx;
      const label = formatHourLabel(hourly.time[i], isNow);
      const hourNum = Number(hourly.time[i].slice(11, 13));
      const isDayHour = hourNum >= 6 && hourNum < 19 ? 1 : 0;
      const prob = hourly.precipitation_probability[i] || 0;

      const card = document.createElement("div");
      card.className = `hourly-item${isNow ? " is-now" : ""}`;
      card.innerHTML = `
        <span class="hourly-time">${label.full}</span>
        <div class="hourly-icon">${global.WeatherIcons.getWeatherIconSVG(
          hourly.weather_code[i],
          isDayHour
        )}</div>
        <span class="hourly-temp">${formatTemp(hourly.temperature_2m[i])}</span>
        <span class="hourly-rain-chip">${prob >= 10 ? `${prob}%` : ""}</span>
      `;
      fragment.appendChild(card);
    }

    dom.hourlyStrip.innerHTML = "";
    dom.hourlyStrip.appendChild(fragment);
  }

  function renderDailyForecast() {
    const { daily } = state.weatherData;
    const weekMin = Math.min(...daily.temperature_2m_min);
    const weekMax = Math.max(...daily.temperature_2m_max);
    const span = Math.max(weekMax - weekMin, 1);

    const fragment = document.createDocumentFragment();
    daily.time.forEach((dateStr, idx) => {
      const d = parseIsoDateLocal(dateStr);
      const dayName =
        idx === 0
          ? "Today"
          : new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(d);

      const minT = daily.temperature_2m_min[idx];
      const maxT = daily.temperature_2m_max[idx];
      const leftPct = ((minT - weekMin) / span) * 100;
      const widthPct = Math.max(8, ((maxT - minT) / span) * 100);
      const prob = daily.precipitation_probability_max[idx] || 0;

      const row = document.createElement("div");
      row.className = "daily-row";
      row.innerHTML = `
        <span class="daily-day">${dayName}</span>
        <div class="daily-icon">${global.WeatherIcons.getWeatherIconSVG(daily.weather_code[idx], 1)}</div>
        <span class="daily-cond">${global.WeatherIcons.getWeatherDescription(daily.weather_code[idx])}</span>
        <span class="daily-min">${formatTemp(minT)}</span>
        <div class="temp-bar-track" aria-hidden="true">
          <div class="temp-bar-fill" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%"></div>
        </div>
        <span class="daily-max">${formatTemp(maxT)}</span>
        <span class="daily-rain-pill${prob < 15 ? " is-dry" : ""}" title="Early rain probability">${prob}%</span>
      `;
      fragment.appendChild(row);
    });

    dom.dailyForecastList.innerHTML = "";
    dom.dailyForecastList.appendChild(fragment);
  }

  function renderRainAlert() {
    const { current, minutely_15: minutely, hourly, daily } = state.weatherData;
    const startIdx = getCurrentHourStartIndex(hourly.time, current.time);
    const sliceEnd = Math.min(startIdx + 24, hourly.time.length);

    let totalRain24h = 0;
    let maxProb24h = 0;
    let peakIdx = -1;
    let maxIntensity = 0;

    for (let i = startIdx; i < sliceEnd; i += 1) {
      const precip = hourly.precipitation[i] || 0;
      const prob = hourly.precipitation_probability[i] || 0;
      totalRain24h += precip;
      if (prob > maxProb24h) maxProb24h = prob;
      if (
        precip > maxIntensity ||
        (precip === maxIntensity && prob > (hourly.precipitation_probability[peakIdx] || 0))
      ) {
        maxIntensity = precip;
        peakIdx = i;
      }
    }

    let rainNow = (current.rain || 0) > 0.05 || (current.precipitation || 0) > 0.05;
    let minsUntilRain = null;
    if (minutely && Array.isArray(minutely.precipitation)) {
      if (minutely.precipitation[0] > 0.05) {
        rainNow = true;
      } else {
        const nextWetIdx = minutely.precipitation.findIndex((v, i) => i > 0 && v > 0.05);
        if (nextWetIdx > 0) {
          minsUntilRain = nextWetIdx * 15;
        }
      }
    }

    dom.rainAlertPill.className = "rain-status-pill";
    if (rainNow) {
      dom.rainAlertPill.classList.add("state-rain");
      dom.rainAlertBadgeText.textContent = `RAINING NOW • ${Math.max(maxProb24h, 80)}% CHANCE`;
      dom.rainAlertSubtext.textContent = `Active precipitation detected (${formatRainAmount(
        current.precipitation || 0.1
      )}/hr).`;
    } else if (minsUntilRain !== null && minsUntilRain <= 120) {
      dom.rainAlertPill.classList.add("state-rain");
      dom.rainAlertBadgeText.textContent = `RAIN STARTING IN ~${minsUntilRain} MIN • ${maxProb24h}% CHANCE`;
      dom.rainAlertSubtext.textContent = "Short-range nowcast detects incoming rainfall shortly.";
    } else if (maxProb24h >= 35 || totalRain24h >= 0.4) {
      dom.rainAlertPill.classList.add("state-warn");
      dom.rainAlertBadgeText.textContent = `RAIN EXPECTED IN 24H • ${maxProb24h}% CHANCE`;
      dom.rainAlertSubtext.textContent = "Keep an umbrella ready during the peak rain window.";
    } else {
      dom.rainAlertPill.classList.add("state-dry");
      dom.rainAlertBadgeText.textContent = `DRY CONDITIONS • ${maxProb24h}% MAX CHANCE`;
      dom.rainAlertSubtext.textContent = "No significant rainfall expected over the next 24 hours.";
    }

    dom.expectedRainfallVal.textContent = formatRainAmount(totalRain24h);

    if (peakIdx !== -1 && (maxIntensity > 0.05 || maxProb24h >= 35)) {
      let winStart = peakIdx;
      let winEnd = peakIdx;
      while (
        winStart > startIdx &&
        ((hourly.precipitation[winStart - 1] || 0) > 0.1 ||
          (hourly.precipitation_probability[winStart - 1] || 0) >= 45)
      ) {
        winStart -= 1;
      }
      while (
        winEnd < sliceEnd - 1 &&
        ((hourly.precipitation[winEnd + 1] || 0) > 0.1 ||
          (hourly.precipitation_probability[winEnd + 1] || 0) >= 45)
      ) {
        winEnd += 1;
      }
      const startLabel = formatMinuteTime(hourly.time[winStart]);
      const endLabel = formatHourLabel(
        hourly.time[Math.min(winEnd + 1, hourly.time.length - 1)],
        false
      ).full;
      dom.peakRainWindowVal.textContent = `${startLabel} – ${endLabel}`;
    } else {
      const nextRainDayIdx = daily.precipitation_probability_max.findIndex((p, idx) => idx > 0 && p >= 35);
      if (nextRainDayIdx > 0) {
        const d = parseIsoDateLocal(daily.time[nextRainDayIdx]);
        const dayStr = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(d);
        dom.peakRainWindowVal.textContent = `Dry 24h • Next: ${dayStr}`;
      } else {
        dom.peakRainWindowVal.textContent = "Clear Next 7 Days";
      }
    }
  }

  function renderRainChart() {
    if (!state.weatherData || !rainChart) return;
    const { hourly, current } = state.weatherData;
    const startIdx = getCurrentHourStartIndex(hourly.time, current.time);
    const count = Math.min(state.chartHours, hourly.time.length - startIdx);

    const points = [];
    for (let i = 0; i < count; i += 1) {
      const idx = startIdx + i;
      const lbl = formatHourLabel(hourly.time[idx], i === 0);
      points.push({
        label: lbl.full,
        shortLabel: lbl.short,
        prob: hourly.precipitation_probability[idx] || 0,
        intensityMm: hourly.precipitation[idx] || 0
      });
    }

    rainChart.setData(points, state.rainUnit);
  }

  function getEarlyRainRisk(prob, sumMm) {
    if (prob >= 65 || sumMm >= 10) return { key: "high", label: "High" };
    if (prob >= 35 || sumMm >= 2) return { key: "moderate", label: "Watch" };
    if (prob >= 15 || sumMm > 0) return { key: "low", label: "Low" };
    return { key: "dry", label: "Dry" };
  }

  function renderWeeklyEarlyRain() {
    const { daily } = state.weatherData;
    const fragment = document.createDocumentFragment();
    const alertDays = [];

    daily.time.forEach((dateStr, idx) => {
      const d = parseIsoDateLocal(dateStr);
      const dayName =
        idx === 0
          ? "Today"
          : new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(d);
      const dateLabel = new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC"
      }).format(d);

      const prob = daily.precipitation_probability_max[idx] || 0;
      const sumMm = daily.precipitation_sum[idx] || 0;
      const rainHours = Math.round(daily.precipitation_hours[idx] || 0);
      const risk = getEarlyRainRisk(prob, sumMm);

      if (prob >= 35 || sumMm >= 2) {
        alertDays.push(`${dayName} (${prob}%)`);
      }

      const tile = document.createElement("div");
      tile.className = `weekly-rain-day${risk.key === "high" ? " high-rain" : prob >= 20 ? " has-rain" : ""}`;
      tile.title = `${dayName} (${dateLabel}): ${prob}% chance, ${formatRainAmount(sumMm)}, ~${rainHours}h rain`;
      tile.innerHTML = `
        <span class="w-day-name">${dayName}</span>
        <span class="w-day-date">${dateLabel}</span>
        <div class="w-bar-shell" aria-hidden="true">
          <div class="w-bar-fill" style="height:${Math.max(8, prob)}%"></div>
        </div>
        <span class="w-prob">${prob}%</span>
        <span class="w-vol">${formatRainAmount(sumMm)}</span>
        <span class="w-risk ${risk.key}">${risk.label}</span>
      `;
      fragment.appendChild(tile);
    });

    dom.weeklyRainGrid.innerHTML = "";
    dom.weeklyRainGrid.appendChild(fragment);

    if (alertDays.length) {
      dom.weeklyRainBadge.textContent = `Rain Watch: ${alertDays.slice(0, 2).join(", ")}${
        alertDays.length > 2 ? ` +${alertDays.length - 2}` : ""
      }`;
    } else {
      dom.weeklyRainBadge.textContent = "Mostly Dry Next 7 Days";
    }
  }

  function extractPast30Window(daily, todayIsoPrefix) {
    const times = daily.time || [];
    const todayIdx = todayIsoPrefix ? times.indexOf(todayIsoPrefix) : -1;
    const endIdx = todayIdx > 0 ? todayIdx : Math.min(30, times.length);
    const startIdx = Math.max(0, endIdx - 30);

    const days = [];
    for (let i = startIdx; i < endIdx; i += 1) {
      const dateStr = times[i];
      const dt = parseIsoDateLocal(dateStr);
      days.push({
        dateStr,
        shortDate: new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "UTC"
        }).format(dt),
        fullDate: new Intl.DateTimeFormat("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          timeZone: "UTC"
        }).format(dt),
        mm: daily.precipitation_sum[i] || 0,
        hours: Math.round(daily.precipitation_hours[i] || 0)
      });
    }

    const futureStart = todayIdx >= 0 ? todayIdx : endIdx;
    const futureSum = (daily.precipitation_sum || [])
      .slice(futureStart, futureStart + 7)
      .reduce((acc, v) => acc + (v || 0), 0);

    return { days, future7SumMm: futureSum };
  }

  function renderPastMonthAnalysis() {
    if (!state.past30Data || !state.past30Data.daily) return;
    const todayStr = state.weatherData && state.weatherData.current ? state.weatherData.current.time.slice(0, 10) : "";
    const { days, future7SumMm } = extractPast30Window(state.past30Data.daily, todayStr);
    if (!days.length) return;

    const totalMm = days.reduce((acc, d) => acc + d.mm, 0);
    const avgPerDay = totalMm / days.length;
    const rainyDays = days.filter((d) => d.mm >= 0.2).length;
    const lightDays = days.filter((d) => d.mm >= 0.2 && d.mm < 5).length;
    const modDays = days.filter((d) => d.mm >= 5 && d.mm < 20).length;
    const heavyDays = days.filter((d) => d.mm >= 20).length;

    let peakDay = days[0];
    let maxDryStreak = 0;
    let currentDry = 0;

    days.forEach((d) => {
      if (d.mm > peakDay.mm) peakDay = d;
      if (d.mm < 0.2) {
        currentDry += 1;
        if (currentDry > maxDryStreak) maxDryStreak = currentDry;
      } else {
        currentDry = 0;
      }
    });

    const futureDailyAvg = future7SumMm / 7;
    let trendText = "Steady Dry Pattern";
    if (futureDailyAvg > avgPerDay + 0.35) {
      trendText = "Wetter Shift Next 7d";
    } else if (avgPerDay > futureDailyAvg + 0.35) {
      trendText = "Drier Shift vs Past 30d";
    } else if (totalMm >= 10) {
      trendText = `${rainyDays} Active Rain Days`;
    }

    dom.pastMonthLocationTag.textContent = `${formatCityTitle(state.city)} • Historical 30d`;
    dom.pastMonthRangeSub.textContent = `${days[0].shortDate} – ${days[days.length - 1].shortDate} (${days.length} observed days)`;
    dom.pastMonthTrendBadge.textContent = trendText;

    dom.past30TotalVal.textContent = formatRainAmount(totalMm);
    dom.past30DailyAvgVal.textContent = `Avg ${formatRainAmount(avgPerDay, true)}/day`;
    dom.past30RainyDaysVal.textContent = `${rainyDays} / ${days.length} days`;
    dom.past30SeveritySub.textContent = `${lightDays} Light • ${modDays} Mod • ${heavyDays} Heavy`;
    dom.past30PeakDayVal.textContent = formatRainAmount(peakDay.mm);
    dom.past30PeakDateVal.textContent = peakDay.mm >= 0.2 ? peakDay.fullDate : "No measurable rain";
    dom.past30DryStreakVal.textContent = `${maxDryStreak} days`;
    dom.past30CompareSub.textContent = `Next 7d forecast: ${formatRainAmount(future7SumMm)}`;

    pastMonthChart.setData(days, state.rainUnit);
  }

  async function loadChhattisgarhAnalysis() {
    const districts = global.ChhattisgarhData.CG_DISTRICTS;
    const lats = districts.map((d) => d.latitude.toFixed(4)).join(",");
    const lons = districts.map((d) => d.longitude.toFixed(4)).join(",");

    const params = new URLSearchParams({
      latitude: lats,
      longitude: lons,
      current: "temperature_2m,weather_code,precipitation",
      daily: "precipitation_sum,precipitation_hours,precipitation_probability_max",
      past_days: "30",
      forecast_days: "7",
      timezone: "Asia/Kolkata"
    });

    try {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
      if (!res.ok) throw new Error(`CG batch API ${res.status}`);
      const payload = await res.json();
      const items = Array.isArray(payload) ? payload : [payload];

      state.cgDistrictStats = districts.map((meta, idx) => {
        const entry = items[idx];
        const todayStr = entry.current && entry.current.time ? entry.current.time.slice(0, 10) : "";
        const times = (entry.daily && entry.daily.time) || [];
        const todayIdx = todayStr ? times.indexOf(todayStr) : -1;
        const splitIdx = todayIdx > 0 ? todayIdx : Math.min(30, times.length);
        const pastStart = Math.max(0, splitIdx - 30);

        const pastSums = (entry.daily.precipitation_sum || []).slice(pastStart, splitIdx);
        const past30TotalMm = pastSums.reduce((acc, v) => acc + (v || 0), 0);
        const past30RainyDays = pastSums.filter((v) => (v || 0) >= 0.2).length;

        const next7Sums = (entry.daily.precipitation_sum || []).slice(splitIdx, splitIdx + 7);
        const next7Probs = (entry.daily.precipitation_probability_max || []).slice(splitIdx, splitIdx + 7);
        const next7SumMm = next7Sums.reduce((acc, v) => acc + (v || 0), 0);
        const next7MaxProb = next7Probs.length ? Math.max(...next7Probs) : 0;
        const todayRainProb = next7Probs[0] || 0;

        return {
          ...meta,
          currentTemp: entry.current ? entry.current.temperature_2m : 0,
          weatherCode: entry.current ? entry.current.weather_code : 0,
          past30TotalMm,
          past30RainyDays,
          todayRainProb,
          next7MaxProb,
          next7SumMm,
          risk: getEarlyRainRisk(next7MaxProb, next7SumMm)
        };
      });

      renderChhattisgarhSection();
      syncRadarDistrictMarkers();
    } catch (err) {
      dom.cgPatternSummary.textContent =
        "Unable to load statewide Chhattisgarh batch data right now. Individual district search remains active above.";
    }
  }

  function renderChhattisgarhSection() {
    const stats = state.cgDistrictStats;
    if (!stats.length) return;

    const avg30 = stats.reduce((acc, d) => acc + d.past30TotalMm, 0) / stats.length;
    const sortedBy30 = [...stats].sort((a, b) => b.past30TotalMm - a.past30TotalMm);
    const wettest = sortedBy30[0];
    const driest = sortedBy30[sortedBy30.length - 1];
    const sortedBy7d = [...stats].sort((a, b) => b.next7MaxProb - a.next7MaxProb || b.next7SumMm - a.next7SumMm);
    const leader7d = sortedBy7d[0];

    dom.cgStateAvg30Val.textContent = formatRainAmount(avg30);
    dom.cgWettestDistrictVal.textContent = `${wettest.name} (${formatRainAmount(wettest.past30TotalMm)})`;
    dom.cgDriestDistrictVal.textContent = `${driest.name} (${formatRainAmount(driest.past30TotalMm)})`;
    dom.cgRainLeaderVal.textContent =
      leader7d.next7MaxProb >= 15
        ? `${leader7d.name} (${leader7d.next7MaxProb}% / ${formatRainAmount(leader7d.next7SumMm)})`
        : `All Dry (<15% / ${formatRainAmount(leader7d.next7SumMm)})`;

    // Zone summaries
    const zoneHtml = global.ChhattisgarhData.CG_ZONES.map((zone) => {
      const members = stats.filter((d) => d.zoneId === zone.id);
      const zAvg30 = members.reduce((a, m) => a + m.past30TotalMm, 0) / Math.max(members.length, 1);
      const zMaxProb = Math.max(...members.map((m) => m.next7MaxProb), 0);
      const zWettest = [...members].sort((a, b) => b.past30TotalMm - a.past30TotalMm)[0];
      let zTag = "Dry Belt";
      if (zMaxProb >= 35) zTag = "7d Rain Watch";
      else if (zAvg30 >= 25) zTag = "High Past-30d Moisture";
      else if (zAvg30 >= 10) zTag = "Light Past-30d Rain";

      return `
        <div class="cg-zone-card">
          <div class="cg-zone-top">
            <div>
              <h3 class="cg-zone-name">${zone.name}</h3>
              <p class="cg-zone-desc">${zone.description}</p>
            </div>
            <span class="cg-zone-tag">${zTag}</span>
          </div>
          <div class="cg-zone-metrics">
            <div class="cg-zone-metric">
              <span class="stat-label">30d Zone Avg</span>
              <strong>${formatRainAmount(zAvg30)}</strong>
            </div>
            <div class="cg-zone-metric">
              <span class="stat-label">Peak District</span>
              <strong>${zWettest ? zWettest.name : "--"}</strong>
            </div>
            <div class="cg-zone-metric">
              <span class="stat-label">7d Max Chance</span>
              <strong>${zMaxProb}%</strong>
            </div>
          </div>
        </div>
      `;
    }).join("");
    dom.cgZonesGrid.innerHTML = zoneHtml;

    // Intelligent statewide recognition pattern summary
    const ratio = driest.past30TotalMm > 0.2 ? (wettest.past30TotalMm / driest.past30TotalMm).toFixed(1) : null;
    const watchList = stats.filter((d) => d.next7MaxProb >= 30).map((d) => d.name);
    const watchMsg = watchList.length
      ? `Upcoming 7-day early rain watch active for ${watchList.join(", ")}.`
      : `Upcoming 7-day early outlook across Chhattisgarh remains predominantly dry (peak ${leader7d.next7MaxProb}% in ${leader7d.name}).`;
    dom.cgPatternSummary.textContent = `Chhattisgarh Recognition: Over the past 30 days, ${wettest.name} (${wettest.zoneName}) led statewide rainfall with ${formatRainAmount(
      wettest.past30TotalMm
    )}${
      ratio ? ` (~${ratio}× higher than ${driest.name} at ${formatRainAmount(driest.past30TotalMm)})` : ""
    }. ${watchMsg}`;

    // Filtered district cards
    const visibleDistricts =
      state.cgZoneFilter === "all"
        ? stats
        : stats.filter((d) => d.zoneId === state.cgZoneFilter);
    const maxPast30 = Math.max(...stats.map((d) => d.past30TotalMm), 1);

    const fragment = document.createDocumentFragment();
    visibleDistricts.forEach((d) => {
      const isSelected =
        state.city &&
        state.city.name &&
        state.city.name.toLowerCase() === d.name.toLowerCase() &&
        global.ChhattisgarhData.isCityInChhattisgarh(state.city);

      const barPct = Math.max(4, (d.past30TotalMm / maxPast30) * 100);
      const card = document.createElement("button");
      card.type = "button";
      card.className = `cg-district-card${isSelected ? " is-selected" : ""}`;
      card.innerHTML = `
        <div class="cg-d-head">
          <div>
            <div class="cg-d-name">${d.name}</div>
            <div class="cg-d-meta">${d.division} &bull; ${d.zoneName}</div>
          </div>
          <div class="cg-d-weather">
            <span class="cg-d-icon">${global.WeatherIcons.getWeatherIconSVG(d.weatherCode, 1)}</span>
            <span class="cg-d-temp">${formatTemp(d.currentTemp)}</span>
          </div>
        </div>
        <div class="cg-d-bar-row">
          <div class="cg-d-bar-label">
            <span>Past 30d Rain</span>
            <strong>${formatRainAmount(d.past30TotalMm)} (${d.past30RainyDays}d)</strong>
          </div>
          <div class="cg-d-track" aria-hidden="true">
            <div class="cg-d-fill" style="width:${barPct.toFixed(1)}%"></div>
          </div>
        </div>
        <div class="cg-d-foot">
          <span>24h: ${d.todayRainProb}%</span>
          <span>7d Early: <strong>${d.next7MaxProb}%</strong></span>
          <span class="w-risk ${d.risk.key}">${d.risk.label}</span>
        </div>
      `;

      card.addEventListener("click", () => {
        loadCityWeather({
          name: d.name,
          region: "Chhattisgarh",
          countryCode: "IN",
          country: "India",
          latitude: d.latitude,
          longitude: d.longitude,
          isChhattisgarh: true,
          cgZone: d.zoneName,
          cgDivision: d.division
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      fragment.appendChild(card);
    });

    dom.cgDistrictsGrid.innerHTML = "";
    dom.cgDistrictsGrid.appendChild(fragment);
  }

  function syncRadarDistrictMarkers() {
    if (!radarMap || !state.cgDistrictStats.length) return;
    const selectedName = global.ChhattisgarhData.isCityInChhattisgarh(state.city) ? state.city.name : "";
    radarMap.setDistrictMarkers(
      state.cgDistrictStats,
      selectedName,
      formatTemp,
      formatRainAmount,
      (d) => {
        loadCityWeather({
          name: d.name,
          region: "Chhattisgarh",
          countryCode: "IN",
          country: "India",
          latitude: d.latitude,
          longitude: d.longitude,
          isChhattisgarh: true,
          cgZone: d.zoneName,
          cgDivision: d.division
        });
      }
    );
  }

  async function searchCities(query) {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      closeSearchDropdown();
      return;
    }

    const cgMatches = global.ChhattisgarhData.matchChhattisgarhPlaces(trimmed);

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        trimmed
      )}&count=6&language=en&format=json`;
      const res = await fetch(url);
      const data = res.ok ? await res.json() : { results: [] };
      const apiMatches = (data.results || []).map((r) => ({
        name: r.name,
        region: r.admin1 || "",
        countryCode: r.country_code || "",
        country: r.country || "",
        latitude: r.latitude,
        longitude: r.longitude,
        isChhattisgarh: (r.admin1 || "").toLowerCase().includes("chhattisgarh")
      }));

      // Merge Chhattisgarh recognition results first, deduplicating close coordinates
      const merged = [...cgMatches];
      apiMatches.forEach((apiItem) => {
        const dup = merged.some(
          (m) =>
            Math.abs(m.latitude - apiItem.latitude) < 0.15 &&
            Math.abs(m.longitude - apiItem.longitude) < 0.15
        );
        if (!dup) merged.push(apiItem);
      });

      state.searchResults = merged.slice(0, 8);
      state.activeSearchIdx = -1;
      renderSearchDropdown();
    } catch {
      state.searchResults = cgMatches;
      state.activeSearchIdx = -1;
      renderSearchDropdown();
    }
  }

  function renderSearchDropdown() {
    if (!state.searchResults.length) {
      closeSearchDropdown();
      return;
    }

    dom.searchResults.innerHTML = "";
    state.searchResults.forEach((item, idx) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `search-option${idx === state.activeSearchIdx ? " active" : ""}`;
      btn.setAttribute("role", "option");
      const subParts = [item.region, item.country || item.countryCode].filter(Boolean);
      const cgTag = item.isChhattisgarh ? `<span class="search-cg-tag">CG Spotlight</span>` : "";
      btn.innerHTML = `
        <span class="search-option-main">${item.name}${cgTag}</span>
        <span class="search-option-sub">${subParts.join(", ")}</span>
      `;
      btn.addEventListener("click", () => selectSearchItem(idx));
      li.appendChild(btn);
      dom.searchResults.appendChild(li);
    });

    dom.searchResults.classList.remove("hidden");
  }

  function selectSearchItem(idx) {
    const chosen = state.searchResults[idx];
    if (!chosen) return;
    closeSearchDropdown();
    loadCityWeather(chosen);
  }

  function closeSearchDropdown() {
    state.searchResults = [];
    state.activeSearchIdx = -1;
    dom.searchResults.classList.add("hidden");
  }

  function handleGpsLocate() {
    if (!navigator.geolocation) {
      showStatus("Geolocation is not supported in this browser. Use the city search bar instead.", true);
      return;
    }

    dom.gpsLocationBtn.classList.add("loading");
    showStatus("Detecting your current location...");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        let cityObj = {
          name: "Current Location",
          region: "",
          countryCode: "",
          latitude: lat,
          longitude: lon
        };

        try {
          const revRes = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
          );
          if (revRes.ok) {
            const rev = await revRes.json();
            cityObj = {
              name: rev.city || rev.locality || "Current Location",
              region: rev.principalSubdivision || "",
              countryCode: rev.countryCode || "",
              latitude: lat,
              longitude: lon
            };
          }
        } catch {
          // Coordinate fallback already prepared
        }

        dom.gpsLocationBtn.classList.remove("loading");
        loadCityWeather(cityObj);
      },
      (err) => {
        dom.gpsLocationBtn.classList.remove("loading");
        const reason =
          err.code === 1
            ? "Location access was denied. You can search any city above."
            : "Could not determine your GPS position right now.";
        showStatus(reason, true);
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 }
    );
  }

  function bindUIEvents() {
    dom.citySearchInput.addEventListener("input", (e) => {
      clearTimeout(searchDebounceId);
      const val = e.target.value;
      searchDebounceId = setTimeout(() => searchCities(val), 240);
    });

    dom.citySearchInput.addEventListener("focus", () => {
      dom.citySearchInput.select();
    });

    dom.citySearchInput.addEventListener("keydown", (e) => {
      if (dom.searchResults.classList.contains("hidden")) {
        if (e.key === "Enter" && dom.citySearchInput.value.trim().length >= 2) {
          e.preventDefault();
          searchCities(dom.citySearchInput.value).then(() => {
            if (state.searchResults.length) selectSearchItem(0);
          });
        }
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        state.activeSearchIdx = Math.min(state.activeSearchIdx + 1, state.searchResults.length - 1);
        renderSearchDropdown();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        state.activeSearchIdx = Math.max(state.activeSearchIdx - 1, 0);
        renderSearchDropdown();
      } else if (e.key === "Enter") {
        e.preventDefault();
        selectSearchItem(state.activeSearchIdx >= 0 ? state.activeSearchIdx : 0);
      } else if (e.key === "Escape") {
        closeSearchDropdown();
      }
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-wrap")) {
        closeSearchDropdown();
      }
    });

    dom.cgQuickBtn.addEventListener("click", () => {
      loadCityWeather(global.ChhattisgarhData.DEFAULT_CG_CITY);
    });

    dom.gpsLocationBtn.addEventListener("click", handleGpsLocate);

    dom.unitCBtn.addEventListener("click", () => {
      state.tempUnit = "C";
      savePref(STORAGE_KEYS.tempUnit, "C");
      syncUnitButtons();
      renderAll();
    });

    dom.unitFBtn.addEventListener("click", () => {
      state.tempUnit = "F";
      savePref(STORAGE_KEYS.tempUnit, "F");
      syncUnitButtons();
      renderAll();
    });

    dom.unitMmBtn.addEventListener("click", () => {
      state.rainUnit = "mm";
      savePref(STORAGE_KEYS.rainUnit, "mm");
      syncUnitButtons();
      renderAll();
    });

    dom.unitInBtn.addEventListener("click", () => {
      state.rainUnit = "in";
      savePref(STORAGE_KEYS.rainUnit, "in");
      syncUnitButtons();
      renderAll();
    });

    dom.themeToggleBtn.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    dom.hourlyPrevBtn.addEventListener("click", () => {
      dom.hourlyStrip.scrollBy({ left: -240, behavior: "smooth" });
    });

    dom.hourlyNextBtn.addEventListener("click", () => {
      dom.hourlyStrip.scrollBy({ left: 240, behavior: "smooth" });
    });

    dom.range12Btn.addEventListener("click", () => {
      state.chartHours = 12;
      dom.range12Btn.classList.add("active");
      dom.range24Btn.classList.remove("active");
      renderRainChart();
    });

    dom.range24Btn.addEventListener("click", () => {
      state.chartHours = 24;
      dom.range24Btn.classList.add("active");
      dom.range12Btn.classList.remove("active");
      renderRainChart();
    });

    document.querySelectorAll(".zone-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".zone-filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.cgZoneFilter = btn.dataset.zone || "all";
        renderChhattisgarhSection();
      });
    });

    dom.focusCgRadarBtn.addEventListener("click", () => {
      const { latitude, longitude, zoom } = global.ChhattisgarhData.CG_CENTER;
      radarMap.focusRegion(latitude, longitude, zoom);
      document.getElementById("radarMapCard").scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  function init() {
    cacheDom();
    rainChart = new global.RainChart(dom.rainChartCanvas, dom.chartTooltip);
    pastMonthChart = new global.PastMonthChart(dom.pastMonthChartCanvas, dom.pastChartTooltip);
    radarMap = new global.RadarMapController({
      mapEl: dom.radarMap,
      overlayEl: dom.radarEmptyOverlay,
      playBtn: dom.radarPlayBtn,
      playIcon: dom.radarPlayIcon,
      pauseIcon: dom.radarPauseIcon,
      timeLabel: dom.radarFrameTime,
      offsetLabel: dom.radarOffsetLabel,
      scrubber: dom.radarScrubber,
      statusBadge: dom.radarStatusBadge
    });

    syncUnitButtons();
    applyTheme(state.theme);
    bindUIEvents();
    loadCityWeather(state.city);
    loadChhattisgarhAnalysis();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
