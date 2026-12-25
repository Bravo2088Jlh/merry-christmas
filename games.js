// See THIRD_PARTY.txt for project credits and MIT notices.
const choices = Array.from(document.querySelectorAll("nav button"));
const action = $("#action"),
  info = $("#stats"),
  tip = $("#tip");
let session, mode, level;
function clearGame() {
  session?.abort();
  $("#directions").hidden = true;
  dialog.classList.remove("maze");
  board.replaceChildren();
  board.className = "";
  delete board.dataset.banner;
  action.onclick = null;
}
function menu() {
  clearGame();
  $("#play").hidden = true;
  $("nav").hidden = false;
  $("dialog h2").textContent = "圣诞游乐场";
}
$("#menu").onclick = menu;
$("#presents").onclick = () => {
  menu();
  dialog.showModal();
};
$("#closeGame").onclick = () => dialog.close();
dialog.onclose = clearGame;
choices.forEach((button, i) => (button.onclick = () => start(i, 1)));
$("#again").onclick = () => start(mode, level);
function start(i, l) {
  clearGame();
  mode = i;
  level = l;
  session = new AbortController();
  const { signal } = session;
  const on = (target, event, fn) =>
    target.addEventListener(event, fn, { signal });
  const delay = (fn, ms) =>
    setTimeout(() => {
      if (!signal.aborted) fn();
    }, ms);
  $("nav").hidden = true;
  $("#play").hidden = false;
  $("dialog h2").textContent = choices[i].querySelector("strong").textContent;
  const report = (left, right) => {
    info.replaceChildren();
    for (const t of ["第 " + l + " / 3 关", left, right]) {
      const el = document.createElement("div");
      el.textContent = t;
      info.append(el);
    }
  };
  function button(title, fn) {
    action.disabled = false;
    action.textContent = title;
    action.onclick = fn;
  }
  function end(win) {
    session.abort();
    board.dataset.banner = win
      ? l === 3
        ? "✦ 全部通关 ✦"
        : "✦ 挑战成功 ✦"
      : "再试一次吧";
    tip.textContent = win ? "点亮一颗圣诞彩球！" : "这一关可以重新挑战";
    if (win) orbs[i % orbs.length].click();
    button(win && l < 3 ? "下一关" : "再挑战", () =>
      start(i, win ? (l % 3) + 1 : l),
    );
  }
  const surface = () => {
    const c = document.createElement("canvas");
    c.width = c.height = 800;
    board.append(c);
    const g = c.getContext("2d");
    g.scale(2, 2);
    return g;
  };
  const point = (e) => {
    let r = board.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * 400) / r.width,
      ((e.clientY - r.top) * 400) / r.height,
    ];
  };
  [ice, labyrinth, match, lights, sleigh][i]({
    signal,
    on,
    delay,
    report,
    button,
    end,
    surface,
    point,
    l,
  });
}
// Paddle angle and brick collision response adapted from samecchang/BrickBreaker.
function ice({ signal, on, report, button, end, surface, point, l }) {
  const g = surface(),
    bricks = [],
    particles = [];
  const width = 98 - l * 11;
  let paddle = 200,
    x = 200,
    y = 354,
    vx = 0,
    vy = 0,
    lives = 3,
    score = 0,
    running = false,
    held = 0,
    last = 0;
  const colors = ["#dc3851", "#ec922e", "#198a85", "#4876c5", "#9e55af"];
  for (let row = 0; row < l + 2; row++)
    for (let col = 0; col < 7; col++) {
      if (l === 1 && row === 0 && col % 2) continue;
      bricks.push({
        x: 8 + col * 55,
        y: 25 + row * 26,
        hp: (row + col) % (6 - l) === 0 ? 2 : 1,
        color: colors[row],
      });
    }
  function hud() {
    report("♥ " + lives, score + " 分");
  }
  function toggle() {
    running = !running;
    if (running && !vy) {
      vx = (rand() > 0.5 ? 1 : -1) * (94 + rand() * 50);
      vy = -208 - 28 * l;
    }
    button(running ? "暂停" : vy ? "继续" : "发球", toggle);
    tip.textContent = running
      ? "拖动或按左右键，靠雪橇边缘改变球路"
      : "点击发球或按空格，击碎所有冰块";
    if (!running && vy) tip.textContent = "游戏已暂停";
  }
  function ready() {
    running = true;
    vy = vx = 0;
    y = 354;
    x = paddle;
    toggle();
    hud();
  }
  function aim(e) {
    if (running || !vy)
      paddle = Math.min(400 - width / 2, Math.max(width / 2, point(e)[0]));
  }
  on(board, "pointerdown", (e) => {
    board.setPointerCapture(e.pointerId);
    aim(e);
    if (!running) toggle();
  });
  on(board, "pointermove", aim);
  on(document, "keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      held = e.key === "ArrowLeft" ? -1 : 1;
    }
    if (e.code === "Space" && !e.repeat) {
      e.preventDefault();
      toggle();
    }
  });
  on(document, "keyup", () => (held = 0));
  on(window, "blur", () => {
    held = 0;
    if (running) toggle();
  });
  function update(dt) {
    x += vx * dt;
    y += vy * dt;
    if (x < 7 || x > 393) {
      x = Math.max(7, Math.min(393, x));
      vx = -vx;
    }
    if (y < 7) {
      vy = Math.abs(vy);
      y = 7;
    }
    if (
      vy > 0 &&
      y >= 355 &&
      y <= 369 &&
      Math.abs(x - paddle) < width / 2 + 7
    ) {
      const rel = Math.max(-1, Math.min(1, (x - paddle) / (width / 2)));
      const angle = (rel * Math.PI) / 3,
        speed = Math.hypot(vx, vy);
      vx = speed * Math.sin(angle);
      vy = -speed * Math.cos(angle);
      y = 354;
    }
    if (y > 410) {
      if (--lives === 0) {
        hud();
        end(false);
      } else ready();
      return;
    }
    for (const b of bricks) {
      if (!b.hp) continue;
      const dx = x - b.x - 26,
        dy = y - b.y - 11;
      const ox = 33 - Math.abs(dx),
        oy = 18 - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      if (ox < oy) {
        vx = -vx;
        x += Math.sign(dx) * ox;
      } else {
        vy = -vy;
        y += Math.sign(dy) * oy;
      }
      b.hp--;
      score += 10;
      const k = Math.min(1.016, (320 + 50 * l) / Math.hypot(vx, vy));
      vx *= k;
      vy *= k;
      for (let j = 0; j < 10; j++)
        particles.push({
          x,
          y,
          vx: rand() * 200 - 100,
          vy: rand() * 190 - 100,
          t: 0.34,
        });
      hud();
      if (bricks.every((t) => !t.hp)) end(true);
      break;
    }
  }
  function rect(x, y, w, h, r, c) {
    g.fillStyle = c;
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h);
    g.fill();
  }
  function draw(t) {
    if (signal.aborted) return;
    let dt = Math.min(0.04, (t - last) / 1000);
    last = t;
    if (running || !vy)
      paddle = Math.max(
        width / 2,
        Math.min(400 - width / 2, paddle + held * 390 * dt),
      );
    if (!vy) x = paddle;
    for (let j = 0; j < 5 && running && !signal.aborted; j++) update(dt / 5);
    g.clearRect(0, 0, 400, 400);
    for (const b of bricks) {
      if (!b.hp) continue;
      rect(b.x, b.y, 52, 22, 5, b.color);
      rect(b.x + 2, b.y + 1, 48, 3, 2, "#ffffff80");
      rect(b.x + 23, b.y, 6, 22, 0, "#ffdf90");
      if (b.hp > 1) {
        g.fillStyle = "white";
        g.font = "16px sans-serif";
        g.fillText("❄", b.x + 3, b.y + 17);
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      let p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      rect(p.x, p.y, 3, 3, 1, "#ffc964");
      if ((p.t -= dt) < 0) particles.splice(i, 1);
    }
    rect(paddle - width / 2, 362, width, 13, 6, "#d6213f");
    rect(paddle - width / 2, 362, width, 4, 2, "#ffdf8d");
    g.shadowColor = "#9ceeff";
    g.shadowBlur = 20;
    rect(x - 7, y - 7, 14, 14, 7, "white");
    g.shadowBlur = 0;
    if (!signal.aborted) requestAnimationFrame(draw);
  }
  ready();
  requestAnimationFrame(draw);
}
// Randomized Eller maze from bestguy/generate-maze.
function labyrinth({ signal, on, report, button, end, surface, point, l }) {
  const g = surface(),
    n = 6 + 2 * l,
    size = 400 / n;
  const map = makeMaze(n, n, true, Math.floor(rand() * 1e9)).flat();
  const home = n * n - 1,
    gifts = new Set(),
    trail = new Set([0]);
  while (gifts.size < l + 3) gifts.add(1 + Math.floor(rand() * (home - 1)));
  const dirs = { top: -n, left: -1, right: 1, bottom: n };
  let pos = 0,
    moves = 0,
    hints = 4 - l,
    route = [];
  const center = (i) => [
    ((i % n) + 0.5) * size,
    (Math.floor(i / n) + 0.5) * size,
  ];
  function draw() {
    g.clearRect(0, 0, 400, 400);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = size * 0.57 + "px sans-serif";
    g.strokeStyle = "#8cd2e2";
    g.lineWidth = 2;
    g.beginPath();
    map.forEach((c, i) => {
      const x = c.x * size,
        y = c.y * size;
      if (c.top) {
        g.moveTo(x, y);
        g.lineTo(x + size, y);
      }
      if (c.left) {
        g.moveTo(x, y);
        g.lineTo(x, y + size);
      }
      if (trail.has(i)) {
        g.fillStyle = "#25637a";
        g.fillRect(x, y, size, size);
      }
      if (route.includes(i)) {
        g.fillStyle = "#a16d2b";
        g.fillRect(x, y, size, size);
      }
    });
    g.stroke();
    g.fillStyle = "#fff";
    for (const i of gifts) g.fillText("🎁", ...center(i));
    g.fillText("🏠", ...center(home));
    g.fillText("⛄", ...center(pos));
    report(moves + " 步", "剩 " + gifts.size + " 份礼物");
    tip.textContent = gifts.size
      ? "按方向键收礼物再回家，长按连续走"
      : "礼物集齐了，快去右下角的小屋！";
  }
  function move(dir) {
    if (map[pos][dir]) return;
    pos += dirs[dir];
    moves++;
    trail.add(pos);
    gifts.delete(pos);
    if (route[0] === pos) route.shift();
    else route = [];
    draw();
    if (pos === home && !gifts.size) end(true);
  }
  function hint() {
    if (!hints) return;
    hints--;
    const q = [[pos]],
      seen = new Set([pos]);
    for (const path of q) {
      const i = path[path.length - 1];
      if (gifts.size ? gifts.has(i) : i === home) {
        route = path.slice(1, 6);
        break;
      }
      for (const d in dirs) {
        const j = i + dirs[d];
        if (!map[i][d] && !seen.has(j)) {
          q.push(path.concat(j));
          seen.add(j);
        }
      }
    }
    draw();
    action.textContent = "提示 " + hints;
    action.disabled = !hints;
  }
  button("提示 " + hints, hint);
  const pad = $("#directions");
  pad.hidden = false;
  dialog.classList.add("maze");
  let repeatTimer;
  function stopWalking() {
    clearTimeout(repeatTimer);
  }
  const keys = pad.querySelectorAll("button");
  signal.addEventListener(
    "abort",
    () => {
      stopWalking();
      for (const key of keys) key.disabled = true;
    },
    { once: true },
  );
  on(window, "blur", stopWalking);
  on(document, "visibilitychange", stopWalking);
  for (const key of keys) {
    key.disabled = false;
    const dir = key.dataset.dir;
    on(key, "pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      stopWalking();
      key.setPointerCapture(e.pointerId);
      function walk(delay) {
        if (signal.aborted || map[pos][dir]) return;
        move(dir);
        if (!signal.aborted) repeatTimer = setTimeout(() => walk(150), delay);
      }
      walk(350);
    });
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
      on(key, event, stopWalking);
    on(key, "contextmenu", (e) => e.preventDefault());
    // Native keyboard and assistive clicks have no pointerdown.
    on(key, "click", (e) => {
      if (e.detail === 0) move(dir);
    });
  }
  on(document, "keydown", (e) => {
    const d = {
      ArrowUp: "top",
      ArrowDown: "bottom",
      ArrowLeft: "left",
      ArrowRight: "right",
    }[e.key];
    if (d) {
      e.preventDefault();
      move(d);
    }
  });
  let anchor, drag;
  function direction(x, y) {
    return Math.abs(x) > Math.abs(y)
      ? x > 0
        ? "right"
        : "left"
      : y > 0
        ? "bottom"
        : "top";
  }
  on(board, "pointerdown", (e) => {
    board.setPointerCapture(e.pointerId);
    anchor = point(e);
    drag = false;
  });
  on(board, "pointermove", (e) => {
    if (!anchor) return;
    const [x, y] = point(e),
      dx = x - anchor[0],
      dy = y - anchor[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) > size * 0.66) {
      move(direction(dx, dy));
      drag = true;
      anchor = [x, y];
    }
  });
  on(board, "pointerup", (e) => {
    if (!anchor) return;
    if (!drag) {
      const [x, y] = point(e),
        [a, b] = center(pos);
      const dx = x - anchor[0],
        dy = y - anchor[1];
      if (Math.hypot(dx, dy) > 9) move(direction(dx, dy));
      else if (Math.hypot(x - a, y - b) > size * 0.4)
        move(direction(x - a, y - b));
    }
    anchor = null;
  });
  on(board, "pointercancel", () => (anchor = null));
  draw();
}
// Original implementation of the swap, cascade and reshuffle rules described
// by PlaytestersKitchen/match-three-js. No runtime dependencies.
function match({ on, delay, report, button, end, l }) {
  const gems = ["❄", "♥", "★", "☾", "✿", "♢"];
  const colors = [
    "#136098",
    "#ab203d",
    "#bd7119",
    "#714299",
    "#15765d",
    "#bb457c",
  ];
  const n = 7,
    total = n * n,
    types = l === 1 ? 5 : 6,
    target = [0, 750, 1000, 1250][l];
  const roll = () => Math.floor(rand() * types);
  let a = [],
    moves = 21 - 2 * l,
    score = 0,
    chosen = -1,
    busy = false,
    hints = 4 - l;
  board.className = "grid";
  const cells = Array.from({ length: total }, (_, i) => {
    const b = document.createElement("button");
    board.append(b);
    on(b, "click", () => select(i));
    return b;
  });
  function find() {
    const hits = new Set();
    for (let i = 0; i < total; i++) {
      for (const d of [1, n]) {
        if (d === 1 && i % n > n - 3) continue;
        if (a[i] === a[i + d] && a[i] === a[i + 2 * d]) {
          hits.add(i);
          hits.add(i + d);
          hits.add(i + 2 * d);
        }
      }
    }
    return hits;
  }
  function swap(i, j) {
    [a[i], a[j]] = [a[j], a[i]];
  }
  function legal() {
    for (let i = 0; i < total; i++)
      for (const d of [1, n]) {
        if (i + d >= total || (d === 1 && i % n === n - 1)) continue;
        swap(i, i + d);
        const good = find().size;
        swap(i, i + d);
        if (good) return [i, i + d];
      }
  }
  function fill() {
    do {
      a = [];
      for (let i = 0; i < total; i++) {
        let t;
        do {
          t = roll();
        } while (
          (i % n >= 2 && t === a[i - 1] && t === a[i - 2]) ||
          (t === a[i - n] && t === a[i - 2 * n])
        );
        a.push(t);
      }
    } while (!legal());
  }
  function render() {
    cells.forEach((b, i) => {
      b.textContent = gems[a[i]];
      b.style.setProperty("--tone", colors[a[i]]);
      b.className = chosen === i ? "pick" : "";
    });
    report("余 " + moves + " 步", score + " / " + target + " 分");
  }
  function cascade(chain) {
    const hits = find();
    if (!hits.size) {
      busy = false;
      if (score >= target || !moves) return end(score >= target);
      if (!legal()) {
        fill();
        render();
        tip.textContent = "没有可交换的组合，已重新排列";
      }
      return;
    }
    const gain = (10 * hits.size + (hits.size - 3) * 10) * chain;
    score += gain;
    tip.textContent = chain + " 连消 · 加 " + gain + " 分";
    for (const i of hits) cells[i].className = "pop";
    delay(() => {
      for (let col = 0; col < n; col++) {
        let dest = total - n + col;
        for (let i = dest; i >= 0; i -= n)
          if (!hits.has(i)) {
            a[dest] = a[i];
            dest -= n;
          }
        for (; dest >= 0; dest -= n) a[dest] = roll();
      }
      render();
      delay(() => cascade(chain + 1), 180);
    }, 200);
  }
  function select(i) {
    if (busy) return;
    if (chosen === i) {
      chosen = -1;
      render();
      return;
    }
    const j = chosen;
    if (
      j < 0 ||
      Math.abs((i % n) - (j % n)) +
        Math.abs(Math.floor(i / n) - Math.floor(j / n)) !==
        1
    ) {
      chosen = i;
      render();
      return;
    }
    chosen = -1;
    busy = true;
    swap(i, j);
    render();
    if (!find().size) {
      tip.textContent = "要连成三个才算数，这次不扣步数";
      delay(() => {
        swap(i, j);
        render();
        busy = false;
      }, 240);
      return;
    }
    moves--;
    delay(() => cascade(1), 160);
  }
  button("提示 " + hints, () => {
    if (busy || !hints) return;
    chosen = -1;
    render();
    legal().forEach((i) => (cells[i].className = "pick"));
    action.textContent = "提示 " + --hints;
    action.disabled = !hints;
  });
  let from;
  on(board, "pointerdown", (e) => {
    from = cells.indexOf(e.target);
  });
  on(board, "pointerup", (e) => {
    if (busy || from < 0) return;
    const to = cells.indexOf(document.elementFromPoint(e.clientX, e.clientY));
    if (to >= 0 && to !== from) {
      chosen = from;
      select(to);
    }
  });
  fill();
  render();
  tip.textContent = "交换相邻彩球，横竖三连得分，四连以上加分";
}

