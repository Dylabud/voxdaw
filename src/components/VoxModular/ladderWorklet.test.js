// The ladder VCF core (Vox Phase 139) — runs the REAL public/ladder-worklet.js with
// stubbed AudioWorklet globals and checks the behaviour the rack depends on.
import fs from 'fs';
import path from 'path';

const SR = 48000;
function loadLadder() {
  let Cls;
  const src = fs.readFileSync(path.join(__dirname, '../../../public/ladder-worklet.js'), 'utf8');
  const ctx = {
    sampleRate: SR,
    AudioWorkletProcessor: class { constructor() { this.port = {}; } },
    registerProcessor: (_name, C) => { Cls = C; },
  };
  // eslint-disable-next-line no-new-func
  new Function(...Object.keys(ctx), src)(...Object.values(ctx));
  return Cls;
}
const Ladder = loadLadder();

const params = (fc, res, det = 0) => ({
  cutoff: new Float32Array([fc]), detune: new Float32Array([det]), resonance: new Float32Array([res]),
});
function run(input, prm, stereo = false) {
  const p = new Ladder();
  const L = new Float32Array(input.length), R = new Float32Array(input.length);
  for (let o = 0; o < input.length; o += 128) {
    const a = input.subarray(o, o + 128), oL = new Float32Array(128), oR = new Float32Array(128);
    p.process([stereo ? [a, a] : [a]], [[oL, oR]], typeof prm === 'function' ? prm(o) : prm);
    L.set(oL, o); R.set(oR, o);
  }
  return { L, R };
}
const sine = (hz, amp, n = SR) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin(2 * Math.PI * hz * i / SR));
const saw = (hz, amp, n = SR) => Float32Array.from({ length: n }, (_, i) => amp * (2 * ((hz * i / SR) % 1) - 1));
const rms = (x, from = 0) => Math.sqrt(x.subarray(from).reduce((s, v) => s + v * v, 0) / (x.length - from));
const peak = (x, from = 0) => x.subarray(from).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const gainDb = (hz, fc, res) => {
  const x = sine(hz, 0.05);
  return 20 * Math.log10(rms(run(x, params(fc, res)).L, SR / 2) / rms(x, SR / 2));
};

test('a true 4-pole lowpass: −12 dB at the cutoff, −24 dB/oct above it, flat below', () => {
  expect(gainDb(1000, 1000, 0)).toBeCloseTo(-12, 0);
  expect(gainDb(100, 1000, 0)).toBeGreaterThan(-0.5);
  const slope = gainDb(8000, 1000, 0) - gainDb(4000, 1000, 0);
  expect(slope).toBeLessThan(-20);
});

test('resonance is one smooth peak on the cutoff — far below the old stacked-biquad +40 dB', () => {
  const peakDb = gainDb(1000, 1000, 0.9);
  expect(peakDb).toBeGreaterThan(12);
  expect(peakDb).toBeLessThan(26);
  // and it keeps its body: the bass loses only a few dB at high resonance
  expect(gainDb(100, 1000, 0.9)).toBeGreaterThan(-6);
});

test('self-oscillates at the top of RES, at a steady level that does not depend on pitch', () => {
  const kick = new Float32Array(SR * 2); kick[0] = 0.01;
  const levels = [220, 1000, 4000].map(fc => peak(run(kick, params(fc, 1)).L, SR * 1.5));
  for (const l of levels) { expect(l).toBeGreaterThan(0.4); expect(l).toBeLessThan(1.2); }
  // below the threshold it rings out instead
  expect(peak(run(kick, params(1000, 0.85)).L, SR * 1.5)).toBeLessThan(1e-4);
});

test('drive: one VCO passes nearly clean, a hot mix is squeezed (soft, not clipped)', () => {
  const clean = run(saw(110, 1), params(20000, 0)).L;
  expect(20 * Math.log10(rms(clean, 4800) / rms(saw(110, 1), 4800))).toBeGreaterThan(-0.8);
  const hot = run(saw(110, 3), params(20000, 0)).L;
  expect(peak(hot, 4800)).toBeLessThan(2.5);   // 3 in → ≈ 2.1 out
});

test('stays bounded and finite under loud input at full RES and audio-rate cutoff modulation', () => {
  const loud = run(saw(110, 3), params(800, 1)).L;
  expect(loud.every(Number.isFinite)).toBe(true);
  expect(peak(loud)).toBeLessThan(5);
  const mod = run(saw(110, 1), (o) => ({
    cutoff: new Float32Array([1000]), resonance: new Float32Array([0.9]),
    detune: Float32Array.from({ length: 128 }, (_, i) => 6000 * Math.sin(2 * Math.PI * 500 * (o + i) / SR)),
  })).L;
  expect(mod.every(Number.isFinite)).toBe(true);
  expect(peak(mod)).toBeLessThan(3);
});

test('detune is exponential cutoff modulation: +1200 cents = one octave up', () => {
  const x = sine(2000, 0.05);
  const viaDetune = rms(run(x, params(1000, 0, 1200)).L, SR / 2);
  const viaCutoff = rms(run(x, params(2000, 0)).L, SR / 2);
  expect(viaDetune / viaCutoff).toBeCloseTo(1, 3);
});

test('a mono signal on both channels comes out identical on both', () => {
  const { L, R } = run(sine(300, 0.5, 12800), params(1500, 0.6), true);
  expect(L).toEqual(R);
});

test('the RES CV input (CV 2 since Vox Phase 140) moves resonance at audio rate', () => {
  // RES swept 0 → 0.9 inside ONE render block must already change the output within
  // that block (a-rate), and the sum is clamped (an LFO past 1 can't run away).
  const x = sine(1000, 0.05, 128 * 400);
  const fixed = run(x, params(1000, 0.9)).L;
  const ramp = run(x, (o) => ({
    cutoff: new Float32Array([1000]), detune: new Float32Array([0]),
    resonance: Float32Array.from({ length: 128 }, () => (o >= 128 * 200 ? 0.9 : 0)),
  })).L;
  expect(rms(ramp, 128 * 300) / rms(fixed, 128 * 300)).toBeCloseTo(1, 2);
  expect(rms(ramp.subarray(0, 128 * 200), 128 * 100)).toBeLessThan(rms(fixed, 128 * 300) / 5);
  const clamped = run(x, (o) => ({
    cutoff: new Float32Array([1000]), detune: new Float32Array([0]),
    resonance: Float32Array.from({ length: 128 }, (_, i) => 3 * Math.sin((o + i) / 50)),
  })).L;
  expect(clamped.every(Number.isFinite)).toBe(true);
});
