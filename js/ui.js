// UI Module - Handles user interactions, modals, drag-drop

const UI = {
  data: null,
  editingEventId: null,
  editingTaskId: null,
  draggedTask: null,
  draggedEvent: null,
  dragMode: null, // 'move' or 'copy'

  // Initialize UI
  init(data) {
    this.data = data;
    this.bindEvents();
    this.renderTaskBank();
    this.populateCategorySelects();
    this.applyTheme();
    this.initCategoryStyles();
  },

  // Initialize dynamic styles for all categories
  initCategoryStyles() {
    this.data.categories.forEach(cat => {
      this.addCategoryStyle(cat.id, cat.color);
    });
  },

  // Bind all event listeners
  bindEvents() {
    // Sidebar toggle
    document.getElementById('sidebar-toggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('collapsed');
    });

    // Navigation
    document.getElementById('prev-btn').addEventListener('click', () => Calendar.prev());
    document.getElementById('next-btn').addEventListener('click', () => Calendar.next());
    document.getElementById('today-btn').addEventListener('click', () => Calendar.goToToday());

    // View toggle
    document.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        Calendar.setView(e.target.dataset.view);
      });
    });

    // Add event button
    document.getElementById('add-event-btn').addEventListener('click', () => {
      this.openEventModal();
    });

    // Menu dropdown
    document.getElementById('menu-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('menu-dropdown').classList.toggle('hidden');
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', () => {
      document.getElementById('menu-dropdown').classList.add('hidden');
    });

    // Download/Upload
    document.getElementById('download-btn').addEventListener('click', () => {
      Storage.exportJSON(this.data);
    });

    document.getElementById('upload-btn').addEventListener('click', () => {
      document.getElementById('file-upload').click();
    });

    document.getElementById('file-upload').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        const importedData = await Storage.importJSON(file);

        // Ask user how to handle import
        const choice = await this.showImportChoice(importedData);

        if (choice === 'merge') {
          this.data = Storage.mergeData(this.data, importedData);
          const addedCount = Storage.getLastMergeCount();
          Storage.save(this.data);
          Calendar.refresh(this.data);
          this.renderTaskBank();
          this.populateCategorySelects();
          alert(`Merged successfully!\n\n${addedCount} new event(s) added.`);
        } else if (choice === 'replace') {
          this.data = importedData;
          Storage.save(this.data);
          Calendar.refresh(this.data);
          this.renderTaskBank();
          this.populateCategorySelects();
          alert('Data replaced successfully!');
        }
        // choice === 'cancel' does nothing
      } catch (err) {
        alert('Error importing data: ' + err.message);
      }

      e.target.value = '';
    });

    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());
    document.getElementById('theme-toggle-small').addEventListener('click', () => this.toggleTheme());

    // Task drawer toggle
    document.getElementById('drawer-toggle').addEventListener('click', () => {
      document.getElementById('task-drawer').classList.toggle('expanded');
    });

    // New task button
    document.getElementById('new-task-btn').addEventListener('click', () => {
      this.openTaskModal();
    });

    // Event modal
    this.bindModalEvents('event-modal', 'event-form', this.handleEventSubmit.bind(this));

    // Delete event button
    document.getElementById('delete-event-btn').addEventListener('click', () => {
      this.deleteEvent();
    });

    // Task modal
    this.bindModalEvents('task-modal', 'task-form', this.handleTaskSubmit.bind(this));

    // Delete task button
    document.getElementById('delete-task-btn').addEventListener('click', () => {
      this.deleteTask();
    });

    // Category modal
    this.bindCategoryModal();

    // Sidebar navigation
    this.bindSidebarNav();

    // Calendar cell clicks (event delegation on container which persists)
    document.getElementById('calendar-container').addEventListener('click', (e) => {
      const cell = e.target.closest('.calendar-cell');
      const eventEl = e.target.closest('.event');
      const editBtn = e.target.closest('.event-edit-btn');

      // Click on edit button - open modal
      if (editBtn && eventEl) {
        e.stopPropagation();
        this.closeEventPopup();
        this.openEventModal(eventEl.dataset.eventId);
        return;
      }

      // Click on event body - show detail popup
      if (eventEl) {
        e.stopPropagation();
        this.showEventPopup(eventEl);
        return;
      }

      // Click on empty cell - close popup and open new event modal
      this.closeEventPopup();
      if (cell && cell.dataset.date) {
        this.openEventModal(null, cell.dataset.date, cell.dataset.time);
      }
    });

    // Bind event popup events
    this.bindEventPopup();

    // Drag and drop for tasks
    this.bindDragDrop();
  },

  // Bind modal events
  bindModalEvents(modalId, formId, submitHandler) {
    const modal = document.getElementById(modalId);
    const form = document.getElementById(formId);

    // Close buttons
    modal.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => this.closeModal(modalId));
    });

    // Backdrop click
    modal.querySelector('.modal-backdrop').addEventListener('click', () => {
      this.closeModal(modalId);
    });

    // Form submit
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitHandler();
    });
  },

  // Open event modal
  openEventModal(eventId = null, date = null, time = null) {
    const modal = document.getElementById('event-modal');
    const form = document.getElementById('event-form');
    const title = document.getElementById('modal-title');
    const deleteBtn = document.getElementById('delete-event-btn');

    this.editingEventId = eventId;

    if (eventId) {
      // Editing existing event
      const event = Events.getById(this.data, eventId);
      if (!event) return;

      title.textContent = 'Edit Event';
      deleteBtn.classList.remove('hidden');
      document.getElementById('event-title').value = event.title;
      document.getElementById('event-date').value = event.start.split('T')[0];
      document.getElementById('event-start').value = event.start.split('T')[1].substr(0, 5);
      document.getElementById('event-end').value = event.end.split('T')[1].substr(0, 5);
      document.getElementById('event-category').value = event.categoryId;
      document.getElementById('event-recurring').value = event.recurring?.type || 'none';
      document.getElementById('event-notes').value = event.notes || '';
    } else {
      // New event
      title.textContent = 'New Event';
      deleteBtn.classList.add('hidden');
      form.reset();

      // Pre-fill date and time if provided
      if (date) {
        document.getElementById('event-date').value = date;
      } else {
        document.getElementById('event-date').value = Events.formatDate(new Date());
      }

      if (time) {
        document.getElementById('event-start').value = time;
        const endTime = new Date(`2000-01-01T${time}`);
        endTime.setHours(endTime.getHours() + 1);
        document.getElementById('event-end').value = Events.formatTime(endTime);
      } else {
        document.getElementById('event-start').value = '09:00';
        document.getElementById('event-end').value = '10:00';
      }
    }

    modal.classList.remove('hidden');
  },

  // Delete event
  deleteEvent() {
    if (!this.editingEventId) return;

    if (confirm('Are you sure you want to delete this event?')) {
      this.data = Events.delete(this.data, this.editingEventId);
      Storage.save(this.data);
      Calendar.refresh(this.data);
      this.closeModal('event-modal');
    }
  },

  // Handle event form submit
  handleEventSubmit() {
    const formData = {
      title: document.getElementById('event-title').value,
      start: `${document.getElementById('event-date').value}T${document.getElementById('event-start').value}:00`,
      end: `${document.getElementById('event-date').value}T${document.getElementById('event-end').value}:00`,
      categoryId: document.getElementById('event-category').value,
      recurring: { type: document.getElementById('event-recurring').value },
      notes: document.getElementById('event-notes').value
    };

    if (this.editingEventId) {
      // Update existing
      this.data = Events.update(this.data, this.editingEventId, formData);
    } else {
      // Create new
      const event = Events.create(formData);
      this.data = Events.add(this.data, event);
    }

    Storage.save(this.data);
    Calendar.refresh(this.data);
    this.closeModal('event-modal');
  },

  // Open task modal
  openTaskModal(taskId = null) {
    const modal = document.getElementById('task-modal');
    const form = document.getElementById('task-form');
    const title = document.getElementById('task-modal-title');
    const deleteBtn = document.getElementById('delete-task-btn');

    this.editingTaskId = taskId;

    if (taskId) {
      const task = Tasks.getById(this.data, taskId);
      if (!task) return;

      title.textContent = 'Edit Favorite';
      deleteBtn.classList.remove('hidden');
      document.getElementById('task-title').value = task.title;
      document.getElementById('task-category').value = task.categoryId;
      document.getElementById('task-duration').value = task.defaultDuration;

      // Set day checkboxes
      document.querySelectorAll('[name="task-days"]').forEach(cb => {
        cb.checked = task.assignedDays?.includes(cb.value) || false;
      });
    } else {
      title.textContent = 'New Favorite';
      deleteBtn.classList.add('hidden');
      form.reset();
    }

    modal.classList.remove('hidden');
  },

  // Delete task
  deleteTask() {
    if (!this.editingTaskId) return;

    if (confirm('Are you sure you want to delete this task?')) {
      this.data = Tasks.delete(this.data, this.editingTaskId);
      Storage.save(this.data);
      this.renderTaskBank();
      this.closeModal('task-modal');
    }
  },

  // Handle task form submit
  handleTaskSubmit() {
    const assignedDays = Array.from(document.querySelectorAll('[name="task-days"]:checked'))
      .map(cb => cb.value);

    const formData = {
      title: document.getElementById('task-title').value,
      categoryId: document.getElementById('task-category').value,
      assignedDays: assignedDays,
      defaultDuration: parseInt(document.getElementById('task-duration').value) || 60
    };

    if (this.editingTaskId) {
      this.data = Tasks.update(this.data, this.editingTaskId, formData);
    } else {
      const task = Tasks.create(formData);
      this.data = Tasks.add(this.data, task);
    }

    Storage.save(this.data);
    this.renderTaskBank();
    Calendar.refresh(this.data);
    this.closeModal('task-modal');
  },

  // Close modal
  closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
    this.editingEventId = null;
    this.editingTaskId = null;
  },

  // Bind event popup
  bindEventPopup() {
    const popup = document.getElementById('event-popup');

    // Close button
    popup.querySelector('.event-popup-close').addEventListener('click', () => {
      this.closeEventPopup();
    });

    // Edit button
    popup.querySelector('.event-popup-edit').addEventListener('click', () => {
      const eventId = popup.dataset.eventId;
      this.closeEventPopup();
      this.openEventModal(eventId);
    });

    // Delete button
    popup.querySelector('.event-popup-delete').addEventListener('click', () => {
      const eventId = popup.dataset.eventId;
      if (confirm('Are you sure you want to delete this event?')) {
        this.data = Events.delete(this.data, eventId);
        Storage.save(this.data);
        Calendar.refresh(this.data);
        this.closeEventPopup();
      }
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      const popup = document.getElementById('event-popup');
      if (!popup.classList.contains('hidden') &&
          !popup.contains(e.target) &&
          !e.target.closest('.event')) {
        this.closeEventPopup();
      }
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeEventPopup();
      }
    });
  },

  // Show event popup
  showEventPopup(eventEl) {
    const eventId = eventEl.dataset.eventId;
    const event = Events.getById(this.data, eventId);
    if (!event) return;

    const popup = document.getElementById('event-popup');
    popup.dataset.eventId = eventId;

    const category = Events.getCategory(this.data, event);
    const duration = Events.getDuration(event);
    const startDate = new Date(event.start);
    const endDate = new Date(event.end);

    // Populate popup content
    popup.querySelector('.popup-category-dot').style.background = category.color;
    popup.querySelector('.popup-category-name').textContent = category.name;
    popup.querySelector('.event-popup-title').textContent = event.title;

    // Date
    const dateStr = startDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
    popup.querySelector('.popup-date').textContent = dateStr;

    // Time
    const timeStr = `${this.formatTime12(startDate)} - ${this.formatTime12(endDate)}`;
    popup.querySelector('.popup-time').textContent = timeStr;

    // Duration
    const hours = Math.floor(duration / 60);
    const mins = duration % 60;
    const durationStr = hours > 0
      ? `${hours}h ${mins > 0 ? mins + 'm' : ''}`
      : `${mins}m`;
    popup.querySelector('.popup-duration').textContent = durationStr;

    // Notes
    const notesSection = popup.querySelector('.event-popup-notes');
    if (event.notes && event.notes.trim()) {
      notesSection.classList.remove('hidden');
      popup.querySelector('.popup-notes-content').textContent = event.notes;
    } else {
      notesSection.classList.add('hidden');
    }

    // Stats
    this.populateEventStats(popup, event, category);

    // Position popup near the event
    this.positionPopup(popup, eventEl);

    // Show popup
    popup.classList.remove('hidden');
    lucide.createIcons();
  },

  // Populate event stats
  populateEventStats(popup, event, category) {
    // Count occurrences this week
    const weekStart = Calendar.getWeekStart(new Date());
    const weekEvents = this.data.events.filter(e => {
      const eventDate = new Date(e.start);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      return e.title === event.title && eventDate >= weekStart && eventDate < weekEnd;
    });
    popup.querySelector('#popup-stat-occurrences').textContent = weekEvents.length;

    // Total hours in this category this week
    const categoryEvents = this.data.events.filter(e => {
      const eventDate = new Date(e.start);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      return e.categoryId === event.categoryId && eventDate >= weekStart && eventDate < weekEnd;
    });
    const categoryHours = categoryEvents.reduce((sum, e) => sum + Events.getDuration(e) / 60, 0);
    popup.querySelector('#popup-stat-category-hours').textContent = categoryHours.toFixed(1) + 'h';

    // Tracked status
    const statusEl = popup.querySelector('#popup-stat-tracked');
    if (event.tracked) {
      statusEl.innerHTML = '<span style="color: #10B981;">Tracked</span>';
    } else {
      statusEl.innerHTML = '<span style="color: #888;">Planned</span>';
    }
  },

  // Position popup near event element
  positionPopup(popup, eventEl) {
    const rect = eventEl.getBoundingClientRect();
    const popupWidth = 320;
    const popupHeight = popup.offsetHeight || 400;
    const padding = 12;

    let left = rect.right + padding;
    let top = rect.top;

    // If would go off right edge, show on left
    if (left + popupWidth > window.innerWidth - padding) {
      left = rect.left - popupWidth - padding;
    }

    // If would go off left edge, center it
    if (left < padding) {
      left = Math.max(padding, (window.innerWidth - popupWidth) / 2);
    }

    // If would go off bottom, adjust up
    if (top + popupHeight > window.innerHeight - padding) {
      top = window.innerHeight - popupHeight - padding;
    }

    // If would go off top, adjust down
    if (top < padding) {
      top = padding;
    }

    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
  },

  // Close event popup
  closeEventPopup() {
    document.getElementById('event-popup').classList.add('hidden');
  },

  // Format time to 12-hour format
  formatTime12(date) {
    let hours = date.getHours();
    const mins = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${hours}:${mins} ${ampm}`;
  },


  // Render task bank
  renderTaskBank() {
    const taskList = document.getElementById('task-list');
    const tasks = Tasks.getAll(this.data);

    taskList.innerHTML = tasks.map(task => {
      const category = Tasks.getCategory(this.data, task);
      return `
        <div class="task-chip"
             draggable="true"
             data-task-id="${task.id}"
             title="Drag to calendar or click to edit">
          <span class="dot" style="background: ${category.color}"></span>
          <span>${task.title}</span>
        </div>
      `;
    }).join('');

    // Bind click events for editing
    taskList.querySelectorAll('.task-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        this.openTaskModal(chip.dataset.taskId);
      });
    });
  },

  // Bind drag and drop
  bindDragDrop() {
    const taskList = document.getElementById('task-list');
    const calendarContainer = document.getElementById('calendar-container');

    // Task drag start
    taskList.addEventListener('dragstart', (e) => {
      const chip = e.target.closest('.task-chip');
      if (!chip) return;

      this.draggedTask = Tasks.getById(this.data, chip.dataset.taskId);
      this.draggedEvent = null;
      chip.classList.add('dragging');
      document.getElementById('calendar-grid')?.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'copy';
    });

    // Task drag end
    taskList.addEventListener('dragend', (e) => {
      const chip = e.target.closest('.task-chip');
      if (chip) chip.classList.remove('dragging');
      this.draggedTask = null;
      this.clearDragStates();
    });

    // Event drag start (delegation on calendar container)
    calendarContainer.addEventListener('dragstart', (e) => {
      const eventEl = e.target.closest('.event');
      if (!eventEl) return;

      const eventId = eventEl.dataset.eventId;
      this.draggedEvent = Events.getById(this.data, eventId);
      this.draggedTask = null;

      // Hold Alt/Option to copy, otherwise move
      this.dragMode = e.altKey ? 'copy' : 'move';

      eventEl.classList.add('dragging');
      document.getElementById('calendar-grid')?.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = e.altKey ? 'copy' : 'move';

      // Show hint
      this.showDragHint(this.dragMode);
    });

    // Event drag end
    calendarContainer.addEventListener('dragend', (e) => {
      const eventEl = e.target.closest('.event');
      if (eventEl) eventEl.classList.remove('dragging');
      this.draggedEvent = null;
      this.dragMode = null;
      this.clearDragStates();
      this.hideDragHint();
    });

    // Calendar cell drag over
    calendarContainer.addEventListener('dragover', (e) => {
      if (!this.draggedTask && !this.draggedEvent) return;

      e.preventDefault();

      // Find actual cell at cursor position
      const elementsAtPoint = document.elementsFromPoint(e.clientX, e.clientY);
      const cell = elementsAtPoint.find(el => el.classList.contains('calendar-cell'));

      // Clear previous drag-over states and drop zones from other cells
      document.querySelectorAll('.calendar-cell.drag-over').forEach(c => {
        if (c !== cell) {
          c.classList.remove('drag-over');
          const zones = c.querySelector('.drop-zones');
          if (zones) zones.remove();
        }
      });

      if (!cell) return;

      // Update drag mode if Alt key state changed
      if (this.draggedEvent) {
        const newMode = e.altKey ? 'copy' : 'move';
        if (newMode !== this.dragMode) {
          this.dragMode = newMode;
          e.dataTransfer.dropEffect = newMode;
          this.showDragHint(newMode);
        }
      }

      cell.classList.add('drag-over');

      // Create or update drop zones
      this.updateDropZones(cell, e);
    });

    calendarContainer.addEventListener('dragleave', (e) => {
      // Only remove if actually leaving the container
      if (!calendarContainer.contains(e.relatedTarget)) {
        document.querySelectorAll('.calendar-cell.drag-over').forEach(c => {
          c.classList.remove('drag-over');
          const zones = c.querySelector('.drop-zones');
          if (zones) zones.remove();
        });
      }
    });

    // Drop handler
    calendarContainer.addEventListener('drop', (e) => {
      e.preventDefault();
      this.hideDragHint();
      this.clearDragStates();

      // Find the actual cell at drop position (not the event element)
      const elementsAtPoint = document.elementsFromPoint(e.clientX, e.clientY);
      const cell = elementsAtPoint.find(el => el.classList.contains('calendar-cell'));

      if (!cell) return;

      const date = cell.dataset.date;

      // Calculate exact time based on drop position within cell
      const time = this.getTimeFromDropPosition(e, cell);

      // Handle task drop
      if (this.draggedTask) {
        const event = Tasks.toEvent(this.draggedTask, date, time);
        this.data = Events.add(this.data, event);
        this.draggedTask = null;
      }

      // Handle event drop (move or copy)
      if (this.draggedEvent) {
        const duration = Events.getDuration(this.draggedEvent);

        // Build local datetime strings (not UTC)
        const startDateTime = `${date}T${time}:00`;

        // Calculate end time
        const [hours, minutes] = time.split(':').map(Number);
        const endMinutes = hours * 60 + minutes + duration;
        const endHours = Math.floor(endMinutes / 60);
        const endMins = endMinutes % 60;
        const endTime = `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;
        const endDateTime = `${date}T${endTime}:00`;

        if (this.dragMode === 'copy' || e.altKey) {
          // Copy: create new event
          const newEvent = Events.create({
            title: this.draggedEvent.title,
            start: startDateTime,
            end: endDateTime,
            categoryId: this.draggedEvent.categoryId,
            recurring: { type: 'none' }, // Don't copy recurring
            notes: this.draggedEvent.notes
          });
          this.data = Events.add(this.data, newEvent);
        } else {
          // Move: update existing event
          this.data = Events.update(this.data, this.draggedEvent.id, {
            start: startDateTime,
            end: endDateTime
          });
        }

        this.draggedEvent = null;
        this.dragMode = null;
      }

      Storage.save(this.data);
      Calendar.refresh(this.data);
    });
  },

  // Clear all drag states
  clearDragStates() {
    document.querySelectorAll('.calendar-cell.drag-over').forEach(cell => {
      cell.classList.remove('drag-over');
    });
    document.querySelectorAll('.drop-zones').forEach(zones => {
      zones.remove();
    });
    document.querySelectorAll('.event.dragging').forEach(el => {
      el.classList.remove('dragging');
    });
    const grid = document.getElementById('calendar-grid');
    if (grid) grid.classList.remove('is-dragging');
  },

  // Update drop zone indicators
  updateDropZones(cell, e) {
    const baseHour = parseInt(cell.dataset.hour);
    if (isNaN(baseHour)) return; // Skip for month view

    // Create zones container if not exists
    let zonesContainer = cell.querySelector('.drop-zones');
    if (!zonesContainer) {
      zonesContainer = document.createElement('div');
      zonesContainer.className = 'drop-zones';

      // Create 4 zones for :00, :15, :30, :45
      for (let i = 0; i < 4; i++) {
        const zone = document.createElement('div');
        zone.className = 'drop-zone';
        zone.dataset.minutes = i * 15;
        const mins = (i * 15).toString().padStart(2, '0');
        zone.textContent = `:${mins}`;
        zonesContainer.appendChild(zone);
      }

      cell.appendChild(zonesContainer);
    }

    // Calculate which zone the cursor is in
    const rect = cell.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const zoneHeight = rect.height / 4;
    const zoneIndex = Math.min(3, Math.max(0, Math.floor(y / zoneHeight)));

    // Update active zone
    zonesContainer.querySelectorAll('.drop-zone').forEach((zone, i) => {
      zone.classList.toggle('active', i === zoneIndex);
    });
  },

  // Show drag hint
  showDragHint(mode) {
    let hint = document.getElementById('drag-hint');
    if (!hint) {
      hint = document.createElement('div');
      hint.id = 'drag-hint';
      hint.className = 'drag-hint';
      document.body.appendChild(hint);
    }
    hint.textContent = mode === 'copy' ? 'Copy event (Alt held)' : 'Move event (hold Alt to copy)';
    hint.classList.add('visible');
  },

  // Hide drag hint
  hideDragHint() {
    const hint = document.getElementById('drag-hint');
    if (hint) hint.classList.remove('visible');
  },

  // Calculate exact time from drop position within cell
  getTimeFromDropPosition(e, cell) {
    const rect = cell.getBoundingClientRect();
    const y = e.clientY - rect.top;

    // Get base hour from cell
    const baseHour = parseInt(cell.dataset.hour);

    // If no hour data (like in month view), use default
    if (isNaN(baseHour)) {
      return '09:00';
    }

    // Divide cell into 4 equal zones (top 25% = :00, next 25% = :15, etc.)
    const zoneHeight = rect.height / 4;
    const zoneIndex = Math.min(3, Math.max(0, Math.floor(y / zoneHeight)));
    const minutes = zoneIndex * 15;

    return `${baseHour.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  },

  // Populate category selects
  populateCategorySelects() {
    const selects = ['event-category', 'task-category'];

    selects.forEach(selectId => {
      const select = document.getElementById(selectId);
      if (!select) return;

      select.innerHTML = this.data.categories.map(cat =>
        `<option value="${cat.id}">${cat.name}</option>`
      ).join('');
    });
  },

  // Toggle theme
  toggleTheme() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    this.data.settings.theme = isDark ? 'dark' : 'light';
    Storage.save(this.data);

    // Update icon
    const icon = isDark ? 'moon' : 'sun';
    document.querySelectorAll('#theme-toggle i, #theme-toggle-small i').forEach(i => {
      i.setAttribute('data-lucide', icon);
    });
    lucide.createIcons();
  },

  // Apply saved theme
  applyTheme() {
    if (this.data.settings.theme === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  },

  // Refresh UI with new data
  refresh(data) {
    this.data = data;
    this.renderTaskBank();
    this.populateCategorySelects();
    this.closeEventPopup();
    if (typeof Recorder !== 'undefined') {
      Recorder.refresh(data);
    }
    if (typeof Analytics !== 'undefined') {
      Analytics.refresh(data);
    }
  },

  // Bind category modal events
  bindCategoryModal() {
    const modal = document.getElementById('category-modal');

    // Close buttons
    modal.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => this.closeModal('category-modal'));
    });

    // Backdrop click
    modal.querySelector('.modal-backdrop').addEventListener('click', () => {
      this.closeModal('category-modal');
    });

    // Add category button
    document.getElementById('add-category-btn').addEventListener('click', () => {
      this.addCategory();
    });

    // Enter key on input
    document.getElementById('new-category-name').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.addCategory();
      }
    });
  },

  // Open category modal
  openCategoryModal() {
    this.renderCategoryList();
    document.getElementById('category-modal').classList.remove('hidden');
    lucide.createIcons();
  },

  // Render category list in modal
  renderCategoryList() {
    const list = document.getElementById('category-list');

    list.innerHTML = this.data.categories.map(cat => `
      <div class="category-item" data-category-id="${cat.id}">
        <input type="color" class="category-color" value="${cat.color}" data-field="color">
        <input type="text" class="category-name" value="${cat.name}" data-field="name">
        <button class="category-delete" title="Delete category">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    `).join('');

    // Bind events for each category item
    list.querySelectorAll('.category-item').forEach(item => {
      const catId = item.dataset.categoryId;

      // Color change
      item.querySelector('.category-color').addEventListener('change', (e) => {
        this.updateCategory(catId, 'color', e.target.value);
      });

      // Name change
      item.querySelector('.category-name').addEventListener('change', (e) => {
        this.updateCategory(catId, 'name', e.target.value);
      });

      // Delete
      item.querySelector('.category-delete').addEventListener('click', () => {
        this.deleteCategory(catId);
      });
    });

    lucide.createIcons();
  },

  // Add new category
  addCategory() {
    const nameInput = document.getElementById('new-category-name');
    const colorInput = document.getElementById('new-category-color');

    const name = nameInput.value.trim();
    if (!name) return;

    const id = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    // Check if ID already exists
    if (this.data.categories.find(c => c.id === id)) {
      alert('A category with this name already exists');
      return;
    }

    this.data.categories.push({
      id: id,
      name: name,
      color: colorInput.value
    });

    Storage.save(this.data);
    this.renderCategoryList();
    this.populateCategorySelects();
    this.addCategoryStyle(id, colorInput.value);

    // Reset inputs
    nameInput.value = '';
    colorInput.value = '#6366F1';
  },

  // Update category
  updateCategory(catId, field, value) {
    const cat = this.data.categories.find(c => c.id === catId);
    if (!cat) return;

    cat[field] = value;
    Storage.save(this.data);
    this.populateCategorySelects();

    if (field === 'color') {
      this.addCategoryStyle(catId, value);
    }

    Calendar.refresh(this.data);
  },

  // Delete category
  deleteCategory(catId) {
    // Don't allow deleting if only one category left
    if (this.data.categories.length <= 1) {
      alert('You must have at least one category');
      return;
    }

    // Check if category is in use
    const inUse = this.data.events.some(e => e.categoryId === catId) ||
                  this.data.tasks.some(t => t.categoryId === catId);

    if (inUse) {
      if (!confirm('This category is in use. Events/tasks using it will be moved to the first category. Continue?')) {
        return;
      }

      // Move events/tasks to first available category
      const firstCat = this.data.categories.find(c => c.id !== catId);
      this.data.events.forEach(e => {
        if (e.categoryId === catId) e.categoryId = firstCat.id;
      });
      this.data.tasks.forEach(t => {
        if (t.categoryId === catId) t.categoryId = firstCat.id;
      });
    }

    this.data.categories = this.data.categories.filter(c => c.id !== catId);
    Storage.save(this.data);
    this.renderCategoryList();
    this.populateCategorySelects();
    this.renderTaskBank();
    Calendar.refresh(this.data);
  },

  // Add dynamic CSS for category
  addCategoryStyle(catId, color) {
    let styleEl = document.getElementById('dynamic-category-styles');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'dynamic-category-styles';
      document.head.appendChild(styleEl);
    }

    // Darken the base color and create gradient
    const baseColor = this.darkenColor(color, 20);
    const darkColor = this.darkenColor(color, 35);

    const css = `
      .event.category-${catId} {
        background: linear-gradient(135deg, ${baseColor} 0%, ${darkColor} 100%);
        border-left: none;
        color: #fff;
      }
    `;

    // Check if rule already exists and update, or append
    if (!styleEl.textContent.includes(`category-${catId}`)) {
      styleEl.textContent += css;
    } else {
      // Replace existing rule
      const regex = new RegExp(`\\.event\\.category-${catId}[^}]+}`, 'g');
      styleEl.textContent = styleEl.textContent.replace(regex, css.trim());
    }
  },

  // Darken a hex color
  darkenColor(hex, percent) {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.max(0, (num >> 16) - amt);
    const G = Math.max(0, ((num >> 8) & 0x00FF) - amt);
    const B = Math.max(0, (num & 0x0000FF) - amt);
    return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
  },

  // Lighten a hex color
  lightenColor(hex, percent) {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.min(255, (num >> 16) + amt);
    const G = Math.min(255, ((num >> 8) & 0x00FF) + amt);
    const B = Math.min(255, (num & 0x0000FF) + amt);
    return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
  },

  // Bind sidebar navigation
  bindSidebarNav() {
    document.querySelectorAll('.sidebar-nav .sidebar-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const view = item.dataset.view;

        // Update active state
        document.querySelectorAll('.sidebar-nav .sidebar-item').forEach(i => {
          i.classList.remove('active');
        });

        // Handle navigation
        if (view === 'analytics') {
          item.classList.add('active');
          Analytics.show();
          lucide.createIcons();
        } else if (view === 'categories') {
          this.openCategoryModal();
        }
      });
    });

    // Back to calendar button (logo click)
    document.querySelector('.sidebar-item.logo').addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('.sidebar-nav .sidebar-item').forEach(i => {
        i.classList.remove('active');
      });
      Analytics.hide();
    });

    // Settings button
    document.getElementById('settings-btn').addEventListener('click', (e) => {
      e.preventDefault();
      this.openSettingsModal();
    });

    // Settings modal
    this.bindSettingsModal();
  },

  // Bind settings modal events
  bindSettingsModal() {
    const modal = document.getElementById('settings-modal');

    // Close buttons
    modal.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => this.closeModal('settings-modal'));
    });

    // Backdrop click
    modal.querySelector('.modal-backdrop').addEventListener('click', () => {
      this.closeModal('settings-modal');
    });

    // Start hour change
    document.getElementById('setting-start-hour').addEventListener('change', (e) => {
      this.data.settings.defaultStartHour = parseInt(e.target.value);
      Storage.save(this.data);
    });

    // Week start change
    document.getElementById('setting-week-start').addEventListener('change', (e) => {
      this.data.settings.weekStartsOn = e.target.value;
      Storage.save(this.data);
      Calendar.refresh(this.data);
    });

    // Theme options
    modal.querySelectorAll('.theme-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const theme = btn.dataset.theme;
        this.setTheme(theme);
        this.updateThemeButtons();
      });
    });

    // Manage categories button
    document.getElementById('manage-categories-btn').addEventListener('click', () => {
      this.closeModal('settings-modal');
      this.openCategoryModal();
    });

    // Clear all data button
    document.getElementById('clear-data-btn').addEventListener('click', () => {
      if (confirm('Are you sure you want to delete ALL data?\n\nThis will permanently remove:\n- All events\n- All favorites\n- All categories\n- All settings\n\nThis cannot be undone!')) {
        if (confirm('This is your last chance. Really delete everything?')) {
          this.clearAllData();
        }
      }
    });
  },

  // Clear all data and reset app
  clearAllData() {
    // Clear localStorage
    localStorage.removeItem('calendar_data');
    localStorage.removeItem('calendar_recorder');

    // Reload the page to start fresh
    window.location.reload();
  },

  // Show import choice dialog
  showImportChoice(importedData) {
    return new Promise((resolve) => {
      const existingCount = this.data.events.length;
      const importedCount = importedData.events.length;

      const message = `How would you like to import?\n\n` +
        `Current: ${existingCount} events\n` +
        `File: ${importedCount} events\n\n` +
        `• MERGE - Add missing events (recommended)\n` +
        `• REPLACE - Delete all current data and use file\n` +
        `• CANCEL - Don't import`;

      const choice = prompt(message + '\n\nType: merge, replace, or cancel', 'merge');

      if (choice === null || choice.toLowerCase() === 'cancel') {
        resolve('cancel');
      } else if (choice.toLowerCase() === 'replace') {
        if (confirm('This will DELETE all current events. Are you sure?')) {
          resolve('replace');
        } else {
          resolve('cancel');
        }
      } else {
        resolve('merge');
      }
    });
  },

  // Open settings modal
  openSettingsModal() {
    // Populate current values
    document.getElementById('setting-start-hour').value = this.data.settings.defaultStartHour || 6;
    document.getElementById('setting-week-start').value = this.data.settings.weekStartsOn || 'monday';
    this.updateThemeButtons();

    document.getElementById('settings-modal').classList.remove('hidden');
    lucide.createIcons();
  },

  // Update theme button states
  updateThemeButtons() {
    const isDark = document.body.classList.contains('dark');
    document.querySelectorAll('.theme-option').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === (isDark ? 'dark' : 'light'));
    });
  },

  // Set theme
  setTheme(theme) {
    if (theme === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    this.data.settings.theme = theme;
    Storage.save(this.data);
  }
};
