# NEON HEIST Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Доставить single-file браузерную мини-GTA `index.html` по спецификации `docs/superpowers/specs/2026-05-13-neon-heist-design.md`.

**Архитектура:** Разработка ведётся в двух файлах (`game.js` + `index.html`) ради тестируемости и DX, юнит-тесты в `tests.html`. На финальной задаче `game.js` инлайнится в `index.html` — получаем single-file deliverable строго по спеке.

**Tech Stack:** Vanilla JS (ES2020 классы), Canvas 2D, WebAudio API, DOM/CSS для оверлеев, localStorage.

---

## Структура файлов

**Файлы разработки:**
- `index.html` — корневая разметка, CSS, DOM-оверлеи (HUD, экраны), `<canvas>`, ссылка на `game.js`
- `game.js` — весь игровой код: классы, главный цикл, инициализация
- `tests.html` — браузерный test-runner: подключает `game.js` и `tests.js`, выводит PASS/FAIL в `<pre>`
- `tests.js` — юнит-тесты для чистой логики (коллизии, wanted, scoring, storage)
- `build.html` — итоговая single-file сборка (создаётся в финальной задаче, копия `index.html` с инлайн `<script>`)

**Финальная поставка:** `index.html` со встроенным `<script>` (после инлайн-шага). `game.js` остаётся для разработки.

**Модули в `game.js` (одиночный файл, разделённый комментариями-баннерами `// ====== Name ======`):**

| Модуль | Класс/namespace |
|---|---|
| Math/коллизии | `Vec2`, `Collisions` |
| Хранилище | `Storage` |
| Звук | `Audio` |
| Ввод | `Input` |
| Камера | `Camera` |
| Мир | `World` |
| Игрок (пеший) | `Player` |
| Машина | `Vehicle` |
| AI мирной | `CivilianAI` |
| AI копа | `PoliceAI` |
| Wanted | `WantedSystem` |
| Очки | `ScoreSystem` |
| Мини-карта | `Minimap` |
| HUD | `Hud` |
| Экраны | `Screens` |
| Game state | `Game` (main controller) |
| Loop | `start()` function |

---

## Task 1: Project skeleton + test runner

**Files:**
- Create: `index.html`
- Create: `game.js`
- Create: `tests.html`
- Create: `tests.js`

- [ ] **Step 1.1: Create minimal `index.html`**

Write `/Users/dmitry/Work/MyProjects/games/NEON HEIST/index.html`:

```html
<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>NEON HEIST</title>
<style>
  html, body { margin: 0; padding: 0; height: 100%; background: #06010f; color: #fff;
    font-family: "Courier New", monospace; overflow: hidden; }
  #game { display: block; width: 100vw; height: 100vh; background: #0a0218; }
  .hidden { display: none !important; }
</style>
</head>
<body>
  <canvas id="game" width="1280" height="720"></canvas>
  <script src="game.js"></script>
</body>
</html>
```

- [ ] **Step 1.2: Create minimal `game.js`**

Write `/Users/dmitry/Work/MyProjects/games/NEON HEIST/game.js`:

```js
"use strict";

// ====== Bootstrap ======
(function () {
  const canvas = document.getElementById("game");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ff2bd6";
  ctx.font = "32px Courier New";
  ctx.fillText("NEON HEIST — boot ok", 40, 60);
})();
```

- [ ] **Step 1.3: Create test runner `tests.html`**

Write `/Users/dmitry/Work/MyProjects/games/NEON HEIST/tests.html`:

```html
<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>NEON HEIST — tests</title>
<style>
  body { font-family: "Courier New", monospace; background: #0a0218; color: #ddd; padding: 16px; }
  .pass { color: #5af07b; }
  .fail { color: #ff5277; font-weight: bold; }
  pre { white-space: pre-wrap; }
</style>
</head>
<body>
  <h1>NEON HEIST — tests</h1>
  <pre id="out"></pre>
  <script src="game.js"></script>
  <script src="tests.js"></script>
</body>
</html>
```

- [ ] **Step 1.4: Create test framework `tests.js`**

Write `/Users/dmitry/Work/MyProjects/games/NEON HEIST/tests.js`:

```js
"use strict";

(function () {
  const out = document.getElementById("out");
  let passed = 0, failed = 0;

  function log(msg, cls) {
    const line = document.createElement("div");
    line.className = cls || "";
    line.textContent = msg;
    out.appendChild(line);
  }

  window.test = function (name, fn) {
    try { fn(); log("PASS  " + name, "pass"); passed++; }
    catch (e) { log("FAIL  " + name + " — " + e.message, "fail"); failed++; console.error(e); }
  };

  window.assert = function (cond, msg) {
    if (!cond) throw new Error(msg || "assertion failed");
  };

  window.assertEq = function (actual, expected, msg) {
    if (actual !== expected) throw new Error(
      (msg || "assertEq") + ": expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
  };

  window.assertClose = function (actual, expected, tol, msg) {
    tol = tol || 1e-6;
    if (Math.abs(actual - expected) > tol) throw new Error(
      (msg || "assertClose") + ": expected ≈" + expected + " (±" + tol + "), got " + actual);
  };

  window.addEventListener("load", function () {
    setTimeout(function () {
      log("");
      log("Total: " + (passed + failed) + ", passed: " + passed + ", failed: " + failed,
        failed ? "fail" : "pass");
    }, 0);
  });
})();
```

- [ ] **Step 1.5: Manual smoke test**

Open `index.html` in browser. Expected: black background, magenta text "NEON HEIST — boot ok" top-left.
Open `tests.html` in browser. Expected: heading "NEON HEIST — tests", and "Total: 0, passed: 0, failed: 0" line.

---

## Task 2: Vec2 + collision math (TDD)

**Files:**
- Modify: `game.js` (append modules section)
- Modify: `tests.js` (append tests)

- [ ] **Step 2.1: Write failing tests in `tests.js`**

Append to `tests.js`:

```js
// === Vec2 / Collisions tests ===
test("Vec2: add", function () {
  const a = new Vec2(1, 2), b = new Vec2(3, 4);
  const c = a.add(b);
  assertEq(c.x, 4); assertEq(c.y, 6);
});

test("Vec2: length and normalize", function () {
  const v = new Vec2(3, 4);
  assertClose(v.length(), 5);
  const n = v.normalized();
  assertClose(n.x, 0.6); assertClose(n.y, 0.8);
});

test("Vec2: normalize zero", function () {
  const v = new Vec2(0, 0).normalized();
  assertEq(v.x, 0); assertEq(v.y, 0);
});

test("Collisions.aabb: overlap", function () {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  const b = { x: 5, y: 5, w: 10, h: 10 };
  assertEq(Collisions.aabb(a, b), true);
});

test("Collisions.aabb: no overlap", function () {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  const b = { x: 20, y: 0, w: 10, h: 10 };
  assertEq(Collisions.aabb(a, b), false);
});

test("Collisions.aabb: edge touch returns false", function () {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  const b = { x: 10, y: 0, w: 10, h: 10 };
  assertEq(Collisions.aabb(a, b), false);
});

test("Collisions.circle: overlap", function () {
  assertEq(Collisions.circle({ x: 0, y: 0, r: 5 }, { x: 6, y: 0, r: 5 }), true);
});

test("Collisions.circle: no overlap", function () {
  assertEq(Collisions.circle({ x: 0, y: 0, r: 5 }, { x: 20, y: 0, r: 5 }), false);
});

test("Collisions.circleAabb: overlap", function () {
  assertEq(Collisions.circleAabb({ x: 5, y: 5, r: 10 }, { x: 9, y: 0, w: 5, h: 5 }), true);
});

test("Collisions.circleAabb: corner case", function () {
  assertEq(Collisions.circleAabb({ x: 0, y: 0, r: 1.5 }, { x: 1, y: 1, w: 5, h: 5 }), true);
});

test("clamp", function () {
  assertEq(clamp(5, 0, 10), 5);
  assertEq(clamp(-1, 0, 10), 0);
  assertEq(clamp(20, 0, 10), 10);
});

test("lerp", function () {
  assertClose(lerp(0, 10, 0.5), 5);
  assertClose(lerp(0, 10, 0), 0);
  assertClose(lerp(0, 10, 1), 10);
});
```

- [ ] **Step 2.2: Verify tests fail**

Open `tests.html`. Expected: all 12 new tests FAIL with "X is not defined" or similar.

- [ ] **Step 2.3: Implement Vec2 + helpers in `game.js`**

Append to `game.js` (above the bootstrap IIFE):

```js
// ====== Math ======
class Vec2 {
  constructor(x, y) { this.x = x; this.y = y; }
  add(v) { return new Vec2(this.x + v.x, this.y + v.y); }
  sub(v) { return new Vec2(this.x - v.x, this.y - v.y); }
  scale(s) { return new Vec2(this.x * s, this.y * s); }
  length() { return Math.hypot(this.x, this.y); }
  normalized() {
    const l = this.length();
    return l === 0 ? new Vec2(0, 0) : new Vec2(this.x / l, this.y / l);
  }
}

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }

// ====== Collisions ======
const Collisions = {
  aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  },
  circle(c1, c2) {
    const dx = c1.x - c2.x, dy = c1.y - c2.y;
    const r = c1.r + c2.r;
    return dx * dx + dy * dy < r * r;
  },
  circleAabb(c, r) {
    const cx = clamp(c.x, r.x, r.x + r.w);
    const cy = clamp(c.y, r.y, r.y + r.h);
    const dx = c.x - cx, dy = c.y - cy;
    return dx * dx + dy * dy < c.r * c.r;
  },
};
```

