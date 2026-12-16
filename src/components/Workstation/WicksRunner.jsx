// Wicks runner — a Chrome-dino-style endless runner shown while a Vox take is
// photographed. A man in a black suit with a candle flame for a head runs across a
// moon, jumping meteor rocks and low meteors and ducking shooting stars.
//
// Zero-re-render: one rAF loop draws a 200×100 canvas (upscaled, pixelated) and
// writes the score through refs. The component takes no props and is memo'd, so
// the banner's once-a-second tick never re-renders it. The only sound is a tiny
// jump blip, played straight to the speakers (never through the rack, so the
// photograph can't hear it).
import { memo, useEffect, useRef } from 'react';
import * as Tone from 'tone';
import { W, H, GROUND_Y, PLAYER_X, createGame, step } from './wicksGame';
import styles from './WicksRunner.module.css';

const HI_KEY = 'voxdaw.wicksHighScore';
const readHi = () => { try { return Number(localStorage.getItem(HI_KEY)) || 0; } catch (_) { return 0; } };
const writeHi = (v) => { try { localStorage.setItem(HI_KEY, String(v)); } catch (_) {} };
const pad5 = (n) => String(Math.min(99999, n)).padStart(5, '0');

// Jump blip, like the dino game's: a short, soft triangle-wave chirp sliding up a
// fifth, an octave lower than the first (square, 520 Hz) version Dylan found grating.
// Built on the shared Tone context's RAW AudioContext and wired directly to its
// destination, so it skips the Vox rack and every capture tap. The context is
// already running (the take that opened this window started it). Two throwaway
// nodes per jump; they disconnect themselves when the oscillator ends.
const BLIP_LEVEL = 0.09;   // triangle is softer than square at the same level
function playJumpBlip() {
  try {
    const ac = Tone.getContext().rawContext;
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(390, t + 0.06);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(BLIP_LEVEL, t + 0.004);   // 4 ms in: no click
    amp.gain.setValueAtTime(BLIP_LEVEL, t + 0.06);
    amp.gain.linearRampToValueAtTime(0, t + 0.09);              // 30 ms out
    osc.connect(amp).connect(ac.destination);
    osc.onended = () => { osc.disconnect(); amp.disconnect(); };
    osc.start(t);
    osc.stop(t + 0.1);
  } catch (_) { /* sound is a nicety — never break the game */ }
}

// ── Sprites (one char = one pixel; '.' = transparent) ──
const PAL = {
  k: '#16161c', // suit
  o: '#40404e', // suit edge (keeps a black suit readable against space)
  w: '#e9e6dc', // shirt
  t: '#0a0a0d', // tie
  s: '#d8b38c', // hands
  p: '#2a2a35', // trousers (a shade lighter than the jacket so the legs read)
  h: '#4a4a58', // polished shoes
};
const BODY_STAND = [
  '....owwo', '...okwtwko', '..okkwtwkko', '..okkktkkko', '..okkktkkko',
  '.sokkkkkkkos', '..okkkkkkko', '..okkkkkkko',
];
const LEGS = {
  a: ['...pp..pp', '..pp....pp', '.hh......hh'],
  b: ['....pppp', '....pp.pp', '....hh.hh'],
  air: ['...pp..pp', '...pp..pp', '..hh...hh'],
};
const BODY_DUCK = [
  '.....owwo', '...okkwtwkko', '..okkkktkkkko', '.sokkkkkkkkos', '..okkkkkkkko',
];
const DUCK_LEGS = {
  a: ['...ppp..ppp', '..pp......pp', '.hh........hh'],
  b: ['....pppppp', '....pp..pp', '...hh...hh'],
};
const WICK_X = 5; // column of the wick in both bodies (the collar's centre-left)
const DUCK_WICK_X = 6;

function drawRows(ctx, rows, x, y) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const col = PAL[row[c]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x + c, y + r, 1, 1);
    }
  }
}

