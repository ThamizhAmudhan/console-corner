/* Console Corner — site behaviour
   Bookings and feedback are sent straight to the shop on WhatsApp or SMS,
   so the site works on free static hosting (GitHub Pages). */

const SHOP = {
  name: "Console Corner",
  phone: "919150122959", // country code + number, no "+" or spaces
};

/* ---------- Prices & deals: edit here when prices change ---------- */
const PRICING = {
  // per hour: price for the console with 1 player, plus each extra player
  PS5: { base: 150, extra: 50 },
  PS4: { base: 100, extra: 30 },
  PS2: { base: 80, extra: 20 },
  happyHours: { percentOff: 10, fromHour: 10, toHour: 16 }, // weekdays, start time 10:00–15:59
  maxPlayers: 4,
  maxHours: 6,
};

const rupees = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

/** Work out the price of a session. `when` is "happy" | "weekday" | "weekend". */
function quote(consoleName, players, hours, when) {
  const p = PRICING[consoleName];
  const perHour = p.base + (players - 1) * p.extra;
  const subtotal = perHour * hours;
  const discount = when === "happy" ? Math.round((subtotal * PRICING.happyHours.percentOff) / 100) : 0;
  return { perHour, subtotal, discount, total: subtotal - discount };
}

/** Which deal window does a date (YYYY-MM-DD) + time (HH:MM) fall in? */
function whenFor(dateISO, hhmm) {
  if (!dateISO) return "weekday";
  const day = new Date(`${dateISO}T00:00`).getDay(); // 0 Sun … 6 Sat
  if (day === 0 || day === 6) return "weekend";
  const h = Number((hhmm || "00:00").split(":")[0]);
  const { fromHour, toHour } = PRICING.happyHours;
  return h >= fromHour && h < toHour ? "happy" : "weekday";
}

/* ---------- Logo: smooth scroll back to the top (cover photo) ---------- */
document.querySelectorAll('a[href="#top"]').forEach((a) =>
  a.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  })
);

/* ---------- Sticky nav border + mobile bar ---------- */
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
  ".section__head, .station, .perks li, .price, .deal, .calc, .game-tags, .games > div:first-child, .book__intro, .book__form, .g, .feedback__intro, .fb, .visit__info, .visit__map"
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

const pad = (n) => String(n).padStart(2, "0");

/* ---------- Quick price check ---------- */
const calc = document.getElementById("calc");
const calcState = { players: 2, hours: 1 };
const updateCalc = () => {
  const c = calc.elements.cconsole.value;
  const when = calc.elements.cwhen.value;
  const q = quote(c, calcState.players, calcState.hours, when);
  document.getElementById("cPlayers").textContent = calcState.players;
  document.getElementById("cHours").textContent = calcState.hours;
  calc.querySelector('[data-step="-1"]').disabled = calcState.players <= 1;
  calc.querySelector('[data-step="1"]').disabled = calcState.players >= PRICING.maxPlayers;
  calc.querySelector('[data-hstep="-1"]').disabled = calcState.hours <= 1;
  calc.querySelector('[data-hstep="1"]').disabled = calcState.hours >= PRICING.maxHours;
  document.getElementById("cTotal").textContent = rupees(q.total);
  const lines = [
    `${rupees(q.perHour)}/hr × ${calcState.hours} hr` + (calcState.players > 1 ? ` · ${rupees(q.total / calcState.players)} each` : ""),
  ];
  if (q.discount) lines.push(`Happy-hours discount: −${rupees(q.discount)}`);
  if (!q.discount && when !== "weekend") lines.push("Start 10 AM–4 PM on a weekday to save 10%");
  document.getElementById("cDetail").innerHTML = lines.join("<br/>");
};
calc.addEventListener("change", updateCalc);
calc.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-step], button[data-hstep]");
  if (!b) return;
  if (b.dataset.step) calcState.players = Math.min(PRICING.maxPlayers, Math.max(1, calcState.players + Number(b.dataset.step)));
  if (b.dataset.hstep) calcState.hours = Math.min(PRICING.maxHours, Math.max(1, calcState.hours + Number(b.dataset.hstep)));
  updateCalc();
});
updateCalc();

/* ---------- Booking form ---------- */
const form = document.getElementById("bookingForm");
const summary = document.getElementById("summary");
const f = form.elements; // use .elements: form.name would return the form's own name
const dateInput = f.date;
const timeInput = f.time;

// Date: default to today, block past dates
const now = new Date();
const todayISO = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
dateInput.min = todayISO;
dateInput.value = todayISO;

// Time: default to the next half hour
const next = new Date(now.getTime() + 30 * 60000);
next.setMinutes(next.getMinutes() < 30 ? 30 : 60, 0, 0);
timeInput.value = `${pad(next.getHours())}:${pad(next.getMinutes())}`;

// Hours dropdown follows PRICING.maxHours
f.hours.innerHTML = Array.from({ length: PRICING.maxHours }, (_, i) => `<option value="${i + 1}">${i + 1} hour${i ? "s" : ""}</option>`).join("");
f.players.innerHTML = Array.from({ length: PRICING.maxPlayers }, (_, i) => `<option>${i + 1}</option>`).join("");
f.players.value = "2";