- [ ] **Step 2.4: Verify tests pass**

Reload `tests.html`. Expected: all 12 tests PASS, total = 12, failed = 0.

---

## Task 3: Storage layer (TDD)

**Files:**
- Modify: `game.js`
- Modify: `tests.js`

- [ ] **Step 3.1: Write failing tests**

Append to `tests.js`:

```js
// === Storage tests ===
test("Storage.defaults returns expected shape", function () {
  const d = Storage.defaults();
  assert(Array.isArray(d.topScores));
  assertEq(d.topScores.length, 0);
  assertClose(d.settings.masterVolume, 0.7);
  assertClose(d.settings.sfxVolume, 1.0);
  assertClose(d.settings.steeringSensitivity, 1.0);
});

test("Storage.load with empty mock returns defaults", function () {
  const mock = { getItem: () => null, setItem: () => {} };
  const d = Storage.load(mock);
  assertEq(d.topScores.length, 0);
  assertClose(d.settings.masterVolume, 0.7);
});

test("Storage.save then load roundtrips", function () {
  let stored = null;
  const mock = {
    getItem: () => stored,
    setItem: (k, v) => { stored = v; },
  };
  const data = Storage.defaults();
  data.topScores.push({ name: "DMI", score: 1000, date: "2026-05-13" });
  Storage.save(mock, data);
  const back = Storage.load(mock);
  assertEq(back.topScores.length, 1);
  assertEq(back.topScores[0].name, "DMI");
  assertEq(back.topScores[0].score, 1000);
});

test("Storage.tryInsertScore keeps top 5 sorted desc", function () {
  const data = Storage.defaults();
  Storage.tryInsertScore(data, { name: "A", score: 100, date: "d" });
  Storage.tryInsertScore(data, { name: "B", score: 500, date: "d" });
  Storage.tryInsertScore(data, { name: "C", score: 200, date: "d" });
  Storage.tryInsertScore(data, { name: "D", score: 50, date: "d" });
  Storage.tryInsertScore(data, { name: "E", score: 1000, date: "d" });
  Storage.tryInsertScore(data, { name: "F", score: 10, date: "d" });
  assertEq(data.topScores.length, 5);
  assertEq(data.topScores[0].name, "E");
  assertEq(data.topScores[4].name, "A");
});

test("Storage.tryInsertScore returns true if qualifies", function () {
  const data = Storage.defaults();
  assertEq(Storage.tryInsertScore(data, { name: "X", score: 1, date: "d" }), true);
});

test("Storage.tryInsertScore returns false if doesn't qualify", function () {
  const data = Storage.defaults();
  for (let i = 0; i < 5; i++) Storage.tryInsertScore(data, { name: "x", score: 1000 + i, date: "d" });
  assertEq(Storage.tryInsertScore(data, { name: "Y", score: 1, date: "d" }), false);
});
```

- [ ] **Step 3.2: Verify failures**

Reload `tests.html`. Expected: 6 new FAIL lines.

- [ ] **Step 3.3: Implement Storage in `game.js`**

Append after `Collisions`:

```js
// ====== Storage ======
const Storage = {
  KEY: "neon-heist",
  defaults() {
    return {
      topScores: [],
      settings: {
        masterVolume: 0.7,
        sfxVolume: 1.0,
        steeringSensitivity: 1.0,
      },
    };
  },
  load(provider) {
    provider = provider || window.localStorage;
    try {
      const raw = provider.getItem(this.KEY);
      if (!raw) return this.defaults();
      const parsed = JSON.parse(raw);
      const def = this.defaults();
      return {
        topScores: Array.isArray(parsed.topScores) ? parsed.topScores : def.topScores,
        settings: Object.assign(def.settings, parsed.settings || {}),
      };
    } catch (e) {
      return this.defaults();
    }
  },
  save(provider, data) {
    provider = provider || window.localStorage;
    try { provider.setItem(this.KEY, JSON.stringify(data)); }
    catch (e) { /* quota or privacy mode — ignore */ }
  },
  tryInsertScore(data, entry) {
    const arr = data.topScores;
    if (arr.length < 5 || entry.score > arr[arr.length - 1].score) {
      arr.push(entry);
      arr.sort((a, b) => b.score - a.score);
      while (arr.length > 5) arr.pop();
      return true;
    }
    return false;
  },
};
```

- [ ] **Step 3.4: Verify tests pass**

Reload `tests.html`. Expected: all storage tests PASS, total = 18.

---

## Task 4: Input manager

**Files:**
- Modify: `game.js`

- [ ] **Step 4.1: Implement Input module**

Append to `game.js`:

```js
// ====== Input ======
const Input = {
  keys: {},          // key code → bool (held)
  pressed: {},       // key code → bool (true for one frame after keydown)
  _firedThisFrame: {},

  init() {
    window.addEventListener("keydown", (e) => {
      if (!this.keys[e.code]) {
        this.pressed[e.code] = true;
      }
      this.keys[e.code] = true;
      // prevent scroll on space/arrows
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });
    window.addEventListener("blur", () => {
      this.keys = {};
    });
  },

  endFrame() {
    this.pressed = {};
  },

  isDown(code) { return !!this.keys[code]; },
  wasPressed(code) { return !!this.pressed[code]; },

  // Convenience vectors
  moveAxis() {
    const dx = (this.isDown("KeyD") ? 1 : 0) - (this.isDown("KeyA") ? 1 : 0);
    const dy = (this.isDown("KeyS") ? 1 : 0) - (this.isDown("KeyW") ? 1 : 0);
    return { x: dx, y: dy };
  },
};
```

- [ ] **Step 4.2: Smoke test in browser**

Temporarily replace the bootstrap IIFE body with:

```js
Input.init();
function tick() {
  if (Input.wasPressed("KeyE")) console.log("E pressed");
  if (Input.isDown("KeyW")) console.log("W held");
  Input.endFrame();
  requestAnimationFrame(tick);
}
tick();
```

Open `index.html`, open DevTools console, press E once → exactly one "E pressed". Hold W → repeating "W held". Revert bootstrap before moving on.

---

## Task 5: WantedSystem + ScoreSystem (TDD)

**Files:**
- Modify: `game.js`
- Modify: `tests.js`

- [ ] **Step 5.1: Write failing tests**

Append to `tests.js`:

```js
// === WantedSystem tests ===
test("WantedSystem starts at 0", function () {
  const w = new WantedSystem();
  assertEq(w.stars, 0);
});

test("WantedSystem.onCivilianTheft adds 1", function () {
  const w = new WantedSystem();
  w.onCivilianTheft();
  assertEq(w.stars, 1);
});

test("WantedSystem.onPoliceTheft adds 2", function () {
  const w = new WantedSystem();
  w.onPoliceTheft();
  assertEq(w.stars, 2);
});

test("WantedSystem caps at 5", function () {
  const w = new WantedSystem();
  for (let i = 0; i < 10; i++) w.onCivilianTheft();
  assertEq(w.stars, 5);
});

test("WantedSystem decay after 10s of stillness", function () {
  const w = new WantedSystem();
  w.stars = 3;
  w.update(11, { speed: 0 });
  assertEq(w.stars, 2);
});

test("WantedSystem no decay while moving", function () {
  const w = new WantedSystem();
  w.stars = 3;
  w.update(11, { speed: 100 });
  assertEq(w.stars, 3);
});

test("WantedSystem stillness timer resets on movement", function () {
  const w = new WantedSystem();
  w.stars = 3;
  w.update(9, { speed: 0 });   // not enough
  w.update(0.5, { speed: 50 }); // moving — reset
  w.update(5, { speed: 0 });    // only 5s still — not enough
  assertEq(w.stars, 3);
});

test("WantedSystem ride timer: +1 star every 30s in stolen car", function () {
  const w = new WantedSystem();
  w.stars = 1;
  w.update(31, { speed: 100, inStolen: true });
  assertEq(w.stars, 2);
});

test("WantedSystem ride timer ignored when not in stolen car", function () {
  const w = new WantedSystem();
  w.stars = 1;
  w.update(31, { speed: 100, inStolen: false });
  assertEq(w.stars, 1);
});

// === ScoreSystem tests ===
test("ScoreSystem starts at 0", function () {
  const s = new ScoreSystem();
  assertEq(s.score, 0);
});

test("ScoreSystem.addTheft adds 100", function () {
  const s = new ScoreSystem();
  s.addTheft("civilian");
  assertEq(s.score, 100);
});

test("ScoreSystem.addTheft police adds 200", function () {
  const s = new ScoreSystem();
  s.addTheft("police");
  assertEq(s.score, 200);
});

test("ScoreSystem.tickDrive accumulates one point per second", function () {
  const s = new ScoreSystem();
  s.tickDrive(0.6);
  s.tickDrive(0.6);
  assertEq(s.score, 1);
  s.tickDrive(0.6);
  assertEq(s.score, 1);
  s.tickDrive(0.3);
  assertEq(s.score, 2);
});

test("ScoreSystem.onWantedUp adds 500", function () {
  const s = new ScoreSystem();
  s.onWantedUp();
  assertEq(s.score, 500);
});
```

- [ ] **Step 5.2: Verify failures**

Reload `tests.html`. Expected: 13 new FAILs.

- [ ] **Step 5.3: Implement WantedSystem + ScoreSystem**

Append to `game.js`:

