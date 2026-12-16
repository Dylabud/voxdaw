import { createGame, step, GROUND_Y, PLAYER_X } from './wicksGame';

const DT = 1 / 60;
const idle = { jump: false, duck: false, jumpPressed: false };
const start = () => {
  const g = createGame(42);
  step(g, DT, { ...idle, jumpPressed: true }); // first press starts the run (and hops)
  for (let i = 0; i < 120 && !g.player.grounded; i++) step(g, DT, idle);
  g.obstacles.length = 0;
  g.sinceSpawn = -1e9; // no random spawns: each test places its own obstacle
  return g;
};
const rock = (x) => ({ kind: 'rock', x, y: GROUND_Y - 8, w: 6, h: 8, cols: [7, 8, 8, 8, 8, 7], ember: 2, extra: 0 });
const headStar = (x) => ({ kind: 'star', x, y: GROUND_Y - 18, w: 4, h: 3, extra: 45 });

const runUntilPast = (g, inputFor) => {
  for (let i = 0; i < 600 && g.state === 'running'; i++) {
    step(g, DT, inputFor(g));
    if (!g.obstacles.length) break;
  }
};

test('standing still runs into a rock', () => {
  const g = start();
  g.obstacles.push(rock(PLAYER_X + 60));
  runUntilPast(g, () => idle);
  expect(g.state).toBe('over');
});

test('jumping just before a rock clears it', () => {
  const g = start();
  g.obstacles.push(rock(PLAYER_X + 60));
  let jumped = false;
  runUntilPast(g, (gg) => {
    const o = gg.obstacles[0];
    if (!jumped && o && o.x - PLAYER_X < 22) { jumped = true; return { jump: true, duck: false, jumpPressed: true }; }
    return { ...idle, jump: !gg.player.grounded };
  });
  expect(jumped).toBe(true);
  expect(g.state).toBe('running');
});

test('a head-high shooting star hits a stander but not a ducker', () => {
  const a = start();
  a.obstacles.push(headStar(PLAYER_X + 80));
  runUntilPast(a, () => idle);
  expect(a.state).toBe('over');

  const b = start();
  b.obstacles.push(headStar(PLAYER_X + 80));
  runUntilPast(b, () => ({ ...idle, duck: true }));
  expect(b.state).toBe('running');
});

test('after a crash, a jump restarts only after a short pause', () => {
  const g = start();
  g.state = 'over'; g.overAt = g.t;
  step(g, DT, { ...idle, jumpPressed: true });
  expect(g.state).toBe('over');
  for (let i = 0; i < 40; i++) step(g, DT, idle);
  step(g, DT, { ...idle, jumpPressed: true });
  expect(g.state).toBe('running');
  expect(g.score).toBe(0);
});

test('a jump raises the blip flag for exactly one frame; a held key in the air does not', () => {
  const g = start();
  step(g, DT, { jump: true, duck: false, jumpPressed: true });
  expect(g.jumped).toBe(true);
  step(g, DT, { jump: true, duck: false, jumpPressed: false });
  expect(g.jumped).toBe(false);
  step(g, DT, { jump: true, duck: false, jumpPressed: true }); // mid-air press: no double jump, no blip
  expect(g.jumped).toBe(false);
});
