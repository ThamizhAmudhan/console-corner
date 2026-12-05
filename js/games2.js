/* Console Corner — more arcade games
   Street Racer (top-down car race), Space Blaster (shooter), Neon Runner (jump & run).
   All original, drawn with Canvas. Uses the shared arcade API from js/arcade.js. */

(() => {
  const A = window.CCArcade;
  if (!A) return;

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FONT = '"Chakra Petch", system-ui, sans-serif';

  const rr = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  const keys = {};
  const games = {};
  let current = null;

  /* ---------------- Tiny canvas-game framework ---------------- */
  function makeGame(id, H, def) {
    const canvas = document.getElementById(`${id}Canvas`);
    const ctx = canvas.getContext("2d");
    const g = Object.assign({ id, H, W: 400, state: "ready", score: 0, t: 0, particles: [] }, def);
    let raf = 0, last = 0, scale = 1;

    g.fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!cw || !ch) return;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      scale = ch / H;
      g.W = cw / scale;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    };
    g.toLocal = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
    };

    const frame = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0);
      last = t;
      if (g.state === "play") { g.t += dt; g.update(dt); }
      updateParticles(g, dt);
      g.draw(ctx);
      drawParticles(ctx, g);
      if (g.state === "ready") overlay(ctx, g, g.title, g.hint, "Tap or press Space to start");
      if (g.state === "paused") overlay(ctx, g, "Paused", "", "Tap or press Space to continue");
      raf = requestAnimationFrame(frame);
    };

    g.start = () => { cancelAnimationFrame(raf); g.fit(); last = performance.now(); raf = requestAnimationFrame(frame); };
    g.stop = () => cancelAnimationFrame(raf);
    g.reset = () => { g.state = "ready"; g.score = 0; g.t = 0; g.particles = []; g.init(); };
    g.begin = () => {
      if (g.state === "ready" || g.state === "paused") { g.state = "play"; A.beep(660, 70); }
    };
    g.end = () => {
      if (g.state !== "play") return;
      g.state = "over";
      A.beep(160, 320, "sawtooth");
      setTimeout(() => {
        if (current !== g) return;
        const s = Math.floor(g.score);
        const best = A.saveBest(id, s);
        A.setReplay(() => { g.reset(); g.begin(); });
        A.showResult(id, g.fmt(s), g.rank(s), best, g.share(s));
      }, 900);
    };

    new ResizeObserver(() => g.fit()).observe(canvas);

    let down = false;
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      canvas.setPointerCapture?.(e.pointerId);
      if (A.resultOpen()) return;
      if (document.activeElement?.classList.contains("arcade__tab")) document.activeElement.blur();
      down = true;
      if (g.state === "ready" || g.state === "paused") g.begin();
      g.pointer?.("down", g.toLocal(e));
    });
    canvas.addEventListener("pointermove", (e) => { if (down || e.pointerType === "mouse") g.pointer?.("move", g.toLocal(e), down); });
    ["pointerup", "pointercancel"].forEach((ev) =>
      canvas.addEventListener(ev, (e) => { down = false; g.pointer?.("up", g.toLocal(e)); })
    );
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    // Pause and stop drawing when the game is scrolled off screen
    new IntersectionObserver(([en]) => {
      if (current !== g) return;
      if (en.isIntersecting) g.start();
      else { if (g.state === "play") g.state = "paused"; g.stop(); }
    }).observe(canvas);

    g.reset();
    games[id] = g;
    return g;
  }

  function overlay(ctx, g, title, hint, cta) {
    ctx.fillStyle = "rgba(7,7,11,.62)";
    ctx.fillRect(0, 0, g.W, g.H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = `700 ${Math.min(44, g.W / 9)}px ${FONT}`;
    ctx.fillText(title, g.W / 2, g.H / 2 - 22);
    if (hint) {
      ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.font = `500 15px ${FONT}`;
      wrap(ctx, hint, g.W / 2, g.H / 2 + 8, Math.min(340, g.W - 40), 20);
    }
    const pulse = 0.6 + Math.sin(performance.now() / 260) * 0.4;
    ctx.fillStyle = `rgba(255,210,63,${pulse})`;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(cta, g.W / 2, g.H / 2 + 66);
  }

  function wrap(ctx, text, x, y, maxW, lh) {
    const words = text.split(" ");
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); line = w; y += lh; }
      else line = test;
    }
    ctx.fillText(line, x, y);
  }

  function burst(g, x, y, colors, n = 24, power = 260) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rand(power * 0.3, power);
      g.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 0.9), c: colors[i % colors.length], r: rand(2, 4.5) });
    }
  }
  function updateParticles(g, dt) {
    g.particles = g.particles.filter((p) => (p.life -= dt) > 0);
    g.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; });
  }
  function drawParticles(ctx, g) {
    g.particles.forEach((p) => {
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function hudText(ctx, txt, x, y, align = "left", size = 18, color = "#fff") {
    ctx.textAlign = align;
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.fillText(txt, x + 1.5, y + 1.5);
    ctx.fillStyle = color;
    ctx.fillText(txt, x, y);
  }

  /* =========================================================
     1) STREET RACER — top-down 3-lane traffic racer
     ========================================================= */
  const CAR_COLORS = ["#3db8ff", "#ffd23f", "#2ee6b0", "#ff8a3d", "#b18cff", "#f4f4f7", "#ff5fa8"];
  function drawCar(ctx, x, y, w, h, color, player) {
    // shadow
    ctx.fillStyle = "rgba(0,0,0,.35)";
    rr(ctx, x - w / 2 + 3, y - h / 2 + 5, w, h, 9); ctx.fill();
    // wheels
    ctx.fillStyle = "#111";
    [[-1, -0.28], [1, -0.28], [-1, 0.3], [1, 0.3]].forEach(([sx, sy]) => {
      rr(ctx, x + sx * (w / 2) - 5, y + sy * h - 8, 10, 16, 3); ctx.fill();
    });
    // body
    ctx.fillStyle = color;
    rr(ctx, x - w / 2, y - h / 2, w, h, 10); ctx.fill();
    // racing stripes for the player
    if (player) {
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.fillRect(x - 7, y - h / 2 + 2, 4, h - 4);
      ctx.fillRect(x + 3, y - h / 2 + 2, 4, h - 4);
    }
    // windows
    ctx.fillStyle = "rgba(10,14,24,.85)";
    rr(ctx, x - w / 2 + 6, y - h / 2 + 16, w - 12, 15, 4); ctx.fill();
    rr(ctx, x - w / 2 + 7, y + h / 2 - 22, w - 14, 10, 3); ctx.fill();
    // lights
    ctx.fillStyle = player ? "#fff6c2" : "#ff3a55";
    ctx.fillRect(x - w / 2 + 4, player ? y - h / 2 + 2 : y + h / 2 - 5, 8, 3);
    ctx.fillRect(x + w / 2 - 12, player ? y - h / 2 + 2 : y + h / 2 - 5, 8, 3);
  }

  makeGame("street", 560, {
    title: "Street Racer",
    hint: "Dodge the traffic, grab the coins. Steer with ← → or drag your finger.",
    fmt: (s) => `${s}`,
    share: (s) => `${s} points`,
    rank: (s) =>
      s >= 1500 ? "Street legend! Now race for real on the PS5." :
      s >= 700 ? "Smooth driver! You've got racing blood." :
      s >= 300 ? "Not bad! Keep your eyes on the road." : "Crash course! Have another go.",
    init() {
      this.roadW = 300;
      this.car = { x: 0, w: 44, h: 78 };          // x is relative to road centre
      this.target = null;
      this.traffic = []; this.coins = [];
      this.speed = 260; this.dist = 0; this.bonus = 0;
      this.spawnT = 0.6; this.coinT = 1.2; this.scroll = 0;
      this.trees = Array.from({ length: 14 }, (_, i) => ({ side: i % 2 ? 1 : -1, off: rand(30, 220), y: rand(0, 560), r: rand(14, 26) }));
    },
    laneX(l) { return (l - 1) * (this.roadW / 3); },
    pointer(type, p, down) {
      if (type === "up") this.target = null;
      else if (type === "down" || down) this.target = p.x - this.W / 2;
    },
    update(dt) {
      const H = this.H, half = this.roadW / 2, car = this.car;
      this.speed = Math.min(780, 260 + this.t * 11);
      this.scroll += this.speed * dt;
      this.dist += this.speed * dt;
      this.score = this.dist / 20 + this.bonus;

      // steering
      const steer = 300 + this.speed * 0.35;
      const dir = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
      if (dir) car.x += dir * steer * dt;
      else if (this.target != null) car.x += clamp(this.target - car.x, -steer * dt, steer * dt);
      car.x = clamp(car.x, -half + car.w / 2 + 8, half - car.w / 2 - 8);

      // traffic
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = Math.max(0.42, 1.15 - this.t * 0.018) * rand(0.8, 1.2);
        const nearTop = this.traffic.filter((c) => c.y < 140).map((c) => c.lane);
        const free = [0, 1, 2].filter((l) => !nearTop.includes(l));
        if (free.length > 1 || (free.length === 1 && nearTop.length < 2)) {
          const lane = free[Math.floor(Math.random() * free.length)];
          this.traffic.push({ lane, y: -90, v: rand(90, 170), color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)], wob: rand(0, 6) });
        }
      }
      this.traffic.forEach((c) => (c.y += (this.speed - c.v) * dt));
      const before = this.traffic.length;
      this.traffic = this.traffic.filter((c) => c.y < H + 100);
      this.bonus += (before - this.traffic.length) * 5;

      // coins
      this.coinT -= dt;
      if (this.coinT <= 0) {
        this.coinT = rand(1.1, 2.2);
        this.coins.push({ x: this.laneX(Math.floor(Math.random() * 3)), y: -30 });
      }
      this.coins.forEach((c) => (c.y += this.speed * dt));
      const cy = H - 110;
      this.coins = this.coins.filter((c) => {
        if (Math.abs(c.x - car.x) < 34 && Math.abs(c.y - cy) < 46) {
          this.bonus += 25; A.beep(1040, 60, "square", 0.04);
          burst(this, this.W / 2 + c.x, c.y, ["#ffd23f", "#fff2a8"], 10, 160);
          return false;
        }
        return c.y < H + 40;
      });

      // collisions
      for (const c of this.traffic) {
        if (Math.abs(this.laneX(c.lane) - car.x) < car.w - 8 && Math.abs(c.y - cy) < car.h - 12) {
          burst(this, this.W / 2 + car.x, cy, ["#ff1f3d", "#ffd23f", "#fff", "#ff8a3d"], 40, 320);
          return this.end();
        }
      }
    },
    draw(ctx) {
      const W = this.W, H = this.H, cx = W / 2, half = this.roadW / 2;
      // grass
      ctx.fillStyle = "#0e2416"; ctx.fillRect(0, 0, W, H);
      const s = this.scroll;
      for (let y = -80 + (s % 80); y < H; y += 80) { ctx.fillStyle = "rgba(255,255,255,.025)"; ctx.fillRect(0, y, W, 40); }
      // trees
      this.trees.forEach((t) => {
        const y = ((t.y + s * 0.95) % (H + 60)) - 30;
        const x = cx + t.side * (half + 16 + t.off);
        ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.arc(x + 4, y + 5, t.r, 0, 7); ctx.fill();
        ctx.fillStyle = "#1c5a32"; ctx.beginPath(); ctx.arc(x, y, t.r, 0, 7); ctx.fill();
        ctx.fillStyle = "#2a7a45"; ctx.beginPath(); ctx.arc(x - t.r * 0.25, y - t.r * 0.25, t.r * 0.55, 0, 7); ctx.fill();
      });
      // road
      ctx.fillStyle = "#26262f"; ctx.fillRect(cx - half, 0, this.roadW, H);
      // kerbs
      for (let y = -40 + (s % 40); y < H; y += 40) {
        const red = Math.floor((y - (s % 40)) / 40) % 2 === 0;
        ctx.fillStyle = red ? "#ff1f3d" : "#f4f4f7";
        ctx.fillRect(cx - half - 10, y, 10, 20); ctx.fillRect(cx + half, y, 10, 20);
        ctx.fillStyle = red ? "#f4f4f7" : "#ff1f3d";
        ctx.fillRect(cx - half - 10, y + 20, 10, 20); ctx.fillRect(cx + half, y + 20, 10, 20);
      }
      // lane dashes
      ctx.fillStyle = "rgba(255,255,255,.6)";
      for (let l = 1; l < 3; l++) {
        const x = cx - half + (this.roadW / 3) * l - 2;
        for (let y = -60 + (s % 60); y < H; y += 60) ctx.fillRect(x, y, 4, 30);
      }
      // coins
      this.coins.forEach((c) => {
        const x = cx + c.x;
        ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(x, c.y, 12, 0, 7); ctx.fill();
        ctx.fillStyle = "#c79a00"; ctx.font = `700 14px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("₹", x, c.y + 5);
      });
      // traffic
      this.traffic.forEach((c) => drawCar(ctx, cx + this.laneX(c.lane) + Math.sin(this.t * 2 + c.wob) * 2, c.y, 44, 78, c.color, false));
      // player
      if (this.state !== "over") drawCar(ctx, cx + this.car.x, H - 110, this.car.w, this.car.h, "#ff1f3d", true);
      // speed lines at high speed
      if (this.state === "play" && this.speed > 500) {
        ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) { const x = rand(0, W), y = rand(0, H); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 40); ctx.stroke(); }
      }
      // HUD
      hudText(ctx, `${Math.floor(this.score)}`, 16, 32, "left", 24);
      hudText(ctx, `${Math.round(this.speed / 4)} km/h`, W - 16, 32, "right", 16, "#ffd23f");
    },
  });

  /* =========================================================
     2) SPACE BLASTER — shoot the alien waves
     ========================================================= */
  makeGame("blaster", 560, {
    title: "Space Blaster",
    hint: "Your ship fires by itself. Move with ← → or drag. 4 lives: don't let aliens slip past!",
    fmt: (s) => `${s}`,
    share: (s) => `${s} points`,
    rank: (s) =>
      s >= 900 ? "Galaxy defender! The universe is safe." :
      s >= 450 ? "Ace pilot! Great shooting." :
      s >= 150 ? "Good start, cadet!" : "The aliens won this round. Try again!",
    init() {
      this.ship = { x: this.W / 2, y: this.H - 70 };
      this.target = null;
      this.bullets = []; this.enemies = []; this.shots = [];
      this.lives = 4; this.inv = 0; this.fireT = 0; this.spawnT = 1.2;
      this.stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: rand(0, 560), z: rand(0.3, 1) }));
    },
    field() { const fw = Math.min(this.W, 520); const x0 = (this.W - fw) / 2; return [x0, x0 + fw]; },
    pointer(type, p, down) {
      if (type === "up") this.target = null;
      else if (type === "down" || down) this.target = p.x;
    },
    hurt() {
      if (this.inv > 0) return;
      this.lives--; this.inv = 1.6;
      A.beep(150, 220, "sawtooth");
      burst(this, this.ship.x, this.ship.y, ["#ff1f3d", "#fff"], 18, 220);
      if (this.lives <= 0) { burst(this, this.ship.x, this.ship.y, ["#ff1f3d", "#ffd23f", "#fff"], 40, 320); this.end(); }
    },
    update(dt) {
      const W = this.W, H = this.H, ship = this.ship;
      this.inv = Math.max(0, this.inv - dt);
      const dir = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
      if (dir) ship.x += dir * 420 * dt;
      else if (this.target != null) ship.x += clamp(this.target - ship.x, -560 * dt, 560 * dt);
      const [f0, f1] = this.field();
      ship.x = clamp(ship.x, f0 + 24, f1 - 24);

      // auto fire
      this.fireT -= dt;
      if (this.fireT <= 0) {
        this.fireT = 0.17;
        this.bullets.push({ x: ship.x, y: ship.y - 26 });
        if (this.t > 25) { this.bullets.push({ x: ship.x - 14, y: ship.y - 14 }, { x: ship.x + 14, y: ship.y - 14 }); }
      }
      this.bullets.forEach((b) => (b.y -= 680 * dt));
      this.bullets = this.bullets.filter((b) => b.y > -20);

      // spawn aliens
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = Math.max(0.2, 1.4 - this.t * 0.016) * rand(0.75, 1.25);
        const tough = this.t > 25 && Math.random() < Math.min(0.55, 0.15 + (this.t - 25) * 0.008);
        this.enemies.push({ bx: rand(f0 + 30, f1 - 30), y: -30, vy: rand(45, 80) + this.t * 2, ph: rand(0, 6), amp: rand(0, 45), hp: tough ? 3 : 1, tough });
      }
      this.enemies.forEach((e) => {
        e.y += e.vy * dt;
        e.x = clamp(e.bx + Math.sin(e.ph + this.t * 2.2) * e.amp, f0 + 18, f1 - 18);
        if (this.t > 20 && e.y > 30 && e.y < H * 0.6 && Math.random() < dt * (0.2 + this.t * 0.007)) this.shots.push({ x: e.x, y: e.y + 14 });
      });

      // bullets vs aliens
      this.bullets = this.bullets.filter((b) => {
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.abs(b.x - e.x) < 25 && Math.abs(b.y - e.y) < 18) {
            e.hp--;
            if (e.hp <= 0) {
              this.score += e.tough ? 30 : 10;
              A.beep(e.tough ? 520 : 760, 40, "square", 0.03);
              burst(this, e.x, e.y, e.tough ? ["#ff5fa8", "#ffd23f"] : ["#2ee6b0", "#3db8ff"], 16, 200);
            }
            return false;
          }
        }
        return true;
      });
      // aliens that escape or hit the ship
      this.enemies = this.enemies.filter((e) => {
        if (e.hp <= 0) return false;
        if (Math.abs(e.x - ship.x) < 30 && Math.abs(e.y - ship.y) < 26) { this.hurt(); burst(this, e.x, e.y, ["#2ee6b0"], 12); return false; }
        if (e.y > H + 20) { this.hurt(); return false; }
        return true;
      });
      // alien shots
      this.shots.forEach((s) => (s.y += 250 * dt));
      this.shots = this.shots.filter((s) => {
        if (Math.abs(s.x - ship.x) < 16 && Math.abs(s.y - ship.y) < 20) { this.hurt(); return false; }
        return s.y < H + 10;
      });
    },
    draw(ctx) {
      const W = this.W, H = this.H;
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#07051a"); bg.addColorStop(1, "#150a24");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      // stars
      const sp = this.state === "play" ? 1 : 0.3;
      this.stars.forEach((s) => {
        s.y += s.z * 90 * sp / 60;
        if (s.y > H) { s.y = 0; s.x = Math.random(); }
        ctx.fillStyle = `rgba(255,255,255,${0.3 + s.z * 0.6})`;
        ctx.fillRect(s.x * W, s.y, s.z * 2.2, s.z * 2.2);
      });
      // playfield edges on wide screens
      const [f0, f1] = this.field();
      if (f0 > 0) {
        ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 0, f0, H); ctx.fillRect(f1, 0, W - f1, H);
        ctx.strokeStyle = "rgba(255,31,61,.45)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(f0, 0); ctx.lineTo(f0, H); ctx.moveTo(f1, 0); ctx.lineTo(f1, H); ctx.stroke();
      }
      // aliens
      this.enemies.forEach((e) => {
        const c = e.tough ? "#ff5fa8" : "#2ee6b0";
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse(e.x, e.y, 20, 10, 0, 0, 7); ctx.fill();
        ctx.fillStyle = e.tough ? "#ffd1e8" : "#c8fff0";
        ctx.beginPath(); ctx.ellipse(e.x, e.y - 7, 10, 9, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#0a0a14";
        ctx.beginPath(); ctx.arc(e.x - 7, e.y + 1, 2.4, 0, 7); ctx.arc(e.x, e.y + 2, 2.4, 0, 7); ctx.arc(e.x + 7, e.y + 1, 2.4, 0, 7); ctx.fill();
        if (e.tough && e.hp < 3) { ctx.fillStyle = "#ffd23f"; ctx.fillRect(e.x - 10, e.y - 22, 20 * (e.hp / 3), 3); }
      });
      // bullets
      ctx.fillStyle = "#ffd23f";
      this.bullets.forEach((b) => { rr(ctx, b.x - 2, b.y - 8, 4, 14, 2); ctx.fill(); });
      ctx.fillStyle = "#ff5fa8";
      this.shots.forEach((s) => { ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, 7); ctx.fill(); });
      // ship
      if (this.state !== "over" && !(this.inv > 0 && Math.floor(this.inv * 10) % 2)) {
        const { x, y } = this.ship;
        ctx.fillStyle = "#ffb03a";
        ctx.beginPath(); ctx.moveTo(x - 6, y + 18); ctx.lineTo(x, y + 30 + Math.random() * 8); ctx.lineTo(x + 6, y + 18); ctx.fill();
        ctx.fillStyle = "#f4f4f7";
        ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x + 22, y + 18); ctx.lineTo(x, y + 10); ctx.lineTo(x - 22, y + 18); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ff1f3d";
        ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x + 7, y - 2); ctx.lineTo(x - 7, y - 2); ctx.closePath(); ctx.fill();
        ctx.fillRect(x - 22, y + 12, 6, 8); ctx.fillRect(x + 16, y + 12, 6, 8);
      }
      // HUD
      hudText(ctx, `${Math.floor(this.score)}`, f0 + 16, 32, "left", 24);
      hudText(ctx, "♥".repeat(Math.max(0, this.lives)) + "♡".repeat(Math.max(0, 4 - this.lives)), f1 - 16, 32, "right", 22, "#ff1f3d");
    },
  });

  /* =========================================================
     3) NEON RUNNER — jump over blocks, stay under drones
     ========================================================= */
  makeGame("runner", 400, {
    title: "Neon Runner",
    hint: "Tap, Space or ↑ to jump. Hold for a higher jump. Duck the drones by staying low!",
    fmt: (s) => `${s} m`,
    share: (s) => `${s} m`,
    rank: (s) =>
      s >= 1500 ? "Unstoppable! Neon legend." :
      s >= 800 ? "Speed demon! Amazing run." :
      s >= 300 ? "Nice run! You're getting the rhythm." : "Tripped up! One more run?",
    init() {
      this.ground = this.H - 70;
      this.p = { x: 90, y: this.ground, vy: 0, w: 30, h: 38, on: true };
      this.obs = []; this.speed = 330; this.dist = 0; this.nextGap = 520; this.since = 0; this.held = false;
      this.city = [0, 1].map((layer) => Array.from({ length: 14 }, (_, i) => ({ x: i * rand(70, 110), w: rand(40, 90), h: rand(60, 180) * (layer ? 0.7 : 1) })));
      this.scroll = 0;
    },
    jump() {
      if (this.state !== "play") return;
      if (this.p.on) { this.p.vy = -640; this.p.on = false; this.held = true; A.beep(520, 50, "triangle", 0.05); }
    },
    release() { this.held = false; if (this.p.vy < -330) this.p.vy = -330; },
    key(k) { if (k === "action" || k === "up") this.jump(); },
    keyup(k) { if (k === "action" || k === "up") this.release(); },
    pointer(type) { if (type === "down") this.jump(); if (type === "up") this.release(); },
    update(dt) {
      const p = this.p;
      this.speed = Math.min(760, 330 + this.t * 9);
      this.dist += this.speed * dt;
      this.scroll += this.speed * dt;
      this.score = this.dist / 12;

      p.vy += (this.held && p.vy < 0 ? 1500 : 2300) * dt;
      p.y += p.vy * dt;
      if (p.y >= this.ground) { p.y = this.ground; p.vy = 0; p.on = true; }

      // obstacles
      this.since += this.speed * dt;
      if (this.since >= this.nextGap) {
        this.since = 0;
        this.nextGap = rand(300, 520) + this.speed * 0.45;
        const r = Math.random();
        const x = this.W + 40;
        if (this.t > 8 && r < 0.25) this.obs.push({ type: "drone", x, y: this.ground - rand(68, 82), w: 38, h: 18 });
        else if (this.t > 5 && r < 0.45) this.obs.push({ type: "block", x, y: this.ground, w: 56, h: rand(28, 40) });
        else this.obs.push({ type: "block", x, y: this.ground, w: rand(22, 34), h: rand(30, 52) });
      }
      this.obs.forEach((o) => (o.x -= this.speed * dt));
      this.obs = this.obs.filter((o) => o.x > -80);

      // collision (boxes shrunk a little to feel fair)
      const px1 = p.x - p.w / 2 + 5, px2 = p.x + p.w / 2 - 5, py1 = p.y - p.h + 4, py2 = p.y;
      for (const o of this.obs) {
        const top = o.type === "drone" ? o.y - o.h : o.y - o.h;
        const bottom = o.type === "drone" ? o.y : o.y;
        if (px2 > o.x + 3 && px1 < o.x + o.w - 3 && py2 > top + 3 && py1 < bottom - 2) {
          burst(this, p.x, p.y - p.h / 2, ["#ff1f3d", "#3db8ff", "#fff"], 34, 300);
          return this.end();
        }
      }
    },
    draw(ctx) {
      const W = this.W, H = this.H, gnd = this.ground;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#14062b"); sky.addColorStop(0.7, "#2a0a2e"); sky.addColorStop(1, "#07070b");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // moon
      ctx.fillStyle = "rgba(255,95,168,.85)"; ctx.beginPath(); ctx.arc(W - 90, 70, 34, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,95,168,.15)"; ctx.beginPath(); ctx.arc(W - 90, 70, 58, 0, 7); ctx.fill();
      // city layers
      [[0.15, "#1d0c33", 0], [0.35, "#120822", 1]].forEach(([k, col, li]) => {
        const layer = this.city[li];
        const span = layer.reduce((m, b) => Math.max(m, b.x + b.w), 0) + 60;
        layer.forEach((b) => {
          let x = b.x - ((this.scroll * k) % span);
          for (let rep = 0; rep < 3; rep++, x += span) {
            if (x > W || x + b.w < 0) continue;
            ctx.fillStyle = col; ctx.fillRect(x, gnd - b.h, b.w, b.h);
            ctx.fillStyle = li ? "rgba(255,210,63,.35)" : "rgba(61,184,255,.25)";
            for (let wy = gnd - b.h + 10; wy < gnd - 12; wy += 16) for (let wx = x + 8; wx < x + b.w - 8; wx += 14) if ((wx * 7 + wy * 3) % 5 < 2) ctx.fillRect(wx, wy, 5, 7);
          }
        });
      });
      // ground
      ctx.fillStyle = "#0b0b12"; ctx.fillRect(0, gnd, W, H - gnd);
      ctx.strokeStyle = "#ff1f3d"; ctx.lineWidth = 3; ctx.shadowColor = "#ff1f3d"; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.moveTo(0, gnd); ctx.lineTo(W, gnd); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,31,61,.25)"; ctx.lineWidth = 1.5;
      for (let x = -((this.scroll) % 50); x < W; x += 50) { ctx.beginPath(); ctx.moveTo(x, gnd); ctx.lineTo(x - 30, H); ctx.stroke(); }
      // obstacles
      this.obs.forEach((o) => {
        if (o.type === "drone") {
          ctx.fillStyle = "#ff5fa8"; ctx.shadowColor = "#ff5fa8"; ctx.shadowBlur = 16;
          rr(ctx, o.x, o.y - o.h, o.w, o.h, 6); ctx.fill(); ctx.shadowBlur = 0;
          ctx.fillStyle = "#fff"; ctx.fillRect(o.x + o.w / 2 - 3, o.y - o.h + 6, 6, 6);
          ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2;
          const spin = Math.sin(this.scroll / 8) * 10;
          ctx.beginPath(); ctx.moveTo(o.x + 2 - spin, o.y - o.h - 4); ctx.lineTo(o.x + 12 + spin, o.y - o.h - 4);
          ctx.moveTo(o.x + o.w - 12 - spin, o.y - o.h - 4); ctx.lineTo(o.x + o.w - 2 + spin, o.y - o.h - 4); ctx.stroke();
        } else {
          ctx.fillStyle = "#0f2a3a"; ctx.strokeStyle = "#3db8ff"; ctx.lineWidth = 3; ctx.shadowColor = "#3db8ff"; ctx.shadowBlur = 14;
          ctx.fillRect(o.x, o.y - o.h, o.w, o.h); ctx.strokeRect(o.x, o.y - o.h, o.w, o.h); ctx.shadowBlur = 0;
        }
      });
      // runner (a little controller-bot)
      if (this.state !== "over") {
        const p = this.p, x = p.x - p.w / 2, y = p.y - p.h;
        const leg = p.on && this.state === "play" ? Math.sin(this.scroll / 14) * 6 : 3;
        ctx.strokeStyle = "#f4f4f7"; ctx.lineWidth = 5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(p.x - 6, p.y - 10); ctx.lineTo(p.x - 6 + leg, p.y); ctx.moveTo(p.x + 6, p.y - 10); ctx.lineTo(p.x + 6 - leg, p.y); ctx.stroke();
        ctx.fillStyle = "#ff1f3d"; ctx.shadowColor = "#ff1f3d"; ctx.shadowBlur = 12;
        rr(ctx, x, y, p.w, p.h - 10, 9); ctx.fill(); ctx.shadowBlur = 0;
        ctx.fillStyle = "#fff"; ctx.fillRect(p.x - 9, y + 8, 6, 6); ctx.fillRect(p.x + 3, y + 8, 6, 6);
        ctx.fillStyle = "#07070b"; ctx.fillRect(p.x - 6, y + 10, 3, 3); ctx.fillRect(p.x + 6, y + 10, 3, 3);
      }
      hudText(ctx, `${Math.floor(this.score)} m`, 16, 32, "left", 24);
      const best = A.getBest("runner");
      if (best) hudText(ctx, `BEST ${best} m`, W - 16, 32, "right", 14, "#ffd23f");
    },
  });

  /* ---------------- Keyboard + tab switching ---------------- */
  const KEYMAP = {
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", Space: "action",
  };
  document.addEventListener("keydown", (e) => {
    const k = KEYMAP[e.code];
    if (!k || !current || !A.isActive(current.id) || !A.inView() || A.resultOpen()) return;
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (document.activeElement?.classList.contains("arcade__tab") && k !== "action") return;
    e.preventDefault();
    keys[k] = true;
    if (document.activeElement?.classList.contains("arcade__tab")) document.activeElement.blur();
    if ((current.state === "ready" || current.state === "paused") && (k === "action" || k === "up")) { current.begin(); if (current.id !== "runner") return; }
    if (!e.repeat) current.key?.(k);
  });
  document.addEventListener("keyup", (e) => {
    const k = KEYMAP[e.code];
    if (!k) return;
    keys[k] = false;
    current?.keyup?.(k);
  });

  const activate = (id) => {
    Object.values(games).forEach((g) => g.stop());
    Object.keys(keys).forEach((k) => (keys[k] = false));
    current = games[id] || null;
    if (current) { current.fit(); current.reset(); current.start(); }
  };
  document.addEventListener("arcade:tab", (e) => activate(e.detail));
  const first = Object.keys(games).find((id) => A.isActive(id));
  if (first) activate(first);
})();
