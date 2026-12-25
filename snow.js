const $ = (s) => document.querySelector(s),
  audio = $("audio"),
  dialog = $("dialog"),
  board = $("#board");
let muted = false;
function play() {
  if (!muted && audio.paused) audio.play().catch(syncMusicButton);
}
function syncMusicButton() {
  $("#sound").classList.toggle("off", audio.paused);
  $("#sound").setAttribute(
    "aria-label",
    audio.paused ? "播放音乐" : "暂停音乐",
  );
}
audio.onplay = audio.onpause = syncMusicButton;
// Retry blocked autoplay on the first real interaction, never after a pause.
const unlockMusic = new AbortController();
function resumeOnGesture(e) {
  if (!$("#sound").contains(e.target)) play();
}
for (const event of ["pointerup", "touchend", "click", "keydown"]) {
  document.addEventListener(event, resumeOnGesture, {
    capture: true,
    passive: true,
    signal: unlockMusic.signal,
  });
}
audio.addEventListener("playing", () => unlockMusic.abort(), { once: true });
$("#sound").onclick = () => {
  muted = !audio.paused;
  muted ? audio.pause() : play();
};
syncMusicButton();
play();
function step(two) {
  $("#who").disabled = $("#first").hidden = two;
  $("#second").disabled = $("#second").hidden = $("#back").hidden = !two;
  $("#next").textContent = two ? "开启挑战　✦" : "下一步　→";
  $(two ? "#wish" : "#who").focus();
}
$("#back").onclick = () => step(false);
$("#edit").onclick = () => {
  $("#card").hidden = true;
  $("#intro").hidden = false;
  step(false);
};
function bubbles(target, text) {
  target.replaceChildren();
  const letters = globalThis.Intl?.Segmenter
    ? Array.from(new Intl.Segmenter().segment(text), (x) => x.segment)
    : Array.from(text);
  letters.forEach((c, i) => {
    const s = document.createElement("span");
    s.textContent = c;
    s.style.animationDelay = -i * 0.19 + "s";
    target.append(s);
  });
}
$("form").onsubmit = (e) => {
  e.preventDefault();
  const first = !$("#first").hidden;
  const wishes = Array.from(document.querySelectorAll("#second input"));
  for (const input of first ? [$("#who")] : wishes) {
    if (!input.value.trim()) {
      input.value = "";
      input.reportValidity();
      return;
    }
  }
  if (first) return step(true);
  document.activeElement.blur();
  $("#intro").hidden = true;
  if (!muted) play();
  beginGate();
};
function reveal() {
  const wishes = Array.from(document.querySelectorAll("#second input"));
  $("#gate").hidden = true;
  orbs.forEach((b) => b.classList.remove("selected"));
  bubbles($("#blessing"), "祝你新的一年");
  bubbles($("#greet"), $("#who").value.trim() + "圣诞快乐！");
  const list = $("#wishes");
  list.replaceChildren();
  wishes.forEach((input, i) => {
    const p = document.createElement("p");
    bubbles(p, orbs[i].textContent + "  " + input.value.trim());
    p.onclick = () => orbs[i].click();
    list.append(p);
  });
  $("#intro").hidden = true;
  $("#card").hidden = false;
  $("#blessing").focus({ preventScroll: true });
  window.scrollTo(0, 0);
  fireworks();
}
const backdrop = $("#fireworks"),
  fx = backdrop.getContext("2d"),
  canvas = $("#sky"),
  ctx = canvas.getContext("2d"),
  rand = Math.random,
  reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let w,
  h,
  sparks = [];
