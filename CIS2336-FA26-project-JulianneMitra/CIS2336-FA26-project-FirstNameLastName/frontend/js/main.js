// Builds the navigation menu dynamically so every page shares one menu definition.
const MENU = [
  { label: "Home", href: "index.html" },
  { label: "FAQ", href: "faq.html" },
  { label: "Book a Room", href: "booking.html" },
  { label: "References", href: "reference.html" },
];

document.addEventListener("DOMContentLoaded", () => {
  const header = document.getElementById("site-header");
  if (!header) return;
  const current = location.pathname.split("/").pop() || "index.html";

  const items = MENU.map(m =>
    `<li><a href="${m.href}" ${m.href === current ? 'aria-current="page"' : ""}>${m.label}</a></li>`).join("");

  header.innerHTML = `
    <div class="bar">
      <a class="brand" href="index.html">UH Sugar Land Student Center</a>
      <button id="menu-toggle" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav id="site-nav" aria-label="Main"><ul>${items}</ul></nav>
    </div>`;

  const toggle = document.getElementById("menu-toggle");
  const nav = document.getElementById("site-nav");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });

  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
});
