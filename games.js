// See THIRD_PARTY.txt for project credits and MIT notices.
const choices = Array.from(document.querySelectorAll("nav button"));
const action = $("#action"),
  info = $("#stats"),
  tip = $("#tip");
let session, mode, level;
function clearGame() {
  session?.abort();
  board.replaceChildren();
  board.className = "";
  delete board.dataset.banner;
  action.onclick = null;
}
function menu() {
  clearGame();
  $("#play").hidden = true;
  $("nav").hidden = false;
  $("h2").textContent = "圣诞游乐场";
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
  $("h2").textContent = choices[i].querySelector("strong").textContent;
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
    if (win) orbs[i].click();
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
  [ice, labyrinth, match][i]({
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
  const width = 108 - l * 12;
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
        hp: l > 1 && (row + col) % 4 === 0 ? 2 : 1,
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
      vy = -190 - 25 * l;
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
function labyrinth({ on, report, button, end, surface, point, l }) {
  const g = surface(),
    n = 5 + 2 * l,
    size = 400 / n;
  const map = makeMaze(n, n, true, Math.floor(rand() * 1e9)).flat();
  const home = n * n - 1,
    gifts = new Set(),
    trail = new Set([0]);
  while (gifts.size < l + 2) gifts.add(1 + Math.floor(rand() * (home - 1)));
  const dirs = { top: -n, left: -1, right: 1, bottom: n };
  let pos = 0,
    moves = 0,
    hints = 3,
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
      ? "滑动或用方向键带雪人收集礼物，再回家"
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
  button("提示 3", hint);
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
    target = [0, 650, 900, 1200][l];
  const roll = () => Math.floor(rand() * types);
  let a = [],
    moves = 21 - 2 * l,
    score = 0,
    chosen = -1,
    busy = false,
    hints = 3;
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
  button("提示 3", () => {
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