```js
// ====== WantedSystem ======
class WantedSystem {
  constructor() {
    this.stars = 0;
    this.stillTimer = 0;
    this.rideTimer = 0;
    this.onStarsChanged = null; // optional callback (oldStars, newStars)
  }
  _set(n) {
    n = clamp(n, 0, 5);
    if (n !== this.stars) {
      const old = this.stars;
      this.stars = n;
      if (this.onStarsChanged) this.onStarsChanged(old, n);
    }
  }
  onCivilianTheft() { this._set(this.stars + 1); }
  onPoliceTheft() { this._set(this.stars + 2); }
  reset() { this.stars = 0; this.stillTimer = 0; this.rideTimer = 0; }
  update(dt, ctx) {
    // stillness decay
    if (this.stars > 0) {
      if ((ctx.speed || 0) < 5) {
        this.stillTimer += dt;
        if (this.stillTimer >= 10) {
          this.stillTimer = 0;
          this._set(this.stars - 1);
        }
      } else {
        this.stillTimer = 0;
      }
    } else {
      this.stillTimer = 0;
    }
    // ride escalation
    if (ctx.inStolen && (ctx.speed || 0) > 5) {
      this.rideTimer += dt;
      if (this.rideTimer >= 30) {
        this.rideTimer = 0;
        this._set(this.stars + 1);
      }
    } else {
      this.rideTimer = 0;
    }
  }
}

// ====== ScoreSystem ======
class ScoreSystem {
  constructor() {
    this.score = 0;
    this._driveAccum = 0;
  }
  reset() { this.score = 0; this._driveAccum = 0; }
  addTheft(kind) { this.score += (kind === "police" ? 200 : 100); }
  tickDrive(dt) {
    this._driveAccum += dt;
    while (this._driveAccum >= 1) {
      this._driveAccum -= 1;
      this.score += 1;
    }
  }
  onWantedUp() { this.score += 500; }
}
```

- [ ] **Step 5.4: Verify tests pass**

Reload `tests.html`. Expected: total = 31, all PASS.

---

## Task 6: World generation + static background

**Files:**
- Modify: `game.js`

- [ ] **Step 6.1: Implement World class**

Append to `game.js`:

```js
// ====== World ======
class World {
  constructor() {
    this.size = 3000;
    this.blockSize = 700;   // 4×4 grid: 700*4 + 80*4 ≈ 3120, close enough
    this.roadWidth = 80;
    this.gridN = 4;
    this.buildings = [];      // {x,y,w,h, color, windowColor}
    this.roadRects = [];      // {x,y,w,h} — for is-on-road checks
    this.intersections = [];  // {x,y} — waypoints
    this.bg = null;            // offscreen canvas
    this._generate();
    this._bake();
  }

  _generate() {
    const N = this.gridN;
    const block = this.blockSize;
    const road = this.roadWidth;
    const cell = block + road;          // span of block + one road
    const total = N * cell + road;       // road borders included
    this.size = total;

    // roads — horizontal and vertical bands
    for (let i = 0; i <= N; i++) {
      const offset = i * cell;
      // horizontal road at y = offset
      this.roadRects.push({ x: 0, y: offset, w: total, h: road });
      // vertical road at x = offset
      this.roadRects.push({ x: offset, y: 0, w: road, h: total });
    }

    // intersections — at (i*cell + road/2, j*cell + road/2)
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N; j++) {
        this.intersections.push({
          x: i * cell + road / 2,
          y: j * cell + road / 2,
        });
      }
    }

    // buildings — inside each block, 3–6 rects per block
    const palette = ["#1ad6c6", "#0f7e8e", "#1aa3d6", "#0e556e", "#185c8e"];
    const winPalette = ["#ffd84d", "#ff80c8", "#90f4ff"];
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const bx0 = road + i * cell;
        const by0 = road + j * cell;
        const count = 3 + Math.floor(Math.random() * 4);
        for (let k = 0; k < count; k++) {
          const w = rnd(120, 280);
          const h = rnd(120, 280);
          const x = rnd(bx0 + 10, bx0 + block - w - 10);
          const y = rnd(by0 + 10, by0 + block - h - 10);
          this.buildings.push({
            x, y, w, h,
            color: palette[Math.floor(Math.random() * palette.length)],
            windowColor: winPalette[Math.floor(Math.random() * winPalette.length)],
          });
        }
      }
    }
  }

  _bake() {
    const cv = document.createElement("canvas");
    cv.width = this.size; cv.height = this.size;
    const c = cv.getContext("2d");

    // asphalt base
    c.fillStyle = "#0a0218";
    c.fillRect(0, 0, this.size, this.size);

    // roads
    c.fillStyle = "#171028";
    for (const r of this.roadRects) c.fillRect(r.x, r.y, r.w, r.h);

    // road dashed centerlines (synthwave magenta)
    c.strokeStyle = "#ff2bd6";
    c.setLineDash([20, 18]);
    c.lineWidth = 2;
    const N = this.gridN, cell = this.blockSize + this.roadWidth, road = this.roadWidth;
    for (let i = 0; i <= N; i++) {
      const cy = i * cell + road / 2;
      c.beginPath(); c.moveTo(0, cy); c.lineTo(this.size, cy); c.stroke();
      const cx = i * cell + road / 2;
      c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, this.size); c.stroke();
    }
    c.setLineDash([]);

    // buildings
    for (const b of this.buildings) {
      c.fillStyle = b.color;
      c.fillRect(b.x, b.y, b.w, b.h);
      // windows: grid of small dots
      c.fillStyle = b.windowColor;
      const step = 22;
      for (let yy = b.y + 12; yy < b.y + b.h - 8; yy += step) {
        for (let xx = b.x + 12; xx < b.x + b.w - 8; xx += step) {
          if (Math.random() > 0.35) c.fillRect(xx, yy, 4, 4);
        }
      }
      // neon outline
      c.strokeStyle = "rgba(255, 43, 214, 0.5)";
      c.lineWidth = 1;
      c.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    }

    this.bg = cv;
  }

  draw(ctx, camera) {
    // draw the visible portion of the cached bg
    ctx.drawImage(
      this.bg,
      camera.x, camera.y, camera.w, camera.h,
      0, 0, camera.w, camera.h
    );
  }

  isOnRoad(x, y) {
    for (const r of this.roadRects) {
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return true;
    }
    return false;
  }
}
```

- [ ] **Step 6.2: Wire bootstrap to render world**

Replace bootstrap IIFE body with:

```js
Input.init();
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const world = new World();
const camera = { x: 0, y: 0, w: canvas.width, h: canvas.height };

function frame() {
  world.draw(ctx, camera);
  requestAnimationFrame(frame);
}
frame();
```

- [ ] **Step 6.3: Visual check**

Open `index.html`. Expected: top-left chunk of 4×4 city visible — dark asphalt with magenta dashed roads forming a grid, teal/blue buildings with sparkling window dots.

---

## Task 7: Camera + Player on foot

**Files:**
- Modify: `game.js`

- [ ] **Step 7.1: Implement Camera + Player**

Append to `game.js`:

```js
// ====== Camera ======
class Camera {
  constructor(w, h, worldSize) {
    this.x = 0; this.y = 0;
    this.w = w; this.h = h;
    this.worldSize = worldSize;
    this.target = { x: worldSize / 2, y: worldSize / 2 };
  }
  setTarget(x, y) { this.target.x = x; this.target.y = y; }
  update(dt) {
    // lerp toward target so camera is centered on target
    const tx = this.target.x - this.w / 2;
    const ty = this.target.y - this.h / 2;
    const t = 1 - Math.pow(0.001, dt); // smooth lerp ~63% per second
    this.x = clamp(lerp(this.x, tx, t), 0, this.worldSize - this.w);
    this.y = clamp(lerp(this.y, ty, t), 0, this.worldSize - this.h);
  }
  worldToScreen(x, y) { return { x: x - this.x, y: y - this.y }; }
}

// ====== Player ======
class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.r = 12;             // collision radius
    this.angle = -Math.PI / 2; // facing up
    this.speed = 220;        // px/s
    this.vehicle = null;     // current Vehicle or null
  }

  update(dt, input, world) {
    if (this.vehicle) return; // driving is handled by Vehicle
    const ax = input.moveAxis();
    let dx = ax.x, dy = ax.y;
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      dx /= len; dy /= len;
      this.angle = Math.atan2(dy, dx);
    }
    let nx = this.x + dx * this.speed * dt;
    let ny = this.y + dy * this.speed * dt;
    // collide with buildings (circle vs aabb), separately for x and y
    if (!this._hitsBuilding(nx, this.y, world)) this.x = nx;
    if (!this._hitsBuilding(this.x, ny, world)) this.y = ny;
    // clamp to world
    this.x = clamp(this.x, this.r, world.size - this.r);
    this.y = clamp(this.y, this.r, world.size - this.r);
  }

  _hitsBuilding(x, y, world) {
    const me = { x, y, r: this.r };
    for (const b of world.buildings) {
      if (Collisions.circleAabb(me, b)) return true;
    }
    return false;
  }

  draw(ctx, camera) {
    const p = camera.worldToScreen(this.x, this.y);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(this.angle);
    // capsule body (pink with neon glow)
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#ff2bd6";
    ctx.fillStyle = "#ff2bd6";
    ctx.beginPath();
    ctx.arc(0, 0, this.r, 0, Math.PI * 2);
    ctx.fill();
    // direction indicator (small dark dot in front)
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#13002a";
    ctx.beginPath();
    ctx.arc(this.r * 0.6, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
```

