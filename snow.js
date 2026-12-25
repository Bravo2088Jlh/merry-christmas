const $ = (s) => document.querySelector(s),
  audio = $("audio"),
  dialog = $("dialog"),
  board = $("#board");
let muted = false;
function play() {
  audio.play().catch(() => $("#sound").classList.add("off"));
}
audio.onplay = audio.onpause = () => {
  $("#sound").classList.toggle("off", audio.paused);
  $("#sound").setAttribute(
    "aria-label",
    audio.paused ? "播放音乐" : "暂停音乐",
  );
};
$("#sound").onclick = () => {
  muted = !audio.paused;
  muted ? audio.pause() : play();
};
function step(two) {
  $("#who").disabled = $("#first").hidden = two;
  $("#second").disabled = $("#second").hidden = $("#back").hidden = !two;
  $("#next").textContent = two ? "挂上愿望　✦" : "下一步　→";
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
  bubbles($("#greet"), $("#who").value.trim() + "圣诞快乐！");
  const list = $("#wishes");
  list.replaceChildren();
  wishes.forEach((input, i) => {
    const p = document.createElement("p");
    bubbles(
      p,
      orbs[i].textContent +
        "  " +
        (i === 0 ? "祝你新的一年" : "") +
        input.value.trim(),
    );
    p.onclick = () => orbs[i].click();
    list.append(p);
  });
  $("#intro").hidden = true;
  $("#card").hidden = false;
  if (!muted) play();
  window.scrollTo(0, 0);
  fireworks();
};
const canvas = $("#sky"),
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
  [78, 20],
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
