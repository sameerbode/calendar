// App Module - Main application entry point

const App = {
  data: null,

  // Initialize the application
  init() {
    // Load data from storage
    this.data = Storage.load();

    // Initialize all modules
    Calendar.init(this.data);
    UI.init(this.data);
    Recorder.init(this.data);
    Analytics.init(this.data);

    // Initialize Lucide icons
    lucide.createIcons();
  }
};

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