// A connected spanning tree provides a solvable wiring puzzle. Bits are
// clockwise sockets, starting at north. Count the shortest clockwise repair
// for each tile so straight and four-way pieces never waste the move budget.
function lights({ l, on, report, button, end }) {
  const n = l + 3,
    total = n * n;
  const rotate = (m) => ((m << 1) & 15) | (m >> 3);
  const source = Math.floor(n / 2) * n + Math.floor(n / 2);
  const solution = makeMaze(n, n, true, Math.floor(rand() * 1e9))
    .flat()
    .map((c) => Number(!c.top) + 2 * !c.right + 4 * !c.bottom + 8 * !c.left);
  const tiles = solution.slice();
  let budget = 0,
    help = 4 - l;
  do {
    budget = 0;
    for (let i = 0; i < total; i++) {
      for (let j = Math.floor(rand() * 4); j > 0; j--)
        tiles[i] = rotate(tiles[i]);
      for (let v = tiles[i]; v !== solution[i]; v = rotate(v)) budget++;
    }
  } while (budget < n);
  budget += 12 - 3 * l;
  board.className = "circuit";
  board.style.setProperty("--cols", n);
  const bulbs = tiles.map((_, i) => {
    const cell = document.createElement("button");
    cell.setAttribute(
      "aria-label",
      "旋转第" + (1 + Math.floor(i / n)) + "行第" + (1 + (i % n)) + "列",
    );
    for (let k = 0; k < 4; k++) cell.append(document.createElement("i"));
    const lamp = document.createElement("b");
    if (i === source) lamp.textContent = "★";
    cell.append(lamp);
    on(cell, "click", () => {
      tiles[i] = rotate(tiles[i]);
      budget--;
      renderCircuit();
    });
    board.append(cell);
    return cell;
  });
  function renderCircuit() {
    const active = new Set([source]);
    for (const i of active) {
      const neighbors = [
        i - n,
        i % n === n - 1 ? -1 : i + 1,
        i + n,
        i % n === 0 ? -1 : i - 1,
      ];
      neighbors.forEach((j, k) => {
        if (tiles[i] & (1 << k) && tiles[j] & (1 << (k + 2) % 4)) active.add(j);
      });
    }
    bulbs.forEach((cell, i) => {
      cell.className = active.has(i) ? "powered" : "";
      cell.setAttribute("aria-pressed", active.has(i));
      for (let k = 0; k < 4; k++)
        cell.children[k].hidden = !(tiles[i] & (1 << k));
    });
    report("剩 " + budget + " 步", active.size + " / " + total + " 盏");
    if (active.size === total || !budget) end(active.size === total);
  }
  function assist() {
    const i = tiles.findIndex((v, j) => v !== solution[j]);
    if (i < 0 || !help) return;
    tiles[i] = solution[i];
    action.textContent = "修复 " + --help;
    action.disabled = !help;
    renderCircuit();
    if (!reduce)
      bulbs[i].animate([{ filter: "brightness(3)" }, { filter: "none" }], 600);
  }
  tip.textContent = "点击旋转线路，从金星出发接亮所有灯";
  button("修复 " + help, assist);
  renderCircuit();
}

