# Calendar App Roadmap

## Completed Features

- [x] Week/Day/Month views
- [x] Event creation, editing, deletion
- [x] Event detail popup with stats
- [x] Categories with custom colors
- [x] Favorites (task templates, drag to calendar)
- [x] Drag & drop events (move with click, copy with Alt)
- [x] Spotify-style time recorder
- [x] Analytics dashboard (stats, charts, activity)
- [x] JSON export/import (cross-device portability)
- [x] Dark/light theme
- [x] Settings (start hour, week start, theme)
- [x] Clear all data option
- [x] localStorage persistence
- [x] Solid color event blocks with hover expand

---

## Potential Next Features

### Small Effort
- [ ] **PWA install** - Make it installable on phone/desktop
- [ ] **Keyboard shortcuts** - n: new event, t: today, arrows: navigate
- [ ] **Print view** - Clean printable weekly/monthly view

### Medium Effort
- [ ] **Search events** - Find events by title/notes
- [ ] **Recurring events** - Actually generate repeated events
- [ ] **Notifications** - Browser reminders before events
- [ ] **Drag to resize** - Change event duration by dragging edges
- [ ] **Multi-day events** - Events spanning multiple days
- [ ] **Undo/redo** - Revert accidental changes

### Large Effort
- [ ] **Goals tracking** - Set weekly hour targets per category
- [ ] **Calendar sharing** - Share via link/QR code
- [ ] **Sync with Google Calendar** - Import/export .ics files

---

## PWA Implementation Steps

### 1. Update manifest.json
- Add all required fields (name, icons, start_url, display, theme_color)
- Add multiple icon sizes (192x192, 512x512)

### 2. Create Service Worker (sw.js)
- Cache static assets (HTML, CSS, JS)
- Handle offline fallback
- Cache-first strategy for assets

### 3. Register Service Worker
- Add registration code in app.js
- Handle updates gracefully

### 4. Add Install Prompt
- Listen for `beforeinstallprompt` event
- Show custom install button/banner
- Track installation

### 5. Create App Icons
- 192x192 PNG for Android
- 512x512 PNG for splash screens
- Apple touch icon for iOS

### 6. Add Meta Tags
- apple-mobile-web-app-capable
- apple-mobile-web-app-status-bar-style
- theme-color

### 7. Test
- Lighthouse PWA audit
- Test on mobile devices
- Test offline functionality

---

## Notes

- Data is stored in localStorage (browser-specific)
- JSON export/import for cross-device transfer
- No server/database required
