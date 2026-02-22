# Calendar App Build Plan

## Overview
A sleek, modern calendar PWA with JSON-based portable data. No server, no accounts - just a beautiful tool that makes planning feel effortless.

---

## Core Concept

```
User Experience Flow:
┌──────────────────────────────────────────────────────────────┐
│  Open app → See your week → Click to add                    │
│  Drag to move → Color code → Download backup                │
│  New device? Upload JSON → Everything's back                │
└──────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| **Structure** | HTML5 | Simple, works everywhere |
| **Styling** | Tailwind CSS (CDN) | Modern, sharp look with minimal code |
| **Logic** | Vanilla JavaScript | No build tools, just open and run |
| **Storage** | localStorage + JSON export | Auto-saves + portable backup |
| **Icons** | Lucide Icons (CDN) | Clean, modern icon set |

**No npm, no build step, no server needed.**

---

## UI Design Principles

1. **Clean & Minimal** - Lots of whitespace, no clutter
2. **Color-First** - Tags and categories are vibrant, visually distinct
3. **Micro-interactions** - Smooth hover states, subtle animations
4. **Dark/Light Mode** - Toggle based on preference
5. **Mobile-First** - Works great on phone, scales up to desktop

---

## Features (MVP)

### Phase 1: Core Calendar
- [ ] Week view (primary view)
- [ ] Day view
- [ ] Month view (overview)
- [ ] Click time slot → Quick add event (modal)
- [ ] Drag and drop to reschedule
- [ ] Resize events to change duration

### Phase 2: Events & Tasks
- [ ] Event creation with title, time, description
- [ ] Color-coded categories (Work, Personal, Health, etc.)
- [ ] Multi-day events (span across days)
- [ ] Recurring events (daily, weekly, monthly, custom)
- [ ] Mark as complete (for tasks)
- [ ] **Task Bank (bottom drawer)**
  - [ ] Create tasks in Task Bank
  - [ ] Drag task to calendar time slot
  - [ ] Click task to assign multiple days (checkboxes)
  - [ ] Tasks persist in bank for reuse

### Phase 3: Data & Portability
- [ ] Auto-save to localStorage
- [ ] Download as JSON (one-click backup)
- [ ] Upload JSON to restore (drag-drop or file picker)
- [ ] JSON includes: events, tags, settings, view preferences

### Phase 4: Polish
- [ ] Dark/Light mode toggle
- [ ] Today indicator (highlighted)
- [ ] Current time line (red line showing "now")
- [ ] Keyboard shortcuts (n: new event, t: today, arrows: navigate)
- [ ] PWA manifest (installable on devices)

---

## File Structure

```
/Calender
├── index.html          # Main app shell
├── css/
│   └── styles.css      # Custom styles (Tailwind via CDN)
├── js/
│   ├── app.js          # Main app initialization
│   ├── calendar.js     # Calendar grid/view logic
│   ├── events.js       # Event CRUD operations
│   ├── tasks.js        # Task Bank logic
│   ├── storage.js      # localStorage + JSON import/export
│   └── ui.js           # Modals, drag-drop, sidebar, drawer
├── data/
│   └── sample.json     # Example data structure
└── manifest.json       # PWA manifest
```

---

## JSON Data Structure

```json
{
  "version": "1.0",
  "settings": {
    "theme": "dark",
    "weekStartsOn": "monday",
    "defaultView": "week"
  },
  "categories": [
    { "id": "work", "name": "Work", "color": "#3B82F6" },
    { "id": "personal", "name": "Personal", "color": "#10B981" },
    { "id": "health", "name": "Health", "color": "#F59E0B" },
    { "id": "project", "name": "Project", "color": "#8B5CF6" }
  ],
  "tasks": [
    {
      "id": "task_001",
      "title": "Gym session",
      "categoryId": "health",
      "assignedDays": ["mon", "wed", "fri"],
      "defaultDuration": 60
    }
  ],
  "events": [
    {
      "id": "evt_001",
      "title": "Team Meeting",
      "start": "2026-02-06T10:00:00",
      "end": "2026-02-06T11:00:00",
      "categoryId": "work",
      "recurring": { "type": "weekly", "days": ["fri"] },
      "completed": false,
      "notes": ""
    }
  ]
}
```

**Note:** Tasks live in "Task Bank" and can be:
- Dragged to specific time slots (becomes an event)
- Assigned to multiple days via checkboxes (appears on those days)

---

## UI Mockup (Text)

**Inspiration:** Dribbble dark calendar UI (see `dribbble calender 1.png`)

```
┌─────────────────────────────────────────────────────────────────────────┐
│ ☰│  March 2025              ‹ Today ›        Week ▼     + Add       👤 │
├──┼──────────────────────────────────────────────────────────────────────┤
│📅│    Mon 10    Tue 11    Wed 12    Thu 13    Fri 14    Sat 15    Sun │
│📊│  ──────────────────────────────────────────────────────────────────  │
│📥│ 9am  ┌────────────┐                                                  │
│  │      │ Fintech    │    ┌───────────┐                                 │
│  │10am  │ Project    │    │Design Team│   ┌───────────────┐             │
│  │      └────────────┘    │ Meeting   │   │Fintech Develop│             │
│  │11am       ┌──────────┐ └───────────┘   └───────────────┘             │
│  │           │Lunch w/  │                                               │
│  │12pm       │Chris     │         ┌──────────────────┐                  │
│  │           └──────────┘         │Fintech Meeting   │                  │
│  │ 1pm                            └──────────────────┘                  │
│  │                 ┌──────────┐                                         │
│⚙️│ 2pm             │ Design   │              ┌───────────┐               │
│  │                 │ Team Mtg │              │Freelance  │               │
│  │ 3pm             └──────────┘              └───────────┘               │
├──┴──────────────────────────────────────────────────────────────────────┤
│ ▲ Tasks                                                          ◐  ⋮  │
├─────────────────────────────────────────────────────────────────────────┤
│  [● Gym] [● Weekly Review] [● Call Mom]                    [+ New Task] │
│  Drag to calendar · Click task to set days                              │
└─────────────────────────────────────────────────────────────────────────┘

