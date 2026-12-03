/**
 * Responsive dual-axis Canvas chart for Rain Probability (%) and Intensity (mm/hr or in/hr).
 */
(function (global) {
  "use strict";

  class RainChart {
    constructor(canvas, tooltipEl) {
      this.canvas = canvas;
      this.tooltip = tooltipEl;
      this.points = [];
      this.rainUnit = "mm";
      this.hoverIndex = -1;
      this.barBounds = [];

      this.bindEvents();
    }

    bindEvents() {
      const handleMove = (clientX, clientY) => {
        if (!this.points.length) return;
        const rect = this.canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        let nearestIdx = -1;
        let minDist = Infinity;
        for (let i = 0; i < this.barBounds.length; i += 1) {
          const dist = Math.abs(x - this.barBounds[i].cx);
          if (dist < minDist) {
            minDist = dist;
            nearestIdx = i;
          }
        }

        if (nearestIdx !== -1 && minDist <= 34) {
          if (this.hoverIndex !== nearestIdx) {
            this.hoverIndex = nearestIdx;
            this.draw();
          }
          this.showTooltip(nearestIdx, x, y, rect.width);
        } else if (this.hoverIndex !== -1) {
          this.hoverIndex = -1;
          this.hideTooltip();
          this.draw();
        }
      };

      this.canvas.addEventListener("mousemove", (e) => handleMove(e.clientX, e.clientY));
      this.canvas.addEventListener("mouseleave", () => {
        this.hoverIndex = -1;
        this.hideTooltip();
        this.draw();
      });
      this.canvas.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
        },
        { passive: true }
      );

      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => this.draw());
        ro.observe(this.canvas.parentElement);
      } else {
        window.addEventListener("resize", () => this.draw());
      }
    }

    setData(points, rainUnit) {
      this.points = points || [];
      this.rainUnit = rainUnit || "mm";
      this.hoverIndex = -1;
      this.hideTooltip();
      this.draw();
    }

    classifyIntensity(mmPerHour) {
      if (mmPerHour <= 0.05) return "Dry";
      if (mmPerHour < 2.5) return "Light";
      if (mmPerHour < 7.6) return "Moderate";
      return "Heavy";
    }

    formatIntensity(mmPerHour) {
      if (this.rainUnit === "in") {
        return `${(mmPerHour / 25.4).toFixed(2)} in/hr`;
      }
      return `${mmPerHour.toFixed(1)} mm/hr`;
    }

    showTooltip(idx, x, y, stageWidth) {
      const pt = this.points[idx];
      if (!pt) return;

      const cat = this.classifyIntensity(pt.intensityMm);
      this.tooltip.innerHTML = `
        <strong>${pt.label}</strong><br />
        Chance: <strong>${pt.prob}%</strong><br />
        Intensity: <strong>${this.formatIntensity(pt.intensityMm)}</strong> (${cat})
      `;
      this.tooltip.classList.remove("hidden");

      const tooltipW = this.tooltip.offsetWidth || 145;
      const left = x + tooltipW + 18 > stageWidth ? Math.max(6, x - tooltipW - 12) : x + 12;
      const top = Math.max(6, y - 54);
      this.tooltip.style.left = `${left}px`;
      this.tooltip.style.top = `${top}px`;
    }

    hideTooltip() {
      this.tooltip.classList.add("hidden");
    }

    draw() {
      const parent = this.canvas.parentElement;
      if (!parent) return;

      const width = parent.clientWidth;
      const height = parent.clientHeight;
      if (!width || !height) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);

      const ctx = this.canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (!this.points.length) return;

      const styles = getComputedStyle(document.documentElement);
      const gridColor = styles.getPropertyValue("--chart-grid").trim() || "rgba(148,163,184,0.14)";
      const labelColor = styles.getPropertyValue("--chart-label").trim() || "#94a3b8";

      const pad = { top: 18, right: 64, bottom: 28, left: 36 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;
      if (plotW <= 20 || plotH <= 20) return;

      const maxMmObserved = Math.max(...this.points.map((p) => p.intensityMm), 0);
      const maxMmScale = Math.max(12, Math.ceil(maxMmObserved * 1.25));

      ctx.font = "500 11px Inter, sans-serif";
      ctx.textBaseline = "middle";

      // Horizontal probability gridlines (0, 25, 50, 75, 100%)
      const probTicks = [0, 25, 50, 75, 100];
      probTicks.forEach((pct) => {
        const y = pad.top + plotH - (pct / 100) * plotH;
        ctx.beginPath();
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = labelColor;
        ctx.textAlign = "right";
        ctx.fillText(`${pct}%`, pad.left - 8, y);
      });

      // Right axis intensity thresholds (Light, Moderate, Heavy)
      const scaleThresholds = [
        { mm: 2.5, label: "Light" },
        { mm: 7.5, label: "Moderate" },
        { mm: maxMmScale * 0.88, label: "Heavy" }
      ];
      ctx.textAlign = "left";
      scaleThresholds.forEach((t) => {
        if (t.mm > maxMmScale) return;
        const y = pad.top + plotH - (t.mm / maxMmScale) * plotH;
        ctx.fillStyle = labelColor;
        ctx.fillText(t.label, pad.left + plotW + 8, y);
      });

      // Top & bottom right axis numeric markers
      const maxUnitLabel =
        this.rainUnit === "in"
          ? `${(maxMmScale / 25.4).toFixed(2)} in/h`
          : `${maxMmScale} mm/h`;
      ctx.fillStyle = labelColor;
      ctx.fillText(maxUnitLabel, pad.left + plotW + 8, pad.top + 2);
      ctx.fillText("0", pad.left + plotW + 8, pad.top + plotH);

      const n = this.points.length;
      const stepX = plotW / Math.max(n, 1);
      const barW = Math.min(20, Math.max(7, stepX * 0.44));

      this.barBounds = [];

      // Draw intensity bars
      this.points.forEach((pt, idx) => {
        const cx = pad.left + stepX * idx + stepX / 2;
        const barH = Math.max(pt.intensityMm > 0 ? 3 : 0, (pt.intensityMm / maxMmScale) * plotH);
        const bx = cx - barW / 2;
        const by = pad.top + plotH - barH;

        this.barBounds.push({
          cx,
          py: pad.top + plotH - (pt.prob / 100) * plotH
        });

        if (barH > 0) {
          const grad = ctx.createLinearGradient(0, by, 0, pad.top + plotH);
          if (idx === this.hoverIndex) {
            grad.addColorStop(0, "#a5b4fc");
            grad.addColorStop(1, "#6366f1");
          } else {
            grad.addColorStop(0, "rgba(129, 140, 248, 0.92)");
            grad.addColorStop(1, "rgba(79, 70, 229, 0.38)");
          }
          ctx.fillStyle = grad;
          this.roundTopRect(ctx, bx, by, barW, barH, 4);
          ctx.fill();
        }
      });

      // Draw smooth probability curve + area fill
      if (this.barBounds.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(this.barBounds[0].cx, pad.top + plotH);
        ctx.lineTo(this.barBounds[0].cx, this.barBounds[0].py);

        for (let i = 0; i < this.barBounds.length - 1; i += 1) {
          const curr = this.barBounds[i];
          const next = this.barBounds[i + 1];
          const midX = (curr.cx + next.cx) / 2;
          ctx.bezierCurveTo(midX, curr.py, midX, next.py, next.cx, next.py);
        }

        const last = this.barBounds[this.barBounds.length - 1];
        ctx.lineTo(last.cx, pad.top + plotH);
        ctx.closePath();

        const areaGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
        areaGrad.addColorStop(0, "rgba(56, 189, 248, 0.34)");
        areaGrad.addColorStop(1, "rgba(56, 189, 248, 0.01)");
        ctx.fillStyle = areaGrad;
        ctx.fill();
        ctx.restore();

        // Stroke curve
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(this.barBounds[0].cx, this.barBounds[0].py);
        for (let i = 0; i < this.barBounds.length - 1; i += 1) {
          const curr = this.barBounds[i];
          const next = this.barBounds[i + 1];
          const midX = (curr.cx + next.cx) / 2;
          ctx.bezierCurveTo(midX, curr.py, midX, next.py, next.cx, next.py);
        }
        ctx.strokeStyle = "#38BDF8";
        ctx.lineWidth = 2.6;
        ctx.shadowColor = "rgba(56, 189, 248, 0.55)";
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.restore();
      }

      // Draw X-axis labels
      ctx.fillStyle = labelColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const labelStride = n > 14 ? 3 : n > 10 ? 2 : 1;
      this.points.forEach((pt, idx) => {
        if (idx === 0 || idx === n - 1 || idx % labelStride === 0) {
          ctx.fillText(pt.shortLabel, this.barBounds[idx].cx, pad.top + plotH + 8);
        }
      });

      // Active hover crosshair & point marker
      if (this.hoverIndex >= 0 && this.barBounds[this.hoverIndex]) {
        const active = this.barBounds[this.hoverIndex];
        ctx.save();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(active.cx, pad.top);
        ctx.lineTo(active.cx, pad.top + plotH);
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(active.cx, active.py, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#38BDF8";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#FFFFFF";
        ctx.stroke();
      }
    }

    roundTopRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h);
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
    }
  }

  global.RainChart = RainChart;
})(window);