// "Book this" in the price check copies the choice into the booking form
document.getElementById("calcBook").addEventListener("click", () => {
  f.console.value = calc.elements.cconsole.value;
  f.players.value = String(calcState.players);
  f.hours.value = String(calcState.hours);
  updateSummary();
  document.getElementById("book").scrollIntoView({ behavior: "smooth" });
  setTimeout(() => f.name.focus({ preventScroll: true }), 700);
});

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
  const d = {
    name: f.name.value.trim(),
    phone: f.phone.value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""),
    console: f.console.value,
    date: dateInput.value,
    time: timeInput.value,
    hours: Number(f.hours.value),
    players: Number(f.players.value),
    game: f.game.value.trim(),
  };
  d.when = whenFor(d.date, d.time);
  d.q = quote(d.console, d.players, d.hours, d.when);
  return d;
};

const updateSummary = () => {
  const d = getData();
  if (!d.date || !d.time) {
    summary.classList.remove("is-on");
    return;
  }
  const playMins = d.hours * 60;
  const perks = [];
  if (d.q.discount) perks.push(`<b>10% off</b> happy hours (−${rupees(d.q.discount)})`);
  summary.innerHTML =
    `<b>${d.console}</b> · ${d.players} player${d.players > 1 ? "s" : ""} · ${fmtDate(d.date)} · ${fmtTime(d.time)} – ${fmtTime(endTime(d.time, playMins))}` +
    `<br/>Estimated price: <b>${rupees(d.q.total)}</b>` +
    (perks.length ? `<br/>Includes ${perks.join(" and ")}.`
      : d.when === "weekend" ? `<br/>Weekend rate. Book early, weekends fill up fast!`
      : `<br/>Tip: start between 10 AM and 4 PM on a weekday to save 10%.`);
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
  const extras = [];
  if (d.q.discount) extras.push("10% weekday happy-hours discount");
  const lines = [
    `Hi ${SHOP.name}! I'd like to book a slot.`,
    ``,
    `Name: ${d.name}`,
    `Phone: ${d.phone}`,
    `Console: ${d.console}`,
    `Players: ${d.players}`,
    `Date: ${fmtDate(d.date)}`,
    `Time: ${fmtTime(d.time)}`,
    `Duration: ${d.hours} hr${d.hours > 1 ? "s" : ""}`,
    `Estimated price: ${rupees(d.q.total)}${extras.length ? ` (${extras.join(", ")})` : ""}`,
  ];
  if (d.game) lines.push(`Game: ${d.game}`);
  return lines.join("\n");
};

const openMessage = (text, via) => {
  const body = encodeURIComponent(text);
  const url =
    via === "sms"
      ? `sms:+${SHOP.phone}${/iPhone|iPad|iPod/.test(navigator.userAgent) ? "&" : "?"}body=${body}`
      : `https://wa.me/${SHOP.phone}?text=${body}`;
  window.open(url, via === "sms" ? "_self" : "_blank", "noopener");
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
  openMessage(buildMessage(d), via);
});

// Clear an error as soon as the visitor fixes it
["name", "phone", "date", "time"].forEach((n) =>
  f[n].addEventListener("input", () => f[n].closest(".field").classList.remove("has-error"))
);

/* ---------- Feedback ---------- */
const fb = document.getElementById("feedbackForm");
const stars = [...document.querySelectorAll("#stars button")];
const starsLabel = document.getElementById("starsLabel");
const STAR_WORDS = ["", "Poor", "Okay", "Good", "Great", "Loved it!"];
let rating = 0;
const paintStars = (v) => stars.forEach((s, i) => s.classList.toggle("is-on", i < v));
stars.forEach((s) => {
  s.addEventListener("click", () => {
    rating = Number(s.dataset.v);
    stars.forEach((x) => x.setAttribute("aria-checked", x === s));
    paintStars(rating);
    starsLabel.textContent = STAR_WORDS[rating];
    fb.querySelector(".stars").closest(".field").classList.remove("has-error");
  });
  s.addEventListener("mouseenter", () => paintStars(Number(s.dataset.v)));
  s.addEventListener("mouseleave", () => paintStars(rating));
});

fb.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!rating) {
    fb.querySelector(".stars").closest(".field").classList.add("has-error");
    return;
  }
  const tags = [...fb.querySelectorAll('input[name="tags"]:checked')].map((i) => i.value);
  const name = document.getElementById("fbName").value.trim();
  const msg = document.getElementById("fbMsg").value.trim();
  const lines = [
    `Feedback for ${SHOP.name}`,
    `Rating: ${"⭐".repeat(rating)} (${rating}/5)`,
    `Played on: ${document.getElementById("fbConsole").value}`,
  ];
  if (tags.length) lines.push(`Highlights: ${tags.join(", ")}`);
  if (msg) lines.push(`Message: ${msg}`);
  if (name) lines.push(`From: ${name}`);
  openMessage(lines.join("\n"), "whatsapp");
  document.getElementById("fbThanks").classList.add("is-on");
});

/* ---------- Footer year ---------- */
document.getElementById("year").textContent = new Date().getFullYear();