Key:
  ◐  = Theme toggle (dark/light)
  ⋮  = Data menu (Download / Upload) - subtle dropdown
```

## UI Design Decisions

| Element | Design Choice |
|---------|---------------|
| **Theme** | Dark mode default (matches Dribbble reference) |
| **Sidebar** | Icon-only collapsible, expands on hover/click |
| **Calendar** | Week view primary, clean subtle grid lines |
| **Task Bank** | Bottom drawer - slides up, drag tasks to calendar |
| **Download/Upload** | Hidden in ⋮ menu (blends in, not prominent) |
| **Event colors** | Muted but distinct (teal, gold, burgundy, purple) |
| **Interactions** | Click slot to add, drag to move, click task to assign days |

---

## Build Order

1. **HTML skeleton + Tailwind setup** - Dark theme base layout
2. **Collapsible sidebar** - Icon-only, expands on hover
3. **Calendar grid (week view)** - Time slots, day columns
4. **Event display** - Render events on grid with colors
5. **Quick add modal** - Click slot → form → save
6. **localStorage** - Auto-save/load
7. **Bottom drawer (Task Bank)** - Slide-up panel with tasks
8. **Task creation & drag-drop** - Create tasks, drag to calendar
9. **Task day assignment** - Click task to mark multiple days
10. **Categories** - Color picker, category management
11. **Recurring events** - Repeat logic
12. **Multi-day events** - Span across day columns
13. **Data menu (⋮)** - Subtle dropdown with Download/Upload
14. **Day & Month views** - Additional views
15. **Theme toggle + polish** - Dark/light switch, animations
16. **PWA manifest** - Make installable

---

## Verification

After each phase:
1. Open `index.html` in browser
2. Test the new feature manually
3. Check mobile responsiveness (browser dev tools)
4. Verify data persists after refresh (localStorage)
5. Test JSON download → clear localStorage → upload → verify restore

---

## Status

**Status:** Ready to build - awaiting approval

*Last Updated: 2026-02-06*