// Each row has a clear star lane. Obstacles are spaced so the entire
// width is reachable between consecutive rows, even on the last stage.
function sleigh({ l, on, report, button, end, surface, signal, point }) {
  const g = surface(),
    count = 10 + 5 * l,
    goal = [0, 9, 15, 21][l];
  const center = (lane) => 80 + lane * 120;
  let lane = 1,
    x = 200,
    stars = 0,
    hearts = 3,
    passed = 0,
    lastTime = 0,
    playing = false,
    flash = 0;
  const gap = 200 - 12 * l;
  const rows = Array.from({ length: count }, (_, i) => {
    const gold = Math.floor(rand() * 3);
    const trees = [0, 1, 2].filter((v) => v !== gold);
    if (rand() > 0.22 * l) trees.splice(Math.floor(rand() * 2), 1);
    return { y: -30 - gap * i, gold, trees };
  });
  function hud() {
    report(
      "♥ " + hearts + "　★ " + stars + "/" + goal,
      passed + " / " + count + " 排",
    );
  }
  function toggleRun() {
    playing = !playing;
    button(
      playing ? "暂停" : passed || rows[0].y > -30 ? "继续" : "出发",
      toggleRun,
    );
    tip.textContent = playing
      ? "左右滑动或点选雪道，躲开松树接金星"
      : "穿过松林并收集至少 " + goal + " 颗星星";
    if (playing) delete board.dataset.banner;
    else board.dataset.banner = rows[0].y === -30 ? "点击雪道出发" : "已暂停";
  }
  function steer(e) {
    lane = Math.max(0, Math.min(2, Math.floor((point(e)[0] - 20) / 120)));
  }
  on(board, "pointerdown", (e) => {
    board.setPointerCapture(e.pointerId);
    if (!playing) toggleRun();
    steer(e);
  });
  on(board, "pointermove", (e) => {
    if (e.buttons && playing) steer(e);
  });
  on(document, "keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      if (!playing) toggleRun();
      lane = Math.max(0, Math.min(2, lane + (e.key === "ArrowRight" ? 1 : -1)));
    }
  });
  on(window, "blur", () => {
    if (playing) toggleRun();
  });
  function advance(dt) {
    const dx = center(lane) - x;
    x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 920);
    const speed = 145 + 35 * l + passed * 2.2;
    for (const row of rows) row.y += speed * dt;
    const current = rows[passed];
    if (current.y >= 330) {
      if (Math.abs(center(current.gold) - x) < 43) stars++;
      else if (current.trees.some((t) => Math.abs(center(t) - x) < 40)) {
        hearts--;
        flash = 0.2;
      }
      passed++;
      hud();
      if (!hearts || passed === count) {
        const won = hearts > 0 && stars >= goal;
        end(won);
        if (!won)
          tip.textContent = hearts
            ? "还差 " + (goal - stars) + " 颗星，再试一次！"
            : "撞到松树了，再出发一次吧！";
      }
    }
    flash = Math.max(0, flash - dt);
  }
  const gradient = g.createLinearGradient(0, 0, 0, 400);
  gradient.addColorStop(0, "#102344");
  gradient.addColorStop(1, "#28758c");
  function paint(t) {
    if (signal.aborted) return;
    const dt = Math.min(0.045, (t - lastTime) / 1000);
    lastTime = t;
    if (playing) advance(dt);
    g.fillStyle = gradient;
    g.fillRect(0, 0, 400, 400);
    g.fillStyle = "#ffffff12";
    g.fillRect(center(lane) - 59, 0, 118, 400);
    g.fillStyle = "#dbf4ff";
    g.fillRect(0, 0, 20, 400);
    g.fillRect(380, 0, 20, 400);
    g.fillStyle = "#daedff88";
    for (let y = (rows[0].y % 42) - 42; y < 400; y += 42) {
      g.fillRect(139, y, 2, 20);
      g.fillRect(259, y, 2, 20);
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const row of rows) {
      if (row.y > 440 || row.y < -36) continue;
      g.font = "42px system-ui";
      for (const j of row.trees) g.fillText("🌲", center(j), row.y);
      if (row.y < 330) {
        g.fillStyle = "#ffe285";
        g.shadowColor = "#ffad29";
        g.shadowBlur = 20;
        g.font = "bold 37px system-ui";
        g.fillText("★", center(row.gold), row.y);
        g.shadowBlur = 0;
      }
    }
    g.fillStyle = "#01234088";
    g.beginPath();
    g.ellipse(x, 351, 27, 7, 0, 0, 7);
    g.fill();
    g.font = "46px system-ui";
    g.fillText("🛷", x, 330);
    if (flash > 0) {
      g.fillStyle = "#ff413733";
      g.fillRect(0, 0, 400, 400);
    }
    if (!signal.aborted) requestAnimationFrame(paint);
  }
  hud();
  playing = true;
  toggleRun();
  requestAnimationFrame(paint);
}
