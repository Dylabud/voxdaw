// "Wicks runner" — the endless-runner that keeps you company while a Vox take is
// photographed. Pure game logic (no DOM, no canvas, no React) so it can be stepped
// in a test; WicksRunner.jsx owns drawing and input.
//
// World units are logical pixels of a W × H screen (the canvas is upscaled with
// pixelated sampling). Y grows DOWN; GROUND_Y is the running surface.

export const W = 200;
export const H = 100;
export const GROUND_Y = 86;
export const PLAYER_X = 22;

const GRAVITY = 700;          // px/s²
const JUMP_V = 225;           // apex = v²/2g ≈ 36 px
const JUMP_CUT_V = 110;       // releasing jump early caps the rise (short hop)
const FAST_FALL = 3;          // duck in the air = drop
const SPEED_MIN = 80;         // px/s at the start
const SPEED_SPAN = 110;       // eases toward SPEED_MIN + SPEED_SPAN
const SPEED_TAU = 60;         // s — ~2 minutes to near top speed (a photo's length)
const SCORE_PER_PX = 0.1;

// Hitboxes (inset a little from the drawn sprite — near misses should feel fair).
const STAND_BOX = { x: 3, w: 7, h: 18 };   // top of the flame is forgiving
const DUCK_BOX = { x: 2, w: 10, h: 12 };

// Seeded PRNG (mulberry32) so a test can replay a run exactly.
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed = (Math.random() * 2 ** 32) >>> 0) {
  return {
    rng: makeRng(seed),
    state: 'ready',          // 'ready' | 'running' | 'over'
    t: 0,                    // seconds since this run started
    overAt: 0,
    speed: SPEED_MIN,
    dist: 0,
    score: 0,
    player: { y: GROUND_Y, vy: 0, grounded: true, ducking: false },
    obstacles: [],
    nextGap: 70,             // px of ground until the next spawn
    sinceSpawn: 0,
    jumped: false,           // true for the one frame a jump starts (the UI plays the blip)
  };
}

export function restart(g) {
  const fresh = createGame(Math.floor(g.rng() * 2 ** 32));
  Object.assign(g, fresh, { state: 'running' });
}

export const playerBox = (p) => {
  const b = p.ducking && p.grounded ? DUCK_BOX : STAND_BOX;
  return { x: PLAYER_X + b.x, y: p.y - b.h, w: b.w, h: b.h };
};

const overlaps = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// One obstacle, chosen by how far the run has gone (shooting stars unlock later,
// like the dino game's pterodactyls).
function spawn(g) {
  const r = g.rng();
  if (g.score > 150 && r < 0.3) {
    // Shooting star: head height (duck under it) or high (only hits a jumper).
    const high = g.rng() < 0.35;
    const bottom = GROUND_Y - (high ? 27 : 15);
    g.obstacles.push({ kind: 'star', x: W + 4, y: bottom - 3, w: 4, h: 3, extra: 45 });
  } else if (g.score > 60 && r < 0.55) {
    // Low-flying meteor skimming the surface — jump it. Flies faster than the ground.
    g.obstacles.push({ kind: 'meteor', x: W + 4, y: GROUND_Y - 9, w: 5, h: 5, extra: 35 });
  } else {
    // Crashed meteor rocks, 1–3 in a cluster once you're warmed up.
    const n = g.score > 100 ? 1 + Math.floor(g.rng() * 3) : 1;
    let x = W + 4;
    for (let i = 0; i < n; i++) {
      const w = 4 + Math.floor(g.rng() * 4);
      const h = 5 + Math.floor(g.rng() * 5);
      const cols = Array.from({ length: w }, (_, c) => {
        const edge = c === 0 || c === w - 1 ? 1 + Math.floor(g.rng() * 2) : Math.floor(g.rng() * 2);
        return Math.max(2, h - edge);
      });
      const ember = Math.floor(g.rng() * w);
      g.obstacles.push({ kind: 'rock', x, y: GROUND_Y - h, w, h, cols, ember, extra: 0 });
      x += w;
    }
  }
  // Leave room to land and react: the faster you go, the wider the gaps.
  g.nextGap = g.speed * 0.75 + 30 + g.rng() * (60 + g.speed * 0.4);
  g.sinceSpawn = 0;
}

// input: { jump: bool (held), duck: bool (held), jumpPressed: bool (edge this frame) }
export function step(g, dt, input) {
  if (dt <= 0) return;
  dt = Math.min(dt, 1 / 30); // a dropped frame / tab switch never teleports you into a rock
  const p = g.player;
  g.jumped = false;

  if (g.state === 'ready') {
    if (input.jumpPressed) { g.state = 'running'; g.t = 0; }
    else return;
  }
  if (g.state === 'over') {
    if (input.jumpPressed && g.t - g.overAt > 0.5) restart(g);
    else { g.t += dt; return; }
  }

  g.t += dt;
  g.speed = SPEED_MIN + SPEED_SPAN * (1 - Math.exp(-g.t / SPEED_TAU));

  // Player physics.
  if (p.grounded && input.jumpPressed && !input.duck) {
    p.vy = -JUMP_V;
    p.grounded = false;
    g.jumped = true;
  }
  if (!p.grounded) {
    if (!input.jump && p.vy < -JUMP_CUT_V) p.vy = -JUMP_CUT_V;
    p.vy += GRAVITY * (input.duck ? FAST_FALL : 1) * dt;
    p.y += p.vy * dt;
    if (p.y >= GROUND_Y) { p.y = GROUND_Y; p.vy = 0; p.grounded = true; }
  }
  p.ducking = !!input.duck;

  // World scroll.
  const dx = g.speed * dt;
  g.dist += dx;
  g.score = Math.floor(g.dist * SCORE_PER_PX);
  g.sinceSpawn += dx;
  if (g.sinceSpawn >= g.nextGap) spawn(g);

  const box = playerBox(p);
  let w = 0;
  for (const o of g.obstacles) {
    o.x -= dx + (o.extra ?? 0) * dt;
    if (o.x + o.w + 30 < 0) continue; // off-screen (trail included) — drop it
    g.obstacles[w++] = o;
    // Rocks: test against the hitbox inset by one pixel each side.
    const ob = o.kind === 'rock' ? { x: o.x + 1, y: o.y + 1, w: o.w - 2, h: o.h - 1 } : o;
    if (overlaps(box, ob)) { g.state = 'over'; g.overAt = g.t; }
  }
  g.obstacles.length = w;
}