// Flame head: rows bottom → top, swaying more toward the tip. lean < 0 = blown back.
const FLAME_W = [3, 4, 5, 5, 4, 3, 2, 1];
const FLAME_W_SMALL = [3, 4, 4, 3, 2, 1];
function drawFlame(ctx, cx, baseY, t, small, lean) {
  const widths = small ? FLAME_W_SMALL : FLAME_W;
  const n = widths.length;
  // Warm glow behind the flame (the only soft-edged thing on screen).
  const gr = ctx.createRadialGradient(cx, baseY - n / 2, 0, cx, baseY - n / 2, 11);
  gr.addColorStop(0, 'rgba(255,170,70,0.22)');
  gr.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(cx - 11, baseY - n / 2 - 11, 22, 22);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const sway = Math.round(Math.sin(t * 13 + i * 0.8) * k * 1.3 + lean * k);
    const w = widths[i];
    const x0 = Math.round(cx - w / 2) + sway;
    const y = baseY - 1 - i;
    ctx.fillStyle = '#ff7a26';
    ctx.fillRect(x0, y, w, 1);
    if (w >= 3) { ctx.fillStyle = '#ffd25a'; ctx.fillRect(x0 + 1, y, w - 2, 1); }
    if (i < 2 && w >= 4) { ctx.fillStyle = '#fff6d0'; ctx.fillRect(x0 + Math.floor(w / 2) - (i ? 0 : 1), y, 1, 1); }
  }
}

function drawPlayer(ctx, g, now) {
  const p = g.player;
  const y = Math.round(p.y);
  const dead = g.state === 'over';
  const running = g.state === 'running';
  const frame = running && p.grounded ? (Math.floor(g.dist / 7) % 2 ? 'b' : 'a') : 'a';
  let wickX, topY;
  if (p.ducking && p.grounded && !dead) {
    const legs = DUCK_LEGS[frame];
    topY = y - BODY_DUCK.length - legs.length;
    drawRows(ctx, BODY_DUCK, PLAYER_X, topY);
    drawRows(ctx, legs, PLAYER_X, topY + BODY_DUCK.length);
    wickX = PLAYER_X + DUCK_WICK_X;
  } else {
    const legs = p.grounded ? (running ? LEGS[frame] : LEGS.a) : LEGS.air;
    topY = y - BODY_STAND.length - legs.length;
    drawRows(ctx, BODY_STAND, PLAYER_X, topY);
    drawRows(ctx, legs, PLAYER_X, topY + BODY_STAND.length);
    wickX = PLAYER_X + WICK_X;
  }
  // Wick (2 px) with a glowing ember tip.
  ctx.fillStyle = '#2b2522';
  ctx.fillRect(wickX, topY - 2, 1, 2);
  if (dead) {
    // The wick blew out: a dim ember and a curl of smoke.
    ctx.fillStyle = '#7a3a1c';
    ctx.fillRect(wickX, topY - 3, 1, 1);
    const age = g.t - g.overAt;
    for (let i = 0; i < 6; i++) {
      const sy = topY - 4 - i * 2 - ((age * 10) % 2);
      const sx = wickX + Math.round(Math.sin(age * 3 + i * 0.9) * 1.5);
      ctx.fillStyle = `rgba(170,170,185,${Math.max(0, 0.55 - i * 0.09)})`;
      ctx.fillRect(sx, sy, 1, 1);
    }
    return;
  }
  const lean = p.ducking ? -2 : running ? -0.8 : 0;
  drawFlame(ctx, wickX + 0.5, topY - 2, now, p.ducking && p.grounded, lean);
}

