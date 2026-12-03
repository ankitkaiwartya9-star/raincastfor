/**
 * Responsive Canvas chart for Past 30-Day Daily Rainfall Analysis.
 */
(function (global) {
  "use strict";

  class PastMonthChart {
    constructor(canvas, tooltipEl) {
      this.canvas = canvas;
      this.tooltip = tooltipEl;
      this.days = [];
      this.rainUnit = "mm";
      this.hoverIndex = -1;
      this.barRects = [];

      this.bindEvents();
    }

    bindEvents() {
      const handleMove = (clientX, clientY) => {
        if (!this.days.length) return;
        const rect = this.canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        let nearestIdx = -1;
        let minDist = Infinity;
        for (let i = 0; i < this.barRects.length; i += 1) {
          const dist = Math.abs(x - this.barRects[i].cx);
          if (dist < minDist) {
            minDist = dist;
            nearestIdx = i;
          }
        }

        if (nearestIdx !== -1 && minDist <= 22) {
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

    setData(days, rainUnit) {
      this.days = days || [];
      this.rainUnit = rainUnit || "mm";
      this.hoverIndex = -1;
      this.hideTooltip();
      this.draw();
    }

    formatAmount(mm) {
      if (this.rainUnit === "in") {
        return `${(mm / 25.4).toFixed(2)} in`;
      }
      return `${mm.toFixed(1)} mm`;
    }

    classifyDay(mm) {
      if (mm < 0.2) return "Dry";
      if (mm < 5) return "Light Rain";
      if (mm < 20) return "Moderate Rain";
      return "Heavy Rain";
    }

    showTooltip(idx, x, y, stageWidth) {
      const d = this.days[idx];
      if (!d) return;

      this.tooltip.innerHTML = `
        <strong>${d.fullDate}</strong><br />
        Rainfall: <strong>${this.formatAmount(d.mm)}</strong> (${this.classifyDay(d.mm)})<br />
        Duration: <strong>${d.hours}h</strong>
      `;
      this.tooltip.classList.remove("hidden");

      const tooltipW = this.tooltip.offsetWidth || 160;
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

      if (!this.days.length) return;

      const styles = getComputedStyle(document.documentElement);
      const gridColor = styles.getPropertyValue("--chart-grid").trim() || "rgba(148,163,184,0.14)";
      const labelColor = styles.getPropertyValue("--chart-label").trim() || "#94a3b8";

      const pad = { top: 16, right: 14, bottom: 26, left: 46 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;
      if (plotW <= 20 || plotH <= 20) return;

      const maxObserved = Math.max(...this.days.map((d) => d.mm), 0);
      const maxScale = Math.max(10, Math.ceil(maxObserved * 1.2));
      const avgMm = this.days.reduce((acc, d) => acc + d.mm, 0) / this.days.length;

      ctx.font = "500 10.5px Inter, sans-serif";
      ctx.textBaseline = "middle";

      // Y-axis ticks (0, 50%, 100%)
      [0, 0.5, 1].forEach((ratio) => {
        const y = pad.top + plotH - ratio * plotH;
        ctx.beginPath();
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        const rawMm = maxScale * ratio;
        const lbl =
          this.rainUnit === "in"
            ? `${(rawMm / 25.4).toFixed(rawMm === 0 ? 0 : 2)}in`
            : `${Math.round(rawMm)}mm`;
        ctx.fillStyle = labelColor;
        ctx.textAlign = "right";
        ctx.fillText(lbl, pad.left - 7, y);
      });

      const n = this.days.length;
      const stepX = plotW / n;
      const barW = Math.max(4, Math.min(13, stepX * 0.64));

      this.barRects = [];

      this.days.forEach((d, idx) => {
        const cx = pad.left + stepX * idx + stepX / 2;
        const rawH = (d.mm / maxScale) * plotH;
        const barH = d.mm > 0.05 ? Math.max(4, rawH) : 2;
        const bx = cx - barW / 2;
        const by = pad.top + plotH - barH;

        this.barRects.push({ cx, by });

        if (d.mm <= 0.05) {
          ctx.fillStyle = idx === this.hoverIndex ? "rgba(56, 189, 248, 0.45)" : gridColor;
          ctx.fillRect(bx, pad.top + plotH - 2, barW, 2);
        } else {
          const grad = ctx.createLinearGradient(0, by, 0, pad.top + plotH);
          if (idx === this.hoverIndex) {
            grad.addColorStop(0, "#7dd3fc");
            grad.addColorStop(1, "#38bdf8");
          } else if (d.mm >= 20) {
            grad.addColorStop(0, "#a855f7");
            grad.addColorStop(1, "#6366f1");
          } else if (d.mm >= 5) {
            grad.addColorStop(0, "#38bdf8");
            grad.addColorStop(1, "#2563eb");
          } else {
            grad.addColorStop(0, "rgba(56, 189, 248, 0.85)");
            grad.addColorStop(1, "rgba(14, 165, 233, 0.38)");
          }
          ctx.fillStyle = grad;
          this.roundTopRect(ctx, bx, by, barW, barH, 3);
          ctx.fill();
        }
      });

      // Dashed 30-day average line if > 0
      if (avgMm > 0.05) {
        const avgY = pad.top + plotH - (avgMm / maxScale) * plotH;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pad.left, avgY);
        ctx.lineTo(pad.left + plotW, avgY);
        ctx.stroke();
        ctx.restore();
      }

      // X-axis date ticks (start, ~1/3, ~2/3, end)
      ctx.fillStyle = labelColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const tickIndices = [0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1];
      tickIndices.forEach((idx) => {
        if (this.days[idx] && this.barRects[idx]) {
          ctx.fillText(this.days[idx].shortDate, this.barRects[idx].cx, pad.top + plotH + 7);
        }
      });

      // Hover highlight
      if (this.hoverIndex >= 0 && this.barRects[this.hoverIndex]) {
        const active = this.barRects[this.hoverIndex];
        ctx.save();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(active.cx, pad.top);
        ctx.lineTo(active.cx, pad.top + plotH);
        ctx.stroke();
        ctx.restore();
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

  global.PastMonthChart = PastMonthChart;
})(window);
