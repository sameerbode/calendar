// Recorder Module - Time tracking with Spotify-style UI

const Recorder = {
  isRunning: false,
  isPaused: false,
  startTime: null,
  pausedTime: 0,
  intervalId: null,
  barIntervalId: null,

  // Initialize recorder
  init(data) {
    this.data = data;
    this.bindEvents();
    this.populateCategories();
    this.restore();
  },

  // Bind recorder events
  bindEvents() {
    document.getElementById('recorder-play').addEventListener('click', () => {
      if (!this.isRunning) {
        this.start();
      } else if (this.isPaused) {
        this.resume();
      } else {
        this.pause();
      }
    });

    document.getElementById('recorder-stop').addEventListener('click', () => {
      this.stop();
    });

    // Save recording modal
    const modal = document.getElementById('recording-modal');

    modal.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => this.closeModal());
    });

    modal.querySelector('.modal-backdrop').addEventListener('click', () => {
      this.closeModal();
    });

    document.getElementById('recording-discard').addEventListener('click', () => {
      if (confirm('Discard this recording?')) {
        this.closeModal();
      }
    });

    document.getElementById('recording-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveRecording();
    });
  },

  // Populate category dropdowns
  populateCategories() {
    const recorderCat = document.getElementById('recorder-category');
    const recordingCat = document.getElementById('recording-category');

    if (recorderCat) {
      recorderCat.innerHTML = this.data.categories.map(cat =>
        `<option value="${cat.id}" data-color="${cat.color}">${cat.name}</option>`
      ).join('');
      // Update dot color on change
      recorderCat.addEventListener('change', () => this.updateCategoryDot());
      this.updateCategoryDot();
    }

    if (recordingCat) {
      recordingCat.innerHTML = this.data.categories.map(cat =>
        `<option value="${cat.id}">${cat.name}</option>`
      ).join('');
    }
  },

  // Update category dot color
  updateCategoryDot() {
    const select = document.getElementById('recorder-category');
    if (!select) return;
    const selected = select.options[select.selectedIndex];
    const color = selected?.dataset?.color || '#3B82F6';
    select.style.background = color;
  },

  // Start recording
  start() {
    this.isRunning = true;
    this.isPaused = false;
    this.startTime = Date.now();
    this.pausedTime = 0;
    this.actualStartTime = new Date();

    this.save();
    this.tick();

    // Update UI
    this.updatePlayButton('pause');
    document.getElementById('recorder-stop').disabled = false;
    document.getElementById('recorder').classList.add('recording');
    document.getElementById('recorder').classList.remove('paused');

    // Update every second
    this.intervalId = setInterval(() => this.tick(), 1000);

    // Animate progress bar
    this.animateBar();

    // Expand drawer if collapsed
    document.getElementById('task-drawer').classList.add('expanded');
  },

  // Pause recording
  pause() {
    if (!this.isRunning || this.isPaused) return;

    this.isPaused = true;
    this.pausedTime += Date.now() - this.startTime;
    this.startTime = null;

    clearInterval(this.intervalId);
    clearInterval(this.barIntervalId);
    this.save();

    // Update UI
    document.getElementById('recorder').classList.add('paused');
    this.updatePlayButton('play');
  },

  // Resume recording
  resume() {
    if (!this.isRunning || !this.isPaused) return;

    this.isPaused = false;
    this.startTime = Date.now();

    this.intervalId = setInterval(() => this.tick(), 1000);
    this.animateBar();
    this.save();

    // Update UI
    document.getElementById('recorder').classList.remove('paused');
    this.updatePlayButton('pause');
  },

  // Stop recording and show save modal
  stop() {
    if (!this.isRunning) return;

    const elapsed = this.getElapsed();
    const endTime = new Date();

    clearInterval(this.intervalId);
    clearInterval(this.barIntervalId);

    // Prepare save modal with data
    const name = document.getElementById('recorder-name').value || '';
    const notes = document.getElementById('recorder-notes').value || '';
    const category = document.getElementById('recorder-category').value;

    document.getElementById('recording-title').value = name;
    document.getElementById('recording-category').value = category;
    document.getElementById('recording-date').value = this.formatDate(this.actualStartTime);
    document.getElementById('recording-start').value = this.formatTime(this.actualStartTime);
    document.getElementById('recording-end').value = this.formatTime(endTime);
    document.getElementById('recording-notes').value = notes;

    // Show modal
    document.getElementById('recording-modal').classList.remove('hidden');
    lucide.createIcons();

    // Reset recorder state
    this.isRunning = false;
    this.isPaused = false;
    this.startTime = null;
    this.pausedTime = 0;
    this.clear();
    this.resetUI();
  },

  // Save recording as event
  saveRecording() {
    const title = document.getElementById('recording-title').value;
    const date = document.getElementById('recording-date').value;
    const startTime = document.getElementById('recording-start').value;
    const endTime = document.getElementById('recording-end').value;
    const category = document.getElementById('recording-category').value;
    const notes = document.getElementById('recording-notes').value;

    const event = Events.create({
      title: title,
      start: `${date}T${startTime}:00`,
      end: `${date}T${endTime}:00`,
      categoryId: category,
      recurring: { type: 'none' },
      notes: notes,
      tracked: true // Mark as tracked/recorded
    });

    this.data = Events.add(this.data, event);
    Storage.save(this.data);
    Calendar.refresh(this.data);

    this.closeModal();
  },

  // Close save modal
  closeModal() {
    document.getElementById('recording-modal').classList.add('hidden');
  },

  // Get elapsed time in ms
  getElapsed() {
    let elapsed = this.pausedTime;
    if (this.startTime && !this.isPaused) {
      elapsed += Date.now() - this.startTime;
    }
    return elapsed;
  },

  // Update display
  tick() {
    const elapsed = this.getElapsed();
    document.getElementById('recorder-time').textContent = this.formatElapsed(elapsed);
  },

  // Animate progress bar (visual only - smooth wave)
  animateBar() {
    const bar = document.getElementById('recorder-bar');
    let width = 0;
    let direction = 1;

    this.barIntervalId = setInterval(() => {
      width += direction * 0.5;
      if (width >= 100) direction = -1;
      if (width <= 0) direction = 1;
      bar.style.width = `${width}%`;
    }, 50);
  },

  // Update play button icon
  updatePlayButton(icon) {
    const playBtn = document.getElementById('recorder-play');
    playBtn.innerHTML = `<i data-lucide="${icon}"></i>`;
    lucide.createIcons();
  },

  // Reset UI to idle state
  resetUI() {
    document.getElementById('recorder').classList.remove('recording', 'paused');
    document.getElementById('recorder-time').textContent = '00:00:00';
    document.getElementById('recorder-bar').style.width = '0%';
    document.getElementById('recorder-name').value = '';
    document.getElementById('recorder-notes').value = '';
    document.getElementById('recorder-stop').disabled = true;
    this.updatePlayButton('play');
  },

  // Format milliseconds to HH:MM:SS
  formatElapsed(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [
      hours.toString().padStart(2, '0'),
      minutes.toString().padStart(2, '0'),
      seconds.toString().padStart(2, '0')
    ].join(':');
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

  // Save state to localStorage
  save() {
    const state = {
      isRunning: this.isRunning,
      isPaused: this.isPaused,
      startTime: this.startTime,
      pausedTime: this.pausedTime,
      actualStartTime: this.actualStartTime ? this.actualStartTime.toISOString() : null,
      name: document.getElementById('recorder-name')?.value || '',
      notes: document.getElementById('recorder-notes')?.value || '',
      category: document.getElementById('recorder-category')?.value || ''
    };
    localStorage.setItem('calendar_recorder', JSON.stringify(state));
  },

  // Restore state from localStorage
  restore() {
    try {
      const saved = localStorage.getItem('calendar_recorder');
      if (!saved) return;

      const state = JSON.parse(saved);
      if (!state.isRunning) return;

      this.isRunning = state.isRunning;
      this.isPaused = state.isPaused;
      this.startTime = state.startTime;
      this.pausedTime = state.pausedTime;
      this.actualStartTime = state.actualStartTime ? new Date(state.actualStartTime) : new Date();

      // Restore field values
      if (state.name) {
        document.getElementById('recorder-name').value = state.name;
      }
      if (state.notes) {
        document.getElementById('recorder-notes').value = state.notes;
      }
      if (state.category) {
        document.getElementById('recorder-category').value = state.category;
        this.updateCategoryDot();
      }

      // Update UI for restored state
      document.getElementById('recorder').classList.add('recording');
      document.getElementById('recorder-stop').disabled = false;
      this.tick();

      if (this.isPaused) {
        document.getElementById('recorder').classList.add('paused');
        this.updatePlayButton('play');
      } else {
        this.updatePlayButton('pause');
        this.intervalId = setInterval(() => this.tick(), 1000);
        this.animateBar();
      }

      // Expand drawer
      document.getElementById('task-drawer').classList.add('expanded');
    } catch (e) {
      console.error('Error restoring recorder:', e);
      this.clear();
    }
  },

  // Clear localStorage
  clear() {
    localStorage.removeItem('calendar_recorder');
  },

  // Update data reference
  refresh(data) {
    this.data = data;
    this.populateCategories();
  }
};
