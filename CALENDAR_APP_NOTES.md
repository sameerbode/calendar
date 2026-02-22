# Calendar App Project Notes

## Goal
Build/find a calendar app to track daily activities, plan ahead for high productivity, accessible from any device anytime.

---

## Existing Tools to Try

### Top Recommendations

| Tool | Best For | Free Tier | Platforms |
|------|----------|-----------|-----------|
| **Notion Calendar** | All-in-one planning + notes | Yes | Web, iOS, Android, Desktop |
| **Google Calendar** | Simple, reliable, integrations | Yes | Web, iOS, Android |
| **Todoist + Google Cal** | Task-focused productivity | Yes | Web, iOS, Android, Desktop |
| **Fantastical** | Beautiful UI, natural language | Limited | iOS, Mac, Web |
| **Structured** | Visual time blocking | Yes | iOS, Mac, Web |
| **Morgen** | Multiple calendar sync + tasks | Yes | Web, iOS, Android, Desktop |
| **Amie** | Modern UI, scheduling links | Yes | Web, Mac, iOS |
| **Motion** | AI auto-scheduling | Paid ($19/mo) | Web, iOS, Mac |

### Productivity-Focused Options
- **Sunsama** - Daily planning ritual, time boxing ($20/mo)
- **Reclaim.ai** - AI scheduling for habits + tasks (free tier)
- **Akiflow** - Command bar + time blocking ($15/mo)

---

## Feedback After Trying

### Tool 1: Reclaim.ai
- **Liked:** (none noted)
- **Didn't Like:**
  - Confusing interface
  - No clear/easy way to enter meetings that aren't on a calendar yet
  - Felt overly complex
- **Missing Features:**
  - Simple "create task and drag to time slot" workflow
  - Mark task across multiple days easily

### Tool 2: Structured
- **Liked:** (visual approach implied)
- **Didn't Like:**
  - Recurring/repeat events locked behind paywall
- **Missing Features:**
  - Free recurring events

### Tool 3: _______________
- **Liked:**
- **Didn't Like:**
- **Missing Features:**

---

## Feature Wishlist (For Custom Build)

### Must-Haves
- [ ] Cross-device sync (PWA)
- [ ] Daily, weekly, monthly views
- [ ] Task/event creation with categories
- [ ] Color coding
- [ ] Recurring events
- [ ] Offline support

### Productivity Features
- [ ] Time blocking
- [ ] Daily top 3 priorities
- [ ] Pomodoro timer
- [ ] Habit tracking
- [ ] Daily/weekly review prompts

### Analytics
- [ ] Time spent by category
- [ ] Productivity trends
- [ ] Goal completion tracking

### Nice-to-Haves
- [ ] Natural language input ("Meeting tomorrow at 3pm")
- [ ] Templates for routine days
- [ ] Dark mode
- [ ] Widgets
- [ ] Calendar integrations (Google, Outlook)

---

## Tech Stack (If Building Custom)

**Recommended: Progressive Web App (PWA)**
- Frontend: React or Vue.js
- Backend: Firebase or Supabase (real-time sync, auth)
- Hosting: Vercel or Firebase Hosting
- Styling: Tailwind CSS

---

## Decision Log

| Date | Decision | Reason |
|------|----------|--------|
| 2026-02-06 | Tried Reclaim & Structured | User feedback: Reclaim confusing, Structured paywalls recurring |
| 2026-02-06 | Decided to build custom | Existing tools don't meet needs |
| 2026-02-06 | JSON-based storage | No server/database needed, portable via download/upload |
| 2026-02-06 | Vanilla JS + Tailwind | Simple, no build tools, modern look |

---

## Build Plan

**See: [BUILD_PLAN.md](./BUILD_PLAN.md)** for full implementation details.

---

*Last Updated: 2026-02-06*
