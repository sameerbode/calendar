// Tasks Module - Handles Task Bank operations

const Tasks = {
  // Generate unique ID
  generateId() {
    return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  },

  // Create new task
  create(taskData) {
    return {
      id: this.generateId(),
      title: taskData.title,
      categoryId: taskData.categoryId || 'personal',
      assignedDays: taskData.assignedDays || [],
      defaultDuration: taskData.defaultDuration || 60
    };
  },

  // Add task to data
  add(data, task) {
    data.tasks.push(task);
    return data;
  },

  // Update existing task
  update(data, taskId, updates) {
    const index = data.tasks.findIndex(t => t.id === taskId);
    if (index !== -1) {
      data.tasks[index] = { ...data.tasks[index], ...updates };
    }
    return data;
  },

  // Delete task
  delete(data, taskId) {
    data.tasks = data.tasks.filter(t => t.id !== taskId);
    return data;
  },

  // Get task by ID
  getById(data, taskId) {
    return data.tasks.find(t => t.id === taskId);
  },

  // Get all tasks
  getAll(data) {
    return data.tasks || [];
  },

  // Get tasks assigned to a specific day
  getForDay(data, dayName) {
    return data.tasks.filter(task =>
      task.assignedDays && task.assignedDays.includes(dayName)
    );
  },

  // Convert task to event (when dragged to calendar)
  toEvent(task, date, startTime) {
    // Build local datetime strings (not UTC)
    const startDateTime = `${date}T${startTime}:00`;

    // Calculate end time
    const [hours, minutes] = startTime.split(':').map(Number);
    const endMinutes = hours * 60 + minutes + task.defaultDuration;
    const endHours = Math.floor(endMinutes / 60);
    const endMins = endMinutes % 60;
    const endTime = `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;
    const endDateTime = `${date}T${endTime}:00`;

    return Events.create({
      title: task.title,
      start: startDateTime,
      end: endDateTime,
      categoryId: task.categoryId,
      recurring: { type: 'none' },
      notes: `Created from task: ${task.title}`
    });
  },

  // Get category for task
  getCategory(data, task) {
    return data.categories.find(c => c.id === task.categoryId) || data.categories[0];
  }
};
