# Console Corner · Gaming Lounge Website

🌐 **Live site: [consolecornerpy.in](https://consolecornerpy.in)**

**Play Beyond Reality.** The website for **Console Corner**, a PlayStation gaming lounge in Villianur, Pondicherry, with 2× PS5, 1× PS4 and 1× PS2.

The site is built to turn visitors into bookings. Customers pick a console, date, time and group size. The site then opens WhatsApp or SMS with the booking already written out, so they can send it in one tap. Call buttons are always one tap away too.

![Desktop screenshot](docs/screenshot.jpg)

## Features

- **Booking flow with no backend.** The form checks the name, phone number and date. It shows the start and end time, including the opening-offer bonus. Then it opens WhatsApp or SMS with the message filled in.
- **Mobile first.** A sticky Call / Text / Book bar appears on phones, and there are tap-to-call links throughout.
- **Free Arcade: 3 original mini-games** built from scratch with Canvas and the Web Audio API:
  - ⚡ *Reflex Test*: wait for red, tap fast, average of 3 rounds
  - △ *Combo Memory*: repeat a growing △ ○ ✕ □ button sequence (keyboard arrows supported)
  - ⚽ *Penalty Kings*: time your shot past a diving keeper, 5 penalties
  - Personal bests are saved in the visitor's browser. A "Challenge a friend" button shares the score on WhatsApp, and every result links to booking.
- **Opening offer section** (book 1 hr, get ½ hr free), connected to the booking form.
- **Local SEO.** It has `EntertainmentBusiness` structured data (JSON-LD), meta description and Open Graph tags for link previews on WhatsApp and Instagram.
- **Accessible.** It uses semantic HTML, a skip link, labelled form fields, visible focus states and `prefers-reduced-motion` support.
- **Fast.** No frameworks and no build step: plain HTML, CSS and JavaScript. Images load lazily.
- Scroll reveal animations, an animated ticker and an embedded Google Map with a dark style.

## Tech

`HTML5` · `CSS3` (Grid, custom properties, `clamp()`) · `Vanilla JavaScript` · Google Fonts (Chakra Petch + Manrope)

## Project structure

```
.
├── index.html          # All page sections
├── css/style.css       # Design system + responsive layout
├── js/main.js          # Booking form, scroll effects, mobile bar
├── js/arcade.js        # Mini-games (Reflex, Combo Memory, Penalty Kings)
├── assets/img/         # Logo, lounge photos, opening poster
└── docs/               # README screenshots
```

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
# or
python3 -m http.server 8000
```

## Deploy on GitHub Pages (free)

1. Push this folder to a new GitHub repository.
2. Go to **Settings → Pages**.
3. Under *Build and deployment*, pick **Deploy from a branch**. Choose `main`, folder `/ (root)`, then click **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

## Editing shop details

| What | Where |
|---|---|
| Phone / WhatsApp number | `SHOP.phone` in `js/main.js`, plus the `tel:` / `wa.me` links in `index.html` |
| Address, Instagram | "Visit" section and JSON-LD block in `index.html` |
| Offer text | "Offer" section in `index.html`, and the `bonus` logic in `js/main.js` |
| Colours, fonts | CSS variables at the top of `css/style.css` |

## Contact

📞 +91 91501 22959 · 📸 [@consolecorner_py](https://www.instagram.com/consolecorner_py/)
📍 No 38, Moogambigai Nagar, Acharyapuram, Villianur, Puducherry 605110

---

<sub>PlayStation, PS5, PS4, PS2 and game titles are trademarks of their respective owners. This site is not affiliated with Sony Interactive Entertainment.</sub>