function drawObstacle(ctx, o, now) {
  const x = Math.round(o.x);
  if (o.kind === 'rock') {
    for (let c = 0; c < o.w; c++) {
      const h = o.cols[c];
      ctx.fillStyle = '#3a3442';
      ctx.fillRect(x + c, GROUND_Y - h, 1, h);
      ctx.fillStyle = '#5c5468';
      ctx.fillRect(x + c, GROUND_Y - h, 1, 1);
    }
    // A cooling ember crack that pulses.
    const a = 0.55 + 0.45 * Math.sin(now * 4 + o.ember);
    ctx.fillStyle = `rgba(255,110,50,${a.toFixed(2)})`;
    const eh = o.cols[o.ember];
    ctx.fillRect(x + o.ember, GROUND_Y - Math.max(2, eh - 2), 1, Math.min(2, eh - 1));
    return;
  }
  if (o.kind === 'meteor') {
    // Fiery trail streaming behind (to the right — it flies left).
    for (let i = 0; i < 16; i++) {
      const a = (1 - i / 16) * 0.8;
      const jitter = Math.round(Math.sin(now * 30 + i) * (i / 16) * 1.2);
      ctx.fillStyle = i < 5 ? `rgba(255,210,90,${a})` : `rgba(255,110,40,${a})`;
      ctx.fillRect(x + o.w + i, o.y + 1 + jitter, 1, i < 8 ? 3 : 1);
    }
    ctx.fillStyle = '#6a5040';
    ctx.fillRect(x, o.y + 1, o.w, o.h - 2);
    ctx.fillRect(x + 1, o.y, o.w - 2, o.h);
    ctx.fillStyle = '#ffb35a';
    ctx.fillRect(x, o.y + 1, 1, o.h - 2);
    return;
  }
  // Shooting star: bright head, a sparkle, and a long mint-to-nothing tail.
  for (let i = 0; i < 26; i++) {
    const a = (1 - i / 26) * 0.9;
    ctx.fillStyle = i < 6 ? `rgba(230,255,245,${a})` : `rgba(93,202,165,${a})`;
    ctx.fillRect(x + o.w + i, o.y + 1, 1, 1);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, o.y, o.w, o.h);
  if (Math.sin(now * 20) > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(x + 1, o.y - 2, 1, 1);
    ctx.fillRect(x + 1, o.y + o.h + 1, 1, 1);
    ctx.fillRect(x - 2, o.y + 1, 1, 1);
  }
}

// ── Scenery, built once ──
function pixelPlanet(r, base, shade, ring) {
  const size = r * 2 + (ring ? 10 : 2);
  const cv = document.createElement('canvas');
  cv.width = size * 2; cv.height = size;
  const c = cv.getContext('2d');
  const cx = cv.width / 2, cy = size / 2;
  for (let y = -r; y <= r; y++) {
    const half = Math.round(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) {
      // Light from the upper left: darker toward the lower right.
      const d = (x + y) / (r * 1.6);
      c.fillStyle = d > 0.35 ? shade : base;
      c.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
    }
  }
  if (ring) {
    c.fillStyle = ring;
    for (let x = -r - 8; x <= r + 8; x++) {
      const y = Math.round(x * 0.22);
      const behind = Math.abs(x) <= r && y < 0; // the far half of the ring hides behind
      if (!behind) c.fillRect(Math.round(cx + x), Math.round(cy + y + 1), 1, 1);
    }
  }
  return cv;
}

function buildScenery() {
  const rng = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const stars = Array.from({ length: 70 }, () => ({
    x: rng() * W, y: rng() * (GROUND_Y - 4), depth: rng() < 0.7 ? 0.04 : 0.1,
    tw: rng() * 6.28, bright: rng() < 0.15,
  }));
  const pebbles = Array.from({ length: 40 }, () => ({
    x: rng() * W * 2, y: GROUND_Y + 3 + Math.floor(rng() * (H - GROUND_Y - 4)), w: rng() < 0.3 ? 2 : 1,
  }));
  const craters = Array.from({ length: 5 }, (_, i) => ({ x: i * 82 + rng() * 40, w: 6 + Math.floor(rng() * 6) }));
  return {
    stars, pebbles, craters,
    bigPlanet: pixelPlanet(13, '#3c3a63', '#2a2848', '#8f86c8'),
    smallPlanet: pixelPlanet(5, '#2f6b5a', '#1f4a3e', null),
  };
}

