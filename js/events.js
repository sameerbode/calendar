// Events Module - Handles event CRUD operations

const Events = {
  // Generate unique ID
  generateId() {
    return 'evt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  },

  // Create new event
  create(eventData) {
    return {
      id: this.generateId(),
      title: eventData.title,
      start: eventData.start, // ISO datetime string
      end: eventData.end,     // ISO datetime string
      categoryId: eventData.categoryId || 'personal',
      recurring: eventData.recurring || { type: 'none' },
      completed: false,
      notes: eventData.notes || ''
    };
  },

  // Add event to data
  add(data, event) {
    data.events.push(event);
    return data;
  },

  // Update existing event
  update(data, eventId, updates) {
    const index = data.events.findIndex(e => e.id === eventId);
    if (index !== -1) {
      data.events[index] = { ...data.events[index], ...updates };
    }
    return data;
  },

  // Delete event
  delete(data, eventId) {
    data.events = data.events.filter(e => e.id !== eventId);
    return data;
  },

  // Get event by ID
  getById(data, eventId) {
    return data.events.find(e => e.id === eventId);
  },

  // Get events for a specific date
  getForDate(data, date) {
    const dateStr = this.formatDate(date);
    const events = [];

    data.events.forEach(event => {
      const eventDate = event.start.split('T')[0];

      // Check direct match
      if (eventDate === dateStr) {
        events.push(event);
        return;
      }

      // Check recurring events
      if (event.recurring && event.recurring.type !== 'none') {
        if (this.isRecurringOnDate(event, date)) {
          events.push({
            ...event,
            start: dateStr + 'T' + event.start.split('T')[1],
            end: dateStr + 'T' + event.end.split('T')[1],
            isRecurringInstance: true,
            originalId: event.id
          });
        }
      }
    });

    return events.sort((a, b) => a.start.localeCompare(b.start));
  },

  // Get events for a week
  getForWeek(data, weekStart) {
    const events = {};
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + i);
      events[this.formatDate(date)] = this.getForDate(data, date);
    }
    return events;
  },

  // Check if recurring event occurs on date
  isRecurringOnDate(event, date) {
    const eventDate = new Date(event.start);
    const checkDate = new Date(date);

    // Don't show before original date
    if (checkDate < eventDate) return false;

    const recurring = event.recurring;

    switch (recurring.type) {
      case 'daily':
        return true;

      case 'weekly':
        const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        const dayName = dayNames[checkDate.getDay()];
        if (recurring.days && recurring.days.length > 0) {
          return recurring.days.includes(dayName);
        }
        // Same day of week as original
        return eventDate.getDay() === checkDate.getDay();

      case 'monthly':
        return eventDate.getDate() === checkDate.getDate();

      default:
        return false;
    }
  },

  // Format date to YYYY-MM-DD
  formatDate(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  // Format time to HH:MM
  formatTime(date) {
    const d = new Date(date);
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  },

  // Parse time string to hours/minutes
  parseTime(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return { hours, minutes };
  },

  // Get event duration in minutes
  getDuration(event) {
    const start = new Date(event.start);
    const end = new Date(event.end);
    return (end - start) / (1000 * 60);
  },

  // Get category for event
  getCategory(data, event) {
    return data.categories.find(c => c.id === event.categoryId) || data.categories[0];
  }
};