- [ ] **Step 7.2: Wire bootstrap**

Replace bootstrap body with:

```js
Input.init();
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const world = new World();
const camera = new Camera(canvas.width, canvas.height, world.size);
const player = new Player(world.size / 2, world.size / 2);

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min((now - lastNow) / 1000, 0.05);
  lastNow = now;
  player.update(dt, Input, world);
  camera.setTarget(player.x, player.y);
  camera.update(dt);
  world.draw(ctx, camera);
  player.draw(ctx, camera);
  Input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

- [ ] **Step 7.3: Visual check**

Open `index.html`. Expected: pink player capsule centred on screen; WASD moves it; camera follows smoothly; player cannot walk through buildings.

---

## Task 8: Vehicle + driving

**Files:**
- Modify: `game.js`

- [ ] **Step 8.1: Implement Vehicle class**

Append to `game.js`:

```js
// ====== Vehicle ======
class Vehicle {
  constructor(x, y, opts) {
    opts = opts || {};
    this.x = x; this.y = y;
    this.angle = opts.angle || 0;
    this.r = 22;
    this.w = 44; this.h = 24;
    this.speed = 0;            // signed scalar (forward + / backward -)
    this.maxSpeed = opts.maxSpeed || 220;
    this.accel = 400;
    this.brake = 600;
    this.friction = 180;
    this.turnRate = 2.4;       // rad/s at maxSpeed
    this.color = opts.color || "#ff7af4";
    this.kind = opts.kind || "civilian"; // civilian | police
    this.driver = null;        // null | "player" | "ai" | "loose"
    this.ai = null;            // controller
  }

  // Public API for driving by player
  driveByPlayer(input, sensitivity, dt, world) {
    const accel = input.isDown("KeyW") ? 1 : (input.isDown("KeyS") ? -1 : 0);
    if (accel > 0) this.speed += this.accel * dt;
    else if (accel < 0) {
      // braking / reverse
      if (this.speed > 0) this.speed -= this.brake * dt;
      else this.speed -= this.accel * 0.6 * dt;
    } else {
      // friction
      if (this.speed > 0) this.speed = Math.max(0, this.speed - this.friction * dt);
      else if (this.speed < 0) this.speed = Math.min(0, this.speed + this.friction * dt);
    }
    this.speed = clamp(this.speed, -this.maxSpeed * 0.5, this.maxSpeed);

    const steer = (input.isDown("KeyD") ? 1 : 0) - (input.isDown("KeyA") ? 1 : 0);
    // turning scales with speed magnitude (drift feel)
    const speedFactor = clamp(Math.abs(this.speed) / this.maxSpeed, 0, 1);
    this.angle += steer * this.turnRate * (sensitivity || 1) * speedFactor * dt
                  * (this.speed >= 0 ? 1 : -1);

    this._step(dt, world);
  }

  // For AI driving
  applyControls(controls, dt, world) {
    const accel = controls.accel || 0;
    if (accel > 0) this.speed = Math.min(this.maxSpeed, this.speed + this.accel * dt);
    else if (accel < 0) this.speed = Math.max(-this.maxSpeed * 0.5, this.speed - this.brake * dt);
    else {
      if (this.speed > 0) this.speed = Math.max(0, this.speed - this.friction * dt);
      else if (this.speed < 0) this.speed = Math.min(0, this.speed + this.friction * dt);
    }
    const steer = controls.steer || 0;
    const speedFactor = clamp(Math.abs(this.speed) / this.maxSpeed, 0, 1);
    this.angle += steer * this.turnRate * speedFactor * dt
                  * (this.speed >= 0 ? 1 : -1);
    this._step(dt, world);
  }

  // Loose (no driver): just coast to a stop
  coast(dt, world) {
    if (this.speed > 0) this.speed = Math.max(0, this.speed - this.friction * dt);
    else if (this.speed < 0) this.speed = Math.min(0, this.speed + this.friction * dt);
    this._step(dt, world);
  }

  _step(dt, world) {
    const vx = Math.cos(this.angle) * this.speed;
    const vy = Math.sin(this.angle) * this.speed;
    let nx = this.x + vx * dt;
    let ny = this.y + vy * dt;
    if (this._hitsBuilding(nx, this.y, world)) { nx = this.x; this.speed *= 0.3; }
    if (this._hitsBuilding(this.x, ny, world)) { ny = this.y; this.speed *= 0.3; }
    this.x = clamp(nx, this.r, world.size - this.r);
    this.y = clamp(ny, this.r, world.size - this.r);
  }

  _hitsBuilding(x, y, world) {
    const me = { x, y, r: this.r };
    for (const b of world.buildings) if (Collisions.circleAabb(me, b)) return true;
    return false;
  }

  draw(ctx, camera) {
    const p = camera.worldToScreen(this.x, this.y);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(this.angle);
    ctx.shadowBlur = 18;
    ctx.shadowColor = this.color;
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
    ctx.shadowBlur = 0;
    // headlights (front)
    ctx.fillStyle = "#ffffe0";
    ctx.fillRect(this.w / 2 - 4, -this.h / 2 + 2, 4, 4);
    ctx.fillRect(this.w / 2 - 4, this.h / 2 - 6, 4, 4);
    // taillights
    ctx.fillStyle = "#ff5a8b";
    ctx.fillRect(-this.w / 2, -this.h / 2 + 2, 3, 3);
    ctx.fillRect(-this.w / 2, this.h / 2 - 5, 3, 3);
    // police: blue/red strip on top
    if (this.kind === "police") {
      ctx.fillStyle = "#3df0ff";
      ctx.fillRect(-6, -this.h / 2 + 4, 6, this.h - 8);
      ctx.fillStyle = "#ff3070";
      ctx.fillRect(0, -this.h / 2 + 4, 6, this.h - 8);
    }
    ctx.restore();
  }
}
```

- [ ] **Step 8.2: Add a test vehicle to bootstrap**

Update bootstrap to:

```js
Input.init();
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const world = new World();
const camera = new Camera(canvas.width, canvas.height, world.size);
const player = new Player(world.size / 2, world.size / 2);
const testCar = new Vehicle(world.size / 2 + 80, world.size / 2, { color: "#3df0ff" });

let driving = null;

function tryEnterExit() {
  if (!Input.wasPressed("KeyE")) return;
  if (driving) {
    // exit
    player.x = driving.x + Math.cos(driving.angle + Math.PI / 2) * 40;
    player.y = driving.y + Math.sin(driving.angle + Math.PI / 2) * 40;
    player.vehicle = null;
    driving.driver = "loose";
    driving = null;
  } else {
    const dx = testCar.x - player.x, dy = testCar.y - player.y;
    if (dx * dx + dy * dy < 50 * 50) {
      driving = testCar;
      driving.driver = "player";
      player.vehicle = driving;
    }
  }
}

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min((now - lastNow) / 1000, 0.05);
  lastNow = now;
  tryEnterExit();
  if (driving) {
    driving.driveByPlayer(Input, 1.0, dt, world);
    player.x = driving.x; player.y = driving.y; player.angle = driving.angle;
  } else {
    player.update(dt, Input, world);
  }
  if (testCar !== driving && testCar.driver === "loose") testCar.coast(dt, world);
  camera.setTarget(player.x, player.y);
  camera.update(dt);
  world.draw(ctx, camera);
  testCar.draw(ctx, camera);
  if (!driving) player.draw(ctx, camera);
  Input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

- [ ] **Step 8.3: Visual check**

Open `index.html`. Expected: walk up to cyan car, press E to enter (car snaps under camera, player hidden), W accelerates forward, A/D turn, S brakes/reverses, building collisions stop the car. Press E to exit — player reappears beside car.

---

## Task 9: Civilian AI with waypoint loops

**Files:**
- Modify: `game.js`

- [ ] **Step 9.1: Implement CivilianAI + spawn helpers**

Append to `game.js`:

```js
// ====== CivilianAI ======
class CivilianAI {
  constructor(vehicle, waypoints) {
    this.v = vehicle;
    this.waypoints = waypoints; // array of {x, y}
    this.idx = 0;
    this.v.driver = "ai";
    this.v.ai = this;
  }

  update(dt, world, otherVehicles) {
    const v = this.v;
    if (v.driver !== "ai") return; // got hijacked or detached
    const tgt = this.waypoints[this.idx];
    const dx = tgt.x - v.x, dy = tgt.y - v.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 40) {
      this.idx = (this.idx + 1) % this.waypoints.length;
    }
    // steering: angle to target vs current angle
    const desired = Math.atan2(dy, dx);
    let diff = desired - v.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const steer = clamp(diff * 2, -1, 1);

    // brake if another vehicle is close ahead
    let accel = 1;
    for (const other of otherVehicles) {
      if (other === v) continue;
      const ox = other.x - v.x, oy = other.y - v.y;
      const forward = Math.cos(v.angle) * ox + Math.sin(v.angle) * oy;
      const dd = Math.hypot(ox, oy);
      if (forward > 0 && dd < 60) { accel = 0; break; }
    }
    v.applyControls({ accel, steer }, dt, world);
  }
}

// ====== World helpers for AI paths ======
World.prototype.buildLoop = function (count) {
  // pick a rectangular loop around `count` intersections
  // start at a random intersection, walk a rectangle
  const N = this.gridN;
  const cell = this.blockSize + this.roadWidth;
  const road = this.roadWidth;
  const i0 = Math.floor(Math.random() * N);
  const j0 = Math.floor(Math.random() * N);
  const w = 1 + Math.floor(Math.random() * (N - i0));
  const h = 1 + Math.floor(Math.random() * (N - j0));
  const wp = [];
  // corners of loop (clockwise)
  for (let i = i0; i <= i0 + w; i++) wp.push({ x: i * cell + road / 2, y: j0 * cell + road / 2 });
  for (let j = j0 + 1; j <= j0 + h; j++) wp.push({ x: (i0 + w) * cell + road / 2, y: j * cell + road / 2 });
  for (let i = i0 + w - 1; i >= i0; i--) wp.push({ x: i * cell + road / 2, y: (j0 + h) * cell + road / 2 });
  for (let j = j0 + h - 1; j > j0; j--) wp.push({ x: i0 * cell + road / 2, y: j * cell + road / 2 });
  return wp;
};
```

