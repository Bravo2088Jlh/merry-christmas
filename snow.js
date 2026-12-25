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
  $("#wish").disabled = $("#second").hidden = $("#back").hidden = !two;
  $("#next").textContent = two ? "开启贺卡　✦" : "下一步　→";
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
  const first = !$("#first").hidden,
    input = $(first ? "#who" : "#wish");
  if (!input.value.trim()) {
    input.value = "";
    input.reportValidity();
    return;
  }
  if (first) return step(true);
  input.blur();
  bubbles($("#greet"), $("#who").value.trim() + "圣诞快乐！");
  bubbles($("#bless"), "祝你新的一年" + input.value.trim());
  $("#intro").hidden = true;
  $("#card").hidden = false;
  if (!muted) play();
  burst(innerWidth / 2, innerHeight * 0.3, 65);
};
const canvas = $("canvas"),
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
  rand() * 2 + 0.5,
]);
function burst(x, y, n = 24) {
  if (reduce) return;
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
let mode, timer;
function game(i) {
  clearTimeout(timer);
  mode = i;
  board.replaceChildren();
  $("h2").textContent = ["戳泡泡", "翻翻乐", "点星星"][i];
  const say = (t) => ($("#status").textContent = t);
  say(
    [
      "戳破所有泡泡，收集雪花",
      "翻出四对相同的礼物",
      "按 1 到 9 的顺序点亮星星",
    ][i],
  );
  let count = 0,
    last = null,
    locked = false,
    tries = 0;
  const deck =
    i === 1
      ? ["🎁", "🎄", "⛄", "🔔", "🎁", "🎄", "⛄", "🔔"]
      : Array.from({ length: 9 }, (_, n) => n + 1);
  for (let n = deck.length - 1; n; n--) {
    let k = Math.floor(rand() * (n + 1));
    [deck[n], deck[k]] = [deck[k], deck[n]];
  }
  board.style.gridTemplateColumns = "repeat(" + (i === 1 ? 4 : 3) + ",1fr)";
  deck.forEach((v, n) => {
    const b = document.createElement("button");
    board.append(b);
    b.textContent = i === 2 ? "☆ " + v : i === 1 ? "✦" : "❄";
    if (!i) {
      b.className = "orb";
      b.style.animationDelay = -rand() + "s";
    }
    b.onclick = () => {
      if (locked) return;
      if (i === 2 && v !== count + 1) {
        say("下一颗是 " + (count + 1) + " 号星星");
        return;
      }
      b.disabled = true;
      if (!i) {
        b.style.visibility = "hidden";
        say("收集了 " + (count + 1) + " / 9 片雪花");
      }
      if (i === 2) b.textContent = "★";
      b.classList.add("lit");
      if (i === 1) {
        b.textContent = v;
        if (!last) {
          last = b;
          return;
        }
        tries++;
        if (last.textContent !== v) {
          locked = true;
          timer = setTimeout(() => {
            for (const x of [last, b]) {
              x.disabled = false;
              x.textContent = "✦";
              x.className = "";
            }
            last = null;
            locked = false;
          }, 680);
          return;
        }
        last = null;
        say("已配对 " + (count + 1) + " / 4");
      }
      if (++count === (i === 1 ? 4 : 9))
        say(
          [
            "雪花集齐啦，愿你岁岁平安！",
            "用了 " + tries + " 次配对，礼物都找到了！",
            "星星全亮啦，愿你心想事成！",
          ][i],
        );
    };
  });
  if (!dialog.open) dialog.showModal();
}
document
  .querySelectorAll("nav button")
  .forEach((b, i) => (b.onclick = () => game(i)));
$("#again").onclick = () => game(mode);
$("#closeGame").onclick = () => dialog.close();
