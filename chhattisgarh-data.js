/**
 * Chhattisgarh State & District Recognition Registry.
 * Covers all key districts and agro-climatic zones so searching "Chhattisgarh",
 * "CG", common spelling variants, or any district resolves accurately.
 */
(function (global) {
  "use strict";

  const CG_CENTER = {
    latitude: 21.2787,
    longitude: 81.8661,
    zoom: 7
  };

  const CG_ZONES = [
    {
      id: "central-plains",
      name: "Central Mahanadi Plains",
      shortName: "Central Plains",
      description: "Raipur, Bilaspur, Durg–Bhilai, Korba & Raigarh basin"
    },
    {
      id: "northern-hills",
      name: "Northern Hills (Surguja)",
      shortName: "Northern Hills",
      description: "Ambikapur & Jashpur plateau"
    },
    {
      id: "southern-plateau",
      name: "Southern Plateau (Bastar)",
      shortName: "Southern Plateau",
      description: "Jagdalpur, Kanker & Dantewada belt"
    }
  ];

  // Primary 12 monitored districts for batched live Chhattisgarh analysis
  const CG_DISTRICTS = [
    {
      id: "raipur",
      name: "Raipur",
      division: "Raipur Div.",
      zoneId: "central-plains",
      zoneName: "Central Plains",
      latitude: 21.2514,
      longitude: 81.6296,
      isCapital: true,
      aliases: ["raipur", "naya raipur", "atal nagar"]
    },
    {
      id: "bilaspur",
      name: "Bilaspur",
      division: "Bilaspur Div.",
      zoneId: "central-plains",
      zoneName: "Central Plains",
      latitude: 22.0797,
      longitude: 82.1409,
      aliases: ["bilaspur", "nyaydhani"]
    },
    {
      id: "durg-bhilai",
      name: "Durg–Bhilai",
      division: "Durg Div.",
      zoneId: "central-plains",
      zoneName: "Central Plains",
      latitude: 21.1904,
      longitude: 81.2849,
      aliases: ["durg", "bhilai", "durg bhilai"]
    },
    {
      id: "korba",
      name: "Korba",
      division: "Bilaspur Div.",
      zoneId: "central-plains",
      zoneName: "Central Plains",
      latitude: 22.3595,
      longitude: 82.7501,
      aliases: ["korba"]
    },
    {
      id: "raigarh",
      name: "Raigarh",
      division: "Bilaspur Div.",
      zoneId: "central-plains",
      zoneName: "Central Plains",
      latitude: 21.8974,
      longitude: 83.395,
      aliases: ["raigarh"]
    },
    {
      id: "rajnandgaon",
      name: "Rajnandgaon",
      division: "Durg Div.",
      zoneId: "central-plains",
      zoneName: "Central Plains",
      latitude: 21.097,
      longitude: 81.0309,
      aliases: ["rajnandgaon"]
    },
    {
      id: "dhamtari",
      name: "Dhamtari",
      division: "Raipur Div.",
      zoneId: "central-plains",
      zoneName: "Central Plains",
      latitude: 20.7072,
      longitude: 81.548,
      aliases: ["dhamtari"]
    },
    {
      id: "ambikapur",
      name: "Ambikapur",
      division: "Surguja Div.",
      zoneId: "northern-hills",
      zoneName: "Northern Hills",
      latitude: 23.1186,
      longitude: 83.1954,
      aliases: ["ambikapur", "surguja", "sarguja"]
    },
    {
      id: "jashpur",
      name: "Jashpur",
      division: "Surguja Div.",
      zoneId: "northern-hills",
      zoneName: "Northern Hills",
      latitude: 22.8878,
      longitude: 84.1394,
      aliases: ["jashpur", "jashpur nagar"]
    },
    {
      id: "jagdalpur",
      name: "Jagdalpur",
      division: "Bastar Div.",
      zoneId: "southern-plateau",
      zoneName: "Southern Plateau",
      latitude: 19.0748,
      longitude: 82.0086,
      aliases: ["jagdalpur", "bastar"]
    },
    {
      id: "kanker",
      name: "Kanker",
      division: "Bastar Div.",
      zoneId: "southern-plateau",
      zoneName: "Southern Plateau",
      latitude: 20.2719,
      longitude: 81.4931,
      aliases: ["kanker", "uttar bastar"]
    },
    {
      id: "dantewada",
      name: "Dantewada",
      division: "Bastar Div.",
      zoneId: "southern-plateau",
      zoneName: "Southern Plateau",
      latitude: 18.8981,
      longitude: 81.3489,
      aliases: ["dantewada", "dakshin bastar"]
    }
  ];

  // Additional Chhattisgarh districts recognized in city search
  const EXTRA_CG_PLACES = [
    { name: "Mahasamund", division: "Raipur Div.", zoneName: "Central Plains", latitude: 21.1066, longitude: 82.0992 },
    { name: "Janjgir", division: "Bilaspur Div.", zoneName: "Central Plains", latitude: 22.0099, longitude: 82.5754 },
    { name: "Champa", division: "Bilaspur Div.", zoneName: "Central Plains", latitude: 22.0355, longitude: 82.6512 },
    { name: "Kawardha", division: "Durg Div.", zoneName: "Central Plains", latitude: 22.0114, longitude: 81.2362 },
    { name: "Kabirdham", division: "Durg Div.", zoneName: "Central Plains", latitude: 22.0114, longitude: 81.2362 },
    { name: "Balod", division: "Durg Div.", zoneName: "Central Plains", latitude: 20.7306, longitude: 81.2054 },
    { name: "Bemetara", division: "Durg Div.", zoneName: "Central Plains", latitude: 21.7107, longitude: 81.5315 },
    { name: "Gariaband", division: "Raipur Div.", zoneName: "Central Plains", latitude: 20.6355, longitude: 82.0623 },
    { name: "Baloda Bazar", division: "Raipur Div.", zoneName: "Central Plains", latitude: 21.6566, longitude: 82.1605 },
    { name: "Mungeli", division: "Bilaspur Div.", zoneName: "Central Plains", latitude: 22.0692, longitude: 81.6826 },
    { name: "Surajpur", division: "Surguja Div.", zoneName: "Northern Hills", latitude: 23.2244, longitude: 82.8705 },
    { name: "Balrampur", division: "Surguja Div.", zoneName: "Northern Hills", latitude: 23.6119, longitude: 83.6063 },
    { name: "Korea (Baikunthpur)", division: "Surguja Div.", zoneName: "Northern Hills", latitude: 23.2557, longitude: 82.5594 },
    { name: "Kondagaon", division: "Bastar Div.", zoneName: "Southern Plateau", latitude: 19.5934, longitude: 81.6634 },
    { name: "Narayanpur", division: "Bastar Div.", zoneName: "Southern Plateau", latitude: 19.7136, longitude: 81.2464 },
    { name: "Bijapur (CG)", division: "Bastar Div.", zoneName: "Southern Plateau", latitude: 18.7955, longitude: 80.8185 },
    { name: "Sukma", division: "Bastar Div.", zoneName: "Southern Plateau", latitude: 18.3965, longitude: 81.6606 }
  ];

  const ALL_CG_SEARCHABLE = [
    ...CG_DISTRICTS.map((d) => ({
      name: d.name,
      region: `Chhattisgarh • ${d.zoneName}`,
      countryCode: "IN",
      country: "India",
      latitude: d.latitude,
      longitude: d.longitude,
      isChhattisgarh: true,
      cgZone: d.zoneName,
      cgDivision: d.division,
      aliases: d.aliases
    })),
    ...EXTRA_CG_PLACES.map((d) => ({
      name: d.name,
      region: `Chhattisgarh • ${d.zoneName}`,
      countryCode: "IN",
      country: "India",
      latitude: d.latitude,
      longitude: d.longitude,
      isChhattisgarh: true,
      cgZone: d.zoneName,
      cgDivision: d.division,
      aliases: [d.name.toLowerCase()]
    }))
  ];

  function isChhattisgarhStateQuery(query) {
    const q = query.trim().toLowerCase().replace(/[^a-z]/g, "");
    if (!q) return false;
    if (q === "cg") return true;
    if (q.length >= 4 && ("chhattisgarh".includes(q) || q.includes("chhat") || q.includes("chattis") || q.includes("chhatis"))) {
      return true;
    }
    return false;
  }

  function matchChhattisgarhPlaces(query) {
    const raw = query.trim().toLowerCase();
    if (!raw) return [];

    if (isChhattisgarhStateQuery(raw)) {
      return ALL_CG_SEARCHABLE.slice(0, 8);
    }

    return ALL_CG_SEARCHABLE.filter((item) => {
      if (item.name.toLowerCase().includes(raw)) return true;
      return item.aliases.some((alias) => alias.includes(raw) || raw.includes(alias));
    }).slice(0, 6);
  }

  function isCityInChhattisgarh(city) {
    if (!city) return false;
    if (city.isChhattisgarh) return true;
    const regionStr = `${city.region || ""} ${city.name || ""}`.toLowerCase();
    if (regionStr.includes("chhattisgarh") || regionStr.includes("chattisgarh")) return true;
    // Bounding check around Chhattisgarh coordinates if reverse-geocoded
    const lat = Number(city.latitude);
    const lon = Number(city.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
    return ALL_CG_SEARCHABLE.some(
      (p) => Math.abs(p.latitude - lat) < 0.25 && Math.abs(p.longitude - lon) < 0.25
    );
  }

  function getZoneForCity(city) {
    if (!city) return null;
    if (city.cgZone) return city.cgZone;
    const lat = Number(city.latitude);
    if (!Number.isFinite(lat)) return "Chhattisgarh";
    if (lat >= 22.55) return "Northern Hills";
    if (lat <= 20.5) return "Southern Plateau";
    return "Central Plains";
  }

  global.ChhattisgarhData = {
    CG_CENTER,
    CG_ZONES,
    CG_DISTRICTS,
    DEFAULT_CG_CITY: {
      name: "Raipur",
      region: "Chhattisgarh",
      countryCode: "IN",
      country: "India",
      latitude: 21.2514,
      longitude: 81.6296,
      isChhattisgarh: true,
      cgZone: "Central Plains",
      cgDivision: "Raipur Div."
    },
    matchChhattisgarhPlaces,
    isCityInChhattisgarh,
    getZoneForCity
  };
})(window);