- [ ] **Step 9.2: Spawn civilian cars in bootstrap**

Update bootstrap to maintain an array of vehicles + AIs. Replace the bootstrap with:

```js
Input.init();
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const world = new World();
const camera = new Camera(canvas.width, canvas.height, world.size);
const player = new Player(world.size / 2, world.size / 2);

const PALETTE = ["#ff7af4", "#3df0ff", "#ffd84d", "#a0ff5a", "#ff5a8b", "#9a6dff"];
const vehicles = [];
for (let i = 0; i < 10; i++) {
  const wp = world.buildLoop();
  const start = wp[0];
  const next = wp[1];
  const ang = Math.atan2(next.y - start.y, next.x - start.x);
  const v = new Vehicle(start.x, start.y, {
    color: PALETTE[i % PALETTE.length],
    angle: ang,
    maxSpeed: 200 + Math.random() * 60,
  });
  new CivilianAI(v, wp);
  vehicles.push(v);
}

let driving = null;

function nearestVehicle() {
  let best = null, bestD = 50 * 50;
  for (const v of vehicles) {
    if (v === driving) continue;
    const dx = v.x - player.x, dy = v.y - player.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = v; }
  }
  return best;
}

function tryEnterExit() {
  if (!Input.wasPressed("KeyE")) return;
  if (driving) {
    player.x = driving.x + Math.cos(driving.angle + Math.PI / 2) * 40;
    player.y = driving.y + Math.sin(driving.angle + Math.PI / 2) * 40;
    player.vehicle = null;
    driving.driver = "loose";
    driving.ai = null;
    driving = null;
  } else {
    const v = nearestVehicle();
    if (v) {
      driving = v;
      v.driver = "player";
      v.ai = null;
      player.vehicle = v;
    }
  }
}

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min((now - lastNow) / 1000, 0.05);
  lastNow = now;
  tryEnterExit();
  if (driving) {
    driving.driveByPlayer(Input, 1.0, dt, world);
    player.x = driving.x; player.y = driving.y; player.angle = driving.angle;
  } else {
    player.update(dt, Input, world);
  }
  for (const v of vehicles) {
    if (v === driving) continue;
    if (v.driver === "ai") v.ai.update(dt, world, vehicles);
    else if (v.driver === "loose") v.coast(dt, world);
  }
  camera.setTarget(player.x, player.y);
  camera.update(dt);
  world.draw(ctx, camera);
  for (const v of vehicles) v.draw(ctx, camera);
  if (!driving) player.draw(ctx, camera);
  Input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

- [ ] **Step 9.3: Visual check**

Open `index.html`. Expected: 10 colored cars roam the streets, generally following grid roads in loops, slowing for each other; player can walk up and steal any with E.

---

## Task 10: PoliceAI + WantedSystem integration

**Files:**
- Modify: `game.js`

- [ ] **Step 10.1: Implement PoliceAI + spawn manager**

Append to `game.js`:

```js
// ====== PoliceAI ======
class PoliceAI {
  constructor(vehicle, target) {
    this.v = vehicle;
    this.target = target; // {x, y} reference (e.g. player or vehicle)
    this.v.driver = "ai";
    this.v.ai = this;
  }
  update(dt, world) {
    const v = this.v;
    if (v.driver !== "ai") return;
    const dx = this.target.x - v.x, dy = this.target.y - v.y;
    const desired = Math.atan2(dy, dx);
    let diff = desired - v.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const steer = clamp(diff * 2, -1, 1);
    v.applyControls({ accel: 1, steer }, dt, world);
  }
}

// ====== Police manager ======
class PoliceManager {
  constructor(world, camera, target) {
    this.world = world;
    this.camera = camera;
    this.target = target; // {x, y}, kept in sync each frame
    this.cops = []; // array of Vehicle
  }
  setTargetTo(obj) { this.target = obj; }
  desiredCount(stars) { return clamp(stars, 0, 5); }

  update(dt, stars) {
    const want = this.desiredCount(stars);
    while (this.cops.length < want) this._spawn(stars);
    while (this.cops.length > want) this._despawn();
    for (const c of this.cops) {
      c.maxSpeed = 220 + 20 * stars;
      if (c.ai) c.ai.target = this.target;
      if (c.driver === "ai") c.ai.update(dt, this.world);
      else if (c.driver === "loose") c.coast(dt, this.world);
    }
  }

  _spawn(stars) {
    // spawn outside camera view, on a road intersection
    const inters = this.world.intersections;
    let pick;
    for (let tries = 0; tries < 20; tries++) {
      pick = inters[Math.floor(Math.random() * inters.length)];
      const sx = pick.x - this.camera.x, sy = pick.y - this.camera.y;
      if (sx < -50 || sx > this.camera.w + 50 || sy < -50 || sy > this.camera.h + 50) break;
    }
    const cop = new Vehicle(pick.x, pick.y, {
      color: "#1a1a1a", kind: "police",
      maxSpeed: 220 + 20 * stars,
      angle: Math.random() * Math.PI * 2,
    });
    new PoliceAI(cop, this.target);
    this.cops.push(cop);
  }

  _despawn() { this.cops.pop(); }

  draw(ctx, camera) { for (const c of this.cops) c.draw(ctx, camera); }
  reset() { this.cops = []; }
}
```

- [ ] **Step 10.2: Integrate Wanted + Police into bootstrap**

Replace bootstrap with this full version (now stable shape):

```js
Input.init();
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const world = new World();
const camera = new Camera(canvas.width, canvas.height, world.size);
const player = new Player(world.size / 2, world.size / 2);
const wanted = new WantedSystem();
const scoring = new ScoreSystem();
wanted.onStarsChanged = (oldS, newS) => { if (newS > oldS) scoring.onWantedUp(); };

const PALETTE = ["#ff7af4", "#3df0ff", "#ffd84d", "#a0ff5a", "#ff5a8b", "#9a6dff"];
const vehicles = [];
for (let i = 0; i < 10; i++) {
  const wp = world.buildLoop();
  const start = wp[0], next = wp[1];
  const v = new Vehicle(start.x, start.y, {
    color: PALETTE[i % PALETTE.length],
    angle: Math.atan2(next.y - start.y, next.x - start.x),
    maxSpeed: 200 + Math.random() * 60,
  });
  new CivilianAI(v, wp);
  vehicles.push(v);
}

const target = { x: player.x, y: player.y };
const police = new PoliceManager(world, camera, target);

let driving = null;

function nearestVehicle() {
  let best = null, bestD = 50 * 50;
  const candidates = vehicles.concat(police.cops);
  for (const v of candidates) {
    if (v === driving) continue;
    const dx = v.x - player.x, dy = v.y - player.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = v; }
  }
  return best;
}

function tryEnterExit() {
  if (!Input.wasPressed("KeyE")) return;
  if (driving) {
    player.x = driving.x + Math.cos(driving.angle + Math.PI / 2) * 40;
    player.y = driving.y + Math.sin(driving.angle + Math.PI / 2) * 40;
    player.vehicle = null;
    driving.driver = "loose";
    driving.ai = null;
    driving = null;
  } else {
    const v = nearestVehicle();
    if (v) {
      driving = v;
      v.driver = "player";
      v.ai = null;
      player.vehicle = v;
      scoring.addTheft(v.kind === "police" ? "police" : "civilian");
      if (v.kind === "police") wanted.onPoliceTheft();
      else wanted.onCivilianTheft();
    }
  }
}

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min((now - lastNow) / 1000, 0.05);
  lastNow = now;
  tryEnterExit();
  if (driving) {
    driving.driveByPlayer(Input, 1.0, dt, world);
    player.x = driving.x; player.y = driving.y; player.angle = driving.angle;
    scoring.tickDrive(dt);
  } else {
    player.update(dt, Input, world);
  }
  for (const v of vehicles) {
    if (v === driving) continue;
    if (v.driver === "ai") v.ai.update(dt, world, vehicles);
    else if (v.driver === "loose") v.coast(dt, world);
  }
  target.x = player.x; target.y = player.y;
  const speed = driving ? Math.abs(driving.speed) : 0;
  wanted.update(dt, { speed, inStolen: !!driving });
  police.update(dt, wanted.stars);

  camera.setTarget(player.x, player.y);
  camera.update(dt);
  world.draw(ctx, camera);
  for (const v of vehicles) v.draw(ctx, camera);
  police.draw(ctx, camera);
  if (!driving) player.draw(ctx, camera);
  Input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// expose for debug
