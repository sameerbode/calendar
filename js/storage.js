// Storage Module - Handles localStorage and JSON import/export

const Storage = {
  STORAGE_KEY: 'calendar_data',

  // Default data structure
  getDefaultData() {
    return {
      version: '1.0',
      settings: {
        theme: 'dark',
        weekStartsOn: 'monday',
        defaultView: 'week',
        defaultStartHour: 6
      },
      categories: [
        { id: 'work', name: 'Work', color: '#3B82F6' },
        { id: 'personal', name: 'Personal', color: '#10B981' },
        { id: 'health', name: 'Health', color: '#F59E0B' },
        { id: 'project', name: 'Project', color: '#8B5CF6' }
      ],
      tasks: [],
      events: []
    };
  },

  // Load data from localStorage
  load() {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.error('Error loading data:', e);
    }
    return this.getDefaultData();
  },

  // Save data to localStorage
  save(data) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('Error saving data:', e);
      return false;
    }
  },

  // Export data as JSON file download
  exportJSON(data) {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `calendar-backup-${this.getDateString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  // Import data from JSON file
  importJSON(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);

          // Validate structure
          if (!data.version || !data.events || !data.categories) {
            reject(new Error('Invalid calendar data format'));
            return;
          }

          resolve(data);
        } catch (err) {
          reject(new Error('Failed to parse JSON file'));
        }
      };

      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  },

  // Merge imported data with existing data
  mergeData(existingData, importedData) {
    const merged = {
      version: existingData.version,
      settings: existingData.settings, // Keep current device settings
      categories: this.mergeArrayById(existingData.categories, importedData.categories),
      tasks: this.mergeArrayById(existingData.tasks || [], importedData.tasks || []),
      events: this.mergeEvents(existingData.events, importedData.events)
    };

    return merged;
  },

  // Merge arrays by ID, keeping both if different
  mergeArrayById(existing, imported) {
    const merged = [...existing];
    const existingIds = new Set(existing.map(item => item.id));

    imported.forEach(item => {
      if (!existingIds.has(item.id)) {
        merged.push(item);
      }
    });

    return merged;
  },

  // Merge events intelligently
  mergeEvents(existingEvents, importedEvents) {
    const merged = [...existingEvents];
    const existingIds = new Set(existingEvents.map(e => e.id));

    let addedCount = 0;

    importedEvents.forEach(event => {
      if (!existingIds.has(event.id)) {
        merged.push(event);
        addedCount++;
      }
    });

    // Store the count for UI feedback
    this._lastMergeAddedCount = addedCount;

    return merged;
  },

  // Get count of events added in last merge
  getLastMergeCount() {
    return this._lastMergeAddedCount || 0;
  },

  // Helper: Get date string for filename
  getDateString() {
    const now = new Date();
    return now.toISOString().split('T')[0];
  },

  // Clear all data
  clear() {
    localStorage.removeItem(this.STORAGE_KEY);
  }
};
