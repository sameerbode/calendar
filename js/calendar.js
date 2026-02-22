// Calendar Module - Handles calendar rendering and navigation

const Calendar = {
  currentDate: new Date(),
  currentView: 'week',
  startHour: 0,
  endHour: 24,
  defaultScrollHour: 6, // Scroll to this hour on load

  // Initialize calendar
  init(data) {
    this.data = data;
    this.defaultScrollHour = data.settings?.defaultStartHour || 6;
    this.render();
    this.scrollToHour(this.defaultScrollHour);
    this.updateTimeIndicator();
    // Update time indicator every minute
    setInterval(() => this.updateTimeIndicator(), 60000);
  },

  // Scroll calendar to specific hour
  scrollToHour(hour) {
    const grid = document.getElementById('calendar-grid');
    const hourHeight = 80; // Match CSS
    const scrollTo = hour * hourHeight;
    if (grid) {
      setTimeout(() => {
        grid.scrollTop = Math.max(0, scrollTo);
      }, 50);
    }
  },

  // Set current date
  setDate(date) {
    this.currentDate = new Date(date);
    this.render();
  },

  // Navigate to today
  goToToday() {
    this.setDate(new Date());
  },

  // Navigate previous (week/day/month)
  prev() {
    const date = new Date(this.currentDate);
    switch (this.currentView) {
      case 'day':
        date.setDate(date.getDate() - 1);
        break;
      case 'week':
        date.setDate(date.getDate() - 7);
        break;
      case 'month':
        date.setMonth(date.getMonth() - 1);
        break;
    }
    this.setDate(date);
  },

  // Navigate next
  next() {
    const date = new Date(this.currentDate);
    switch (this.currentView) {
      case 'day':
        date.setDate(date.getDate() + 1);
        break;
      case 'week':
        date.setDate(date.getDate() + 7);
        break;
      case 'month':
        date.setMonth(date.getMonth() + 1);
        break;
    }
    this.setDate(date);
  },

  // Set view type
  setView(view) {
    this.currentView = view;
    this.render();
  },

  // Main render function
  render(preserveScroll = false) {
    // Save scroll position if needed
    const grid = document.getElementById('calendar-grid');
    const scrollTop = preserveScroll && grid ? grid.scrollTop : null;

    switch (this.currentView) {
      case 'day':
        this.renderDayView();
        break;
      case 'week':
        this.renderWeekView();
        break;
      case 'month':
        this.renderMonthView();
        break;
    }
    this.updateHeader();

    // Restore scroll position
    if (scrollTop !== null) {
      requestAnimationFrame(() => {
        const newGrid = document.getElementById('calendar-grid');
        if (newGrid) newGrid.scrollTop = scrollTop;
      });
    }
  },

  // Update header with current date info
  updateHeader() {
    const monthEl = document.getElementById('current-month');
    const rangeEl = document.getElementById('date-range');

    const months = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];

    monthEl.textContent = `${months[this.currentDate.getMonth()]} ${this.currentDate.getFullYear()}`;

    if (this.currentView === 'week') {
      const weekStart = this.getWeekStart(this.currentDate);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const formatShort = (d) => `${months[d.getMonth()].substr(0, 3)} ${d.getDate()}`;
      rangeEl.textContent = `${formatShort(weekStart)} - ${formatShort(weekEnd)}, ${weekEnd.getFullYear()}`;
    } else {
      rangeEl.textContent = '';
    }
  },

  // Render week view
  renderWeekView() {
    const container = document.getElementById('calendar-container');
    const weekStart = this.getWeekStart(this.currentDate);
    const today = new Date();
    const todayStr = Events.formatDate(today);

    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    // Build header (sticky)
    let headerHtml = '<div class="calendar-header-row">';
    headerHtml += '<div class="calendar-header-cell time-col"></div>';

    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + i);
      const dateStr = Events.formatDate(date);
      const isToday = dateStr === todayStr;

      headerHtml += `
        <div class="calendar-header-cell ${isToday ? 'today' : ''}" data-date="${dateStr}">
          <div class="day-name">${dayNames[i]}</div>
          <div class="day-number">${date.getDate()}</div>
        </div>
      `;
    }
    headerHtml += '</div>';

    // Build body (scrollable)
    let bodyHtml = '<div id="calendar-grid" class="calendar-grid">';

    for (let hour = this.startHour; hour < this.endHour; hour++) {
      const timeStr = `${hour.toString().padStart(2, '0')}:00`;
      const displayTime = hour > 12 ? `${hour - 12} PM` : (hour === 12 ? '12 PM' : `${hour} AM`);

      bodyHtml += `<div class="time-slot">${displayTime}</div>`;

      for (let i = 0; i < 7; i++) {
        const date = new Date(weekStart);
        date.setDate(date.getDate() + i);
        const dateStr = Events.formatDate(date);

        bodyHtml += `
          <div class="calendar-cell"
               data-date="${dateStr}"
               data-hour="${hour}"
               data-time="${timeStr}">
          </div>
        `;
      }
    }

    bodyHtml += '</div>';

    container.innerHTML = headerHtml + bodyHtml;

    // Render events
    this.renderEvents(weekStart);
  },

  // Render day view
  renderDayView() {
    const container = document.getElementById('calendar-container');
    const today = new Date();
    const todayStr = Events.formatDate(today);
    const dateStr = Events.formatDate(this.currentDate);
    const isToday = dateStr === todayStr;

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    // Build header
    let headerHtml = '<div class="calendar-header-row" style="grid-template-columns: 60px 1fr;">';
    headerHtml += '<div class="calendar-header-cell time-col"></div>';
    headerHtml += `
      <div class="calendar-header-cell ${isToday ? 'today' : ''}" data-date="${dateStr}">
        <div class="day-name">${dayNames[this.currentDate.getDay()]}</div>
        <div class="day-number">${this.currentDate.getDate()}</div>
      </div>
    `;
    headerHtml += '</div>';

    // Build body
    let bodyHtml = '<div id="calendar-grid" class="calendar-grid" style="grid-template-columns: 60px 1fr;">';

    for (let hour = this.startHour; hour < this.endHour; hour++) {
      const timeStr = `${hour.toString().padStart(2, '0')}:00`;
      const displayTime = hour > 12 ? `${hour - 12} PM` : (hour === 12 ? '12 PM' : `${hour} AM`);

      bodyHtml += `<div class="time-slot">${displayTime}</div>`;
      bodyHtml += `
        <div class="calendar-cell"
             data-date="${dateStr}"
             data-hour="${hour}"
             data-time="${timeStr}">
        </div>
      `;
    }

    bodyHtml += '</div>';
    container.innerHTML = headerHtml + bodyHtml;

    // Render events
    this.renderDayEvents();
  },

  // Render month view
  renderMonthView() {
    const container = document.getElementById('calendar-container');
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    const today = new Date();
    const todayStr = Events.formatDate(today);

    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);

    // Adjust to start on Monday
    const dayOfWeek = firstDay.getDay();
    const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startDate.setDate(startDate.getDate() - diff);

    // Build header
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    let headerHtml = '<div class="calendar-header-row" style="grid-template-columns: repeat(7, 1fr);">';
    dayNames.forEach(day => {
      headerHtml += `<div class="calendar-header-cell"><div class="day-name">${day}</div></div>`;
    });
    headerHtml += '</div>';

    // Build body
    let bodyHtml = '<div id="calendar-grid" class="calendar-grid" style="grid-template-columns: repeat(7, 1fr);">';

    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateStr = Events.formatDate(date);
      const isCurrentMonth = date.getMonth() === month;
      const isToday = dateStr === todayStr;

      const events = Events.getForDate(this.data, date);

      bodyHtml += `
        <div class="calendar-cell month-cell ${!isCurrentMonth ? 'other-month' : ''} ${isToday ? 'today' : ''}"
             data-date="${dateStr}"
             style="min-height: 100px; padding: 8px;">
          <div class="day-number" style="font-size: 14px; ${isToday ? 'background: #3B82F6; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center;' : ''} ${!isCurrentMonth ? 'opacity: 0.4;' : ''}">${date.getDate()}</div>
          <div class="month-events" style="margin-top: 4px;">
            ${events.slice(0, 3).map(evt => {
        const cat = Events.getCategory(this.data, evt);
        return `<div class="month-event" style="font-size: 11px; padding: 2px 4px; margin-bottom: 2px; border-radius: 4px; background: ${cat.color}20; border-left: 2px solid ${cat.color}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${evt.title}</div>`;
      }).join('')}
            ${events.length > 3 ? `<div style="font-size: 11px; color: #888;">+${events.length - 3} more</div>` : ''}
          </div>
        </div>
      `;
    }

    bodyHtml += '</div>';
    container.innerHTML = headerHtml + bodyHtml;
  },

  // Render events on week view
  renderEvents(weekStart) {
    const eventsForWeek = Events.getForWeek(this.data, weekStart);

    Object.keys(eventsForWeek).forEach(dateStr => {
      const dayEvents = eventsForWeek[dateStr];

      dayEvents.forEach(event => {
        this.renderEvent(event, dateStr);
      });
    });
  },

  // Render single event on calendar
  renderEvent(event, dateStr) {
    const startTime = Events.parseTime(event.start.split('T')[1]);
    const endTime = Events.parseTime(event.end.split('T')[1]);

    // Find the cell for this event
    const startHour = startTime.hours;
    const cell = document.querySelector(
      `.calendar-cell[data-date="${dateStr}"][data-hour="${startHour}"]`
    );

    if (!cell) return;

    const category = Events.getCategory(this.data, event);
    const duration = Events.getDuration(event);
    const hourHeight = 80; // Must match CSS
    const height = (duration / 60) * hourHeight;

    const topOffset = (startTime.minutes / 60) * hourHeight;

    const eventEl = document.createElement('div');
    eventEl.className = `event category-${category.id}`;
    eventEl.dataset.eventId = event.id;
    eventEl.draggable = true;
    eventEl.style.top = `${topOffset}px`;
    eventEl.style.height = `${height}px`;

    const timeDisplay = `${this.formatTimeDisplay(startTime)} - ${this.formatTimeDisplay(endTime)}`;

    const trackedIcon = event.tracked ? '<span class="event-tracked" title="Tracked">●</span>' : '';

    eventEl.innerHTML = `
      <div class="event-actions">
        <button class="event-edit-btn" title="Edit event">
          <i data-lucide="pencil"></i>
        </button>
      </div>
      <div class="event-title">${trackedIcon}${event.title}</div>
      <div class="event-time">${timeDisplay}</div>
    `;

    cell.appendChild(eventEl);
    lucide.createIcons({ icons: { pencil: lucide.icons.pencil }, nameAttr: 'data-lucide' });
  },

  // Render events for day view
  renderDayEvents() {
    const dateStr = Events.formatDate(this.currentDate);
    const events = Events.getForDate(this.data, this.currentDate);

    events.forEach(event => {
      this.renderEvent(event, dateStr);
    });
  },

  // Format time for display
  formatTimeDisplay(time) {
    const hour = time.hours;
    const minute = time.minutes.toString().padStart(2, '0');
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);
    return `${hour12}:${minute} ${ampm}`;
  },

  // Get start of week (Monday)
  getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  },

  // Update current time indicator
  updateTimeIndicator() {
    // Remove existing indicator
    const existing = document.querySelector('.time-indicator');
    if (existing) existing.remove();

    if (this.currentView === 'month') return;

    const now = new Date();
    const dateStr = Events.formatDate(now);
    const hour = now.getHours();

    if (hour < this.startHour || hour >= this.endHour) return;

    const cell = document.querySelector(
      `.calendar-cell[data-date="${dateStr}"][data-hour="${hour}"]`
    );

    if (!cell) return;

    const minutes = now.getMinutes();
    const topOffset = (minutes / 60) * 60;

    const indicator = document.createElement('div');
    indicator.className = 'time-indicator';
    indicator.style.top = `${topOffset}px`;

    cell.appendChild(indicator);
  },

  // Refresh calendar with new data (preserves scroll position)
  refresh(data) {
    this.data = data;
    this.render(true);
  }
};