window.NEON = { player, world, camera, wanted, scoring, vehicles, police };
```

- [ ] **Step 10.3: Visual check**

Open `index.html`. Steal a civilian car (E) → wanted = 1 → 1 black police car spawns and chases. Stop in alley for 10s without moving → wanted decays to 0 → cop leaves. Console: `NEON.wanted.stars` shows current value.

---

## Task 11: HUD + Minimap

**Files:**
- Modify: `index.html` (add HUD DOM + minimap canvas)
- Modify: `game.js` (add Hud + Minimap classes)

- [ ] **Step 11.1: Update `index.html` body**

Replace `<body>` content of `/Users/dmitry/Work/MyProjects/games/NEON HEIST/index.html` (keeping `<style>` block intact, but extending CSS):

In the `<style>` block, append:

```css
#minimap { position: absolute; top: 16px; right: 16px;
  background: rgba(6,1,15,0.85); border: 1px solid #ff2bd6;
  box-shadow: 0 0 12px #ff2bd6aa; }
#hud { position: absolute; bottom: 16px; left: 0; right: 0;
  display: flex; justify-content: center; align-items: end;
  pointer-events: none; }
#hud .score { font-size: 42px; color: #fff; text-shadow: 0 0 10px #ff2bd6, 0 0 20px #ff2bd6; }
#stars { position: absolute; bottom: 18px; left: 24px;
  font-size: 32px; letter-spacing: 4px;
  color: #ffd84d; text-shadow: 0 0 10px #ffd84d; }
#hint { position: absolute; top: 16px; left: 16px;
  font-size: 16px; color: #3df0ff; text-shadow: 0 0 6px #3df0ff;
  background: rgba(6,1,15,0.6); padding: 6px 10px; border: 1px solid #3df0ff44; }
#prompt { position: absolute; left: 50%; top: 60%;
  transform: translateX(-50%);
  color: #fff; font-size: 20px; padding: 4px 10px;
  background: rgba(6,1,15,0.75); border: 1px solid #3df0ff;
  text-shadow: 0 0 6px #3df0ff; }
```

Replace `<body>` content:

```html
<canvas id="game" width="1280" height="720"></canvas>
<canvas id="minimap" width="200" height="200"></canvas>
<div id="hud"><div class="score" id="score">0</div></div>
<div id="stars">☆☆☆☆☆</div>
<div id="hint">WASD — двигаться · [E] — угнать/выйти</div>
<div id="prompt" class="hidden">[E] Угнать</div>
<script src="game.js"></script>
```

- [ ] **Step 11.2: Implement Hud + Minimap**

Append to `game.js`:

```js
// ====== Hud ======
const Hud = {
  scoreEl: null, starsEl: null, hintEl: null, promptEl: null,
  init() {
    this.scoreEl = document.getElementById("score");
    this.starsEl = document.getElementById("stars");
    this.hintEl = document.getElementById("hint");
    this.promptEl = document.getElementById("prompt");
  },
  setScore(n) { this.scoreEl.textContent = String(n); },
  setStars(n) {
    let s = "";
    for (let i = 0; i < 5; i++) s += (i < n ? "★" : "☆");
    this.starsEl.textContent = s;
  },
  setHint(text) { this.hintEl.textContent = text; },
  setPrompt(text) {
    if (!text) { this.promptEl.classList.add("hidden"); return; }
    this.promptEl.classList.remove("hidden");
    this.promptEl.textContent = text;
  },
};

// ====== Minimap ======
class Minimap {
  constructor(canvasEl, world) {
    this.cv = canvasEl;
    this.c = canvasEl.getContext("2d");
    this.world = world;
    this.scale = canvasEl.width / world.size;
  }
  draw(player, vehicles, cops) {
    const c = this.c, s = this.scale, W = this.cv.width;
    c.fillStyle = "#06010f"; c.fillRect(0, 0, W, W);
    // roads
    c.fillStyle = "#22113a";
    for (const r of this.world.roadRects) c.fillRect(r.x * s, r.y * s, r.w * s, r.h * s);
    // civilian cars (cyan)
    c.fillStyle = "#3df0ff";
    for (const v of vehicles) c.fillRect(v.x * s - 2, v.y * s - 2, 4, 4);
    // cops (red)
    c.fillStyle = "#ff3070";
    for (const v of cops) c.fillRect(v.x * s - 2, v.y * s - 2, 4, 4);
    // player (pink, larger)
    c.fillStyle = "#ff2bd6";
    c.fillRect(player.x * s - 3, player.y * s - 3, 6, 6);
  }
}
```

- [ ] **Step 11.3: Wire HUD + minimap into bootstrap**

In bootstrap, after `Input.init();` add:

```js
Hud.init();
const minimap = new Minimap(document.getElementById("minimap"), world);
```

After `wanted.onStarsChanged = ...` add:

```js
wanted.onStarsChanged = (oldS, newS) => {
  if (newS > oldS) scoring.onWantedUp();
  Hud.setStars(newS);
};
```

Inside the frame, BEFORE `Input.endFrame();` add:

```js
// nearest car prompt
let nearest = nearestVehicle();
if (!driving && nearest) {
  Hud.setPrompt(nearest.kind === "police" ? "[E] Угнать (КОП!)" : "[E] Угнать");
} else if (driving) {
  Hud.setPrompt("[E] Выйти");
} else {
  Hud.setPrompt(null);
}
Hud.setScore(scoring.score);
Hud.setHint(driving
  ? "W/S — газ/тормоз · A/D — поворот · [E] — выйти"
  : "WASD — двигаться · [E] — угнать/выйти");
minimap.draw(player, vehicles, police.cops);
```

- [ ] **Step 11.4: Visual check**

Open `index.html`. Expected: bottom-centre score "0", bottom-left "☆☆☆☆☆", top-right minimap with grey road grid and a pink dot for player, cyan dots for cars. Walk near a car → cyan prompt "[E] Угнать" appears. Steal it → score 100, stars become "★☆☆☆☆", red dot for cop appears on minimap.

---

## Task 12: Audio (WebAudio synthesis)

**Files:**
- Modify: `game.js`

- [ ] **Step 12.1: Implement Audio module**

Append to `game.js`:

```js
// ====== Audio ======
const Audio = {
  ctx: null, master: null, sfx: null,
  engine: null, engineOsc: null, engineGain: null,
  siren: null, sirenGain: null, _sirenInt: null,
  settings: { masterVolume: 0.7, sfxVolume: 1.0 },

  init() {
    // lazy: createCtx will be called on first user gesture
  },

  _ensureCtx() {
    if (this.ctx) return;
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    this.ctx = new A();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.settings.masterVolume;
    this.master.connect(this.ctx.destination);
    this.sfx = this.ctx.createGain();
    this.sfx.gain.value = this.settings.sfxVolume;
    this.sfx.connect(this.master);
  },

  resume() {
    this._ensureCtx();
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },

  setMaster(v) {
    this.settings.masterVolume = v;
    if (this.master) this.master.gain.value = v;
  },
  setSfx(v) {
    this.settings.sfxVolume = v;
    if (this.sfx) this.sfx.gain.value = v;
  },

  startEngine() {
    this._ensureCtx();
    if (!this.ctx || this.engineOsc) return;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 60;
    const g = this.ctx.createGain();
    g.gain.value = 0.06; // engine slightly under sfx gain on purpose
    osc.connect(g).connect(this.master);
    osc.start();
    this.engineOsc = osc; this.engineGain = g;
  },
  setEngineSpeed(normalizedSpeed) {
    if (!this.engineOsc) return;
    const f = 60 + normalizedSpeed * 160;
    this.engineOsc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.05);
  },
  stopEngine() {
    if (!this.engineOsc) return;
    try { this.engineOsc.stop(); } catch (e) {}
    this.engineOsc.disconnect(); this.engineGain.disconnect();
    this.engineOsc = null; this.engineGain = null;
  },

  startSiren() {
    this._ensureCtx();
    if (!this.ctx || this._sirenInt) return;
    const osc = this.ctx.createOscillator();
    osc.type = "square";
    const g = this.ctx.createGain();
    g.gain.value = 0.04;
    osc.connect(g).connect(this.sfx);
    osc.frequency.value = 700;
    osc.start();
    this.siren = osc; this.sirenGain = g;
    let hi = false;
    this._sirenInt = setInterval(() => {
      hi = !hi;
      if (this.siren) this.siren.frequency.setTargetAtTime(hi ? 1000 : 700, this.ctx.currentTime, 0.01);
    }, 200);
  },
  stopSiren() {
    if (this._sirenInt) { clearInterval(this._sirenInt); this._sirenInt = null; }
    if (this.siren) {
      try { this.siren.stop(); } catch (e) {}
      this.siren.disconnect(); this.sirenGain.disconnect();
      this.siren = null; this.sirenGain = null;
    }
  },

  hit() { this._burst("noise", 80, 200); },
  theft() { this._sweep(300, 100, 200); },
  levelUp() { this._sweep(440, 660, 200); },

  _burst(type, freq, ms) {
    if (!this.ctx) return;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * (ms / 1000), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain(); g.gain.value = 0.25;
    src.connect(g).connect(this.sfx);
    src.start();
  },
  _sweep(from, to, ms) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = from;
    osc.frequency.linearRampToValueAtTime(to, this.ctx.currentTime + ms / 1000);
    const g = this.ctx.createGain();
    g.gain.value = 0.15;
    g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + ms / 1000);
    osc.connect(g).connect(this.sfx);
    osc.start();
    osc.stop(this.ctx.currentTime + ms / 1000 + 0.02);
  },
};
```

- [ ] **Step 12.2: Wire audio into game events**

In bootstrap, after `wanted.onStarsChanged = ...`, replace it with:

```js
wanted.onStarsChanged = (oldS, newS) => {
  if (newS > oldS) { scoring.onWantedUp(); Audio.levelUp(); }
  Hud.setStars(newS);
  if (newS > 0) Audio.startSiren(); else Audio.stopSiren();
};
```

In `tryEnterExit()`, after successful entry (where `scoring.addTheft(...)` is called), add `Audio.theft(); Audio.startEngine();`. After exit (where `driving = null;` is set), add `Audio.stopEngine();`.

Inside the frame, when `driving` is set, after `scoring.tickDrive(dt);` add:

```js
Audio.setEngineSpeed(Math.abs(driving.speed) / driving.maxSpeed);
```

Add a one-time resume on first user input. After `Input.init();` add:

```js
window.addEventListener("keydown", () => Audio.resume(), { once: true });
window.addEventListener("click", () => Audio.resume(), { once: true });
```

- [ ] **Step 12.3: Audio check**

Open `index.html`, press any key. Steal a car: hear "theft" sweep then engine drone. Drive: drone pitch rises with speed. Wanted star: brief level-up chord. Wanted > 0: siren plays. Wait 10s still: siren stops at decay to 0.

---

## Task 13: Hit detection + game over

**Files:**
- Modify: `game.js`
- Modify: `index.html` (add screens)

- [ ] **Step 13.1: Add screen overlays to `index.html`**

In `<style>`, append:

```css
.screen { position: absolute; inset: 0; background: rgba(6,1,15,0.92);
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  z-index: 10; }
.screen h1 { font-size: 72px; margin: 0;
  color: #ff2bd6; text-shadow: 0 0 16px #ff2bd6, 0 0 32px #ff2bd6, 0 0 64px #ff2bd6aa;
  letter-spacing: 6px; }
