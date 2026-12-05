/* Console Corner — site behaviour
   Bookings are sent straight to the shop on WhatsApp or SMS,
   so the site works on free static hosting (GitHub Pages). */

const SHOP = {
  name: "Console Corner",
  phone: "919150122959", // country code + number, no "+" or spaces
};

/* ---------- Sticky nav border ---------- */
const nav = document.querySelector(".nav");
const quickbar = document.querySelector(".quickbar");
const onScroll = () => {
  const y = window.scrollY;
  nav.classList.toggle("is-scrolled", y > 8);
  quickbar.classList.toggle("is-on", y > 520);
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- Reveal on scroll ---------- */
const revealTargets = document.querySelectorAll(
  ".section__head, .station, .perks li, .game-tags, .games > div:first-child, .offer__card, .offer__poster, .book__intro, .book__form, .g, .visit__info, .visit__map"
);
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealTargets.forEach((el, i) => {
    el.classList.add("reveal");
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
    io.observe(el);
  });
}

/* ---------- Booking form ---------- */
const form = document.getElementById("bookingForm");
const summary = document.getElementById("summary");
const f = form.elements; // use .elements: form.name would return the form's own name
const dateInput = f.date;
const timeInput = f.time;

// Date: default to today, block past dates
const pad = (n) => String(n).padStart(2, "0");
const now = new Date();
const todayISO = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
dateInput.min = todayISO;
dateInput.value = todayISO;

// Time: default to the next half hour
const next = new Date(now.getTime() + 30 * 60000);
next.setMinutes(next.getMinutes() < 30 ? 30 : 60, 0, 0);
timeInput.value = `${pad(next.getHours())}:${pad(next.getMinutes())}`;

const fmtDate = (iso) =>
  new Date(`${iso}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

const fmtTime = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
};

const endTime = (hhmm, minutes) => {
  const [h, m] = hhmm.split(":").map(Number);
  const total = h * 60 + m + minutes;
  return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
};

const getData = () => {
  const hours = Number(f.hours.value);
  const bonus = hours === 1 ? 30 : 0; // opening offer: 1 hr booked = +30 min free
  return {
    name: f.name.value.trim(),
    phone: f.phone.value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""),
    console: f.console.value,
    date: dateInput.value,
    time: timeInput.value,
    hours,
    bonus,
    players: f.players.value,
    game: f.game.value.trim(),
  };
};

const updateSummary = () => {
  const d = getData();
  if (!d.date || !d.time) {
    summary.classList.remove("is-on");
    return;
  }
  const playMins = d.hours * 60 + d.bonus;
  summary.innerHTML =
    `<b>${d.console}</b> · ${fmtDate(d.date)} · ${fmtTime(d.time)} – ${fmtTime(endTime(d.time, playMins))}` +
    (d.bonus ? `<br/>Includes your <b>½ hr free</b> opening offer.` : "");
  summary.classList.add("is-on");
};
form.addEventListener("input", updateSummary);
form.addEventListener("change", updateSummary);
updateSummary();

const setError = (name, bad) => {
  const field = form.querySelector(`[name="${name}"]`).closest(".field");
  field.classList.toggle("has-error", bad);
  return bad;
};

const validate = (d) => {
  const errors = [
    setError("name", d.name.length < 2),
    setError("phone", !/^[6-9]\d{9}$/.test(d.phone)),
    setError("date", !d.date || d.date < todayISO),
    setError("time", !d.time),
  ];
  return !errors.some(Boolean);
};

const buildMessage = (d) => {
  const lines = [
    `Hi ${SHOP.name}! I'd like to book a slot.`,
    ``,
    `Name: ${d.name}`,
    `Phone: ${d.phone}`,
    `Console: ${d.console}`,
    `Date: ${fmtDate(d.date)}`,
    `Time: ${fmtTime(d.time)}`,
    `Duration: ${d.hours} hr${d.hours > 1 ? "s" : ""}${d.bonus ? " (+ ½ hr free opening offer)" : ""}`,
    `Players: ${d.players}`,
  ];
  if (d.game) lines.push(`Game: ${d.game}`);
  return lines.join("\n");
};

let via = "whatsapp";
form.querySelectorAll("button[type=submit]").forEach((btn) =>
  btn.addEventListener("click", () => (via = btn.dataset.via))
);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const d = getData();
  if (!validate(d)) {
    form.querySelector(".has-error input")?.focus();
    return;
  }
  const text = encodeURIComponent(buildMessage(d));
  const url =
    via === "sms"
      ? `sms:+${SHOP.phone}${/iPhone|iPad|iPod/.test(navigator.userAgent) ? "&" : "?"}body=${text}`
      : `https://wa.me/${SHOP.phone}?text=${text}`;
  window.open(url, via === "sms" ? "_self" : "_blank", "noopener");
});

// Clear an error as soon as the visitor fixes it
["name", "phone", "date", "time"].forEach((n) =>
  f[n].addEventListener("input", () => f[n].closest(".field").classList.remove("has-error"))
);

/* ---------- Footer year ---------- */
document.getElementById("year").textContent = new Date().getFullYear();
