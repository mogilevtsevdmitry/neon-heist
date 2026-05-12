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