.screen h2 { font-size: 28px; color: #3df0ff; text-shadow: 0 0 10px #3df0ff; margin: 4px 0 24px; }
.screen p { color: #ddd; max-width: 560px; text-align: center; line-height: 1.5em; }
.btn { font-family: inherit; font-size: 22px; padding: 10px 28px; margin: 8px;
  background: transparent; color: #fff; border: 2px solid #ff2bd6;
  text-shadow: 0 0 8px #ff2bd6; box-shadow: 0 0 10px #ff2bd6aa, inset 0 0 10px #ff2bd633;
  cursor: pointer; letter-spacing: 2px; }
.btn:hover { background: #ff2bd6; color: #06010f; text-shadow: none; }
.row { display: flex; align-items: center; gap: 12px; color: #ddd; margin: 6px 0; }
.row label { width: 200px; text-align: right; }
.row input[type=range] { width: 200px; }
.row input[type=text] { font-family: inherit; font-size: 24px; padding: 4px 8px;
  background: #06010f; color: #ff2bd6; border: 1px solid #ff2bd6; width: 80px;
  text-align: center; text-transform: uppercase; }
.scores-list { color: #ddd; margin: 12px 0; min-width: 320px; }
.scores-list .row { justify-content: space-between; margin: 4px 0; }
```

In `<body>`, after `<div id="prompt" class="hidden">[E] Угнать</div>`, add:

```html
<div id="screen-start" class="screen">
  <h1>NEON HEIST</h1>
  <h2>мини-GTA на одной странице</h2>
  <p>Угоняй машины. Не дай копам сбить тебя 3 раза. Стой в переулке 10 секунд — розыск падает. Чем выше wanted level — тем больше копов и быстрее они едут.</p>
  <p>WASD — двигаться · [E] — угнать/выйти · W/S газ-тормоз · A/D руль</p>
  <button class="btn" id="btn-start">Начать</button>
  <button class="btn" id="btn-settings">Настройки</button>
  <button class="btn" id="btn-scores">Рекорды</button>
</div>

<div id="screen-settings" class="screen hidden">
  <h1>Настройки</h1>
  <div class="row"><label>Громкость общая</label>
    <input type="range" id="set-master" min="0" max="100" value="70">
    <span id="set-master-val">70</span></div>
  <div class="row"><label>Громкость эффектов</label>
    <input type="range" id="set-sfx" min="0" max="100" value="100">
    <span id="set-sfx-val">100</span></div>
  <div class="row"><label>Чувствительность поворота</label>
    <input type="range" id="set-steer" min="50" max="150" value="100">
    <span id="set-steer-val">100</span></div>
  <button class="btn" id="btn-settings-back">Назад</button>
</div>

<div id="screen-scores" class="screen hidden">
  <h1>Рекорды</h1>
  <div id="scores-list" class="scores-list"></div>
  <button class="btn" id="btn-scores-back">Назад</button>
</div>

<div id="screen-gameover" class="screen hidden">
  <h1>ВЗЯЛИ</h1>
  <h2 id="go-score">0</h2>
  <div id="go-newhigh" class="hidden">
    <p>Новый рекорд! Введи свои инициалы:</p>
    <input type="text" id="go-name" maxlength="3" value="AAA">
    <button class="btn" id="btn-save-score">Сохранить</button>
  </div>
  <button class="btn" id="btn-replay">Заново</button>
</div>
```

- [ ] **Step 13.2: Implement Game controller + Screens in `game.js`**

Append to `game.js`:

```js
// ====== Screens / Game state ======
const Screens = {
  show(id) {
    for (const s of document.querySelectorAll(".screen")) s.classList.add("hidden");
    if (id) document.getElementById(id).classList.remove("hidden");
  },
};

class Game {
  constructor(canvas, world, camera) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.world = world;
    this.camera = camera;
    this.state = "menu";
    this.hits = 0;
    this.invulnTimer = 0;
    this.data = Storage.load();
    this.player = null;
    this.vehicles = [];
    this.police = null;
    this.wanted = null;
    this.scoring = null;
    this.driving = null;
    this.target = { x: 0, y: 0 };
  }

  startNew() {
    Audio.resume();
    this.state = "playing";
    this.hits = 0;
    this.invulnTimer = 0;
    this.player = new Player(this.world.size / 2, this.world.size / 2);
    this.driving = null;
    this.wanted = new WantedSystem();
    this.scoring = new ScoreSystem();
    const self = this;
    this.wanted.onStarsChanged = function (o, n) {
      if (n > o) { self.scoring.onWantedUp(); Audio.levelUp(); }
      Hud.setStars(n);
      if (n > 0) Audio.startSiren(); else Audio.stopSiren();
    };
    this.vehicles = [];
    const PALETTE = ["#ff7af4", "#3df0ff", "#ffd84d", "#a0ff5a", "#ff5a8b", "#9a6dff"];
    for (let i = 0; i < 10; i++) {
      const wp = this.world.buildLoop();
      const start = wp[0], next = wp[1];
      const v = new Vehicle(start.x, start.y, {
        color: PALETTE[i % PALETTE.length],
        angle: Math.atan2(next.y - start.y, next.x - start.x),
        maxSpeed: 200 + Math.random() * 60,
      });
      new CivilianAI(v, wp);
      this.vehicles.push(v);
    }
    this.police = new PoliceManager(this.world, this.camera, this.target);
    Hud.setScore(0); Hud.setStars(0);
    Audio.stopSiren(); Audio.stopEngine();
    Screens.show(null);
  }

  endGame() {
    this.state = "gameover";
    Audio.stopEngine(); Audio.stopSiren();
    const finalScore = this.scoring.score;
    document.getElementById("go-score").textContent = String(finalScore);
    const qualifies = Storage.tryInsertScore(this.data,
      { name: "AAA", score: finalScore, date: new Date().toISOString().slice(0, 10) });
    const newhigh = document.getElementById("go-newhigh");
    if (qualifies && finalScore > 0) {
      newhigh.classList.remove("hidden");
      // tryInsertScore already added placeholder; will be updated on save
    } else {
      newhigh.classList.add("hidden");
      // remove placeholder if it was inserted but doesn't matter (score = 0 case)
      Storage.save(null, this.data);
    }
    Screens.show("screen-gameover");
  }

  tryEnterExit() {
    if (!Input.wasPressed("KeyE")) return;
    const p = this.player;
    if (this.driving) {
      p.x = this.driving.x + Math.cos(this.driving.angle + Math.PI / 2) * 40;
      p.y = this.driving.y + Math.sin(this.driving.angle + Math.PI / 2) * 40;
      p.vehicle = null;
      this.driving.driver = "loose";
      this.driving.ai = null;
      this.driving = null;
      Audio.stopEngine();
    } else {
      const v = this._nearestVehicle();
      if (v) {
        this.driving = v;
        v.driver = "player"; v.ai = null;
        p.vehicle = v;
        const kind = v.kind === "police" ? "police" : "civilian";
        this.scoring.addTheft(kind);
        if (kind === "police") this.wanted.onPoliceTheft();
        else this.wanted.onCivilianTheft();
        Audio.theft(); Audio.startEngine();
      }
    }
  }

  _nearestVehicle() {
    let best = null, bestD = 50 * 50;
    const candidates = this.vehicles.concat(this.police ? this.police.cops : []);
    for (const v of candidates) {
      if (v === this.driving) continue;
      const dx = v.x - this.player.x, dy = v.y - this.player.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  }

  _checkCopHits(dt) {
    if (this.invulnTimer > 0) { this.invulnTimer -= dt; return; }
    if (!this.driving) return;
    for (const c of this.police.cops) {
      if (Collisions.circle(this.driving, c)) {
        this.hits++;
        this.invulnTimer = 1.0;
        Audio.hit();
        if (this.hits >= 3) this.endGame();
        break;
      }
    }
  }

  update(dt) {
    if (this.state !== "playing") return;
    this.tryEnterExit();
    if (this.driving) {
      const sens = (this.data.settings.steeringSensitivity || 1);
      this.driving.driveByPlayer(Input, sens, dt, this.world);
      this.player.x = this.driving.x; this.player.y = this.driving.y; this.player.angle = this.driving.angle;
      this.scoring.tickDrive(dt);
      Audio.setEngineSpeed(Math.abs(this.driving.speed) / this.driving.maxSpeed);
    } else {
      this.player.update(dt, Input, this.world);
    }
    for (const v of this.vehicles) {
      if (v === this.driving) continue;
      if (v.driver === "ai") v.ai.update(dt, this.world, this.vehicles);
      else if (v.driver === "loose") v.coast(dt, this.world);
    }
    this.target.x = this.player.x; this.target.y = this.player.y;
    const speed = this.driving ? Math.abs(this.driving.speed) : 0;
    this.wanted.update(dt, { speed, inStolen: !!this.driving });
    this.police.update(dt, this.wanted.stars);
    this._checkCopHits(dt);

    this.camera.setTarget(this.player.x, this.player.y);
    this.camera.update(dt);

    const nearest = this.driving ? null : this._nearestVehicle();
    if (nearest) Hud.setPrompt(nearest.kind === "police" ? "[E] Угнать (КОП!)" : "[E] Угнать");
    else if (this.driving) Hud.setPrompt("[E] Выйти");
    else Hud.setPrompt(null);
    Hud.setScore(this.scoring.score);
    Hud.setHint(this.driving
      ? "W/S — газ/тормоз · A/D — поворот · [E] — выйти"
      : "WASD — двигаться · [E] — угнать/выйти");
  }

  render() {
    this.world.draw(this.ctx, this.camera);
    for (const v of this.vehicles) v.draw(this.ctx, this.camera);
    this.police && this.police.draw(this.ctx, this.camera);
    if (!this.driving && this.player) this.player.draw(this.ctx, this.camera);
  }
}
```

- [ ] **Step 13.3: Replace bootstrap with screen-driven main**

Replace the entire bootstrap IIFE with:

```js
// ====== Main ======
window.addEventListener("load", function () {
  Input.init();
  Hud.init();
  Audio.init();
  window.addEventListener("keydown", () => Audio.resume(), { once: true });
  window.addEventListener("click", () => Audio.resume(), { once: true });

  const canvas = document.getElementById("game");
  const world = new World();
  const camera = new Camera(canvas.width, canvas.height, world.size);
  const minimap = new Minimap(document.getElementById("minimap"), world);
  const game = new Game(canvas, world, camera);
  game.data = Storage.load();
  Audio.setMaster(game.data.settings.masterVolume);
  Audio.setSfx(game.data.settings.sfxVolume);

  // hook screens
  function showScores() {
    const el = document.getElementById("scores-list");
    el.innerHTML = "";
    if (game.data.topScores.length === 0) {
      el.innerHTML = "<div class='row'>Пока никого. Будь первым.</div>";
    } else {
      for (const s of game.data.topScores) {
        const row = document.createElement("div");
        row.className = "row";
        row.innerHTML = "<span>" + s.name + "</span><span>" + s.score + "</span><span>" + s.date + "</span>";
        el.appendChild(row);
      }
    }
    Screens.show("screen-scores");
  }

  document.getElementById("btn-start").onclick = () => game.startNew();
  document.getElementById("btn-settings").onclick = () => Screens.show("screen-settings");
  document.getElementById("btn-scores").onclick = showScores;
  document.getElementById("btn-settings-back").onclick = () => Screens.show("screen-start");
  document.getElementById("btn-scores-back").onclick = () => Screens.show("screen-start");
  document.getElementById("btn-replay").onclick = () => { Screens.show("screen-start"); };

  // settings sliders
  function bindSlider(id, valId, factor, setter) {
    const el = document.getElementById(id);
    const v = document.getElementById(valId);
    el.value = String(Math.round((game.data.settings[setter] || 0) * 100 / factor));
    v.textContent = el.value;
    el.oninput = function () {
      v.textContent = el.value;
      const f = (+el.value) * factor / 100;
      game.data.settings[setter] = f;
      Storage.save(null, game.data);
      if (setter === "masterVolume") Audio.setMaster(f);
      if (setter === "sfxVolume") Audio.setSfx(f);
    };
  }
  bindSlider("set-master", "set-master-val", 1, "masterVolume");
  bindSlider("set-sfx", "set-sfx-val", 1, "sfxVolume");
  bindSlider("set-steer", "set-steer-val", 1, "steeringSensitivity");

  document.getElementById("btn-save-score").onclick = function () {
    const nameEl = document.getElementById("go-name");
    let name = (nameEl.value || "AAA").toUpperCase().slice(0, 3);
    // find the placeholder entry we inserted in endGame and rewrite name
    // simpler: find by score and "AAA" placeholder we used
    const arr = game.data.topScores;
    const finalScore = +document.getElementById("go-score").textContent;
    for (const s of arr) {
      if (s.score === finalScore && s.name === "AAA") { s.name = name; break; }
    }
    Storage.save(null, game.data);
    document.getElementById("go-newhigh").classList.add("hidden");
  };

  Screens.show("screen-start");

  let lastNow = performance.now();
  const ctx = canvas.getContext("2d");
  function frame(now) {
    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;
    if (game.state === "playing") {
      game.update(dt);
      game.render();
      minimap.draw(game.player, game.vehicles, game.police.cops);
    } else {
      // idle render: empty world preview as static menu backdrop
      world.draw(ctx, camera);
    }
    Input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.NEON = { game, world, camera };
});
```

- [ ] **Step 13.4: Full playthrough check**

Open `index.html`. Expected flow:
1. Start screen with logo and 3 buttons.
2. Click «Настройки» → 3 sliders work, values persist on reload.
3. Click «Рекорды» → empty list message.
4. Click «Начать» → game starts, can drive.
5. Drive into 3 police cars (cumulative) → game over screen with score + name field.
6. Type «DMI» → Сохранить → score saved.
7. Click «Заново» → back to start screen, «Рекорды» now shows DMI.
8. Reload page → still shows DMI in rекорды.

---

## Task 14: Tests pass + final polish

**Files:**
- Modify: `game.js` (small fixes only if test failures uncovered)

- [ ] **Step 14.1: Final test pass**

Open `tests.html` after all previous tasks. Expected: all tests PASS (≥31 total). Fix any failures inline before proceeding.

- [ ] **Step 14.2: Visual smoke pass**

Open `index.html`. Verify each requirement from spec section by section:
- 4×4 city grid ✓
- Pink player capsule with direction indicator ✓
- WASD movement on foot ✓
- 10 colored civilian cars ✓
- E to steal car, prompt visible ✓
- Driving physics: accel, brake, turn, drift feel ✓
- Police spawn after first theft ✓
- Stars in HUD update ✓
- Score counts up ✓
- Minimap shows roads + dots ✓
- Wanted decay after 10s still ✓
- Game over after 3 cop hits ✓
- Top score saves and persists ✓
- Synthwave palette throughout ✓

---

## Task 15: Inline build → single-file deliverable

**Files:**
- Create: `index.html` (overwrite — final form with inlined script)

- [ ] **Step 15.1: Build single-file `index.html`**

Read current `index.html` (with `<script src="game.js"></script>`) and `game.js`. Replace the script tag with `<script>...inlined contents of game.js...</script>` (preserve everything else verbatim). The result MUST be a single file with no external references.

Use this exact procedure: read both files, in the `index.html` content replace the literal substring `<script src="game.js"></script>` with `<script>\n` + contents of `game.js` + `\n</script>`. Write the resulting content back to `index.html`. Do NOT delete `game.js` (it remains the development source).

- [ ] **Step 15.2: Verify single-file deliverable**

Move `game.js` to a backup location temporarily (e.g. rename to `game.js.bak`). Open the now-modified `index.html` — game must still work fully. Restore `game.js` after verification.

- [ ] **Step 15.3: Launch in browser for user**

Run from project directory:

```bash
open "/Users/dmitry/Work/MyProjects/games/NEON HEIST/index.html"
```

Game should open in default browser. Report success to user with one-line summary of what to test.

---

## Self-review notes

**Spec coverage check:**
- Concept (sec 1) → Tasks 6–13 cover the full loop.
- Tech constraints (sec 2) → Task 1 sets up structure, Task 15 enforces single-file.
- Architecture (sec 3) → All modules from the table are implemented across tasks.
- World (sec 4) → Task 6.
- Player (sec 5) → Task 7.
- Vehicles (sec 6) → Task 8.
- Civilian AI (sec 7) → Task 9.
- Police (sec 8) → Task 10.
- Wanted (sec 9) → Task 5 (logic) + Task 10 (integration).
- Score (sec 10) → Task 5 (logic) + Task 13 (integration).
- HUD/minimap (sec 11) → Task 11.
- Screens (sec 12) → Task 13.
- Audio (sec 13) → Task 12.
- Storage (sec 14) → Task 3 + Task 13 wiring.
- Game loop (sec 15) → Task 13 main loop.
- Testing (sec 16) → Tasks 2/3/5 + Task 14.
- Perf (sec 17) → World bakes background in Task 6.
- YAGNI (sec 18) → no extra features added.
- Deliverable (sec 19) → Task 15.

All sections covered.
