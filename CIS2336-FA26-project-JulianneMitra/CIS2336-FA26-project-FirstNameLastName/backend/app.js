const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());           // lets the frontend (another folder/origin) call this API
app.use(express.json());   // parses JSON bodies

// ---- In-memory "database" (not permanent: resets when the server restarts) ----
const rooms = [
  { id: "study-1",  name: "Cougar Study Room",   capacity: 6 },
  { id: "meet-2",   name: "Houston Meeting Room", capacity: 10 },
  { id: "collab-3", name: "Collaboration Lab",    capacity: 12 },
  { id: "quiet-4",  name: "Quiet Room",           capacity: 2 },
  { id: "event-5",  name: "Event Hall",           capacity: 40 },
];
const bookings = []; // { id, roomId, name, email, date, start, end, attendees, purpose }

const UH_EMAIL = /^[A-Za-z0-9._%+-]+@(uh\.edu|cougarnet\.uh\.edu)$/i;
const TODAY = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

function validate(b) {
  const errors = {};
  const room = rooms.find(r => r.id === b.roomId);
  if (!b.name || b.name.trim().length < 2) errors.name = "Enter your full name.";
  if (!b.email || !UH_EMAIL.test(b.email)) errors.email = "Use your UH email (@uh.edu or @cougarnet.uh.edu).";
  if (!room) errors.roomId = "Choose a valid room.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || "") || b.date < TODAY()) errors.date = "Choose today or a future date.";
  if (!/^\d{2}:\d{2}$/.test(b.start || "")) errors.start = "Choose a start time.";
  if (!/^\d{2}:\d{2}$/.test(b.end || "")) errors.end = "Choose an end time.";
  if (!errors.start && !errors.end && b.end <= b.start) errors.end = "End time must be after start time.";
  if (!errors.start && !errors.end && (b.start < "08:00" || b.end > "22:00")) errors.start = "Rooms are open 8:00 AM to 10:00 PM.";
  const n = Number(b.attendees);
  if (!Number.isInteger(n) || n < 1) errors.attendees = "Enter at least 1 attendee.";
  else if (room && n > room.capacity) errors.attendees = `${room.name} holds up to ${room.capacity} people.`;
  return { errors, room };
}

// GET /api/rooms -> list of rooms
app.get("/api/rooms", (req, res) => res.json(rooms));

// GET /api/bookings?roomId=&date= -> bookings (optionally filtered)
app.get("/api/bookings", (req, res) => {
  const { roomId, date } = req.query;
  res.json(bookings.filter(b => (!roomId || b.roomId === roomId) && (!date || b.date === date)));
});

// POST /api/bookings -> validate, check availability, confirm or decline
app.post("/api/bookings", (req, res) => {
  const b = req.body || {};
  const { errors, room } = validate(b);
  if (Object.keys(errors).length) {
    return res.status(400).json({ success: false, message: "Please fix the highlighted fields.", errors });
  }
  const conflict = bookings.find(x =>
    x.roomId === b.roomId && x.date === b.date && b.start < x.end && b.end > x.start);
  if (conflict) {
    return res.status(409).json({
      success: false,
      message: `${room.name} is already booked from ${conflict.start} to ${conflict.end} on ${b.date}. Try another time or room.`,
    });
  }
  const booking = {
    id: bookings.length + 1, roomId: b.roomId, roomName: room.name,
    name: b.name.trim(), email: b.email.trim().toLowerCase(), date: b.date,
    start: b.start, end: b.end, attendees: Number(b.attendees), purpose: (b.purpose || "").trim(),
  };
  bookings.push(booking);
  res.status(201).json({ success: true, message: `Booking confirmed: ${room.name}, ${b.date}, ${b.start}-${b.end}.`, booking });
});

app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
