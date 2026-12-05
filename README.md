# Console Corner · Gaming Lounge Website

🌐 **Live site: [consolecornerpy.in](https://consolecornerpy.in)**

**Play Beyond Reality.** The website for **Console Corner**, a PlayStation gaming lounge in Villianur, Pondicherry, with 2× PS5, 1× PS4 and 1× PS2.

The site is built to turn visitors into bookings. Customers pick a console, date, time and group size. The site then opens WhatsApp or SMS with the booking already written out, so they can send it in one tap. Call buttons are always one tap away too.

![Desktop screenshot](docs/screenshot.jpg)

| Prices & deals | 90s handheld |
|---|---|
| ![Prices](docs/screenshot-prices.jpg) | ![Arcade](docs/screenshot-arcade.jpg) |

![Street Racer, Space Blaster and Neon Runner](docs/screenshot-games.jpg)

## Features

- **Booking flow with no backend.** Customers pick console, players, date, time and duration. The form shows a **live price estimate** with weekday deals applied, then opens WhatsApp or SMS with the booking already written.
- **Prices & deals.** Per-hour prices for each console with add-ons for extra players, a **quick price checker** (which can send its choice straight into the booking form), Weekday Happy Hours (10% off, Mon–Fri 10 AM–4 PM). All prices live in one `PRICING` object in `js/main.js`.
- **Free Arcade: 10 original browser games** built from scratch with Canvas and the Web Audio API:
  - 🏎️ *Street Racer*: a top-down 3-lane traffic racer with coins and speed that keeps rising
  - ⚽ *Penalty Kings*: time your shots past a diving keeper
  - 🚀 *Space Blaster*: an auto-firing shooter against alien waves
  - 🏃 *Neon Runner*: a jump-and-run with variable jump height, blocks and drones
  - 🕹️ *Pocket 4-in-1*: a 90s brick-game style handheld with **Snake, Brick Racer, Block Stack and Brick Breaker**
  - ⚡ *Reflex Test* and △ *Combo Memory*
  - Touch and keyboard controls, auto-pause when scrolled away, personal bests saved in the browser, a "Challenge a friend" button that shares scores on WhatsApp, and a booking link after every game
- **Feedback.** A star rating, quick tags and a message that go to the owner on WhatsApp.
- **Mobile first.** A sticky Call / Text / Book bar, which hides while you play, and tap-to-call links throughout.
- **Local SEO.** It has `EntertainmentBusiness` JSON-LD (with price range), meta description, Open Graph tags and a custom share image.
- **Accessible.** It uses semantic HTML, a skip link, labelled form fields, keyboard support, visible focus states and `prefers-reduced-motion` support.
- **Fast.** Plain HTML, CSS and JavaScript. No frameworks, no build step.

## Tech

`HTML5` · `CSS3` (Grid, custom properties, `clamp()`) · `Vanilla JavaScript` · Google Fonts (Chakra Petch + Manrope)

## Project structure

```
.
├── index.html          # All page sections
├── css/style.css       # Design system + responsive layout
├── js/main.js          # Prices, price checker, booking, feedback, scroll effects
├── js/arcade.js        # Mini-games (Reflex, Combo Memory, Penalty Kings)
├── js/retro.js         # 90s handheld: Snake, Brick Racer, Block Stack, Brick Breaker
├── js/games2.js        # Street Racer, Space Blaster, Neon Runner
├── assets/img/         # Logo, lounge photos, share image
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
| Prices & deals | `PRICING` at the top of `js/main.js`, and the Prices section text in `index.html` |
| Colours, fonts | CSS variables at the top of `css/style.css` |

## Contact

📞 +91 91501 22959 · 📸 [@consolecorner_py](https://www.instagram.com/consolecorner_py/)
📍 No 38, Moogambigai Nagar, Acharyapuram, Villianur, Puducherry 605110

---

<sub>PlayStation, PS5, PS4, PS2 and game titles are trademarks of their respective owners. This site is not affiliated with Sony Interactive Entertainment.</sub>