function resize() {
  w = $("main").clientWidth;
  h = $("main").offsetHeight;
  const d = Math.min(2, devicePixelRatio);
  canvas.width = w * d;
  canvas.height = h * d;
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  ctx.scale(d, d);
  backdrop.width = w;
  backdrop.height = h;
}
resize();
new ResizeObserver(resize).observe($("main"));
const snow = Array.from({ length: 140 }, () => [
  rand(),
  rand(),
  rand() * 1.6 + 0.35,
]);
function burst(x, y, n = 24) {
  if (reduce || sparks.length > 750) return;
  for (let i = 0; i < n; i++) {
    let a = rand() * 6.28,
      r = rand() * 5 + 1;
    sparks.push({ x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r, t: 1 });
  }
}
$("main").onpointerdown = (e) => {
  if (e.target.closest("button,input")) return;
  burst(e.pageX, e.pageY);
  if (!reduce && e.target.matches("span,h1"))
    e.target.animate(
      [{ scale: 1 }, { scale: 1.3, translate: "0 -15px" }, { scale: 1 }],
      450,
    );
};
function frame(t) {
  ctx.clearRect(0, 0, w, h);
  if (!reduce) paintFireworks(t);
  snow.forEach(([x, y, r], i) => {
    ctx.globalAlpha = 0.52 + 0.35 * Math.sin(i + t * 0.0015);
    ctx.fillStyle = i % 6 ? "white" : "#ffda84";
    ctx.beginPath();
    ctx.arc(
      x * w + 12 * Math.sin(t * 0.0006 + i),
      (y * h + t * 0.019 * r) % h,
      r,
      0,
      7,
    );
    ctx.fill();
  });
  ctx.fillStyle = "#ffdd87";
  sparks = sparks.filter((p) => {
    ctx.globalAlpha = p.t;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.08;
    ctx.fillRect(p.x, p.y, 4 * p.t, 4 * p.t);
    return (p.t -= 0.018) > 0;
  });
  if (!reduce) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

const orbs = Array.from(document.querySelectorAll(".orb"));
function sparkle(el) {
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2 + scrollX, r.top + r.height / 2 + scrollY, 42);
}
function fireworks() {
  sparkle($("#star"));
  if (!reduce) {
    const now = performance.now();
    shells = shells.slice(-7);
    for (let j = 0; j < 8; j++) launch(now + j * 190, j % 2 === 0);
    nextShow = now + 1650;
  }
  for (let i = 0; i < 6; i++)
    setTimeout(
      () =>
        burst(
          (0.1 + rand() * 0.8) * w,
          scrollY + (0.08 + rand() * 0.64) * innerHeight,
          62,
        ),
      i * 230,
    );
}
$("#star").onclick = fireworks;
orbs.forEach((b, i) => {
  b.onclick = () => {
    sparkle(b);
    b.style.setProperty(
      "--h",
      (Number(getComputedStyle(b).getPropertyValue("--h")) + 71) % 360,
    );
    orbs.forEach((x) => x.classList.toggle("selected", x === b));
    if (!reduce)
      b.animate(
        [
          { rotate: "0deg" },
          { rotate: "23deg" },
          { rotate: "-15deg" },
          { rotate: "0deg" },
        ],
        580,
      );
    if (!$("#card").hidden && !dialog.open) {
      const rows = Array.from($("#wishes").children);
      rows.forEach((p, j) => p.classList.toggle("active", i === j));
      const r = rows[i].getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight)
        rows[i].scrollIntoView({
          block: "center",
          behavior: reduce ? "instant" : "smooth",
        });
    }
  };
});
for (const [x, y] of [
  [75, 18],
  [70, 23],
  [66, 28],
  [73, 30],
  [80, 34],
  [76, 39],
  [68, 45],
  [62, 50],
  [66, 56],
  [78, 58],
  [88, 64],
  [83, 70],
  [72, 75],
  [61, 81],
  [57, 86],
  [92, 76],
  [95, 85],
]) {
  const light = document.createElement("i");
  light.className = "glow";
  light.style.cssText =
    "left:" + x + "%;top:" + y + "%;animation-delay:-" + rand() * 2 + "s";
  $(".scene").append(light);
}
const scene = $(".scene");
let palette = 0;
for (const [x, y] of [
  [78, 18.8],
  [69, 32],
  [85, 41],
  [58, 55],
  [74, 56],
  [92, 66],
  [55, 75],
]) {
  const bow = document.createElement("button");
  bow.className = "bow";
  bow.setAttribute("aria-label", "蝴蝶结切换灯光");
  bow.style.left = x + "%";
  bow.style.top = y + "%";
  bow.onclick = () => {
    scene.dataset.lights = palette = (palette + 1) % 4;
    sparkle(bow);
  };
  scene.append(bow);
}

