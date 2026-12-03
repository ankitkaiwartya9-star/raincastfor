/**
 * WMO weather code descriptions and crisp SVG weather icon factory.
 */
(function (global) {
  "use strict";

  const WMO_DESCRIPTIONS = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Rime Fog",
    51: "Light Drizzle",
    53: "Drizzle",
    55: "Dense Drizzle",
    56: "Freezing Drizzle",
    57: "Heavy Freezing Drizzle",
    61: "Light Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    66: "Freezing Rain",
    67: "Heavy Freezing Rain",
    71: "Light Snow",
    73: "Snow",
    75: "Heavy Snow",
    77: "Snow Grains",
    80: "Light Showers",
    81: "Rain Showers",
    82: "Heavy Showers",
    85: "Snow Showers",
    86: "Heavy Snow Showers",
    95: "Thunderstorm",
    96: "Storm & Hail",
    99: "Severe Hailstorm"
  };

  function getWeatherDescription(code) {
    return WMO_DESCRIPTIONS[code] || "Variable Sky";
  }

  function getWeatherCategory(code) {
    if (code === 0 || code === 1) return "clear";
    if (code === 2) return "partly-cloudy";
    if (code === 3) return "cloudy";
    if (code === 45 || code === 48) return "fog";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
      return code === 65 || code === 82 ? "heavy-rain" : "rain";
    }
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if (code >= 95) return "storm";
    return "partly-cloudy";
  }

  function getWeatherIconSVG(code, isDay = 1) {
    const kind = getWeatherCategory(code);

    const sunOrb = isDay
      ? `<circle cx="32" cy="30" r="11" fill="#FBBF24" />
         <g stroke="#FBBF24" stroke-width="2.6" stroke-linecap="round">
           <line x1="32" y1="11" x2="32" y2="15" />
           <line x1="32" y1="45" x2="32" y2="49" />
           <line x1="13" y1="30" x2="17" y2="30" />
           <line x1="47" y1="30" x2="51" y2="30" />
           <line x1="18.6" y1="16.6" x2="21.4" y2="19.4" />
           <line x1="42.6" y1="40.6" x2="45.4" y2="43.4" />
           <line x1="45.4" y1="16.6" x2="42.6" y2="19.4" />
           <line x1="21.4" y1="40.6" x2="18.6" y2="43.4" />
         </g>`
      : `<path d="M37 18a12 12 0 1 0 11 16.5A10 10 0 0 1 37 18Z" fill="#93C5FD" />`;

    const sunCorner = isDay
      ? `<circle cx="43" cy="21" r="7.5" fill="#FBBF24" />
         <g stroke="#FBBF24" stroke-width="2.1" stroke-linecap="round">
           <line x1="43" y1="9.5" x2="43" y2="12" />
           <line x1="54.5" y1="21" x2="52" y2="21" />
           <line x1="51.2" y1="12.8" x2="49.4" y2="14.6" />
           <line x1="34.8" y1="12.8" x2="36.6" y2="14.6" />
           <line x1="51.2" y1="29.2" x2="49.4" y2="27.4" />
         </g>`
      : `<path d="M46 14a7.5 7.5 0 1 0 6.8 10.5A6.5 6.5 0 0 1 46 14Z" fill="#93C5FD" />`;

    const cloudBody = `
      <path d="M21 41h24a8.5 8.5 0 0 0 1.4-16.88A12 12 0 0 0 23.2 21.6 9.5 9.5 0 0 0 21 41Z"
            fill="var(--cloud-fill, rgba(148,163,184,0.22))" stroke="var(--cloud-stroke, #CBD5E1)" stroke-width="2.2" stroke-linejoin="round" />`;

    const rainDrops = `
      <g stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round">
        <line x1="24" y1="45" x2="21.5" y2="52" />
        <line x1="33" y1="45" x2="30.5" y2="53" />
        <line x1="42" y1="45" x2="39.5" y2="52" />
      </g>`;

    const heavyDrops = `
      <g stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round">
        <line x1="22" y1="44.5" x2="19" y2="53" />
        <line x1="29" y1="45.5" x2="26" y2="54" />
        <line x1="36" y1="44.5" x2="33" y2="53" />
        <line x1="43" y1="45.5" x2="40" y2="54" />
      </g>`;

    let inner = "";
    switch (kind) {
      case "clear":
        inner = sunOrb;
        break;
      case "partly-cloudy":
        inner = `${sunCorner}${cloudBody}`;
        break;
      case "cloudy":
        inner = cloudBody;
        break;
      case "fog":
        inner = `
          ${cloudBody}
          <g stroke="#94A3B8" stroke-width="2.4" stroke-linecap="round">
            <line x1="18" y1="46" x2="46" y2="46" />
            <line x1="22" y1="51" x2="42" y2="51" />
          </g>`;
        break;
      case "rain":
        inner = `${code >= 80 ? sunCorner : ""}${cloudBody}${rainDrops}`;
        break;
      case "heavy-rain":
        inner = `${cloudBody}${heavyDrops}`;
        break;
      case "snow":
        inner = `
          ${cloudBody}
          <g fill="#E0F2FE">
            <circle cx="24" cy="48" r="2.2" />
            <circle cx="33" cy="51" r="2.2" />
            <circle cx="42" cy="48" r="2.2" />
          </g>`;
        break;
      case "storm":
        inner = `
          ${cloudBody}
          <path d="M33 42l-4.5 7h4.2L30.5 55l7.5-8.5h-4.4L36 42h-3Z" fill="#FBBF24" />
          <line x1="22" y1="45" x2="20" y2="51" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round" />
          <line x1="43" y1="45" x2="41" y2="51" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round" />`;
        break;
      default:
        inner = `${sunCorner}${cloudBody}`;
    }

    return `<svg viewBox="0 0 64 60" fill="none" aria-hidden="true">${inner}</svg>`;
  }

  global.WeatherIcons = {
    getWeatherDescription,
    getWeatherIconSVG
  };
})(window);
