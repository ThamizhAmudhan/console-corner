/* Console Corner — Free Arcade
   Three small original games: Reflex Test, Combo Memory, Penalty Kings.
   No libraries. Best scores are saved in the visitor's own browser. */

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const section = $("#arcade");
  if (!section) return;

  /* ---------- Shared helpers ---------- */
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem("cc_best_" + k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem("cc_best_" + k, JSON.stringify(v)); } catch {} },
  };

  const GAMES = {
    street:  { title: "Street Racer",  unit: "",   lowerIsBetter: false },
    blaster: { title: "Space Blaster", unit: "",   lowerIsBetter: false },
    runner:  { title: "Neon Runner",   unit: " m", lowerIsBetter: false },
    reflex:  { title: "Reflex Test",  unit: "ms", lowerIsBetter: true },
    combo:   { title: "Combo Memory", unit: "",   lowerIsBetter: false },
    penalty: { title: "Penalty Kings", unit: "/5", lowerIsBetter: false },
    snake:   { title: "Snake",         unit: "",   lowerIsBetter: false },
    racer:   { title: "Brick Racer",   unit: "",   lowerIsBetter: false },
    blocks:  { title: "Block Stack",   unit: "",   lowerIsBetter: false },
    bricks:  { title: "Brick Breaker", unit: "",   lowerIsBetter: false },
  };

  const showBest = (game) => {
    const v = store.get(game);
    const el = $(`[data-best="${game}"]`);
    if (el) el.textContent = v == null ? "–" : `${v}${GAMES[game].unit}`;
  };
  Object.keys(GAMES).forEach(showBest);

  const saveBest = (game, score) => {
    const prev = store.get(game);
    const better = prev == null || (GAMES[game].lowerIsBetter ? score < prev : score > prev);
    if (better) { store.set(game, score); showBest(game); }
    return better;
  };

  // Tiny sound engine (created on first tap, as browsers require)
  let audio;
  const beep = (freq = 440, ms = 120, type = "square", vol = 0.05) => {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + ms / 1000);
      o.connect(g).connect(audio.destination);
      o.start(); o.stop(audio.currentTime + ms / 1000);
    } catch {}
  };

  /* ---------- Result overlay ---------- */
  const result = $("#result");
  let replay = () => {};
  const showResult = (game, scoreText, rank, isBest, shareScore) => {
    $("#resultLabel").textContent = isBest ? "New personal best!" : `${GAMES[game].title} · your score`;
    $("#resultScore").textContent = scoreText;
    $("#resultRank").textContent = rank;
    const url = location.href.split("#")[0];
    const msg = `I scored ${shareScore} on Console Corner's ${GAMES[game].title} 🎮 Think you can beat me? ${url}#arcade`;
    $("#resultShare").href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    result.hidden = false;
    $("#resultAgain").focus({ preventScroll: true });
  };
  const hideResult = () => (result.hidden = true);
  $("#resultAgain").addEventListener("click", () => { hideResult(); replay(); });

  /* ---------- Tabs ---------- */
  const tabs = $$(".arcade__tab");
  let active = "street";
  const activate = (game) => {
    active = game;
    hideResult();
    tabs.forEach((t) => {
      const on = t.dataset.game === game;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
    });
    $$(".game").forEach((g) => (g.hidden = g.id !== `game-${game}`));
    Reflex.reset(); Combo.reset(); Penalty.reset();
    if (game === "penalty") Penalty.start();
    $(".arcade__screen").classList.toggle("is-retro", game === "retro");
    document.dispatchEvent(new CustomEvent("arcade:tab", { detail: game }));
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", (e) => {
      activate(t.dataset.game);
      // Mouse/touch click: release focus so arrow keys control the game, not the tabs
      if (e.detail > 0) t.blur();
    });
    t.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
      const next = tabs[(i + dir + tabs.length) % tabs.length];
      next.focus(); activate(next.dataset.game);
    });
  });

  // Keyboard controls only when the arcade is on screen and the visitor isn't typing in a form
  const arcadeInView = () => {
    const r = section.getBoundingClientRect();
    return r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3;
  };
  document.addEventListener("keydown", (e) => {
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || !arcadeInView()) return;
    if (!result.hidden || !["reflex", "combo", "penalty"].includes(active)) return;
    if (e.code === "Space") {
      if (document.activeElement?.classList.contains("arcade__tab")) return;
      if (active === "reflex") { e.preventDefault(); Reflex.tap(); }
      if (active === "penalty") { e.preventDefault(); Penalty.shoot(); }
    }
    if (active === "combo") {
      const map = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
      if (e.key in map && !document.activeElement?.classList.contains("arcade__tab")) {
        e.preventDefault(); Combo.press(map[e.key]);
      }
    }
  });

  // Shared API for the 90s handheld (js/retro.js)
  window.CCArcade = {
    showResult, saveBest, beep, hideResult, inView: arcadeInView,
    getBest: (g) => store.get(g),
    setReplay: (fn) => (replay = fn),
    isActive: (g) => active === g,
    resultOpen: () => !result.hidden,
  };

  /* =========================================================
     1) REFLEX TEST — wait for red, tap fast. Average of 3.
     ========================================================= */
  const Reflex = (() => {
    const pad = $("#reflexPad");
    const big = $(".reflex-pad__big", pad);
    const small = $(".reflex-pad__small", pad);
    const ROUNDS = 3;
    let state = "idle", timer, goAt = 0, times = [];

    const set = (s, b, sm) => { state = s; pad.dataset.state = s; big.textContent = b; small.textContent = sm; };

    const arm = () => {
      set("wait", "Wait…", `Round ${times.length + 1} of ${ROUNDS}. Tap when it turns red.`);
      timer = setTimeout(() => {
        goAt = performance.now();
        set("go", "TAP!", "Now!");
        beep(880, 90);
      }, 1200 + Math.random() * 2300);
    };

    const rank = (ms) =>
      ms < 220 ? "Pro reflexes. A PS5 is waiting for you."
      : ms < 270 ? "Sharp! Ready for ranked FC matches."
      : ms < 340 ? "Solid. A few sessions and you'll be elite."
      : "Needs a warm-up. Come train at Console Corner!";

    const tap = () => {
      if (state === "idle" || state === "done") { times = []; arm(); return; }
      if (state === "wait") {
        clearTimeout(timer);
        beep(160, 200, "sawtooth");
        set("early", "Too soon!", "Tap to retry this round.");
        return;
      }
      if (state === "early") { arm(); return; }
      if (state === "go") {
        const ms = Math.round(performance.now() - goAt);
        times.push(ms);
        if (times.length < ROUNDS) {
          set("done", `${ms} ms`, `Round ${times.length} done. Tap for the next one.`);
          state = "between";
          pad.dataset.state = "done";
          return;
        }
        const avg = Math.round(times.reduce((a, b) => a + b, 0) / ROUNDS);
        set("done", `${avg} ms`, "Tap to play again.");
        const best = saveBest("reflex", avg);
        replay = () => { times = []; arm(); };
        showResult("reflex", `${avg} ms`, rank(avg), best, `${avg} ms`);
        return;
      }
      if (state === "between") arm();
    };

    pad.addEventListener("pointerdown", (e) => { e.preventDefault(); tap(); });
    pad.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); tap(); } });

    return {
      tap,
      reset() { clearTimeout(timer); times = []; set("idle", "Tap to start", "Wait for red, then tap as fast as you can."); },
    };
  })();

  /* =========================================================
     2) COMBO MEMORY — repeat a growing △ ○ ✕ □ sequence.
     ========================================================= */
  const Combo = (() => {
    const btns = $$(".cbtn");
    const msg = $("#comboMsg");
    const lvl = $("#comboLevel");
    const startBtn = $("#comboStart");
    const TONES = [523, 659, 392, 330]; // △ ○ ✕ □
    let seq = [], pos = 0, accepting = false, token = 0;

    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const lock = (on) => btns.forEach((b) => (b.disabled = on));

    const flash = async (i, ms) => {
      btns[i].classList.add("is-lit"); beep(TONES[i], ms * 0.9, "triangle", 0.07);
      await wait(ms);
      btns[i].classList.remove("is-lit");
    };

    const playSeq = async () => {
      const my = ++token;
      accepting = false; lock(true);
      msg.textContent = "Watch…";
      await wait(500);
      const speed = Math.max(260, 560 - seq.length * 25);
      for (const i of seq) {
        if (my !== token) return;
        await flash(i, speed);
        await wait(110);
      }
      if (my !== token) return;
      pos = 0; accepting = true; lock(false);
      msg.textContent = "Your turn!";
    };

    const nextRound = () => {
      seq.push(Math.floor(Math.random() * 4));
      lvl.textContent = seq.length - 1;
      playSeq();
    };

    const rank = (n) =>
      n >= 12 ? "Legendary memory. Pro combo player!"
      : n >= 8 ? "Big brain! Fighting-game combos are easy for you."
      : n >= 5 ? "Nice! Keep practising those combos."
      : "Warm-up round. Try again!";

    const press = (i) => {
      if (!accepting) return;
      flash(i, 160);
      if (i !== seq[pos]) {
        accepting = false; lock(true);
        beep(140, 350, "sawtooth");
        const score = seq.length - 1;
        msg.textContent = "Wrong button!";
        startBtn.hidden = false; startBtn.textContent = "Play again";
        const best = saveBest("combo", score);
        replay = start;
        setTimeout(() => showResult("combo", `Level ${score}`, rank(score), best, `level ${score}`), 500);
        return;
      }
      pos++;
      if (pos === seq.length) {
        accepting = false; lock(true);
        lvl.textContent = seq.length;
        msg.textContent = "Nice!";
        setTimeout(nextRound, 600);
      }
    };

    const start = () => { seq = []; startBtn.hidden = true; lvl.textContent = 0; nextRound(); };

    btns.forEach((b) => b.addEventListener("pointerdown", (e) => { e.preventDefault(); press(+b.dataset.i); }));
    btns.forEach((b) => b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(+b.dataset.i); } }));
    startBtn.addEventListener("click", start);
    lock(true);

    return {
      press,
      reset() {
        token++; seq = []; accepting = false; lock(true);
        lvl.textContent = 0; msg.textContent = "Watch the combo, then repeat it.";
        startBtn.hidden = false; startBtn.textContent = "Start";
      },
    };
  })();

  /* =========================================================
     3) PENALTY KINGS — time your shot, beat the keeper. 5 shots.
     ========================================================= */
  const Penalty = (() => {
    const canvas = $("#penCanvas");
    const ctx = canvas.getContext("2d");
    const goalsEl = $("#penGoals");
    const dots = $$("#penShots i");
    const W = 720, H = 420;                 // game coordinates
    const GOAL = { l: 150, r: 570, t: 70, b: 250 };
    const AIM_Y = 150, KEEP_Y = 200, REACH = 50;
    const KEEP_MIN = 215, KEEP_MAX = 505;

    let raf = 0, running = false, last = 0;
    let phase = "aim"; // aim | flight | verdict | over
    let shot = 0, goals = 0;
    let aimT = 0, aimX = W / 2, speed = 300;
    let keeperX = W / 2, keeperFrom = W / 2, keeperTo = W / 2, swayT = 0;
    let ball = { x: W / 2, y: 370, fx: W / 2, fy: 370, tx: W / 2, ty: AIM_Y, t: 0 };
    let verdict = "", verdictT = 0;
    let scale = 1, ox = 0, oy = 0;

    const fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!cw || !ch) return;
      canvas.width = cw * dpr; canvas.height = ch * dpr;
      scale = Math.min(cw / W, ch / H);
      ox = (cw - W * scale) / 2; oy = (ch - H * scale) / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    new ResizeObserver(() => { fit(); draw(); }).observe(canvas);

    const ease = (t) => 1 - Math.pow(1 - t, 3);

    const newShot = () => {
      phase = "aim";
      aimT = Math.random();
      speed = 330 + shot * 55;               // gets faster every shot
      keeperX = keeperFrom = keeperTo = W / 2;
      ball = { x: W / 2, y: 370, fx: W / 2, fy: 370, tx: W / 2, ty: AIM_Y, t: 0 };
    };

    const shoot = () => {
      if (!running) return;
      if (phase === "over") { reset(); start(); return; }
      if (phase !== "aim") return;
      phase = "flight";
      beep(220, 80, "triangle", 0.08);
      ball.tx = aimX; ball.t = 0;
      // Keeper reads the shot about half the time, otherwise guesses
      const reads = Math.random() < 0.5;
      const target = reads ? aimX + (Math.random() - 0.5) * 90 : KEEP_MIN + Math.random() * (KEEP_MAX - KEEP_MIN);
      keeperFrom = keeperX;
      keeperTo = Math.max(KEEP_MIN, Math.min(KEEP_MAX, target));
    };

    const finishShot = () => {
      const saved = Math.abs(ball.tx - keeperTo) < REACH;
      if (!saved) goals++;
      dots[shot].className = saved ? "miss" : "goal";
      goalsEl.textContent = goals;
      verdict = saved ? "SAVED!" : "GOAL!";
      saved ? beep(120, 300, "sawtooth") : (beep(660, 120, "square", 0.06), setTimeout(() => beep(990, 180, "square", 0.06), 120));
      verdictT = 0; phase = "verdict";
      shot++;
    };

    const rank = (g) =>
      g === 5 ? "Perfect five! You're the Penalty King."
      : g === 4 ? "Clinical finishing. Almost perfect!"
      : g === 3 ? "Solid. The keeper got lucky."
      : "The keeper wins this time. Rematch?";

    const update = (dt) => {
      if (phase === "aim") {
        aimT += (speed * dt) / (GOAL.r - GOAL.l - 40);
        const tri = 1 - Math.abs((aimT % 2) - 1);           // linear back-and-forth
        aimX = GOAL.l + 20 + tri * (GOAL.r - GOAL.l - 40);
        swayT += dt;
        keeperX = W / 2 + Math.sin(swayT * 2.2) * 45;       // keeper shuffles on the line
      } else if (phase === "flight") {
        ball.t = Math.min(1, ball.t + dt / 0.45);
        const e = ease(ball.t);
        ball.x = ball.fx + (ball.tx - ball.fx) * e;
        ball.y = ball.fy + (ball.ty - ball.fy) * e - Math.sin(Math.PI * e) * 30;
        const k = ease(Math.min(1, ball.t / 0.8));
        keeperX = keeperFrom + (keeperTo - keeperFrom) * k;
        if (ball.t >= 1) finishShot();
      } else if (phase === "verdict") {
        verdictT += dt;
        if (verdictT > 1.0) {
          if (shot >= 5) {
            phase = "over";
            const best = saveBest("penalty", goals);
            replay = () => { reset(); start(); };
            showResult("penalty", `${goals}/5`, rank(goals), best, `${goals}/5 penalties`);
          } else newShot();
        }
      }
    };

    const draw = () => {
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      ctx.save();
      // pitch background fills the whole canvas
      const bg = ctx.createLinearGradient(0, 0, 0, ch);
      bg.addColorStop(0, "#07130b"); bg.addColorStop(1, "#0f2a17");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
      ctx.translate(ox, oy); ctx.scale(scale, scale);

      // mowing stripes
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? "rgba(255,255,255,.025)" : "rgba(0,0,0,.05)";
        ctx.fillRect(0, GOAL.b + i * 22, W, 22);
      }
      // crowd glow
      const glow = ctx.createRadialGradient(W / 2, 0, 10, W / 2, 0, 420);
      glow.addColorStop(0, "rgba(255,31,61,.25)"); glow.addColorStop(1, "rgba(255,31,61,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, GOAL.b);

      // net
      ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1;
      for (let x = GOAL.l; x <= GOAL.r; x += 16) { ctx.beginPath(); ctx.moveTo(x, GOAL.t); ctx.lineTo(x, GOAL.b); ctx.stroke(); }
      for (let y = GOAL.t; y <= GOAL.b; y += 16) { ctx.beginPath(); ctx.moveTo(GOAL.l, y); ctx.lineTo(GOAL.r, y); ctx.stroke(); }
      // lines
      ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(40, GOAL.b); ctx.lineTo(W - 40, GOAL.b); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(90, GOAL.b); ctx.lineTo(90, 330); ctx.lineTo(W - 90, 330); ctx.lineTo(W - 90, GOAL.b); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.arc(W / 2, 370, 4, 0, Math.PI * 2); ctx.fill();
      // posts
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(GOAL.l, GOAL.b); ctx.lineTo(GOAL.l, GOAL.t); ctx.lineTo(GOAL.r, GOAL.t); ctx.lineTo(GOAL.r, GOAL.b); ctx.stroke();

      // keeper (simple figure, red kit)
      const kx = keeperX, diving = phase !== "aim" ? Math.max(-1, Math.min(1, (keeperTo - keeperFrom) / 120)) : 0;
      ctx.save(); ctx.translate(kx, KEEP_Y); ctx.rotate(diving * 0.9 * (phase === "aim" ? 0 : 1));
      ctx.fillStyle = "#ff1f3d"; ctx.strokeStyle = "#ff1f3d"; ctx.lineWidth = 9; ctx.lineCap = "round";
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-16, -32, 32, 44, 8) : ctx.rect(-16, -32, 32, 44); ctx.fill(); // body
      ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(-40, -52); ctx.moveTo(14, -26); ctx.lineTo(40, -52); ctx.stroke(); // arms
      ctx.strokeStyle = "#1b1b26"; ctx.beginPath(); ctx.moveTo(-8, 12); ctx.lineTo(-12, 44); ctx.moveTo(8, 12); ctx.lineTo(12, 44); ctx.stroke(); // legs
      ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(-42, -54, 7, 0, 7); ctx.arc(42, -54, 7, 0, 7); ctx.fill(); // gloves
      ctx.fillStyle = "#e8b48a"; ctx.beginPath(); ctx.arc(0, -44, 11, 0, 7); ctx.fill();               // head
      ctx.restore();

      // aim marker
      if (phase === "aim") {
        ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(aimX, AIM_Y, 16, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(aimX - 24, AIM_Y); ctx.lineTo(aimX - 8, AIM_Y); ctx.moveTo(aimX + 8, AIM_Y); ctx.lineTo(aimX + 24, AIM_Y);
        ctx.moveTo(aimX, AIM_Y - 24); ctx.lineTo(aimX, AIM_Y - 8); ctx.moveTo(aimX, AIM_Y + 8); ctx.lineTo(aimX, AIM_Y + 24); ctx.stroke();
      }

      // ball (shrinks as it travels)
      const r = 13 - ball.t * 5;
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(ball.x, ball.fy + (ball.ty - ball.fy) * ease(ball.t) + 12, r, r * 0.35, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ball.x, ball.y, r, 0, 7); ctx.fill();
      ctx.fillStyle = "#1b1b26"; ctx.beginPath(); ctx.arc(ball.x, ball.y, r * 0.38, 0, 7); ctx.fill();

      // text
      ctx.textAlign = "center";
      if (phase === "verdict") {
        const s = 1 + Math.max(0, 0.3 - verdictT) * 1.5;
        ctx.save(); ctx.translate(W / 2, 315); ctx.scale(s, s);
        ctx.font = "700 54px 'Chakra Petch', sans-serif";
        ctx.fillStyle = verdict === "GOAL!" ? "#2bdc6b" : "#ff1f3d";
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 24;
        ctx.fillText(verdict, 0, 0); ctx.restore();
      } else if (phase === "aim") {
        ctx.font = "600 18px Manrope, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.75)";
        ctx.fillText(`Shot ${shot + 1} of 5 · tap to shoot`, W / 2, 410);
      }
      ctx.restore();
    };

    const loop = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0);
      last = t;
      update(dt); draw();
      if (running) raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (running) return;
      running = true; fit(); last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const reset = () => {
      running = false; cancelAnimationFrame(raf);
      shot = 0; goals = 0; goalsEl.textContent = 0;
      dots.forEach((d) => (d.className = ""));
      newShot(); fit(); draw();
    };

    canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); shoot(); });

    // Pause the animation when the arcade is off screen (saves battery)
    new IntersectionObserver(([en]) => {
      if (active !== "penalty") return;
      if (en.isIntersecting && phase !== "over") start();
      else { running = false; cancelAnimationFrame(raf); }
    }).observe(canvas);

    reset();
    return { start, reset, shoot };
  })();
})();

/* Hide the mobile quick-action bar while the visitor is playing */
(() => {
  const screen = document.querySelector(".arcade__screen");
  if (!screen || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(([e]) => document.body.classList.toggle("in-arcade", e.isIntersecting), { threshold: 0.35 }).observe(screen);
})();
