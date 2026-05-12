"use strict";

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
    g.gain.value = 0.06;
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
    } else {
      newhigh.classList.add("hidden");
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
      world.draw(ctx, camera);
    }
    Input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.NEON = { game, world, camera };
});