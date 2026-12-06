# UH Sugar Land Student Center Website

Developer documentation for the UH Sugar Land Student Center course project: a multi-page website (HTML, CSS, JavaScript) with a Node.js + Express backend that handles room bookings.

---

## 1. Overview

The site lets students learn about the new Student Center, read FAQs, and reserve one of five rooms. The frontend is static HTML/CSS/JS. The backend is a small REST API that validates booking requests, checks room availability, and stores bookings in memory.

| Layer    | Technology                               | Folder      |
|----------|------------------------------------------|-------------|
| Frontend | HTML5, CSS3, vanilla JavaScript (no build step) | `frontend/` |
| Backend  | Node.js, Express 4, `cors`               | `backend/`  |

## 2. Project structure

```
uh-sugarland-student-center/
├── README.md                  <- this file
├── frontend/
│   ├── index.html             Homepage: hero image, embedded video, Developer Contact
│   ├── faq.html               FAQ page (5 collapsible items)
│   ├── booking.html           Room booking form + current bookings table
│   ├── reference.html         References page (AI prompts + sources)
│   ├── images/
│   │   └── cullen-building.png  Homepage photo
│   ├── css/
│   │   └── styles.css         All styling (responsive, focus styles, reduced-motion)
│   └── js/
│       ├── main.js            Builds the navigation menu + footer year on every page
│       ├── faq.js             Accordion behavior for the FAQ
│       └── booking.js         Form validation, API calls, result messages
└── backend/
    ├── package.json           Dependencies and the `npm start` script
    └── app.js              Express app: rooms, bookings, validation, conflict check
```

## 3. Architecture

```
 Browser (frontend/)                          Node.js server (backend/)
 ┌────────────────────────┐   fetch (JSON)    ┌──────────────────────────┐
 │ booking.html           │ ───────────────►  │ Express  :3000           │
 │  └─ js/booking.js      │  GET  /api/rooms  │  ├─ GET  /api/rooms      │
 │     client validation  │  GET  /api/bookings│ ├─ GET  /api/bookings   │
 │     shows result       │  POST /api/bookings│ └─ POST /api/bookings   │
 │                        │ ◄───────────────   │     server validation   │
 └────────────────────────┘   JSON response   │     conflict check      │
                                              │  in-memory `bookings[]`  │
                                              └──────────────────────────┘
```

- The frontend and backend are separate: the frontend is opened directly from disk (or any static server) and calls the API at `http://localhost:3000`.
- The backend enables CORS (`cors()`), so requests from a different origin (for example `file://` or `localhost:5000`) are allowed.
- Validation happens twice: in the browser for fast feedback, and on the server because client checks can be bypassed.

## 4. Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer (includes `npm`)
- A modern web browser (Chrome, Edge, Firefox, Safari)

Check your install:
```
node --version
npm --version
```

## 5. How to run the app

### Step 1: Start the backend
```
cd backend
npm install
npm start
```
You should see: `API running at http://localhost:3000`. Leave this terminal open.

To use a different port: `PORT=4000 npm start` (macOS/Linux) or `set PORT=4000 && npm start` (Windows cmd). If you change it, also update the `API` constant at the top of `frontend/js/booking.js`.

### Step 2: Open the frontend
Choose one:

- **Simplest:** double-click `frontend/index.html` to open it in your browser.
- **Local static server (recommended):** in a second terminal run
  ```
  cd frontend
  npx serve
  ```
  then open the URL it prints (usually `http://localhost:3000` or `http://localhost:5000`; if it conflicts with the backend port, use `npx serve -l 5000`).

### Step 3: Try it
1. Open **Book a Room**.
2. Pick a room, a date (today or later), a start/end time between 8:00 AM and 10:00 PM, and attendees.
3. Submit. You get a green confirmation, and the booking appears in the **Current bookings** table.
4. Submit the same room, date, and an overlapping time again. You get a red decline message.
5. Stop and restart the backend: bookings are cleared (they are not permanent by design).

## 6. Frontend documentation

### Pages
| Page | Requirement covered | Notes |
|------|---------------------|-------|
| `index.html` | Homepage, dynamic navigation menu, Developer Contact, multimedia | Hero image (`images/cullen-building.png`), embedded YouTube video (`iframe`). |
| `faq.html` | FAQ with 5 collapsible items | Each question is a `<button aria-expanded>`; `faq.js` toggles the answer. |
| `booking.html` | Booking form with validation for 5 rooms | Rooms are loaded from `GET /api/rooms`. |
| `reference.html` | Reference page with AI prompts | Add the prompts you used here. |

### Scripts
- **`main.js`**: holds the `MENU` array (label + link). On load it renders the header and navigation into `<header id="site-header">`, marks the current page with `aria-current="page"`, wires the mobile "Menu" button, and fills the footer year. To add a page, add one entry to `MENU` and create the HTML file.
- **`faq.js`**: for each `.faq-q` button, toggles `aria-expanded` and the `hidden` attribute on the linked answer.
- **`booking.js`**: loads rooms and bookings, validates fields, posts the booking, and displays the server's message.

