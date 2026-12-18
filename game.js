// 羊とイッヌ デモプレイ
// 盤：線が10本×10本（犬は線の交わる所＝100か所、羊はマス＝9×9）。
(function () {
  "use strict";

  // ===== 決まりごと =====
  var N = 10, C = N - 1;
  var START_DOGS = 10, START_CARDS = 2, MAX_TURNS = 150;
  var PL = [
    { key: "black", name: "くろ", img: "assets/img/dog_black.png", color: "#3a3d48" },
    { key: "blue", name: "あお", img: "assets/img/dog_blue.png", color: "#4f76dc" },
    { key: "purple", name: "むらさき", img: "assets/img/dog_purple.png", color: "#8f52ec" },
    { key: "beige", name: "ベージュ", img: "assets/img/dog_beige.png", color: "#b0775c" },
    { key: "green", name: "みどり", img: "assets/img/dog_blue.png", color: "#2f9461", filter: "hue-rotate(-95deg) saturate(1.3)" }
  ];
  // 犬カード（交点の相対位置。0°のときの形）
  var CARDS = {
    blue: { name: "ひし形", img: "assets/img/card_blue.png", cells: [[0, -1], [-1, 0], [1, 0], [0, 1]], rots: 1 },
    black: { name: "ななめ", img: "assets/img/card_black.png", cells: [[-1, 1], [0, 0], [1, -1]], rots: 2 },
    purple: { name: "山形", img: "assets/img/card_purple.png", cells: [[0, -1], [-1, 0], [1, 0]], rots: 4 },
    beige: { name: "一列", img: "assets/img/card_beige.png", cells: [[-1, 0], [0, 0], [1, 0]], rots: 2 }
  };
  var CARD_KEYS = ["blue", "black", "purple", "beige"];

  function $(id) { return document.getElementById(id); }
  function kOf(x, y) { return y * N + x; }
  function xOf(k) { return k % N; }
  function yOf(k) { return (k / N) | 0; }
  function inB(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function rotCells(type, r) {
    return CARDS[type].cells.map(function (c) {
      var x = c[0], y = c[1];
      for (var i = 0; i < r; i++) { var t = x; x = -y; y = t; } // 時計回りに90°
      return [x, y];
    });
  }

  // ===== 盤の状態 =====
  function newState(n, cpus) {
    var deck = [];
    CARD_KEYS.forEach(function (k) { for (var i = 0; i < 6; i++) deck.push(k); });
    shuffle(deck);
    var s = { n: n, P: [], dogs: new Int8Array(N * N).fill(-1), sheep: new Uint8Array(C * C), deck: deck, discard: [], turn: 0, turnNo: 1, phase: "setup", setupIdx: 0, sheepLeft: 0, touched: [] };
    for (var p = 0; p < n; p++) s.P.push({ hand: START_DOGS, cards: [], sheep: 0, cpu: !!cpus[p], level: cpus[p] ? (LEVELS[cpus[p]] ? cpus[p] : "normal") : null });
    for (var r = 0; r < START_CARDS; r++) for (var q = 0; q < n; q++) s.P[q].cards.push(s.deck.pop());
    return s;
  }
  function clone(s) {
    return {
      n: s.n, P: s.P.map(function (p) { return { hand: p.hand, cards: p.cards.slice(), sheep: p.sheep, cpu: p.cpu, level: p.level }; }),
      dogs: new Int8Array(s.dogs), sheep: new Uint8Array(s.sheep), deck: s.deck.slice(), discard: s.discard.slice(),
      turn: s.turn, turnNo: s.turnNo, phase: s.phase, setupIdx: s.setupIdx, sheepLeft: s.sheepLeft, touched: s.touched.slice()
    };
  }
  function nbrKeys(x, y) {
    var r = [];
    if (x > 0) r.push(kOf(x - 1, y)); if (x < N - 1) r.push(kOf(x + 1, y));
    if (y > 0) r.push(kOf(x, y - 1)); if (y < N - 1) r.push(kOf(x, y + 1));
    return r;
  }
  // 4方向すべてに犬がいる（盤の端の交点は囲めない）
  function surrounded(s, k) {
    var x = xOf(k), y = yOf(k);
    if (x === 0 || y === 0 || x === N - 1 || y === N - 1) return false;
    var nb = nbrKeys(x, y);
    for (var i = 0; i < 4; i++) if (s.dogs[nb[i]] < 0) return false;
    return true;
  }
  function canDraw(s, m) { return s.P[m].cards.length < s.n && (s.deck.length + s.discard.length) > 0; }

  // カードを (x,y) に向き r で使ったときの中身
  function cardInfo(s, m, i, r, x, y) {
    var type = s.P[m].cards[i];
    var cells = rotCells(type, r).map(function (c) { return [x + c[0], y + c[1]]; });
    var ok = cells.every(function (c) { return inB(c[0], c[1]); });
    var changes = [], cost = 0;
    if (ok) cells.forEach(function (c) {
      var o = s.dogs[kOf(c[0], c[1])];
      if (o < 0) { changes.push({ x: c[0], y: c[1], kind: "put" }); cost++; }
      else if (o === m) changes.push({ x: c[0], y: c[1], kind: "clear" });
      else { changes.push({ x: c[0], y: c[1], kind: "take" }); cost++; }
    });
    return { type: type, cells: cells, inside: ok, cost: cost, valid: ok && cost <= s.P[m].hand, changes: changes };
  }

  // ===== 1つの操作を「小さな出来事（op）」の列にする =====
  // 出来事は exec() で盤に反映する。ゲーム本番ではアニメのあとに、CPUの読みでは即座に反映する。
  function exec(s, op) {
    var k;
    switch (op.op) {
      case "put": k = kOf(op.x, op.y); s.dogs[k] = op.p; s.P[op.p].hand--; s.touched.push(k); break;
      case "back": k = kOf(op.x, op.y); var o = s.dogs[k]; if (o >= 0) { s.dogs[k] = -1; s.P[o].hand++; } break;
      case "sheep": s.sheep[op.cy * C + op.cx] = 0; s.P[op.p].sheep++; s.sheepLeft--; break;
      case "placeSheep": s.sheep[op.cy * C + op.cx] = 1; s.sheepLeft++; break;
      case "draw":
        if (!s.deck.length) { s.deck = shuffle(s.discard); s.discard = []; }
        if (s.deck.length) s.P[op.p].cards.push(s.deck.pop());
        break;
      case "discard": s.discard.push(s.P[op.p].cards.splice(op.i, 1)[0]); break;
      case "usecard": s.discard.push(s.P[op.p].cards.splice(op.i, 1)[0]); break;
    }
  }

  function* actionGen(s, m, a) {
    s.touched = [];
    if (a.t === "place") yield { op: "put", p: m, x: a.x, y: a.y };
    else if (a.t === "recall") yield { op: "back", x: a.x, y: a.y, why: "recall", p: m };
    else if (a.t === "draw") yield { op: "draw", p: m };
    else if (a.t === "discard") yield { op: "discard", p: m, i: a.i, type: s.P[m].cards[a.i] };
    else if (a.t === "card") {
      var info = cardInfo(s, m, a.i, a.r, a.x, a.y);
      yield { op: "usecard", p: m, i: a.i, r: a.r, type: info.type, cells: info.cells };
      for (var j = 0; j < info.changes.length; j++) {
        var ch = info.changes[j];
        if (ch.kind === "put") yield { op: "put", p: m, x: ch.x, y: ch.y };
        else if (ch.kind === "take") { yield { op: "back", x: ch.x, y: ch.y, why: "card" }; yield { op: "put", p: m, x: ch.x, y: ch.y }; }
        else yield { op: "back", x: ch.x, y: ch.y, why: "card" };
      }
    }
    yield* resolveGen(s, m);
  }

  // 囲みの判定と羊の獲得
  function* resolveGen(s, m) {
    for (var guard = 0; guard < 50; guard++) {
      // この番で犬が入った所のとなりにいる、相手の犬が囲まれたか
      var seen = {}, list = [];
      s.touched.forEach(function (t) {
        nbrKeys(xOf(t), yOf(t)).concat([t]).forEach(function (k) {
          if (seen[k]) return; seen[k] = 1;
          if (s.dogs[k] >= 0 && s.dogs[k] !== m && surrounded(s, k)) list.push(k);
        });
      });
      s.touched = [];
      if (!list.length) break;
      var info = list.map(function (k) {
        var nb = nbrKeys(xOf(k), yOf(k));
        return { k: k, owner: s.dogs[k], mine: nb.every(function (q) { return s.dogs[q] === m; }) };
      });
      for (var i = 0; i < info.length; i++) yield { op: "back", x: xOf(info[i].k), y: yOf(info[i].k), why: "surround", owner: info[i].owner };
      for (var j = 0; j < info.length; j++) {
        var it = info[j], x = xOf(it.k), y = yOf(it.k);
        if (it.mine) {
          if (s.P[m].hand > 0 && s.dogs[it.k] < 0) {
            var ans = yield { op: "choose", p: m, x: x, y: y };
            if (ans) yield { op: "put", p: m, x: x, y: y };
          }
        } else yield { op: "deny", p: m, x: x, y: y };
      }
    }
    // 羊：四つ角が同じ人の犬なら、その人のもの
    for (var cy = 0; cy < C; cy++) for (var cx = 0; cx < C; cx++) {
      if (!s.sheep[cy * C + cx]) continue;
      var a = s.dogs[kOf(cx, cy)];
      if (a >= 0 && s.dogs[kOf(cx + 1, cy)] === a && s.dogs[kOf(cx, cy + 1)] === a && s.dogs[kOf(cx + 1, cy + 1)] === a) yield { op: "sheep", p: a, cx: cx, cy: cy };
    }
  }

  function runSync(s, m, a) {
    var g = actionGen(s, m, a), r = g.next();
    while (!r.done) {
      var op = r.value, ans;
      if (op.op === "choose") ans = true; else exec(s, op);
      r = g.next(ans);
    }
    return s;
  }

  // ===== CPU =====
  function legalActions(s, m) {
    var A = [], P = s.P[m], k, x, y;
    for (k = 0; k < N * N; k++) {
      if (s.dogs[k] < 0 && P.hand > 0) A.push({ t: "place", x: xOf(k), y: yOf(k) });
      else if (s.dogs[k] === m) A.push({ t: "recall", x: xOf(k), y: yOf(k) });
    }
    if (canDraw(s, m)) A.push({ t: "draw" });
    var done = {};
    P.cards.forEach(function (type, i) {
      if (done[type]) return; done[type] = 1;
      A.push({ t: "discard", i: i });
      for (var r = 0; r < CARDS[type].rots; r++) for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        if (cardInfo(s, m, i, r, x, y).valid) A.push({ t: "card", i: i, r: r, x: x, y: y });
      }
    });
    return A;
  }
  // ----- 点数のつけ方（重み）。W_TUNED は自己対戦で調整した値 -----
  var W_BASE = { sheepOpp: 800, p1: 10, p2: 36, p3: 115, oppMul: 1.15, mixed: 3, hand: 4, card: 7, vulnMe: 12, vulnOpp: 5, oppHand: 0 };
  // 2026-12-18 自己対戦（70世代）で調整。もとの重みに対して2人戦66%・3人戦66%の勝率
  var W_TUNED = { sheepOpp: 540.934, p1: 15.34, p2: 67.348, p3: 98.412, oppMul: 0.745, mixed: 8.44, hand: 3.485, card: 21.657, vulnMe: 6.598, vulnOpp: 2.676, oppHand: 0 };
  function evaluate(s, me, W) {
    W = W || W_TUNED;
    var sc = 0, P = s.P, q;
    for (q = 0; q < s.n; q++) sc += q === me ? P[q].sheep * 1000 : -P[q].sheep * W.sheepOpp - P[q].hand * W.oppHand;
    var pot = [0, W.p1, W.p2, W.p3];
    for (var cy = 0; cy < C; cy++) for (var cx = 0; cx < C; cx++) {
      if (!s.sheep[cy * C + cx]) continue;
      var a = s.dogs[kOf(cx, cy)], b = s.dogs[kOf(cx + 1, cy)], c = s.dogs[kOf(cx, cy + 1)], d = s.dogs[kOf(cx + 1, cy + 1)];
      var owner = -2, cnt = 0, mixed = false, mine = 0, cs = [a, b, c, d];
      for (var i = 0; i < 4; i++) { var o = cs[i]; if (o < 0) continue; cnt++; if (o === me) mine++; if (owner === -2) owner = o; else if (owner !== o) mixed = true; }
      if (!cnt) continue;
      if (!mixed) sc += owner === me ? pot[cnt] : -pot[cnt] * W.oppMul;
      else sc += mine * W.mixed;
    }
    sc += P[me].hand * W.hand + Math.min(P[me].cards.length, s.n) * W.card;
    for (var k = 0; k < N * N; k++) {
      var o2 = s.dogs[k]; if (o2 < 0) continue;
      var x = xOf(k), y = yOf(k);
      if (x === 0 || y === 0 || x === N - 1 || y === N - 1) continue;
      var occ = (s.dogs[k - 1] >= 0) + (s.dogs[k + 1] >= 0) + (s.dogs[k - N] >= 0) + (s.dogs[k + N] >= 0);
      if (occ === 3) sc += o2 === me ? -W.vulnMe : W.vulnOpp;
    }
    return sc;
  }
  // 局面の目印（同じ形のくり返しを避けるため）
  function hashOf(s) {
    var h = Array.prototype.join.call(s.dogs, ",") + "|" + Array.prototype.join.call(s.sheep, "");
    for (var p = 0; p < s.n; p++) h += "|" + s.P[p].hand + ":" + s.P[p].cards.length;
    return h;
  }
  function remember(s, hist) { var h = hashOf(s); hist[h] = (hist[h] || 0) + 1; }

  // 1手ずつ全部ためして点数をつける
  function scoreActions(s, m, W, noise, hist) {
    var A = legalActions(s, m), out = [];
    for (var i = 0; i < A.length; i++) {
      var t = runSync(clone(s), m, A[i]);
      var v = evaluate(t, m, W) + Math.random() * noise;
      if (hist) { var seen = hist[hashOf(t)]; if (seen) v -= 40 * seen; }
      out.push({ a: A[i], v: v });
    }
    return out;
  }
  function greedy(s, m, W, noise, hist) {
    var sc = scoreActions(s, m, W, noise, hist), best = null;
    for (var i = 0; i < sc.length; i++) if (!best || sc[i].v > best.v) best = sc[i];
    return best && best.a;
  }
  // 強さ：weak=もとの重み＋大きなゆらぎ／normal=調整した重み／strong=調整した重み＋先読み（モンテカルロ探索）
  var LEVELS = {
    weak: { name: "よわい", W: function () { return W_BASE; }, noise: 160 },
    normal: { name: "ふつう", W: function () { return W_TUNED; }, noise: 3 },
    strong: { name: "つよい", W: function () { return W_TUNED; }, noise: 3, search: { top: 10, iters: 400, timeMs: 1500 } }
  };
  function cpuChoose(s, m, hist, level) {
    var L = LEVELS[level || "normal"];
    return greedy(s, m, L.W(), L.noise, hist);
  }
  // 相手の手札は見えないので、見えないカード（山札＋相手の手札）を混ぜて配り直す
  function determinize(t, m) {
    var pool = t.deck.slice(), q;
    for (q = 0; q < t.n; q++) if (q !== m) pool = pool.concat(t.P[q].cards);
    shuffle(pool);
    for (q = 0; q < t.n; q++) if (q !== m) { var c = t.P[q].cards.length; t.P[q].cards = pool.splice(0, c); }
    t.deck = pool;
  }
  // 1つの候補手のあと、全員が1手ずつ打った先（自分の次の手まで）を何度もためして平均をとる
  function rollout(s, m, a, W) {
    var t = clone(s);
    determinize(t, m);
    runSync(t, m, a);
    for (var j = 1; j <= t.n && t.sheepLeft > 0; j++) {
      var p = (m + j) % t.n;
      var b = greedy(t, p, W, 25, null);
      if (b) runSync(t, p, b);
    }
    return evaluate(t, m, W);
  }
  // 探索（少しずつ進めて画面を止めない）。UCB1 で、見込みのある手を多めにためす
  function searchStart(s, m, hist, level) {
    var L = LEVELS[level], W = L.W(), S = L.search;
    var sc = scoreActions(s, m, W, 0, hist).sort(function (x, y) { return y.v - x.v; });
    var cands = sc.slice(0, S.top).map(function (o) { return { a: o.a, prior: o.v, n: 0, sum: 0 }; });
    var rep = hist ? function (c) { var t = runSync(clone(s), m, c.a), seen = hist[hashOf(t)]; return seen ? 40 * seen : 0; } : function () { return 0; };
    cands.forEach(function (c) { c.pen = rep(c); });
    return { s: s, m: m, W: W, S: S, cands: cands, total: 0, t0: Date.now() };
  }
  function searchStep(st, budgetMs) {
    var end = Date.now() + budgetMs, cs = st.cands;
    while (Date.now() < end && st.total < st.S.iters && Date.now() - st.t0 < st.S.timeMs) {
      var pick = null, bestU = -1e18;
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i];
        var u = c.n === 0 ? 1e17 - i : c.sum / c.n + 160 * Math.sqrt(Math.log(st.total + 1) / c.n);
        if (u > bestU) { bestU = u; pick = c; }
      }
      pick.sum += rollout(st.s, st.m, pick.a, st.W); pick.n++; st.total++;
    }
    return st.total >= st.S.iters || Date.now() - st.t0 >= st.S.timeMs;
  }
  function searchBest(st) {
    var best = null, bv = -1e18;
    st.cands.forEach(function (c) { if (!c.n) return; var v = c.sum / c.n - c.pen; if (v > bv) { bv = v; best = c; } });
    return best ? best.a : st.cands[0] && st.cands[0].a;
  }
  function cpuSearchSync(s, m, hist, level, opts) {
    var st = searchStart(s, m, hist, level || "strong");
    if (opts) for (var k in opts) st.S = Object.assign({}, st.S, opts);
    if (st.cands.length <= 1) return st.cands[0] && st.cands[0].a;
    while (!searchStep(st, 1e9)) { /* 最後まで */ }
    return searchBest(st);
  }
  async function cpuThink(s, m, hist, level) {
    if (!LEVELS[level].search) return cpuChoose(s, m, hist, level);
    var st = searchStart(clone(s), m, hist, level);
    if (st.cands.length <= 1) return st.cands[0] && st.cands[0].a;
    while (!searchStep(st, 30)) await sleep(0);
    return searchBest(st);
  }
  function cpuSheepCell(s) {
    var c = [];
    for (var cy = 2; cy <= 6; cy++) for (var cx = 2; cx <= 6; cx++) {
      if (s.sheep[cy * C + cx]) continue;
      var near = false;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) if (s.sheep[(cy + dy) * C + cx + dx]) near = true;
      c.push({ cx: cx, cy: cy, w: near ? 1 : 3 });
    }
    var tot = c.reduce(function (a, b) { return a + b.w; }, 0), r = Math.random() * tot;
    for (var i = 0; i < c.length; i++) { r -= c[i].w; if (r <= 0) return c[i]; }
    return c[0];
  }

  // ===== 画面 =====
  var cfg = { count: 2, types: ["human", "normal", "normal", "normal", "normal"], speed: 1 };
  var G = null, ui = { mode: "place", sel: -1, rot: 0, hover: null, busy: false, paused: false, token: 0, marks: [], justPut: {}, choose: null, setupHover: null };
  var board, fxLayer;
  // スマホ・タブレット（指で操作）かどうか
  var TOUCH = window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  var TAP = TOUCH ? "タップ" : "クリック";
  var TWICE = TOUCH ? "（同じ所をもう一度タップで決定）" : "";

  function show(id) {
    document.querySelectorAll(".screen").forEach(function (s) { s.classList.toggle("active", s.id === id); });
    window.scrollTo(0, 0);
  }
  function spd(ms) { return ms * cfg.speed; }
  function dogImg(p, cls) {
    var d = PL[p];
    return '<img class="' + (cls || "") + '" src="' + d.img + '" alt="' + d.name + 'の犬"' + (d.filter ? ' style="filter:' + d.filter + '"' : "") + ">";
  }
  function pname(p) { return '<b style="--pc:' + PL[p].color + ';color:' + PL[p].color + '">' + PL[p].name + "</b>"; }

  function buildGrid() {
    var svg = $("grid"), h = "";
    for (var i = 0; i < N; i++) {
      var v = 5 + i * 10;
      h += '<line x1="' + v + '" y1="1.5" x2="' + v + '" y2="98.5"/><line x1="1.5" y1="' + v + '" x2="98.5" y2="' + v + '"/>';
    }
    svg.innerHTML = h;
  }

  // --- 設定画面 ---
  function buildSetup() {
    var seg = $("setup-count"); seg.innerHTML = "";
    [2, 3, 4, 5].forEach(function (n) {
      var b = document.createElement("button"); b.textContent = n + "人"; b.className = n === cfg.count ? "on" : "";
      b.onclick = function () { cfg.count = n; buildSetup(); };
      seg.appendChild(b);
    });
    var box = $("setup-players"); box.innerHTML = "";
    for (var p = 0; p < cfg.count; p++) (function (p) {
      var row = document.createElement("div"); row.className = "prow";
      row.innerHTML = dogImg(p) + '<span class="nm" style="color:' + PL[p].color + '">' + PL[p].name + '</span><div class="seg"><button data-t="human">人</button><button data-t="weak">CPU よわい</button><button data-t="normal">CPU ふつう</button><button data-t="strong">CPU つよい</button></div>';
      row.querySelectorAll("button").forEach(function (b) {
        b.classList.toggle("on", cfg.types[p] === b.dataset.t);
        b.onclick = function () { cfg.types[p] = b.dataset.t; buildSetup(); };
      });
      box.appendChild(row);
    })(p);
    $("setup-speed").querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("on", Number(b.dataset.v) === cfg.speed);
      b.onclick = function () { cfg.speed = Number(b.dataset.v); buildSetup(); };
    });
  }

  // --- ゲーム開始 ---
  var lastWatch = false;
  function startGame(watch) {
    if (typeof watch === "boolean") lastWatch = watch; // 「もう一度」は前と同じ形で
    ui.token++;
    var n = lastWatch ? 3 : cfg.count;
    var WATCH = ["strong", "normal", "weak"];
    var cpus = []; for (var p = 0; p < n; p++) cpus.push(lastWatch ? WATCH[p] : (cfg.types[p] === "human" ? false : cfg.types[p]));
    G = newState(n, cpus); ui.hist = {};
    ui.mode = "place"; ui.sel = -1; ui.rot = 0; ui.hover = null; ui.busy = false; ui.paused = false; ui.marks = []; ui.justPut = {};
    $("g-log").innerHTML = "";
    $("g-pause").hidden = !cpus.some(Boolean);
    $("g-pause").textContent = "⏸ 一時停止";
    show("scr-game");
    exec(G, { op: "placeSheep", cx: 4, cy: 4 });
    log("中央に羊を1匹置きました。各プレイヤーも羊を1匹ずつ置きます。");
    renderAll();
    loop(ui.token);
  }

  function log(html) {
    var li = document.createElement("li"); li.innerHTML = html;
    var l = $("g-log"); l.insertBefore(li, l.firstChild);
    while (l.children.length > 120) l.removeChild(l.lastChild);
  }

  // --- 描く ---
  function posStyle(x, y) { return "left:" + (x + 0.5) * 10 + "%;top:" + (y + 0.5) * 10 + "%"; }
  function cellStyle(cx, cy) { return "left:" + (cx + 1) * 10 + "%;top:" + (cy + 1) * 10 + "%"; }

  function renderBoard() {
    var h = "";
    for (var c = 0; c < C * C; c++) if (G.sheep[c]) h += '<img class="pc sheep' + (ui.justPut["s" + c] ? " new" : "") + '" data-c="' + c + '" src="assets/img/sheep.png" alt="羊" style="' + cellStyle(c % C, (c / C) | 0) + '">';
    $("layer-sheep").innerHTML = h;
    h = "";
    for (var k = 0; k < N * N; k++) {
      var o = G.dogs[k]; if (o < 0) continue;
      var d = PL[o];
      h += '<img class="pc dog' + (ui.justPut[k] ? " new" : "") + '" src="' + d.img + '" alt="' + d.name + 'の犬" style="' + posStyle(xOf(k), yOf(k)) + (d.filter ? ";filter:" + d.filter : "") + '">';
    }
    $("layer-dogs").innerHTML = h;
    ui.justPut = {};
    renderUILayer();
  }

  function renderUILayer() {
    var h = "", m = G.turn, hv = ui.hover;
    ui.marks.forEach(function (mk) { h += '<div class="mk ' + mk.cls + '" style="' + posStyle(mk.x, mk.y) + '"></div>'; });
    if (ui.choose) h += '<div class="mk choose" style="' + posStyle(ui.choose.x, ui.choose.y) + '"></div>';
    var human = G && !G.P[m].cpu && !ui.busy && !ui.choose;
    if (human && G.phase === "setup" && ui.setupHover) {
      var sc = ui.setupHover;
      if (!G.sheep[sc.cy * C + sc.cx]) h += '<img class="pc sheep ghost" src="assets/img/sheep.png" alt="" style="' + cellStyle(sc.cx, sc.cy) + '">';
    }
    if (human && G.phase === "play" && hv) {
      var k = kOf(hv.x, hv.y);
      if (ui.mode === "place" && G.dogs[k] < 0 && G.P[m].hand > 0) {
        h += '<div class="mk dot" style="' + posStyle(hv.x, hv.y) + '"></div>';
        h += '<img class="pc dog ghost" src="' + PL[m].img + '" alt="" style="' + posStyle(hv.x, hv.y) + (PL[m].filter ? ";filter:" + PL[m].filter : "") + '">';
      } else if (ui.mode === "recall" && G.dogs[k] === m) {
        h += '<div class="mk ring" style="' + posStyle(hv.x, hv.y) + ';animation:none;border-color:#4f76dc"></div>';
      } else if (ui.mode === "card" && ui.sel >= 0) {
        var info = cardInfo(G, m, ui.sel, ui.rot, hv.x, hv.y);
        info.cells.forEach(function (c) { if (inB(c[0], c[1])) h += '<div class="mk ' + (info.valid ? "ok" : "bad") + '" style="' + posStyle(c[0], c[1]) + '"></div>'; });
        var msg = !info.inside ? "盤からはみ出します" : (info.valid ? "犬を" + info.cost + "匹使う" : "犬が足りません（" + info.cost + "匹必要）");
        h += '<div class="cost' + (info.valid ? "" : " bad") + '" style="' + posStyle(hv.x, hv.y) + '">' + msg + "</div>";
      }
    }
    $("layer-ui").innerHTML = h;
  }

  function renderPanels() {
    var h = "";
    for (var p = 0; p < G.n; p++) {
      var P = G.P[p], cur = p === (G.phase === "setup" ? G.setupIdx : G.turn) && G.phase !== "over";
      var tag = P.cpu ? "CPU・" + LEVELS[P.level].name : (G.P.filter(function (q) { return !q.cpu; }).length === 1 ? "あなた" : "人");
      var sheeps = ""; for (var i = 0; i < P.sheep; i++) sheeps += '<img src="assets/img/sheep.png" alt="羊">';
      h += '<div class="panel' + (cur ? " cur" : "") + '" id="pn' + p + '" style="--pc:' + PL[p].color + '">' +
        '<div class="ph">' + dogImg(p) + '<span class="nm">' + PL[p].name + '</span><span class="tag">' + tag + "</span></div>" +
        '<div class="st"><span title="手持ちの犬">' + dogImg(p, "hand-dog") + "×" + P.hand + '</span><span title="犬カード"><img class="card-ic" src="assets/img/card_purple.png" alt="カード">×' + P.cards.length + "</span>" +
        '<span title="羊">羊 ' + P.sheep + "</span></div>" +
        '<div class="sheeps">' + sheeps + "</div></div>";
    }
    $("g-panels").innerHTML = h;
    var t = G.phase === "setup" ? G.setupIdx : G.turn;
    $("g-turn").innerHTML = G.phase === "over" ? "ゲームセット" : dogImg(t) + "<span>" + PL[t].name + (G.phase === "setup" ? " が羊を置く番" : " の番") + '</span><small style="font-family:var(--body);font-size:.75rem;color:#8b95ab">' + (G.phase === "play" ? "ターン" + G.turnNo : "準備") + "</small>";
  }

  function renderActions() {
    var box = $("g-actions"), hint = $("g-hint"), m = G.phase === "setup" ? G.setupIdx : G.turn, P = G.P[m];
    if (G.phase === "over") { box.innerHTML = '<h3>ゲームセット</h3><div class="abtns"><button class="btn primary" id="a-again">もう一度</button></div>'; $("a-again").onclick = startGame; hint.textContent = ""; return; }
    if (P.cpu) { box.innerHTML = "<h3>" + PL[m].name + "（CPU・" + LEVELS[P.level].name + "）が考えています…</h3>"; hint.textContent = ""; return; }
    if (G.phase === "setup") { box.innerHTML = "<h3>" + PL[m].name + "：羊を置こう</h3>"; hint.textContent = "盤のマス（線で囲まれた四角）を" + TAP + "すると、羊を置けます。" + TWICE; return; }
    var limit = G.n;
    var h = "<h3>" + PL[m].name + " の番：どれか1つ</h3><div class=\"abtns\">" +
      '<button class="btn' + (ui.mode === "place" ? " on" : "") + '" id="a-place"' + (P.hand > 0 ? "" : " disabled") + ">犬を置く</button>" +
      '<button class="btn' + (ui.mode === "recall" ? " on" : "") + '" id="a-recall">犬を連れ戻す</button>' +
      '<button class="btn" id="a-draw"' + (canDraw(G, m) ? "" : " disabled") + ">カードを引く（" + P.cards.length + "/" + limit + "）</button></div>";
    h += '<h3>手札（犬カード）</h3><div class="hand">';
    P.cards.forEach(function (type, i) {
      var sel = ui.mode === "card" && ui.sel === i;
      h += '<button class="hcard' + (sel ? " sel" : "") + '" data-i="' + i + '" title="' + CARDS[type].name + '"><img src="' + CARDS[type].img + '" alt="' + CARDS[type].name + 'のカード" style="transform:rotate(' + (sel ? ui.rot * 90 : 0) + 'deg)"></button>';
    });
    if (!P.cards.length) h += '<span class="hint">カードがありません</span>';
    h += "</div>";
    if (ui.mode === "card" && ui.sel >= 0) {
      h += '<div class="cardops"><button class="btn" id="a-rot">↻ 90°回す</button><button class="btn" id="a-discard">このカードを捨てる</button><button class="btn" id="a-cancel">やめる</button></div>';
    }
    box.innerHTML = h;
    var on = function (id, f) { var e = $(id); if (e) e.onclick = f; };
    on("a-place", function () { setMode("place"); });
    on("a-recall", function () { setMode("recall"); });
    on("a-draw", function () { humanAct({ t: "draw" }); });
    on("a-rot", function () { rotate(); });
    on("a-discard", function () { if (confirmBox("このカードを捨てますか？（自分の番を使います）")) humanAct({ t: "discard", i: ui.sel }); });
    on("a-cancel", function () { setMode("place"); });
    box.querySelectorAll(".hcard").forEach(function (b) {
      b.onclick = function () {
        var i = Number(b.dataset.i);
        if (ui.mode === "card" && ui.sel === i) rotate(); else { ui.mode = "card"; ui.sel = i; ui.rot = 0; renderActions(); renderUILayer(); }
      };
    });
    var hints = {
      place: "線の交わる所を" + TAP + "して犬を置きます" + TWICE + "。羊の四つ角を自分の犬でそろえると、その羊を手に入れられます。",
      recall: "盤の上の自分の犬を" + TAP + "すると、手持ちに連れ戻せます" + TWICE + "。",
      card: "盤の上で使う場所を" + TAP + TWICE + "。橙の丸の所が書き換わります（空き→自分の犬、相手の犬→自分の犬、自分の犬→空白）。" + (TOUCH ? "カードをもう一度タップするか「↻ 90°回す」で回せます。" : "カードをもう一度押すか R キーで回せます。")
    };
    hint.textContent = hints[ui.mode] + (P.hand === 0 && ui.mode === "place" ? "（手持ちの犬がいません）" : "");
  }
  function confirmBox(msg) { return window.confirm(msg); }
  function setMode(m) { ui.mode = m; ui.sel = -1; ui.rot = 0; renderActions(); renderUILayer(); }
  function rotate() {
    if (ui.mode !== "card" || ui.sel < 0) return;
    var type = G.P[G.turn].cards[ui.sel];
    ui.rot = (ui.rot + 1) % 4;
    if (CARDS[type].rots === 1) ui.rot = 0;
    renderActions(); renderUILayer();
  }
  function renderAll() { renderBoard(); renderPanels(); renderActions(); }

  // --- 位置（画面上のピクセル） ---
  function ptRect(x, y) { var b = board.getBoundingClientRect(), cs = b.width / 10; return { cx: b.left + (x + 0.5) * cs, cy: b.top + (y + 0.5) * cs, cs: cs }; }
  function cellRect(cx, cy) { var b = board.getBoundingClientRect(), cs = b.width / 10; return { cx: b.left + (cx + 1) * cs, cy: b.top + (cy + 1) * cs, cs: cs }; }
  function elRect(sel) {
    var e = document.querySelector(sel);
    if (!e) { var b = board.getBoundingClientRect(); return { cx: b.left - 40, cy: b.top + b.height / 2 }; }
    var r = e.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  }

  function fly(src, from, to, w, dur, filter) {
    var img = document.createElement("img");
    img.className = "fly"; img.src = src; img.style.width = w + "px";
    if (filter) img.style.filter = filter;
    fxLayer.appendChild(img);
    var lift = Math.min(80, Math.hypot(to.cx - from.cx, to.cy - from.cy) * 0.25);
    var mx = (from.cx + to.cx) / 2, my = (from.cy + to.cy) / 2 - lift;
    var T = function (x, y, s) { return "translate(" + x + "px," + y + "px) translate(-50%,-50%) scale(" + s + ")"; };
    var a = img.animate([{ transform: T(from.cx, from.cy, 0.9) }, { transform: T(mx, my, 1.12) }, { transform: T(to.cx, to.cy, 1) }], { duration: dur, easing: "cubic-bezier(.45,0,.55,1)" });
    return a.finished.then(function () { img.remove(); }, function () { img.remove(); });
  }
  function banner(text) {
    var d = document.createElement("div"); d.className = "banner"; d.textContent = text;
    fxLayer.appendChild(d); setTimeout(function () { d.remove(); }, 1500);
  }
  function xmark(x, y) {
    var d = document.createElement("img"); d.className = "xmark"; d.src = "assets/anim/s7_57.png"; d.alt = "置けません";
    d.setAttribute("style", posStyle(x, y)); $("layer-ui").appendChild(d);
  }

  // 出来事を1つ、アニメ付きで盤に反映する
  async function animOp(op, tok) {
    var dogW = function () { return board.getBoundingClientRect().width * 0.084; };
    if (op.op === "put") {
      await fly(PL[op.p].img, elRect("#pn" + op.p + " .hand-dog"), ptRect(op.x, op.y), dogW(), spd(480), PL[op.p].filter);
      if (tok !== ui.token) return;
      exec(G, op); ui.justPut[kOf(op.x, op.y)] = 1; renderBoard(); renderPanels();
    } else if (op.op === "back") {
      var k = kOf(op.x, op.y), o = G.dogs[k];
      if (o < 0) return;
      if (op.why === "surround") {
        ui.marks.push({ x: op.x, y: op.y, cls: "ring" }); renderUILayer();
        log(pname(o) + " の犬が4方向を囲まれて、手持ちに戻りました。");
        await sleep(spd(650));
        ui.marks = ui.marks.filter(function (q) { return !(q.x === op.x && q.y === op.y && q.cls === "ring"); });
      }
      if (op.why === "card" && o !== G.turn) log(pname(o) + " の犬がカードで書き換えられて、手持ちに戻りました。");
      if (op.why === "recall") {
        // 犬を一匹使って連れ戻す（行って、いっしょに帰ってくる）
        var home = elRect("#pn" + o + " .hand-dog");
        await fly(PL[o].img, home, ptRect(op.x, op.y), dogW(), spd(420), PL[o].filter);
      }
      exec(G, op); renderBoard(); renderPanels();
      var to = elRect("#pn" + o + " .hand-dog");
      var p1 = fly(PL[o].img, ptRect(op.x, op.y), to, dogW(), spd(480), PL[o].filter);
      if (op.why === "recall") { await sleep(spd(80)); await Promise.all([p1, fly(PL[o].img, ptRect(op.x, op.y), to, dogW(), spd(480), PL[o].filter)]); }
      else await p1;
    } else if (op.op === "sheep") {
      var c = op.cy * C + op.cx, el = document.querySelector('#layer-sheep [data-c="' + c + '"]');
      if (el) el.classList.add("hot");
      await sleep(spd(800));
      if (tok !== ui.token) return;
      exec(G, op); renderBoard();
      banner(PL[op.p].name + " が羊をゲット！");
      log(pname(op.p) + " が羊の四つ角をそろえて、羊を手に入れました！");
      await fly("assets/img/sheep.png", cellRect(op.cx, op.cy), elRect("#pn" + op.p + " .sheeps"), board.getBoundingClientRect().width * 0.096, spd(800));
      renderPanels();
    } else if (op.op === "placeSheep") {
      exec(G, op); ui.justPut["s" + (op.cy * C + op.cx)] = 1; renderBoard(); renderPanels();
      await sleep(spd(400));
    } else if (op.op === "draw") {
      var b = board.getBoundingClientRect();
      await fly("assets/img/card_purple.png", { cx: b.left + b.width / 2, cy: b.top - 20 }, elRect("#pn" + op.p + " .card-ic"), 34, spd(450));
      exec(G, op); renderPanels();
      log(pname(op.p) + " が犬カードを1枚引きました。");
    } else if (op.op === "discard") {
      exec(G, op); renderPanels();
      log(pname(op.p) + " が犬カード（" + CARDS[op.type].name + "）を捨てました。");
      await sleep(spd(300));
    } else if (op.op === "usecard") {
      log(pname(op.p) + " が犬カード（" + CARDS[op.type].name + "・" + op.r * 90 + "°）を使いました。");
      exec(G, op); renderPanels();
      var card = document.createElement("img"); card.className = "bigcard"; card.src = CARDS[op.type].img; card.alt = "";
      fxLayer.appendChild(card);
      var R = function (d, s) { return "translateY(-50%) rotate(" + d + "deg) scale(" + s + ")"; };
      await card.animate([{ transform: R(0, 0.6), opacity: 0 }, { transform: R(0, 1), opacity: 1 }], { duration: spd(300), fill: "forwards" }).finished;
      if (op.r) await card.animate([{ transform: R(0, 1) }, { transform: R(op.r * 90, 1) }], { duration: spd(700), easing: "cubic-bezier(.45,0,.55,1)", fill: "forwards" }).finished;
      else await sleep(spd(400));
      await card.animate([{ transform: R(op.r * 90, 1), opacity: 1 }, { transform: R(op.r * 90, 0.4), opacity: 0 }], { duration: spd(300), fill: "forwards" }).finished;
      card.remove();
      ui.marks = op.cells.map(function (c) { return { x: c[0], y: c[1], cls: "ok" }; });
      renderUILayer();
      await sleep(spd(600));
    } else if (op.op === "deny") {
      xmark(op.x, op.y);
      log("複数人で囲んだので、" + pname(op.p) + " はあいた所に犬を置けません。");
      await sleep(spd(900));
    }
  }

  // 人の「置くかどうか」
  function askPlace(m, x, y) {
    return new Promise(function (res) {
      ui.choose = { x: x, y: y }; renderUILayer();
      var md = $("modal");
      md.innerHTML = '<div class="mbox"><h3>相手の犬を囲みました！</h3><p>自分のターンで相手の犬を囲ったので、あいた所に犬を置くかどうか選べます。<br>（手持ちの犬 ' + G.P[m].hand + " 匹）</p>" +
        '<div class="abtns"><button class="btn primary" id="m-yes">置く</button><button class="btn" id="m-no">置かない</button></div></div>';
      md.hidden = false;
      var done = function (v) { md.hidden = true; md.innerHTML = ""; ui.choose = null; renderUILayer(); res(v); };
      $("m-yes").onclick = function () { done(true); };
      $("m-no").onclick = function () { done(false); };
    });
  }

  async function runReal(m, a, tok) {
    ui.busy = true; ui.marks = []; renderActions(); renderUILayer();
    if (a.t === "place") log(pname(m) + " が犬を置きました。");
    if (a.t === "recall") log(pname(m) + " が犬を一匹使って、自分の犬を連れ戻しました。");
    var g = actionGen(G, m, a), r = g.next();
    while (!r.done) {
      if (tok !== ui.token) return;
      var op = r.value, ans;
      if (op.op === "choose") {
        ans = G.P[m].cpu ? true : await askPlace(m, op.x, op.y);
        if (G.P[m].cpu) log(pname(m) + " は、あいた所に犬を置きました。");
      } else await animOp(op, tok);
      if (tok !== ui.token) return;
      r = g.next(ans);
    }
    ui.marks = []; ui.busy = false;
    renderUILayer();
  }

  function humanAct(a) {
    if (ui.busy || G.phase !== "play" || G.P[G.turn].cpu) return;
    if (ui.resolve) { var f = ui.resolve; ui.resolve = null; f(a); }
  }
  function waitHuman() { return new Promise(function (res) { ui.resolve = res; }); }
  async function waitPause(tok) { while (ui.paused && tok === ui.token) await sleep(150); }

  // --- 進行 ---
  async function loop(tok) {
    // 準備：羊を置く
    while (G.phase === "setup" && tok === ui.token) {
      var p = G.setupIdx; renderPanels(); renderActions();
      var cell;
      if (G.P[p].cpu) { await sleep(spd(500)); await waitPause(tok); cell = cpuSheepCell(G); }
      else cell = await new Promise(function (res) { ui.resolveSheep = res; });
      if (tok !== ui.token) return;
      await animOp({ op: "placeSheep", cx: cell.cx, cy: cell.cy }, tok);
      log(pname(p) + " が羊を置きました。");
      G.setupIdx++;
      if (G.setupIdx >= G.n) { G.phase = "play"; G.turn = 0; ui.setupHover = null; banner("ゲームスタート！"); await sleep(spd(900)); }
    }
    // 本番
    while (G.phase === "play" && tok === ui.token) {
      var m = G.turn; renderPanels(); renderActions(); renderUILayer();
      var a;
      if (G.P[m].cpu) {
        await sleep(spd(550)); await waitPause(tok);
        if (tok !== ui.token) return;
        a = await cpuThink(G, m, ui.hist, G.P[m].level);
        if (tok !== ui.token) return;
      } else {
        if (G.P.filter(function (q) { return !q.cpu; }).length > 1) banner(PL[m].name + " の番");
        a = await waitHuman();
      }
      if (tok !== ui.token) return;
      await runReal(m, a, tok); remember(G, ui.hist);
      if (tok !== ui.token) return;
      if (!G.P[m].cpu) setMode(G.P[m].hand > 0 ? "place" : "recall");
      if (G.sheepLeft <= 0 || G.turnNo >= MAX_TURNS) { endGame(G.sheepLeft > 0); return; }
      G.turn = (G.turn + 1) % G.n;
      if (G.turn === 0) G.turnNo++;
    }
  }

  function endGame(timeUp) {
    G.phase = "over";
    renderAll();
    var order = G.P.map(function (P, i) { return { i: i, s: P.sheep, h: P.hand }; })
      .sort(function (a, b) { return b.s - a.s || b.h - a.h; });
    var top = order[0], winners = order.filter(function (o) { return o.s === top.s && o.h === top.h; });
    var title = winners.length > 1 ? "引き分け！" : PL[top.i].name + " の勝ち！";
    var tie = order.length > 1 && order[0].s === order[1].s && winners.length === 1 ? "<p>羊の数が同じなので、手持ちの犬が多い人の勝ちです。</p>" : "";
    var h = '<div class="mbox"><h3>' + title + "</h3>" + (timeUp ? "<p>決着がつかないまま " + MAX_TURNS + " ターンになったので、ここで終わりです。</p>" : "<p>盤面の羊がいなくなりました。ゲームセット！</p>") + tie + '<ol class="rank">';
    order.forEach(function (o) {
      var win = winners.some(function (w) { return w.i === o.i; });
      h += '<li class="' + (win ? "win" : "") + '">' + dogImg(o.i) + '<span style="color:' + PL[o.i].color + '">' + PL[o.i].name + '</span><span class="pts">羊 ' + o.s + " ／ 手持ちの犬 " + o.h + "</span></li>";
    });
    h += '</ol><div class="abtns"><button class="btn primary" id="m-again">もう一度</button><button class="btn" id="m-title">タイトルへ</button><button class="btn" id="m-close">盤を見る</button></div></div>';
    var md = $("modal"); md.innerHTML = h; md.hidden = false;
    log("<b>ゲームセット：" + esc(title) + "</b>");
    $("m-again").onclick = function () { md.hidden = true; startGame(); };
    $("m-title").onclick = function () { md.hidden = true; ui.token++; show("scr-title"); };
    $("m-close").onclick = function () { md.hidden = true; };
  }

  // --- 盤の操作 ---
  function boardPos(ev) {
    var b = board.getBoundingClientRect(), cs = b.width / 10;
    var fx = (ev.clientX - b.left) / cs, fy = (ev.clientY - b.top) / cs;
    return { x: Math.max(0, Math.min(N - 1, Math.round(fx - 0.5))), y: Math.max(0, Math.min(N - 1, Math.round(fy - 0.5))), fx: fx, fy: fy };
  }
  function cellFrom(p) {
    var cx = Math.floor(p.fx - 0.5), cy = Math.floor(p.fy - 0.5);
    if (cx < 0 || cy < 0 || cx >= C || cy >= C) return null;
    return { cx: cx, cy: cy };
  }
  function onMove(ev) {
    if (!G || G.phase === "over" || ev.pointerType !== "mouse") return;
    var p = boardPos(ev);
    if (G.phase === "setup") { ui.setupHover = cellFrom(p); renderUILayer(); return; }
    if (!ui.hover || ui.hover.x !== p.x || ui.hover.y !== p.y) { ui.hover = { x: p.x, y: p.y }; renderUILayer(); }
  }
  function onClick(ev) {
    if (!G || ui.busy || ui.choose) return;
    var p = boardPos(ev), touch = ev.pointerType !== "mouse";
    if (G.phase === "setup") {
      if (G.P[G.setupIdx].cpu || !ui.resolveSheep) return;
      var c = cellFrom(p); if (!c || G.sheep[c.cy * C + c.cx]) return;
      if (touch && !(ui.setupHover && ui.setupHover.cx === c.cx && ui.setupHover.cy === c.cy)) { ui.setupHover = c; renderUILayer(); return; }
      var f = ui.resolveSheep; ui.resolveSheep = null; ui.setupHover = null; f(c); return;
    }
    if (G.phase !== "play" || G.P[G.turn].cpu) return;
    var m = G.turn, k = kOf(p.x, p.y);
    if (touch && !(ui.hover && ui.hover.x === p.x && ui.hover.y === p.y)) { ui.hover = { x: p.x, y: p.y }; renderUILayer(); return; }
    ui.hover = { x: p.x, y: p.y };
    if (ui.mode === "place") {
      if (G.dogs[k] === m) { $("g-hint").textContent = "自分の犬を戻すときは「犬を連れ戻す」を選んでください。"; return; }
      if (G.dogs[k] >= 0 || G.P[m].hand <= 0) return;
      humanAct({ t: "place", x: p.x, y: p.y });
    } else if (ui.mode === "recall") {
      if (G.dogs[k] !== m) return;
      humanAct({ t: "recall", x: p.x, y: p.y });
    } else if (ui.mode === "card" && ui.sel >= 0) {
      var info = cardInfo(G, m, ui.sel, ui.rot, p.x, p.y);
      if (!info.valid) return;
      var a = { t: "card", i: ui.sel, r: ui.rot, x: p.x, y: p.y };
      ui.sel = -1; ui.mode = "place";
      humanAct(a);
    }
  }

  function init() {
    board = $("board"); fxLayer = $("fx");
    buildGrid(); buildSetup();
    window.SheepRules.init();
    document.querySelectorAll("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        var g = b.dataset.go;
        if (g === "rules") { show("scr-rules"); window.SheepRules.open(0, function () { show("scr-title"); }); }
        else if (g === "setup") { buildSetup(); show("scr-setup"); }
        else if (g === "watch") startGame(true);
        else if (g === "title") { show("scr-title"); }
      });
    });
    $("setup-start").onclick = function () { startGame(false); };
    $("g-quit").onclick = function () { ui.token++; ui.paused = false; $("modal").hidden = true; show("scr-title"); };
    $("g-pause").onclick = function () { ui.paused = !ui.paused; this.textContent = ui.paused ? "▶ 再開" : "⏸ 一時停止"; };
    $("g-rules").onclick = function () {
      ui.paused = true; $("g-pause").textContent = "▶ 再開";
      show("scr-rules");
      window.SheepRules.open(0, function () { window.SheepRules.stop(); show("scr-game"); ui.paused = false; $("g-pause").textContent = "⏸ 一時停止"; });
    };
    board.addEventListener("pointermove", onMove);
    board.addEventListener("pointerleave", function (e) { if (e.pointerType !== "mouse") return; ui.hover = null; ui.setupHover = null; if (G) renderUILayer(); });
    board.addEventListener("pointerup", onClick);
    board.addEventListener("contextmenu", function (e) { if (ui.mode === "card") { e.preventDefault(); rotate(); } });
    document.addEventListener("keydown", function (e) {
      if (!$("scr-game").classList.contains("active")) return;
      if (e.key === "r" || e.key === "R") rotate();
      if (e.key === "Escape" && ui.mode === "card") setMode("place");
    });
    if (window.TTAnnounce) window.TTAnnounce.checkAndShow();
  }

  // テスト用に中身を出しておく
  window.SheepGame = {
    newState: newState, clone: clone, runSync: runSync, legalActions: legalActions, cpuChoose: cpuChoose, cpuThink: cpuThink, cpuSearchSync: cpuSearchSync, greedy: greedy, LEVELS: LEVELS, W_BASE: W_BASE, setTuned: function (w) { W_TUNED = w; }, getTuned: function () { return W_TUNED; }, cpuSheepCell: cpuSheepCell, remember: remember, cardInfo: cardInfo, evaluate: evaluate, exec: exec,
    get G() { return G; }, cfg: cfg, ui: ui, startGame: startGame, humanAct: humanAct, rotCells: rotCells, kOf: kOf, N: N, C: C
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
