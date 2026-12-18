// ルール説明：パワポ「羊とイッヌ」のスライド9枚と、スライド6〜8のアニメーションをそのまま再現する。
// 図形の位置（x,y,w,h）はパワポのポイント単位（スライドは 960x540）。
// 動きの量（t）はパワポのモーションパスと同じく、スライドの幅・高さに対する割合。
(function () {
  "use strict";
  var W = 960, H = 540;
  var A = "assets/anim/";

  function sp(id, slide, x, y, w, h, extra) {
    var o = { id: id, img: A + "s" + slide + "_" + id + ".png", x: x, y: y, w: w, h: h };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }

  var SLIDES = [
    { bg: 1, caps: ["羊とイッヌ ― 囲って、取り除いて、温存するボードゲーム"] },
    { bg: 2, caps: ["2〜5人で、「人数＋1」匹の羊を取り合います。盤から羊がいなくなったとき、羊を一番多く持っている人の勝ち。同じ数なら、手持ちの犬が多い人の勝ちです。"] },
    { bg: 3, caps: ["犬カードは4種類×6枚。0°・90°・180°・270°に回して使えます。持てるのは人数分まで。捨てるときは自分の番を使います。"] },
    { bg: 4, caps: ["はじめは犬10匹と犬カード2枚。自分の番では「カードを引く」「犬を置く」「カードを使う」のどれか1つをします。"] },
    { bg: 5, caps: ["羊はマスの中、犬は線の交わる所に置きます。中央に羊を1匹、各プレイヤーも1匹ずつ置いてから始めます。"] },
    {
      bg: 6,
      shapes: [
        sp(40, 6, 468.2, 274.3, 65.6, 46.0),
        sp(43, 6, 214.3, 323.3, 75.7, 46.8), sp(45, 6, 697.2, 325.2, 61.1, 44.9),
        sp(50, 6, 166.2, 360.8, 75.7, 46.8), sp(51, 6, 745.7, 348.7, 61.1, 44.9),
        sp(52, 6, 118.1, 323.3, 75.7, 46.8), sp(53, 6, 793.8, 326.1, 61.1, 44.9),
        sp(54, 6, 74.9, 360.8, 75.7, 46.8), sp(55, 6, 844.1, 354.0, 61.1, 44.9),
        sp(57, 6, 206.1, 411.9, 75.7, 46.8)
      ],
      fx: [
        { c: 1, id: 43, t: [0.22487, -0.02662], d: 0.75 },
        { c: 1, id: 45, t: [-0.27018, -0.29722] },
        { c: 1, id: 50, t: [0.27188, -0.2287], d: 0.75 },
        { c: 1, id: 51, t: [-0.24153, 0.06759] },
        { c: 1, id: 52, t: [0.40026, -0.15949], d: 0.75 },
        { c: 1, id: 53, t: [-0.44908, 0.10046] },
        { c: 1, id: 54, t: [0.44778, -0.09583], d: 0.75 },
        { c: 1, id: 40, t: [-0.33438, -0.16736] },
        { c: 1, id: 55, t: [-0.27188, -0.08171] },
        { c: 1, id: 54, t: [0, 0] },
        { c: 1, id: 57, t: [0.30859, -0.33843] },
        { c: 1, id: 52, t: [0.03333, 0.18634] },
        { c: 2, id: 57, t: [0, 0] }
      ],
      caps: [
        "【羊】羊の四つ角を自分の犬で取ると、手に入れられます。（クリック・タップで進みます）",
        "黒が、羊の左下の角に犬を置きます。",
        "青も犬を置きます。",
        "黒が、羊の左上の角に。",
        "青が、羊の下に。",
        "黒が、羊の右上の角に。",
        "青が、左下に。",
        "黒が、羊の右下の角に。四つ角がすべて黒になりました。",
        "羊は黒のものに！",
        "青が置いたことで、黒の右下の犬が4方向を囲まれました。",
        "相手のターンで4方向を囲われた犬は、手持ちに戻ってきます。",
        "自分の犬は、犬を一匹使って連れ戻すこともできます。",
        "連れ戻した犬は、手持ちに戻ります。"
      ]
    },
    {
      bg: 7,
      shapes: [
        sp(43, 7, 401.3, 316.3, 75.7, 46.8), sp(42, 7, 399.6, 366.1, 75.7, 46.8),
        sp(45, 7, 272.4, 237.7, 61.1, 44.9),
        sp(48, 7, 655.2, 291.6, 75.7, 46.8), sp(55, 7, 807.5, 315.9, 61.1, 44.9),
        sp(57, 7, 854.8, 355.7, 30.7, 30.7, { hidden: true })
      ],
      fx: [
        { c: 1, id: 43, t: [-0.08164, -0.14746] },
        { c: 1, id: 45, t: [-0.23151, 0.18079] },
        { c: 1, id: 42, t: [-0.14011, -0.23959] },
        { c: 1, id: 55, t: [-0.153, 0.05857] },
        { c: 1, id: 48, t: [-0.22188, -0.11551] },
        { c: 3, id: 57, fade: true, d: 0.5 }
      ],
      caps: [
        "【犬】犬は囲われると戻ってきます。（クリック・タップで進みます）",
        "左：黒が青の犬の右に置きました。青の犬は、黒に4方向を囲まれます。",
        "囲われた青の犬は、手持ちに戻ります。",
        "自分のターンで相手の犬を囲ったので、黒はあいた所に犬を置くかどうか選べます。",
        "右：青が黒の犬の下に置きました。黒の犬は、黒・青・紫に囲まれます。",
        "黒の犬は戻りますが、複数人で囲ったので、青は犬を置けません。"
      ]
    },
    {
      bg: 8,
      shapes: [
        // パワポと同じ重なり順
        sp(17, 8, 124.0, 214.9, 114.5, 166.2),
        sp(32, 8, 642.8, 348.1, 75.7, 46.8),
        sp(13, 8, 520.6, 252.6, 66.7, 48.0),
        // 橙の丸（カードの形）。グループの中心と、3つの丸の中心（回転前）
        { id: "circ", circ: true, cx: 476.5, cy: 233.3, dots: [[76.5, 38.7], [0.5, -39.3], [-78.5, 38.7]] },
        sp(58, 8, 709.9, 348.1, 75.7, 46.8),
        sp(59, 8, 434.8, 327.9, 75.7, 46.8),
        sp(60, 8, 776.9, 352.3, 75.7, 46.8)
      ],
      fx: [
        { c: 1, id: 17, spin: 90 },
        { c: 1, id: "circ", spin: 90 },
        { c: 1, id: "circ", t: [0.05183, 0.05902] },
        { c: 1, id: 32, t: [-0.21497, -0.33727] },
        { c: 1, id: 58, t: [-0.20261, -0.18078] },
        { c: 1, id: 13, t: [0.18646, -0.10023] },
        { c: 1, id: 60, t: [-0.33724, -0.06111] },
        { c: 1, id: 60, t: [-0.03047, -0.2169] },
        { c: 2, id: 59, t: [0.23333, -0.14699] }
      ],
      caps: [
        "【カード】カードを使うと強制的に書き換えられます。（クリック・タップで進みます）",
        "紫の形のカードを、90°回して使います。",
        "カードの形も90°回ります。",
        "盤に重ねます。",
        "空いている所には、自分の犬が入ります。",
        "相手（紫）の犬の所も、自分の犬に書き換わります。",
        "書き換えられた紫の犬は、持ち主に戻ります。",
        "自分の犬の所は、空白になります。",
        "空白になった犬は、手持ちに戻ります。犬が足りないとカードは使えないので、タイミングを見定めましょう。"
      ]
    },
    { bg: 9, caps: ["相手を妨害しながら、盤面の羊をすべて手に入れましょう。盤面から羊がいなくなった時点でゲームセットです。"] }
  ];

  // クリックごとのまとまりに分ける（c:1 クリック, 2 直前と同時, 3 直前のあと）
  SLIDES.forEach(function (s) {
    s.groups = [];
    (s.fx || []).forEach(function (e) {
      if (e.c === 1 || !s.groups.length) s.groups.push([e]);
      else s.groups[s.groups.length - 1].push(e);
    });
  });

  var EASE = "cubic-bezier(.45,0,.55,1)"; // パワポの「滑らかに開始・終了」
  var el = {}, cur = 0, step = 0, nodes = {}, state = {}, running = [], autoTimer = null, auto = false, onBack = null;

  function $(id) { return document.getElementById(id); }
  function tf(s) { return "translate(" + s.tx + "px," + s.ty + "px) rotate(" + s.rot + "deg)"; }

  function fit() {
    var wrap = el.wrap; if (!wrap) return;
    el.stage.style.transform = "scale(" + (wrap.clientWidth / W) + ")";
  }

  function build(i) {
    stopRunning();
    var s = SLIDES[i];
    el.stage.innerHTML = "";
    nodes = {}; state = {};
    var bg = document.createElement("img");
    bg.className = "bg"; bg.src = "assets/slides/s" + s.bg + ".png"; bg.alt = "スライド" + s.bg;
    el.stage.appendChild(bg);
    (s.shapes || []).forEach(function (o) {
      var n;
      if (o.circ) {
        n = document.createElement("div"); n.className = "sp circ";
        n.style.left = o.cx + "px"; n.style.top = o.cy + "px";
        o.dots.forEach(function (d) { var c = document.createElement("i"); c.style.left = d[0] + "px"; c.style.top = d[1] + "px"; n.appendChild(c); });
        n.style.transformOrigin = "0 0";
      } else {
        n = document.createElement("img"); n.className = "sp"; n.src = o.img; n.alt = "";
        n.style.left = o.x + "px"; n.style.top = o.y + "px"; n.style.width = o.w + "px"; n.style.height = o.h + "px";
      }
      state[o.id] = { tx: 0, ty: 0, rot: 0, op: o.hidden ? 0 : 1 };
      n.style.transform = tf(state[o.id]); n.style.opacity = state[o.id].op;
      el.stage.appendChild(n); nodes[o.id] = n;
    });
    step = 0;
    updateUI();
  }

  // まとまりを1つ再生する（instant=true なら一瞬で最後の形に）
  function playGroup(g, instant) {
    var t = 0, prevStart = 0, prevEnd = 0, anims = [];
    g.forEach(function (e, k) {
      var d = (e.d || 1) * 1000;
      var start = k === 0 ? 0 : (e.c === 2 ? prevStart : prevEnd);
      var n = nodes[e.id], st = state[e.id];
      var from = { tx: st.tx, ty: st.ty, rot: st.rot, op: st.op };
      if (e.t) { st.tx = e.t[0] * W; st.ty = e.t[1] * H; }
      if (e.spin) st.rot += e.spin;
      if (e.fade) st.op = 1;
      if (instant) {
        n.style.transform = tf(st); n.style.opacity = st.op;
      } else {
        var kf = e.fade ? [{ opacity: from.op }, { opacity: st.op }] : [{ transform: tf(from) }, { transform: tf(st) }];
        var a = n.animate(kf, { duration: d, delay: start, easing: EASE, fill: "both" });
        (function (n, st, a) {
          a.onfinish = function () { n.style.transform = tf(st); n.style.opacity = st.op; };
        })(n, { tx: st.tx, ty: st.ty, rot: st.rot, op: st.op }, a);
        anims.push(a);
      }
      prevStart = start; prevEnd = start + d;
      t = Math.max(t, prevEnd);
    });
    running = anims;
    return t;
  }

  function stopRunning() {
    running.forEach(function (a) { try { a.finish(); } catch (e) { /* 終わっているものは無視 */ } });
    running = [];
  }
  function isRunning() { return running.some(function (a) { return a.playState === "running"; }); }

  function next() {
    if (isRunning()) { stopRunning(); return; }
    var s = SLIDES[cur];
    if (step < s.groups.length) {
      var dur = playGroup(s.groups[step], false);
      step++; updateUI();
      return dur;
    }
    if (cur < SLIDES.length - 1) { cur++; build(cur); return 0; }
    setAuto(false);
    return -1;
  }
  function prev() {
    stopRunning();
    if (step > 0) { var k = step - 1; build(cur); for (var i = 0; i < k; i++) playGroup(SLIDES[cur].groups[i], true); step = k; updateUI(); return; }
    if (cur > 0) { cur--; build(cur); var g = SLIDES[cur].groups; for (var j = 0; j < g.length; j++) playGroup(g[j], true); step = g.length; updateUI(); }
  }
  function replay() { setAuto(false); build(cur); }

  function updateUI() {
    var s = SLIDES[cur];
    el.caption.textContent = s.caps[Math.min(step, s.caps.length - 1)] || "";
    if (s.groups.length) {
      var sm = document.createElement("small");
      sm.textContent = step < s.groups.length ? "スライドを" + (window.matchMedia && matchMedia("(hover: none) and (pointer: coarse)").matches ? "タップ" : "クリック") + "するとアニメーションが進みます（" + step + "/" + s.groups.length + "）" : "アニメーションおわり（" + step + "/" + s.groups.length + "）";
      el.caption.appendChild(sm);
    }
    Array.prototype.forEach.call(el.dots.children, function (b, i) { b.classList.toggle("on", i === cur); });
    el.prev.disabled = cur === 0 && step === 0;
    el.next.textContent = (cur === SLIDES.length - 1 && step >= s.groups.length) ? "おわり" : "次へ ▶";
  }

  function setAuto(on) {
    auto = on; clearTimeout(autoTimer);
    el.auto.setAttribute("aria-pressed", on ? "true" : "false");
    el.auto.textContent = on ? "⏸ 止める" : "▶ 自動で進む";
    if (on) tick();
  }
  function tick() {
    if (!auto) return;
    var r = next();
    if (r === -1) return;
    var wait = r > 0 ? r + 900 : 3200;
    autoTimer = setTimeout(tick, wait);
  }

  function open(startSlide, back) {
    onBack = back || null;
    cur = startSlide || 0;
    build(cur);
    setTimeout(fit, 0);
    el.stage.focus();
  }

  function init() {
    el.stage = $("stage"); el.wrap = $("stage-wrap"); el.caption = $("rules-caption"); el.dots = $("rules-dots");
    el.prev = $("rules-prev"); el.next = $("rules-next"); el.auto = $("rules-auto");
    SLIDES.forEach(function (s, i) {
      var b = document.createElement("button"); b.setAttribute("aria-label", "スライド" + (i + 1));
      b.addEventListener("click", function () { setAuto(false); cur = i; build(i); });
      el.dots.appendChild(b);
    });
    el.stage.addEventListener("click", function () { setAuto(false); var r = next(); if (r === -1 && onBack) onBack(); });
    el.next.addEventListener("click", function () { setAuto(false); var r = next(); if (r === -1 && onBack) onBack(); });
    el.prev.addEventListener("click", function () { setAuto(false); prev(); });
    $("rules-replay").addEventListener("click", replay);
    el.auto.addEventListener("click", function () { setAuto(!auto); });
    $("rules-back").addEventListener("click", function () { setAuto(false); stopRunning(); if (onBack) onBack(); });
    document.addEventListener("keydown", function (e) {
      if (!document.getElementById("scr-rules").classList.contains("active")) return;
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") { e.preventDefault(); setAuto(false); next(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); setAuto(false); prev(); }
      else if (e.key === "Escape" && onBack) { setAuto(false); onBack(); }
    });
    window.addEventListener("resize", fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(el.wrap);
  }

  window.SheepRules = { init: init, open: open, slides: SLIDES, next: next, prev: prev, state: function () { return { cur: cur, step: step }; }, stop: function () { setAuto(false); stopRunning(); } };
})();