// Match all four pairs to unwrap the card. Leaving cancels pending flips.
function beginGate() {
  const gate = $("#gate"),
    grid = $("#pairs"),
    note = $("#pairStatus");
  const deck = ["❄", "♥", "☾", "★", "❄", "♥", "☾", "★"];
  for (let i = deck.length - 1; i; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  let open = null,
    pairs = 0,
    busy = false,
    timer;
  function progress() {
    $("#progress i").style.width = pairs * 25 + "%";
    note.textContent =
      pairs === 4
        ? "愿望已送达，正在打开贺卡…"
        : "翻开相同的两张牌　" + pairs + " / 4 对";
  }
  function leave() {
    scene.inert = false;
    clearTimeout(timer);
    $("main").classList.remove("loading");
    gate.hidden = true;
    grid.replaceChildren();
  }
  $("#rewrite").onclick = () => {
    leave();
    $("#intro").hidden = false;
    step(true);
  };
  scene.inert = true;
  $("main").classList.add("loading");
  gate.hidden = false;
  window.scrollTo(0, 0);
  $("#gate h2").focus({ preventScroll: true });
  progress();
  deck.forEach((icon, i) => {
    const tile = document.createElement("button");
    const cover = () => {
      tile.className = "";
      tile.textContent = "✦";
      tile.setAttribute("aria-label", "翻开第" + (i + 1) + "张牌");
    };
    cover();
    grid.append(tile);
    tile.onclick = () => {
      if (busy || tile === open || tile.disabled) return;
      tile.textContent = icon;
      tile.className = "face";
      tile.setAttribute("aria-label", icon);
      if (!open) {
        open = tile;
        return;
      }
      if (open.textContent === icon) {
        tile.disabled = open.disabled = true;
        open = null;
        pairs++;
        progress();
        sparkle(tile);
        if (pairs === 4) {
          busy = true;
          timer = setTimeout(() => {
            leave();
            reveal();
          }, 800);
        }
      } else {
        busy = true;
        timer = setTimeout(() => {
          open.className = "";
          open.textContent = "✦";
          open.setAttribute(
            "aria-label",
            "翻开第" + (Array.from(grid.children).indexOf(open) + 1) + "张牌",
          );
          cover();
          open = null;
          busy = false;
        }, 680);
      }
    };
  });
}

// Centers and diameters in the illustration's native 1672 × 941 coordinates.
// Keep the original paint visible until the ornament is touched.
const baubles = [
  [1205, 175, 18],
  [1144, 215, 23],
  [1171, 210, 17],
  [1189, 245, 18],
  [1241, 234, 26],
  [1082, 294, 34],
  [1242, 330, 27],
  [1379, 294, 32],
  [1401, 277, 25],
  [1027, 382, 36],
  [1091, 398, 30],
  [1200, 370, 46],
  [1375, 392, 22],
  [1293, 424, 44],
  [1506, 442, 25],
  [978, 465, 35],
  [1142, 469, 31],
  [1538, 542, 42],
  [874, 573, 33],
  [1356, 602, 35],
  [1140, 631, 46],
  [868, 658, 23],
  [935, 649, 21],
  [831, 692, 36],
  [1447, 698, 52],
  [1208, 735, 30],
  [1652, 702, 36],
  [825, 802, 44],
  [1497, 532, 18],
];
baubles.forEach(([x, y, d], i) => {
  const bead = document.createElement("button");
  bead.className = "bead";
  bead.style.cssText =
    "left:" +
    (100 * x) / 1672 +
    "%;top:" +
    (100 * y) / 941 +
    "%;width:" +
    (100 * d) / 1672 +
    "%;height:" +
    (100 * d) / 941 +
    "%";
  bead.setAttribute("aria-label", "彩球 " + (i + 1) + " 换色");
  let hue = (i * 47) % 360;
  bead.onclick = () => {
    hue = (hue + 85) % 360;
    bead.style.setProperty("--color", hue);
    bead.classList.add("lit");
    sparkle(bead);
    if (!reduce)
      bead.animate([{ scale: 1 }, { scale: 1.55 }, { scale: 1 }], 480);
  };
  scene.append(bead);
});
// Enlarge touch targets without covering a neighbouring decoration.
addCharms();
const ornaments = Array.from(
  scene.querySelectorAll(".bead,.bow,.orb,#star,.charm"),
);
scene.onclick = (e) => {
  if (e.target !== scene) return;
  const rect = scene.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width,
    y = (e.clientY - rect.top) / rect.height;
  let closest,
    dist = Math.max(23, rect.width * 0.015);
  for (const item of ornaments) {
    const r = item.getBoundingClientRect();
    const distance = Math.hypot(
      e.clientX - r.left - r.width / 2,
      e.clientY - r.top - r.height / 2,
    );
    if (distance < dist) {
      dist = distance;
      closest = item;
    }
  }
  if (closest) {
    closest.click();
    return;
  }
  if (y > 0.81 && y < 0.97 && x > 0.43) {
    $("#presents").click();
    return;
  }
  if (y > 0.11 && y < 0.85 && Math.abs(x - 0.735) < y * 0.4)
    scene.dataset.lights = palette = (palette + 1) % 4;
};

// Keep these new charms aligned to the painted branches as the scene resizes.
function addCharms() {
  const shapes = {
    bell: '<circle cx="24" cy="39" r="5" fill="#df8814"/><path d="M7 36Q12 31 12 22Q12 8 24 8T36 22Q36 31 41 36Z" fill="#ffbc31"/><path d="M18 28Q16 16 23 15" fill="none" stroke-width="4"/><path d="M24 8Q6 -4 14 12L24 9Q42 18 36 3Z" fill="#c62332" stroke="#ff9d79"/>',
    cane: '<g transform="rotate(25 24 24)" stroke-linecap="round" fill="none"><path d="M19 43V16A9 9 0 0 1 37 16V19" stroke-width="11"/><path d="M19 43V16A9 9 0 0 1 37 16V19" stroke="#dd182c" stroke-dasharray="4 10" stroke-width="9"/></g>',
    star: '<path d="M24 2L30 16L46 18L34 29L38 45L24 37L10 45L14 29L2 18L18 16Z" fill="#ffb01c"/><path d="M24 4V25L5 19L19 18ZM24 25L35 42L24 35ZM24 25L43 19L33 28Z" stroke="none" fill="#fff6b5"/>',
    snow:
      '<g stroke="white" stroke-linecap="round" stroke-width="3" fill="none">' +
      Array.from(
        { length: 6 },
        (_, i) =>
          '<path transform="rotate(' +
          i * 60 +
          ' 24 24)" d="M24 24V3 M17 8L24 14L31 8"/>',
      ).join("") +
      '</g><circle cx="24" cy="24" r="5" fill="#70dfff"/>',
  };
  const positions = [
    [1326, 332, "bell", "愿你一路都有好消息"],
    [1117, 350, "star", "愿你眼里一直有光"],
    [1203, 432, "cane", "愿每一天都有点甜"],
    [1463, 454, "snow", "愿你遇见一场漂亮的雪"],
    [1070, 528, "bell", "愿你岁岁平安"],
    [924, 597, "snow", "愿你的冬天温暖又明亮"],
    [1295, 657, "star", "愿你想去的地方都能抵达"],
    [1530, 718, "cane", "愿你常有意外的小惊喜"],
    [992, 724, "bell", "愿你和家人健康快乐"],
    [1132, 709, "star", "愿你的三个心愿都成真"],
  ];
  const notice = $("#surprise");
  let timer;
  for (const [x, y, type, message] of positions) {
    const b = document.createElement("button");
    b.className = "charm";
    b.style.left = (100 * x) / 1672 + "%";
    b.style.top = (100 * y) / 941 + "%";
    b.setAttribute(
      "aria-label",
      { bell: "铃铛", star: "金星", cane: "拐杖糖", snow: "雪花" }[type] +
        " · 查看祝福",
    );
    b.innerHTML =
      '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#fff2c0" stroke-width="2" stroke-linejoin="round">' +
      shapes[type] +
      "</svg>";
    b.onclick = () => {
      clearTimeout(timer);
      notice.textContent = "✦  " + message + "  ✦";
      notice.hidden = false;
      b.classList.toggle("touched");
      sparkle(b);
      if (!reduce) {
        b.animate(
          [
            { rotate: "0deg" },
            { rotate: "22deg" },
            { rotate: "-16deg" },
            { rotate: "8deg" },
            { rotate: "0deg" },
          ],
          650,
        );
        notice.animate(
          [
            { opacity: 0, transform: "translateY(9px)" },
            { opacity: 1, transform: "none" },
          ],
          200,
        );
        if (type === "star") launch(performance.now(), x < 1230);
      }
      timer = setTimeout(() => (notice.hidden = true), 2000);
    };
    scene.append(b);
  }
}

// A rising trail opens into two rings with different speeds and gravity.
const palettes = [
  ["#ffda79", "#fff3bd"],
  ["#ff8196", "#ffd29f"],
  ["#6beaff", "#efffff"],
  ["#d59eff", "#ffe2f0"],
];
let shells = [],
  nextShow = 0,
  volley = 0,
  turn = 0;
const heights = [0.14, 0.45, 0.28, 0.54, 0.21, 0.38];
const sideCounts = [0, 3];
function launch(start, left) {
  if (shells.length >= 15) return;
  const portrait = matchMedia("(max-aspect-ratio:11/10)").matches;
  const size = Math.min(w, innerHeight);
  const band = sideCounts[Number(left)]++ % heights.length;
  const radius = size * (0.115 + 0.078 * rand());
  const x =
    w *
    (left
      ? 0.065 + rand() * 0.09
      : portrait
        ? 0.84 + rand() * 0.09
        : band % 3 === 0
          ? 0.88 + rand() * 0.07
          : 0.44 + rand() * 0.1);
  const y = Math.min(
    h - radius * 0.75,
    scrollY + innerHeight * (heights[band] + rand() * 0.045),
  );
  const colors = palettes[turn++ % palettes.length];
  const points = Array.from({ length: 58 }, (_, i) => {
    const angle = i * 2.4 + rand() * 0.02;
    const speed = (i % 3 === 0 ? 0.55 : 1) * (0.76 + 0.24 * rand());
    return {
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
      color: colors[i % 2],
      life: 1 + rand() * 0.55,
    };
  });
  shells.push({ x, y, start, radius, points });
}
function paintFireworks(t) {
  fx.clearRect(0, 0, w, h);
  if (dialog.open || !$("#gate").hidden) {
    shells = [];
    nextShow = 0;
    return;
  }
  shells = shells.filter((s) => t - s.start < 2250);
  if (t >= nextShow) {
    const firstLeft = volley % 4 < 2;
    launch(t, firstLeft);
    launch(t + 310, !firstLeft);
    if (volley++ % 2 === 0) launch(t + 645, firstLeft);
    nextShow = t + 950 + rand() * 250;
  }
  fx.save();
  fx.globalCompositeOperation = "lighter";
  fx.lineCap = "round";
  for (const s of shells) {
    const a = (t - s.start) / 1000;
    if (a < 0) continue;
    const { x, y, radius: r } = s;
    if (a < 0.6) {
      const k = 1 - a / 0.6;
      const top = y + r * 1.8 * k * k;
      const tail = fx.createLinearGradient(x, top, x, top + r * 0.55);
      tail.addColorStop(0, "#ffefa6");
      tail.addColorStop(1, "#ffad4800");
      fx.fillStyle = tail;
      fx.globalAlpha = 0.85;
      fx.fillRect(x, top, 1.5, r * 0.55);
      continue;
    }
    const age = a - 0.6;
    const head = 1 - Math.exp(-3.1 * age);
    const prev = Math.max(0, age - 0.095);
    const tail = 1 - Math.exp(-3.1 * prev);
    const glow = fx.createRadialGradient(x, y, 0, x, y, r * 0.55);
    glow.addColorStop(0, s.points[0].color);
    glow.addColorStop(1, "transparent");
    fx.globalAlpha = 0.32 * Math.exp(-age * 5);
    fx.fillStyle = glow;
    fx.fillRect(x - r, y - r, r * 2, r * 2);
    for (const p of s.points) {
      if (age >= p.life) continue;
      const px = x + r * head * p.dx,
        py = y + r * (head * p.dy + 0.23 * age * age);
      fx.globalAlpha =
        0.85 *
        (1 - age / p.life) *
        (0.83 + 0.17 * Math.sin(t * 0.018 + p.dx * 42));
      fx.strokeStyle = p.color;
      fx.lineWidth = 1.5;
      fx.beginPath();
      fx.moveTo(
        x + r * tail * p.dx,
        y + r * (tail * p.dy + 0.23 * prev * prev),
      );
      fx.lineTo(px, py);
      fx.stroke();
      fx.fillStyle = "#ffefc3";
      fx.fillRect(px - 1, py - 1, 2, 2);
    }
  }
  fx.restore();
}
