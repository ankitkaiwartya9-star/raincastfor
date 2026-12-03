/**
 * Interactive Leaflet + RainViewer live precipitation radar controller
 * with Chhattisgarh district overlay markers.
 */
(function (global) {
  "use strict";

  class RadarMapController {
    constructor(options) {
      this.mapEl = options.mapEl;
      this.overlayEl = options.overlayEl;
      this.playBtn = options.playBtn;
      this.playIcon = options.playIcon;
      this.pauseIcon = options.pauseIcon;
      this.timeLabel = options.timeLabel;
      this.offsetLabel = options.offsetLabel;
      this.scrubber = options.scrubber;
      this.statusBadge = options.statusBadge;

      this.map = null;
      this.baseLayer = null;
      this.labelLayer = null;
      this.cityMarker = null;
      this.districtGroup = null;
      this.frames = [];
      this.radarLayers = [];
      this.currentIdx = 0;
      this.isPlaying = false;
      this.timerId = null;
      this.theme = "dark";
      this.timezone = "UTC";

      this.bindControls();
    }

    bindControls() {
      this.playBtn.addEventListener("click", () => {
        if (!this.frames.length) return;
        if (this.isPlaying) {
          this.stop();
        } else {
          this.play();
        }
      });

      this.scrubber.addEventListener("input", () => {
        this.stop();
        this.showFrame(Number(this.scrubber.value));
      });
    }

    initMap(lat, lon, theme, zoom = 7) {
      this.theme = theme || "dark";
      if (typeof global.L === "undefined") {
        this.showOverlay("Radar map library could not load. Check internet connection.");
        this.statusBadge.textContent = "Unavailable";
        return;
      }

      if (!this.map) {
        this.map = global.L.map(this.mapEl, {
          center: [lat, lon],
          zoom,
          minZoom: 3,
          maxZoom: 11,
          zoomControl: true,
          attributionControl: true
        });
        this.applyBaseLayer();
        this.districtGroup = global.L.layerGroup().addTo(this.map);
      } else {
        this.map.setView([lat, lon], zoom, { animate: true });
      }

      if (this.cityMarker) {
        this.cityMarker.setLatLng([lat, lon]);
      } else {
        this.cityMarker = global.L.circleMarker([lat, lon], {
          radius: 6.5,
          color: "#ffffff",
          weight: 2,
          fillColor: "#38BDF8",
          fillOpacity: 1
        }).addTo(this.map);
      }
      this.cityMarker.bringToFront();

      this.hideOverlay();
    }

    focusRegion(lat, lon, zoom = 7) {
      if (!this.map) return;
      this.map.setView([lat, lon], zoom, { animate: true });
    }

    setDistrictMarkers(districtItems, selectedName, formatTempFn, formatRainFn, onSelectFn) {
      if (!this.map || !this.districtGroup || typeof global.L === "undefined") return;
      this.districtGroup.clearLayers();

      districtItems.forEach((d) => {
        const isSelected = selectedName && d.name.toLowerCase() === selectedName.toLowerCase();
        const marker = global.L.circleMarker([d.latitude, d.longitude], {
          radius: isSelected ? 7 : 4.5,
          color: isSelected ? "#ffffff" : "#38BDF8",
          weight: isSelected ? 2 : 1.5,
          fillColor: d.next7MaxProb >= 35 ? "#6366F1" : "#0EA5E9",
          fillOpacity: isSelected ? 1 : 0.82
        });

        marker.bindTooltip(
          `<strong>${d.name} (CG)</strong><br/>${formatTempFn(d.currentTemp, true)} &bull; 30d: ${formatRainFn(
            d.past30TotalMm
          )} &bull; 7d: ${d.next7MaxProb}%`,
          {
            direction: "top",
            offset: [0, -6],
            className: "cg-map-tooltip"
          }
        );

        marker.on("click", () => {
          if (typeof onSelectFn === "function") onSelectFn(d);
        });

        marker.addTo(this.districtGroup);
      });

      if (this.cityMarker) {
        this.cityMarker.bringToFront();
      }
    }

    applyBaseLayer() {
      if (!this.map) return;
      if (this.baseLayer) {
        this.map.removeLayer(this.baseLayer);
      }
      if (this.labelLayer) {
        this.map.removeLayer(this.labelLayer);
      }

      const baseName = this.theme === "light" ? "World_Light_Gray_Base" : "World_Dark_Gray_Base";
      const refName =
        this.theme === "light" ? "World_Light_Gray_Reference" : "World_Dark_Gray_Reference";

      this.baseLayer = global.L.tileLayer(
        `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${baseName}/MapServer/tile/{z}/{y}/{x}`,
        {
          maxZoom: 15,
          zIndex: 100,
          attribution: "&copy; Esri, HERE, Garmin, OpenStreetMap"
        }
      ).addTo(this.map);

      this.labelLayer = global.L.tileLayer(
        `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${refName}/MapServer/tile/{z}/{y}/{x}`,
        {
          maxZoom: 15,
          zIndex: 350,
          opacity: 0.85
        }
      ).addTo(this.map);
    }

    setTheme(theme) {
      if (this.theme === theme) return;
      this.theme = theme;
      this.applyBaseLayer();
    }

    setTimezone(tz) {
      this.timezone = tz || "UTC";
      this.updateFrameLabels();
    }

    async loadRadarFrames() {
      if (!this.map) return;
      this.statusBadge.textContent = "Syncing radar...";

      try {
        const res = await fetch("https://api.rainviewer.com/public/weather-maps.json");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        const past = (data.radar && data.radar.past) || [];
        const nowcast = (data.radar && data.radar.nowcast) || [];
        const combined = [
          ...past.map((f) => ({ ...f, kind: "past" })),
          ...nowcast.map((f) => ({ ...f, kind: "forecast" }))
        ];

        if (!combined.length) {
          this.statusBadge.textContent = "No radar frames";
          this.showOverlay("No live radar frames available right now.");
          return;
        }

        this.clearRadarLayers();
        const host = data.host || "https://tilecache.rainviewer.com";
        this.frames = combined;

        this.radarLayers = this.frames.map((frame) => {
          const layer = global.L.tileLayer(
            `${host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`,
            {
              tileSize: 256,
              opacity: 0,
              zIndex: 300,
              maxNativeZoom: 7,
              maxZoom: 12,
              attribution: "&copy; RainViewer"
            }
          );
          layer.addTo(this.map);
          return layer;
        });

        this.scrubber.min = "0";
        this.scrubber.max = String(this.frames.length - 1);

        const defaultIdx = Math.max(0, past.length - 1);
        this.showFrame(defaultIdx);

        const spanNote = nowcast.length ? "Past + Forecast" : "Live Past 2h";
        this.statusBadge.textContent = spanNote;
        this.hideOverlay();
      } catch (err) {
        this.statusBadge.textContent = "Radar offline";
        this.showOverlay("Unable to reach RainViewer radar service.");
      }
    }

    clearRadarLayers() {
      this.stop();
      this.radarLayers.forEach((layer) => {
        if (this.map && this.map.hasLayer(layer)) {
          this.map.removeLayer(layer);
        }
      });
      this.radarLayers = [];
      this.frames = [];
    }

    showFrame(idx) {
      if (!this.frames.length) return;
      const safeIdx = Math.max(0, Math.min(idx, this.frames.length - 1));

      this.radarLayers.forEach((layer, i) => {
        layer.setOpacity(i === safeIdx ? 0.72 : 0);
      });

      this.currentIdx = safeIdx;
      this.scrubber.value = String(safeIdx);
      this.updateFrameLabels();
    }

    updateFrameLabels() {
      const frame = this.frames[this.currentIdx];
      if (!frame) return;

      const date = new Date(frame.time * 1000);
      try {
        this.timeLabel.textContent = new Intl.DateTimeFormat("en-US", {
          timeZone: this.timezone,
          hour: "2-digit",
          minute: "2-digit"
        }).format(date);
      } catch {
        this.timeLabel.textContent = date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit"
        });
      }

      const lastPastIdx = this.frames.reduce((acc, f, i) => (f.kind === "past" ? i : acc), 0);
      const diffMins = Math.round((frame.time - this.frames[lastPastIdx].time) / 60);

      if (diffMins === 0) {
        this.offsetLabel.textContent = "Latest";
      } else if (diffMins < 0) {
        this.offsetLabel.textContent = `${diffMins}m`;
      } else {
        this.offsetLabel.textContent = `+${diffMins}m`;
      }
    }

    play() {
      if (this.isPlaying || !this.frames.length) return;
      this.isPlaying = true;
      this.playIcon.classList.add("hidden");
      this.pauseIcon.classList.remove("hidden");

      const step = () => {
        const nextIdx = (this.currentIdx + 1) % this.frames.length;
        this.showFrame(nextIdx);
        const delay = nextIdx === this.frames.length - 1 ? 1200 : 650;
        this.timerId = setTimeout(step, delay);
      };
      this.timerId = setTimeout(step, 650);
    }

    stop() {
      this.isPlaying = false;
      if (this.timerId) {
        clearTimeout(this.timerId);
        this.timerId = null;
      }
      this.playIcon.classList.remove("hidden");
      this.pauseIcon.classList.add("hidden");
    }

    showOverlay(message) {
      this.overlayEl.textContent = message;
      this.overlayEl.classList.remove("hidden");
    }

    hideOverlay() {
      this.overlayEl.classList.add("hidden");
    }
  }

  global.RadarMapController = RadarMapController;
})(window);