function drawScene(ctx, sc, g, now) {
  ctx.fillStyle = '#07080d';
  ctx.fillRect(0, 0, W, H);
  const d = g.dist;
  for (const s of sc.stars) {
    const x = ((s.x - d * s.depth) % W + W) % W;
    const tw = 0.45 + 0.4 * Math.sin(now * 2 + s.tw);
    ctx.fillStyle = s.bright ? `rgba(220,255,240,${tw + 0.15})` : `rgba(180,190,220,${tw * 0.7})`;
    ctx.fillRect(Math.floor(x), Math.floor(s.y), 1, 1);
  }
  const wrap = (x, span) => ((x % span) + span) % span;
  const bp = sc.bigPlanet;
  ctx.drawImage(bp, Math.round(wrap(150 - d * 0.02, W + bp.width) - bp.width / 2), 8);
  const sp = sc.smallPlanet;
  ctx.drawImage(sp, Math.round(wrap(60 - d * 0.035, W + sp.width) - sp.width / 2), 30);

  // Moon surface: a lit rim, darker regolith, scrolling pebbles and craters.
  ctx.fillStyle = '#1b1d26';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#5DCAA5';
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, GROUND_Y, W, 1);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#2b2e3a';
  for (const p of sc.pebbles) {
    const x = Math.floor(wrap(p.x - d, W * 2));
    if (x < W) ctx.fillRect(x, p.y, p.w, 1);
  }
  for (const c of sc.craters) {
    const x = Math.floor(wrap(c.x - d, W * 2));
    if (x >= W + c.w) continue;
    ctx.fillStyle = '#0f1017';
    ctx.fillRect(x, GROUND_Y, c.w, 1);
    ctx.fillRect(x + 1, GROUND_Y + 1, c.w - 2, 1);
  }
}

function WicksRunner() {
  const canvasRef = useRef(null);
  const scoreRef = useRef(null);
  const hiRef = useRef(null);
  const msgRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const scenery = buildScenery();
    const g = createGame();
    const input = { jump: false, duck: false, jumpPressed: false };
    let hi = readHi();
    let shownScore = -1, shownState = '';
    hiRef.current.textContent = `HI ${pad5(hi)}`;

    // Keys live on window CAPTURE (the shell's Space handler is there too and
    // stops propagation, so a bubble listener would never hear Space). Gated on
    // the canvas being visible: Root keeps pages mounted under display:none.
    const visible = () => canvas.offsetParent !== null;
    const isText = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
    const JUMP = new Set(['Space', 'ArrowUp']);
    const onDown = (e) => {
      if (!visible() || isText(document.activeElement) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (JUMP.has(e.code)) {
        e.preventDefault();
        if (!e.repeat && !input.jump) input.jumpPressed = true;
        input.jump = true;
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        input.duck = true;
      }
    };
    const onUp = (e) => {
      if (JUMP.has(e.code)) input.jump = false;
      else if (e.code === 'ArrowDown') input.duck = false;
    };
    const release = () => { input.jump = false; input.duck = false; };
    const onPointerDown = (e) => {
      e.preventDefault();
      input.jumpPressed = true;
      input.jump = true;
    };
    window.addEventListener('keydown', onDown, true);
    window.addEventListener('keyup', onUp, true);
    window.addEventListener('blur', release);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', release);

    let raf = 0;
    let last = performance.now();
    const tick = (ts) => {
      raf = requestAnimationFrame(tick);
      const dt = (ts - last) / 1000;
      last = ts;
      if (!visible()) { input.jumpPressed = false; return; } // hidden page: freeze, don't draw
      step(g, dt, input);
      input.jumpPressed = false;
      if (g.jumped) playJumpBlip();
      const now = ts / 1000;
      drawScene(ctx, scenery, g, now);
      for (const o of g.obstacles) drawObstacle(ctx, o, now);
      drawPlayer(ctx, g, now);

      if (g.score !== shownScore) {
        shownScore = g.score;
        scoreRef.current.textContent = pad5(g.score);
      }
      if (g.state !== shownState) {
        shownState = g.state;
        if (g.state === 'over' && g.score > hi) {
          hi = g.score;
          writeHi(hi);
          hiRef.current.textContent = `HI ${pad5(hi)}`;
        }
        msgRef.current.textContent =
          g.state === 'ready' ? 'press SPACE or tap to run'
          : g.state === 'over' ? 'your wick blew out — SPACE to relight'
          : '';
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onDown, true);
      window.removeEventListener('keyup', onUp, true);
      window.removeEventListener('blur', release);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', release);
    };
  }, []);

  return (
    <div className={styles.screen}>
      <canvas ref={canvasRef} className={styles.canvas} width={W} height={H}
        aria-label="Wicks runner mini-game: jump with Space or tap, duck with the down arrow" />
      <div className={styles.score}>
        <span ref={hiRef} className={styles.hi} />
        <span ref={scoreRef}>00000</span>
      </div>
      <div ref={msgRef} className={styles.msg} />
    </div>
  );
}

export default memo(WicksRunner);