### Client-side validation rules (`booking.js`)
| Field | Rule |
|-------|------|
| Full name | At least 2 characters |
| UH email | Must match `@uh.edu` or `@cougarnet.uh.edu` |
| Room | Must be selected |
| Date | Required, today or later (`min` is set to today's local date) |
| Start time | Required, between 08:00 and 21:59 |
| End time | Required, after start time, no later than 22:00 |
| Attendees | Whole number, at least 1, not above the selected room's capacity |
| Purpose | Optional, max 200 characters |

Errors appear under each field (`role="alert"`), the field gets a red border and `aria-invalid="true"`, and focus moves to the first invalid field on submit. Fields are checked on blur and re-checked as the user types once they are invalid.

### Styling and UI practices
- Single stylesheet `css/styles.css` with CSS variables (UH red `#c8102e`) for colors.
- Responsive layout (menu collapses under 680px, grids stack on small screens).
- Visible keyboard focus, labelled form fields, alt text on images, `prefers-reduced-motion` respected.

## 7. Backend documentation

### Data
Rooms are defined in `backend/app.js`:

| id | Name | Capacity |
|----|------|----------|
| `study-1` | Cougar Study Room | 6 |
| `meet-2` | Houston Meeting Room | 10 |
| `collab-3` | Collaboration Lab | 12 |
| `quiet-4` | Quiet Room | 2 |
| `event-5` | Event Hall | 40 |

Bookings are stored in the `bookings` array (a JavaScript object in memory). Data is lost when the server stops.

### API reference
Base URL: `http://localhost:3000`

#### `GET /api/rooms`
Returns all rooms.
```json
[{ "id": "study-1", "name": "Cougar Study Room", "capacity": 6 }, ...]
```

#### `GET /api/bookings`
Returns all bookings. Optional query filters: `roomId`, `date` (`YYYY-MM-DD`).
```
GET /api/bookings?roomId=study-1&date=2026-12-10
```

#### `POST /api/bookings`
Request body (JSON):
```json
{
  "name": "Alex Cougar",
  "email": "alex@cougarnet.uh.edu",
  "roomId": "study-1",
  "date": "2026-12-10",
  "start": "14:00",
  "end": "15:30",
  "attendees": 4,
  "purpose": "Group project"
}
```

| Status | Meaning | Body |
|--------|---------|------|
| `201` | Booking confirmed | `{ "success": true, "message": "...", "booking": { ... } }` |
| `400` | Validation failed | `{ "success": false, "message": "...", "errors": { "email": "..." } }` |
| `409` | Room already booked for an overlapping time | `{ "success": false, "message": "..." }` |

Quick test with curl:
```
curl -X POST http://localhost:3000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{"name":"Alex Cougar","email":"alex@uh.edu","roomId":"study-1","date":"2030-01-10","start":"14:00","end":"15:00","attendees":3}'
```

### Availability logic
Two bookings conflict when they are for the same room and date and their times overlap:
```js
b.start < existing.end && b.end > existing.start
```
Back-to-back bookings (one ends at 15:00, the next starts at 15:00) are allowed.

### Server-side validation
The server repeats all checks from the client (name, UH email, valid room, date not in the past, time format, end after start, opening hours 08:00 to 22:00, attendees within capacity) and returns field-level messages in `errors`.

## 8. Requirements checklist

| Requirement | Where |
|-------------|-------|
| Homepage with navigation menu, dynamic menu via JavaScript | `index.html`, `js/main.js` |
| "Developer Contact" section with name and UH email | `index.html` (edit this) |
| FAQ page, 5 items, collapsible | `faq.html`, `js/faq.js` |
| Booking form, 5 rooms, validation, availability checks | `booking.html`, `js/booking.js`, `app.js` |
| Reference page with AI prompts | `reference.html` (add your prompts) |
| Images or remote video, UI best practices | `index.html`, `css/styles.css` |
| Node.js + Express backend | `backend/app.js` |
| GET and POST handling, confirm or decline, in-memory storage | `/api/rooms`, `/api/bookings`, `bookings[]` |

## 9. Before you submit

1. Edit the **Developer Contact** section in `frontend/index.html` with your name and UH email.
2. Paste every AI prompt you used into `frontend/reference.html`. Course policy requires this.
3. Optionally replace the placeholder video link in `index.html` with a UH campus video.
4. Do not include `node_modules/` in your submission zip; `npm install` recreates it.

## 10. Troubleshooting

| Problem | Fix |
|---------|-----|
| "Can't reach the server" on the booking page | Start the backend (`npm start` in `backend/`) and reload. |
| `EADDRINUSE: address already in use :::3000` | Another process uses port 3000. Stop it, or run with `PORT=4000` and update `API` in `booking.js`. |
| Room dropdown stays on "Loading rooms…" | Backend not running, or `API` in `booking.js` has the wrong URL/port. |
| `npm: command not found` | Install Node.js from nodejs.org. |
| Bookings disappeared | Expected: storage is in memory and clears on restart. |

## 11. Known limitations and ideas

- No persistent database (by assignment design); a real version would use SQLite or PostgreSQL.
- No login: anyone can book with any UH-format email. A real version would verify identity.
- No cancel or edit endpoint yet (`DELETE /api/bookings/:id` would be the next step).
- Times are compared as `HH:MM` strings and dates in the server's local timezone.

