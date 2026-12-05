/* Console Corner — "Pocket 4-in-1" 90s handheld
   A brick-game style LCD (10 × 20 cells) with four original games:
   Snake, Brick Racer, Block Stack and Brick Breaker. */

(() => {
  const A = window.CCArcade;
  const panel = document.getElementById("game-retro");
  if (!A || !panel) return;

  const COLS = 10, ROWS = 20;
  const canvas = document.getElementById("lcd");
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2); // canvas is 600×768 for a 300×384 layout → sharp on all screens
  const W = 300, H = 384, CELL = 18, OX = 12, OY = 12, PX = 206;
  const C_ON = "#1c2611", C_OFF = "rgba(28,38,17,.09)";

  const menu = document.getElementById("hhMenu");
  const menuBtns = [...menu.querySelectorAll("button")];

  const rnd = (n) => Math.floor(Math.random() * n);
  const beep = (f, ms, type = "square", v = 0.035) => A.beep(f, ms, type, v);

  /* ---------------- Screen ---------------- */
  const cells = new Uint8Array(COLS * ROWS);
  const on = (x, y) => { if (x >= 0 && x < COLS && y >= 0 && y < ROWS) cells[y * COLS + x] = 1; };

  const drawCell = (px, py, size, lit) => {
    ctx.strokeStyle = lit ? C_ON : C_OFF;
    ctx.fillStyle = lit ? C_ON : C_OFF;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(px + 1.5, py + 1.5, size - 3, size - 3);
    ctx.fillRect(px + size * 0.28, py + size * 0.28, size * 0.44, size * 0.44);
  };

  const text = (str, x, y, size = 13, align = "left", weight = 700) => {
    ctx.fillStyle = C_ON;
    ctx.font = `${weight} ${size}px "Chakra Petch", ui-monospace, monospace`;
    ctx.textAlign = align;
    ctx.fillText(str, x, y);
  };

  const render = () => {
    // LCD glass
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#b2c196"); g.addColorStop(1, "#97a77d");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // playfield frame
    ctx.strokeStyle = "rgba(28,38,17,.55)"; ctx.lineWidth = 1.5;
    ctx.strokeRect(OX - 4, OY - 4, COLS * CELL + 8, ROWS * CELL + 8);
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) drawCell(OX + x * CELL, OY + y * CELL, CELL, cells[y * COLS + x]);

    // side panel
    if (game) {
      text(game.label, PX, 30, 12);
      text("SCORE", PX, 62, 11, "left", 600);
      text(String(game.score).padStart(5, "0"), PX, 82, 20);
      text("HI", PX, 110, 11, "left", 600);
      text(String(Math.max(hi, game.score)).padStart(5, "0"), PX, 130, 20);
      text("LEVEL", PX, 158, 11, "left", 600);
      text(String(game.level), PX, 178, 20);
      if (game.preview) {
        text("NEXT", PX, 210, 11, "left", 600);
        const pv = game.preview();
        for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) drawCell(PX + x * 13, 218 + y * 13, 13, pv[y]?.[x]);
      }
      if (game.lives != null) {
        text("LIVES", PX, 210, 11, "left", 600);
        for (let i = 0; i < 3; i++) drawCell(PX + i * 16, 218, 16, i < game.lives);
      }
      text(paused ? "PAUSE" : "", PX, 300, 14);
      text("SELECT: MENU", PX, 352, 9, "left", 600);
      text("START: PAUSE", PX, 366, 9, "left", 600);
    } else {
      text("POCKET", PX, 40, 14); text("4-IN-1", PX, 58, 14);
      text("HI SCORES", PX, 100, 10, "left", 600);
      [["SNAKE", "snake"], ["RACER", "racer"], ["BLOCKS", "blocks"], ["BRICKS", "bricks"]].forEach(([n, k], i) => {
        text(n, PX, 122 + i * 34, 10, "left", 600);
        text(String(A.getBest(k) ?? 0).padStart(5, "0"), PX, 138 + i * 34, 14);
      });
    }
    if (banner) {
      ctx.fillStyle = "rgba(178,193,150,.92)";
      ctx.fillRect(OX + 6, OY + 150, COLS * CELL - 12, 52);
      ctx.strokeStyle = C_ON; ctx.lineWidth = 2;
      ctx.strokeRect(OX + 6, OY + 150, COLS * CELL - 12, 52);
      text(banner, OX + (COLS * CELL) / 2, OY + 183, 18, "center");
    }
  };

  /* ---------------- Engine ---------------- */
  let game = null, raf = 0, last = 0, paused = false, banner = "", hi = 0, ending = 0;
  const held = {};

  const loop = (t) => {
    const dt = Math.min(0.1, (t - last) / 1000 || 0);
    last = t;
    cells.fill(0);
    if (game) {
      if (ending) {
        // classic "screen fill" game-over wipe
        ending += dt;
        game.draw();
        const rows = Math.min(ROWS, Math.floor(ending * 28));
        for (let y = ROWS - rows; y < ROWS; y++) for (let x = 0; x < COLS; x++) on(x, y);
        if (ending > 1.15) return finish();
      } else if (!paused) {
        game.update(dt);
        game.draw();
      } else game.draw();
    } else attract(t);
    render();
    raf = requestAnimationFrame(loop);
  };

  const run = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); };
  const stop = () => cancelAnimationFrame(raf);

  // little animation behind the menu
  const attract = (t) => {
    const k = Math.floor(t / 120);
    for (let i = 0; i < 14; i++) on((i * 7 + k) % COLS, (i * 3 + Math.floor(k / 2)) % ROWS);
  };

  const showMenu = () => {
    game = null; paused = false; banner = ""; ending = 0;
    menu.hidden = false;
    run();
  };

  const startGame = (key) => {
    menu.hidden = true;
    A.hideResult();
    game = GAMES[key]();
    game.key = key;
    hi = A.getBest(key) ?? 0;
    paused = false; banner = ""; ending = 0;
    beep(660, 70); setTimeout(() => beep(880, 90), 80);
    run();
  };

  const gameOver = () => {
    if (ending) return;
    ending = 0.0001;
    beep(220, 160, "sawtooth"); setTimeout(() => beep(150, 260, "sawtooth"), 170);
  };

  const RANKS = {
    snake: (s) => s >= 30 ? "Snake master! Pure 90s skill." : s >= 15 ? "Long snake! Nice moves." : "Hungry for more? Try again!",
    racer: (s) => s >= 40 ? "Racing legend! Try the real thing on PS5." : s >= 20 ? "Fast hands! Ready for the big screen." : "Keep your eyes on the road!",
    blocks: (s) => s >= 3000 ? "Block-stacking champion!" : s >= 1000 ? "Smooth stacking!" : "Clear those lines! Try again.",
    bricks: (s) => s >= 300 ? "Brick-smashing pro!" : s >= 120 ? "Nice breaking!" : "Keep that ball alive!",
  };

  const finish = () => {
    stop();
    const g = game;
    const best = A.saveBest(g.key, g.score);
    A.setReplay(() => startGame(g.key));
    banner = "GAME OVER";
    render();
    A.showResult(g.key, String(g.score), RANKS[g.key](g.score), best, `${g.score} points`);
    ending = 0;
    game = null;
    menu.hidden = false;
    menu.classList.add("is-dim");
  };

  /* ---------------- Input ---------------- */
  let menuIndex = 0;
  const selectMenu = (i) => {
    menuIndex = (i + menuBtns.length) % menuBtns.length;
    menuBtns.forEach((b, j) => b.classList.toggle("is-sel", j === menuIndex));
  };
  menuBtns.forEach((b, i) => b.addEventListener("click", () => { selectMenu(i); startGame(b.dataset.g); }));

  const press = (btn) => {
    if (A.resultOpen()) return;
    if (!game) {
      menu.classList.remove("is-dim");
      if (btn === "up") { selectMenu(menuIndex - 1); beep(520, 40); }
      if (btn === "down") { selectMenu(menuIndex + 1); beep(520, 40); }
      if (btn === "a" || btn === "start") startGame(menuBtns[menuIndex].dataset.g);
      return;
    }
    if (ending) return;
    if (btn === "select") { showMenu(); return; }
    if (btn === "start") { paused = !paused; beep(paused ? 300 : 600, 60); return; }
    if (!paused) game.input(btn);
  };

  // Touch / mouse buttons with hold-to-repeat for directions
  const REPEAT = new Set(["left", "right", "down"]);
  panel.querySelectorAll("[data-btn]").forEach((el) => {
    let t1, t2;
    const btn = el.dataset.btn;
    const release = () => { clearTimeout(t1); clearInterval(t2); held[btn] = false; el.classList.remove("is-down"); };
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      held[btn] = true; el.classList.add("is-down");
      press(btn);
      if (REPEAT.has(btn)) t1 = setTimeout(() => (t2 = setInterval(() => press(btn), 75)), 220);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => el.addEventListener(ev, release));
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  });

  const KEYS = {
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right",
    Space: "a", KeyZ: "a", KeyX: "b", Enter: "start", Escape: "select", KeyP: "start",
  };
  document.addEventListener("keydown", (e) => {
    const btn = KEYS[e.code];
    if (!btn || !A.isActive("retro") || !A.inView()) return;
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (document.activeElement?.classList.contains("arcade__tab") && /up|down|left|right/.test(btn)) return;
    e.preventDefault();
    held[btn] = true;
    if (e.repeat && !REPEAT.has(btn)) return;
    press(btn);
  });
  document.addEventListener("keyup", (e) => { const btn = KEYS[e.code]; if (btn) held[btn] = false; });

  // Start/stop with the arcade tab, pause when scrolled away
  document.addEventListener("arcade:tab", (e) => {
    if (e.detail === "retro") showMenu();
    else { stop(); if (game) paused = true; }
  });
  new IntersectionObserver(([en]) => {
    if (!A.isActive("retro")) return;
    if (en.isIntersecting) { if (!A.resultOpen()) run(); }
    else { if (game && !ending) paused = true; stop(); }
  }).observe(canvas);

  /* =========================================================
     GAMES — each returns { label, score, level, update(dt), draw(), input(btn) }
     ========================================================= */
  const GAMES = {};

  /* ---------- SNAKE ---------- */
  GAMES.snake = () => {
    let body = [{ x: 4, y: 10 }, { x: 3, y: 10 }, { x: 2, y: 10 }];
    let dir = { x: 1, y: 0 }, queue = [], acc = 0, blink = 0;
    const g = { label: "SNAKE", score: 0, level: 1 };
    const free = () => {
      let p;
      do p = { x: rnd(COLS), y: rnd(ROWS) }; while (body.some((b) => b.x === p.x && b.y === p.y));
      return p;
    };
    let food = free();
    const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    g.input = (b) => {
      const d = DIRS[b]; if (!d) return;
      const lastDir = queue[queue.length - 1] || dir;
      if (d.x === -lastDir.x && d.y === -lastDir.y) return;
      if (d.x === lastDir.x && d.y === lastDir.y) { acc += 1; return; } // same direction: dash one step
      if (queue.length < 2) queue.push(d);
    };
    const step = () => {
      dir = queue.shift() || dir;
      const head = { x: body[0].x + dir.x, y: body[0].y + dir.y };
      const eating = head.x === food.x && head.y === food.y;
      const hitsBody = body.slice(0, eating ? body.length : body.length - 1).some((b) => b.x === head.x && b.y === head.y);
      if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || hitsBody) return gameOver();
      body.unshift(head);
      if (eating) {
        g.score++; g.level = 1 + Math.floor(g.score / 5);
        beep(880, 50);
        if (body.length >= COLS * ROWS) return gameOver();
        food = free();
      } else body.pop();
    };
    g.update = (dt) => {
      blink += dt;
      acc += dt;
      const interval = Math.max(0.07, 0.26 - (g.level - 1) * 0.022);
      while (acc >= interval && !ending) { acc -= interval; step(); }
    };
    g.draw = () => {
      body.forEach((b) => on(b.x, b.y));
      if (Math.floor(blink * 5) % 2 === 0) on(food.x, food.y);
    };
    return g;
  };

  /* ---------- BRICK RACER ---------- */
  GAMES.racer = () => {
    const CAR = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [0, 3], [2, 3]];
    const LANES = [2, 5];
    let lane = 0, cars = [], acc = 0, road = 0, sinceSpawn = 6;
    const g = { label: "RACER", score: 0, level: 1 };
    const drawCar = (lx, top) => CAR.forEach(([x, y]) => on(lx + x, top + y));
    g.input = (b) => {
      if (b === "left" && lane !== 0) { lane = 0; beep(400, 25); }
      if (b === "right" && lane !== 1) { lane = 1; beep(400, 25); }
    };
    const crash = () => cars.some((c) => c.lane === lane && c.y + 3 >= 16 && c.y <= 19);
    const step = () => {
      road = (road + 1) % 4;
      cars.forEach((c) => c.y++);
      const before = cars.length;
      cars = cars.filter((c) => c.y < ROWS);
      g.score += before - cars.length;
      g.level = 1 + Math.floor(g.score / 10);
      if (before !== cars.length) beep(700, 25);
      sinceSpawn++;
      const gap = Math.max(6, 9 - Math.floor(g.level / 2));
      if (sinceSpawn >= gap && Math.random() < 0.6) { cars.push({ lane: rnd(2), y: -4 }); sinceSpawn = 0; }
      if (crash()) gameOver();
    };
    g.update = (dt) => {
      const boost = held.a || held.up;
      acc += dt * (boost ? 2 : 1);
      const interval = Math.max(0.055, 0.17 - (g.level - 1) * 0.012);
      while (acc >= interval && !ending) { acc -= interval; step(); }
      if (!ending && crash()) gameOver();
    };
    g.draw = () => {
      for (let y = 0; y < ROWS; y++) if ((y + road) % 4 !== 3) { on(0, y); on(COLS - 1, y); }
      cars.forEach((c) => drawCar(LANES[c.lane], c.y));
      drawCar(LANES[lane], 16);
    };
    return g;
  };

  /* ---------- BLOCK STACK ---------- */
  GAMES.blocks = () => {
    const SHAPES = [
      [[1, 1, 1, 1]],
      [[1, 1], [1, 1]],
      [[0, 1, 0], [1, 1, 1]],
      [[1, 0, 0], [1, 1, 1]],
      [[0, 0, 1], [1, 1, 1]],
      [[0, 1, 1], [1, 1, 0]],
      [[1, 1, 0], [0, 1, 1]],
    ];
    const board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    const rotate = (m) => m[0].map((_, i) => m.map((r) => r[i]).reverse());
    const bag = [];
    const nextShape = () => { if (!bag.length) bag.push(...[0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5)); return SHAPES[bag.pop()]; };
    let next = nextShape(), cur, acc = 0, lines = 0, flash = 0, clearing = [];
    const g = { label: "BLOCKS", score: 0, level: 1 };

    const fits = (m, px, py) =>
      m.every((r, y) => r.every((v, x) => !v || (px + x >= 0 && px + x < COLS && py + y < ROWS && (py + y < 0 || !board[py + y][px + x]))));

    const spawn = () => {
      const m = next; next = nextShape();
      cur = { m, x: Math.floor((COLS - m[0].length) / 2), y: -m.length + 1 };
      if (!fits(cur.m, cur.x, cur.y)) gameOver();
    };

    const lock = () => {
      cur.m.forEach((r, y) => r.forEach((v, x) => { if (v) { if (cur.y + y < 0) return gameOver(); board[cur.y + y][cur.x + x] = 1; } }));
      if (ending) return;
      clearing = board.map((r, i) => (r.every(Boolean) ? i : -1)).filter((i) => i >= 0);
      if (clearing.length) {
        flash = 0.25;
        g.score += [0, 100, 300, 500, 800][clearing.length] * g.level;
        lines += clearing.length;
        g.level = 1 + Math.floor(lines / 10);
        beep(clearing.length === 4 ? 1100 : 900, 120);
      } else beep(260, 30);
      cur = null;
    };

    const fall = () => {
      if (fits(cur.m, cur.x, cur.y + 1)) { cur.y++; return true; }
      lock(); return false;
    };

    g.preview = () => next.map((r) => r.map(Boolean));
    g.input = (b) => {
      if (!cur) return;
      if (b === "left" && fits(cur.m, cur.x - 1, cur.y)) cur.x--;
      if (b === "right" && fits(cur.m, cur.x + 1, cur.y)) cur.x++;
      if (b === "down") { if (fall()) g.score += 1; acc = 0; }
      if (b === "up" || b === "a") {
        const r = rotate(cur.m);
        for (const k of [0, -1, 1, -2, 2]) if (fits(r, cur.x + k, cur.y)) { cur.m = r; cur.x += k; beep(500, 20); break; }
      }
      if (b === "b") { let n = 0; while (fall()) n++; g.score += n * 2; acc = 0; }
    };
    g.update = (dt) => {
      if (flash > 0) {
        flash -= dt;
        if (flash <= 0) {
          clearing.sort((a, b) => b - a).forEach((i) => board.splice(i, 1));
          clearing.forEach(() => board.unshift(Array(COLS).fill(0)));
          clearing = [];
        }
        return;
      }
      if (!cur) { spawn(); return; }
      acc += dt;
      const interval = Math.max(0.08, 0.7 - (g.level - 1) * 0.06);
      if (acc >= interval) { acc = 0; fall(); }
    };
    g.draw = () => {
      board.forEach((r, y) => r.forEach((v, x) => { if (v && !(clearing.includes(y) && Math.floor(flash * 20) % 2)) on(x, y); }));
      if (cur) cur.m.forEach((r, y) => r.forEach((v, x) => v && on(cur.x + x, cur.y + y)));
    };
    spawn();
    return g;
  };

  /* ---------- BRICK BREAKER ---------- */
  GAMES.bricks = () => {
    let bricks, paddle = 3, ball, acc = 0, stuck = true;
    const g = { label: "BRICKS", score: 0, level: 1, lives: 3 };
    const fill = () => { bricks = Array.from({ length: 4 }, () => Array(COLS).fill(1)); };
    const reset = () => { stuck = true; ball = { x: paddle + 1, y: 18, dx: Math.random() < 0.5 ? -1 : 1, dy: -1 }; };
    const brickAt = (x, y) => y >= 0 && y < bricks.length && x >= 0 && x < COLS && bricks[y][x];
    const hit = (x, y) => { bricks[y][x] = 0; g.score += g.level; beep(760, 30); };
    fill(); reset();

    g.input = (b) => {
      if (b === "left" && paddle > 0) paddle--;
      if (b === "right" && paddle < COLS - 3) paddle++;
      if (stuck) ball.x = paddle + 1;
      if ((b === "a" || b === "up") && stuck) { stuck = false; beep(600, 40); }
    };

    const step = () => {
      let { x, y, dx, dy } = ball;
      if (x + dx < 0 || x + dx >= COLS) dx = -dx;
      if (y + dy < 0) dy = 1;
      // bricks: straight ahead first, then the diagonal
      if (brickAt(x, y + dy)) { hit(x, y + dy); dy = -dy; }
      else if (brickAt(x + dx, y + dy)) { hit(x + dx, y + dy); dy = -dy; dx = -dx; }
      // paddle
      if (y + dy === 19 && dy === 1) {
        const nx = x + dx;
        const onPad = (c) => c >= paddle && c <= paddle + 2;
        if (onPad(x) || onPad(nx)) {
          dy = -1;
          const hitCol = onPad(nx) ? nx : x;
          if (hitCol === paddle) dx = -1;
          else if (hitCol === paddle + 2) dx = 1;
          beep(420, 25);
        }
      }
      if (x + dx < 0 || x + dx >= COLS) dx = -dx;
      x += dx; y += dy;
      if (y >= ROWS) {
        g.lives--; beep(180, 200, "sawtooth");
        if (g.lives <= 0) { ball = { x, y: 19, dx, dy }; return gameOver(); }
        reset(); return;
      }
      ball = { x, y, dx, dy };
      if (bricks.every((r) => r.every((v) => !v))) {
        g.level++; g.score += 10 * g.level; fill(); reset();
        beep(990, 150);
      }
    };

    g.update = (dt) => {
      if (stuck) return;
      acc += dt;
      const interval = Math.max(0.06, 0.15 - (g.level - 1) * 0.015);
      while (acc >= interval && !ending && !stuck) { acc -= interval; step(); }
    };
    g.draw = () => {
      bricks.forEach((r, y) => r.forEach((v, x) => v && on(x, y)));
      for (let i = 0; i < 3; i++) on(paddle + i, 19);
      if (ball.y < ROWS) on(ball.x, ball.y);
    };
    return g;
  };

  // first paint
  render();
})();
