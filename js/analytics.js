// Analytics Module - Calculates and displays statistics

// Polyfill for roundRect
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
  };
}

const Analytics = {
  data: null,
  currentPeriod: 'week', // 'week' or 'month'

  init(data) {
    this.data = data;
  },

  refresh(data) {
    this.data = data;
    if (document.getElementById('analytics-view').style.display !== 'none') {
      this.render();
    }
  },

  show() {
    document.getElementById('calendar-container').style.display = 'none';
    document.getElementById('analytics-view').style.display = 'block';
    this.render();
  },

  hide() {
    document.getElementById('analytics-view').style.display = 'none';
    document.getElementById('calendar-container').style.display = 'flex';
  },

  render() {
    this.renderStatCards();
    this.renderDailyChart();
    this.renderCategoryChart();
    this.renderRecentActivity();
    this.bindPeriodToggle();
  },

  // Get date range for current period
  getDateRange() {
    const now = new Date();
    let start, end;

    if (this.currentPeriod === 'week') {
      // Start of week (Monday)
      start = new Date(now);
      const day = start.getDay();
      const diff = start.getDate() - day + (day === 0 ? -6 : 1);
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);

      end = new Date(start);
      end.setDate(end.getDate() + 6);
      end.setHours(23, 59, 59, 999);
    } else {
      // Start of month
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    }

    return { start, end };
  },

  // Get events within date range
  getEventsInRange() {
    const { start, end } = this.getDateRange();
    return this.data.events.filter(event => {
      const eventDate = new Date(event.start);
      return eventDate >= start && eventDate <= end;
    });
  },

  // Calculate total hours
  getTotalHours(events) {
    return events.reduce((total, event) => {
      return total + Events.getDuration(event) / 60;
    }, 0);
  },

  // Get hours by category
  getHoursByCategory(events) {
    const byCategory = {};

    this.data.categories.forEach(cat => {
      byCategory[cat.id] = 0;
    });

    events.forEach(event => {
      const duration = Events.getDuration(event) / 60;
      if (byCategory[event.categoryId] !== undefined) {
        byCategory[event.categoryId] += duration;
      }
    });

    return byCategory;
  },

  // Get hours by day
  getHoursByDay(events) {
    const { start } = this.getDateRange();
    const days = this.currentPeriod === 'week' ? 7 : new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    const byDay = [];

    for (let i = 0; i < days; i++) {
      const date = new Date(start);
      date.setDate(date.getDate() + i);
      const dateStr = Events.formatDate(date);

      const dayEvents = events.filter(e => e.start.split('T')[0] === dateStr);
      const hours = this.getTotalHours(dayEvents);

      byDay.push({
        date: date,
        dateStr: dateStr,
        hours: hours,
        label: this.currentPeriod === 'week'
          ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]
          : date.getDate().toString()
      });
    }

    return byDay;
  },

  // Render stat cards
  renderStatCards() {
    const events = this.getEventsInRange();
    const totalHours = this.getTotalHours(events);
    const trackedEvents = events.filter(e => e.tracked);
    const trackedHours = this.getTotalHours(trackedEvents);
    const hoursByCategory = this.getHoursByCategory(events);

    // Find most active category
    let topCategory = null;
    let topHours = 0;
    Object.entries(hoursByCategory).forEach(([catId, hours]) => {
      if (hours > topHours) {
        topHours = hours;
        topCategory = catId;
      }
    });

    const topCategoryData = topCategory
      ? this.data.categories.find(c => c.id === topCategory)
      : null;

    document.getElementById('stat-total-hours').textContent = totalHours.toFixed(1) + 'h';
    document.getElementById('stat-events-count').textContent = events.length;
    document.getElementById('stat-top-category').textContent = topCategoryData?.name || '-';
    document.getElementById('stat-tracked-hours').textContent = trackedHours.toFixed(1) + 'h';

    // Update period label
    const periodLabel = this.currentPeriod === 'week' ? 'This Week' : 'This Month';
    document.querySelectorAll('.stat-period').forEach(el => {
      el.textContent = periodLabel;
    });
  },

  // Render daily hours chart
  renderDailyChart() {
    const canvas = document.getElementById('daily-chart');
    const ctx = canvas.getContext('2d');
    const events = this.getEventsInRange();
    const byDay = this.getHoursByDay(events);

    // Set canvas size
    const container = canvas.parentElement;
    canvas.width = container.offsetWidth;
    canvas.height = 200;

    const width = canvas.width;
    const height = canvas.height;
    const padding = { top: 20, right: 20, bottom: 40, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Get max hours for scale
    const maxHours = Math.max(8, ...byDay.map(d => d.hours));

    // Draw grid lines
    const isDark = document.body.classList.contains('dark');
    ctx.strokeStyle = isDark ? '#2a2a2a' : '#e5e5e5';
    ctx.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartHeight / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      // Y-axis labels
      const hours = maxHours - (maxHours / 4) * i;
      ctx.fillStyle = isDark ? '#888' : '#666';
      ctx.font = '12px -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(hours.toFixed(0) + 'h', padding.left - 10, y + 4);
    }

    // Draw bars
    const barWidth = (chartWidth / byDay.length) * 0.6;
    const barGap = (chartWidth / byDay.length) * 0.4;

    byDay.forEach((day, i) => {
      const x = padding.left + (chartWidth / byDay.length) * i + barGap / 2;
      const barHeight = (day.hours / maxHours) * chartHeight;
      const y = padding.top + chartHeight - barHeight;

      // Bar gradient
      const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
      gradient.addColorStop(0, '#3B82F6');
      gradient.addColorStop(1, '#1D4ED8');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, 4);
      ctx.fill();

      // X-axis labels
      ctx.fillStyle = isDark ? '#888' : '#666';
      ctx.font = '12px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(day.label, x + barWidth / 2, height - padding.bottom + 20);
    });
  },

  // Render category donut chart
  renderCategoryChart() {
    const canvas = document.getElementById('category-chart');
    const ctx = canvas.getContext('2d');
    const events = this.getEventsInRange();
    const hoursByCategory = this.getHoursByCategory(events);

    // Set canvas size
    canvas.width = 200;
    canvas.height = 200;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 80;
    const innerRadius = 50;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const total = Object.values(hoursByCategory).reduce((a, b) => a + b, 0);

    if (total === 0) {
      // Draw empty state
      const isDark = document.body.classList.contains('dark');
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2, true);
      ctx.fillStyle = isDark ? '#2a2a2a' : '#e5e5e5';
      ctx.fill();

      ctx.fillStyle = isDark ? '#888' : '#666';
      ctx.font = '14px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No data', centerX, centerY + 5);

      this.renderCategoryLegend([]);
      return;
    }

    let startAngle = -Math.PI / 2;
    const categoryData = [];

    this.data.categories.forEach(cat => {
      const hours = hoursByCategory[cat.id] || 0;
      if (hours > 0) {
        const sliceAngle = (hours / total) * Math.PI * 2;

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
        ctx.arc(centerX, centerY, innerRadius, startAngle + sliceAngle, startAngle, true);
        ctx.closePath();
        ctx.fillStyle = cat.color;
        ctx.fill();

        categoryData.push({
          name: cat.name,
          color: cat.color,
          hours: hours,
          percent: ((hours / total) * 100).toFixed(0)
        });

        startAngle += sliceAngle;
      }
    });

    // Draw center text
    const isDark = document.body.classList.contains('dark');
    ctx.fillStyle = isDark ? '#e5e5e5' : '#111';
    ctx.font = 'bold 20px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(total.toFixed(1) + 'h', centerX, centerY);
    ctx.fillStyle = isDark ? '#888' : '#666';
    ctx.font = '12px -apple-system, sans-serif';
    ctx.fillText('Total', centerX, centerY + 18);

    this.renderCategoryLegend(categoryData);
  },

  // Render category legend
  renderCategoryLegend(data) {
    const container = document.getElementById('category-legend');

    if (data.length === 0) {
      container.innerHTML = '<div class="legend-empty">No events this period</div>';
      return;
    }

    container.innerHTML = data.map(cat => `
      <div class="legend-item">
        <span class="legend-dot" style="background: ${cat.color}"></span>
        <span class="legend-name">${cat.name}</span>
        <span class="legend-value">${cat.hours.toFixed(1)}h (${cat.percent}%)</span>
      </div>
    `).join('');
  },

  // Render recent activity
  renderRecentActivity() {
    const container = document.getElementById('recent-activity');
    const events = [...this.data.events]
      .sort((a, b) => new Date(b.start) - new Date(a.start))
      .slice(0, 10);

    if (events.length === 0) {
      container.innerHTML = '<div class="activity-empty">No recent events</div>';
      return;
    }

    container.innerHTML = events.map(event => {
      const category = Events.getCategory(this.data, event);
      const date = new Date(event.start);
      const duration = Events.getDuration(event);
      const trackedBadge = event.tracked ? '<span class="tracked-badge">Tracked</span>' : '';

      return `
        <div class="activity-item">
          <div class="activity-color" style="background: ${category.color}"></div>
          <div class="activity-info">
            <div class="activity-title">${event.title} ${trackedBadge}</div>
            <div class="activity-meta">${category.name} · ${this.formatDate(date)}</div>
          </div>
          <div class="activity-duration">${(duration / 60).toFixed(1)}h</div>
        </div>
      `;
    }).join('');
  },

  // Format date for display
  formatDate(date) {
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return days + ' days ago';

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  },

  // Bind period toggle
  bindPeriodToggle() {
    document.querySelectorAll('.period-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.period === this.currentPeriod);

      btn.onclick = () => {
        this.currentPeriod = btn.dataset.period;
        this.render();
      };
    });
  }
};
