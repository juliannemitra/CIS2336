const API = "http://localhost:3000"; // backend folder: run `npm start` there

const form = document.getElementById("booking-form");
const result = document.getElementById("result");
const roomSelect = document.getElementById("roomId");
const dateInput = document.getElementById("date");
const UH_EMAIL = /^[A-Za-z0-9._%+-]+@(uh\.edu|cougarnet\.uh\.edu)$/i;
let rooms = [];

// Today's date (local) as the minimum selectable date
const now = new Date();
dateInput.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

async function loadRooms() {
  try {
    const res = await fetch(`${API}/api/rooms`);
    rooms = await res.json();
    roomSelect.innerHTML = `<option value="">Select a room</option>` +
      rooms.map(r => `<option value="${r.id}">${r.name} (up to ${r.capacity})</option>`).join("");
  } catch {
    showResult(false, "Can't reach the server. Start the backend (npm start in /backend) and reload.");
  }
}

// Each rule returns an error message, or "" if the field is valid.
const rules = {
  name: v => v.trim().length >= 2 ? "" : "Enter your full name.",
  email: v => UH_EMAIL.test(v.trim()) ? "" : "Use your UH email (@uh.edu or @cougarnet.uh.edu).",
  roomId: v => v ? "" : "Choose a room.",
  date: v => !v ? "Choose a date." : v < dateInput.min ? "Choose today or a future date." : "",
  start: v => !v ? "Choose a start time." : (v < "08:00" || v > "21:59") ? "Rooms are open 8:00 AM to 10:00 PM." : "",
  end: v => {
    if (!v) return "Choose an end time.";
    if (v > "22:00") return "Rooms close at 10:00 PM.";
    const s = form.start.value;
    return s && v <= s ? "End time must be after start time." : "";
  },
  attendees: v => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1) return "Enter at least 1 attendee.";
    const room = rooms.find(r => r.id === roomSelect.value);
    return room && n > room.capacity ? `${room.name} holds up to ${room.capacity} people.` : "";
  },
};

function check(name) {
  const input = form.elements[name];
  const msg = rules[name](input.value);
  setError(name, msg);
  return !msg;
}
function setError(name, msg) {
  const input = form.elements[name];
  document.getElementById(`${name}-error`).textContent = msg || "";
  input.classList.toggle("invalid", !!msg);
  input.setAttribute("aria-invalid", msg ? "true" : "false");
}
function showResult(ok, msg) {
  result.hidden = false;
  result.className = ok ? "ok" : "fail";
  result.textContent = msg;
}

Object.keys(rules).forEach(name => {
  form.elements[name].addEventListener("blur", () => check(name));
  form.elements[name].addEventListener("input", () => {
    if (form.elements[name].classList.contains("invalid")) check(name);
  });
});
roomSelect.addEventListener("change", () => { if (form.attendees.value) check("attendees"); });

form.addEventListener("submit", async e => {
  e.preventDefault();
  result.hidden = true;
  const allValid = Object.keys(rules).map(check).every(Boolean);
  if (!allValid) { form.querySelector(".invalid")?.focus(); return; }

  const payload = Object.fromEntries(new FormData(form).entries());
  try {
    const res = await fetch(`${API}/api/bookings`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.errors) Object.entries(data.errors).forEach(([k, m]) => setError(k, m));
    showResult(data.success, data.message);
    if (data.success) { form.reset(); loadBookings(); }
  } catch {
    showResult(false, "Can't reach the server. Start the backend (npm start in /backend) and try again.");
  }
});

// Show existing bookings for the selected room/date so people can pick a free slot
async function loadBookings() {
  const body = document.getElementById("bookings-body");
  try {
    const res = await fetch(`${API}/api/bookings`);
    const list = await res.json();
    body.innerHTML = list.length
      ? list.map(b => `<tr><td>${b.roomName}</td><td>${b.date}</td><td>${b.start}–${b.end}</td></tr>`).join("")
      : `<tr><td colspan="3">No bookings yet. Be the first to reserve a room.</td></tr>`;
  } catch { body.innerHTML = `<tr><td colspan="3">Bookings unavailable.</td></tr>`; }
}

loadRooms();
loadBookings();