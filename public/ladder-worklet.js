// Moog-style 4-pole transistor-ladder lowpass (Vox Phase 139) — the VCF core.
//
// Replaces Tone.Filter (rolloff −24 = two stacked biquads). Those had two faults:
// each biquad got its own resonance peak (Q up to 20 dB EACH → a ~40 dB spike, the
// "screech"), and nothing in them saturates, so a hot input just got louder.
//
// The model — a zero-delay-feedback ("TPT") ladder:
//   • four identical one-pole lowpass stages in series (24 dB/oct), each solved with
//     the trapezoidal integrator, so the cutoff is exactly where the knob says at any
//     setting and stays stable under fast (audio-rate) cutoff modulation;
//   • resonance = the 4th stage's output fed back, inverted, to the input with gain
//     k (0 … ~4.1). The loop is solved implicitly each sample (no one-sample delay
//     in the feedback), so the resonance peak sits exactly on the cutoff and is ONE
//     smooth peak, not two stacked ones;
//   • the nonlinearity: tanh on the ladder's input (input minus feedback), where the
//     real circuit's differential transistor pair saturates. Quiet signals pass
//     almost untouched; hot signals (several VCOs summed, a boosted mixer) round off
//     into the soft, creamy compression of the hardware; and it is what holds
//     self-oscillation at a steady, sine-like level instead of running away.
//   • bass compensation: a real ladder loses low end as resonance rises (its DC
//     gain is 1/(1+k)). We give part of it back (RES_COMP), so cranking RES keeps
//     its body instead of going thin — the "warm" voicing of modern ladder plugins.
//
// AudioParams:
//   cutoff    (a-rate, Hz)    — the CUTOFF knob's Signal sums here (intrinsic 0)
//   detune    (a-rate, cents) — CV 1 / CV 2 / ENV scalers sum here (exponential mod,
//                               same maths as the old biquad's detune)
//   resonance (a-rate, 0..1)  — the RES knob's Signal + the RES CV jack (Vox Phase 140;
//                               a-rate so an audio-rate LFO on it doesn't step per block)
//
// Input/Output: up to 2 channels, independent state per channel. When both channels
// are identical (a mono patch, the usual case) the left is computed once and copied.

const DRIVE      = 0.5;    // tanh(DRIVE·u)/DRIVE: |u| = 1 (one VCO) loses ≈ 0.7 dB on its peaks;
                           // |u| = 3 (three summed) is squeezed to ≈ 1.8 — the creamy zone
const K_MAX      = 4.25;   // linear self-oscillation threshold is k = 4: from RES ≈ 0.94 up
                           // the filter sings on its own, held steady by the tanh
const RES_COMP   = 0.5;    // passband make-up: out × (1 + RES_COMP·k) — at k = 4 the bass
                           // sits at 0.6 of the dry level instead of 0.2
const FC_MIN     = 10;
const FC_MAX_FR  = 0.45;   // × sampleRate — tan() prewarp blows up at Nyquist
const resK = (r) => K_MAX * (r < 0 ? 0 : r > 1 ? 1 : r);   // RES 0..1 → feedback k

class LadderProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'cutoff',    defaultValue: 0, minValue: 0,      maxValue: 24000, automationRate: 'a-rate' },
      { name: 'detune',    defaultValue: 0, minValue: -30000, maxValue: 30000, automationRate: 'a-rate' },
      { name: 'resonance', defaultValue: 0, minValue: 0,      maxValue: 1,     automationRate: 'a-rate' },
    ];
  }

  constructor() {
    super();
    this._s = [new Float64Array(4), new Float64Array(4)];   // integrator states, per channel
    this._fcMax = FC_MAX_FR * sampleRate;
    this._piOverSr = Math.PI / sampleRate;
  }

  _run(inp, out, st, cut, cutAr, det, detAr, res, resAr) {
    const fcMax = this._fcMax, piSr = this._piOverSr;
    let s0 = st[0], s1 = st[1], s2 = st[2], s3 = st[3];
    let g = 0, G = 0, b = 0, G2 = 0, G3 = 0, G4 = 0;
    const constFc = !cutAr && !detAr;
    let k = 0, comp = 1;
    if (!resAr) { k = resK(res[0]); comp = 1 + RES_COMP * k; }
    if (constFc) {
      let fc = cut[0] * Math.pow(2, det[0] / 1200);
      fc = fc < FC_MIN ? FC_MIN : fc > fcMax ? fcMax : fc;
      g = Math.tan(piSr * fc); G = g / (1 + g); b = 1 / (1 + g);
      G2 = G * G; G3 = G2 * G; G4 = G3 * G;
    }
    for (let i = 0; i < inp.length; i++) {
      if (!constFc) {
        let fc = (cutAr ? cut[i] : cut[0]) * Math.pow(2, (detAr ? det[i] : det[0]) / 1200);
        fc = fc < FC_MIN ? FC_MIN : fc > fcMax ? fcMax : fc;
        g = Math.tan(piSr * fc); G = g / (1 + g); b = 1 / (1 + g);
        G2 = G * G; G3 = G2 * G; G4 = G3 * G;
      }
      if (resAr) { k = resK(res[i]); comp = 1 + RES_COMP * k; }
      // y4 = G⁴·u + S, with S the stages' stored contribution → solve the loop for u.
      const S = b * (G3 * s0 + G2 * s1 + G * s2 + s3);
      const uLin = (inp[i] - k * S) / (1 + k * G4);
      const u = Math.tanh(DRIVE * uLin) / DRIVE;
      // Four trapezoidal one-poles: v = G·(x − s), y = v + s, s ← y + v.
      let v = G * (u - s0);  const y1 = v + s0; s0 = y1 + v;
      v = G * (y1 - s1);     const y2 = v + s1; s1 = y2 + v;
      v = G * (y2 - s2);     const y3 = v + s2; s2 = y3 + v;
      v = G * (y3 - s3);     const y4 = v + s3; s3 = y4 + v;
      out[i] = y4 * comp;
    }
    // A NaN/Inf (it cannot happen with finite input, but a bad upstream value must
    // never latch the filter silent forever) resets the state.
    if (!(Math.abs(s0) + Math.abs(s1) + Math.abs(s2) + Math.abs(s3) < 1e6)) { s0 = s1 = s2 = s3 = 0; }
    st[0] = s0; st[1] = s1; st[2] = s2; st[3] = s3;
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0], output = outputs[0];
    if (!output || !output[0]) return true;
    const cut = parameters.cutoff, det = parameters.detune;
    const cutAr = cut.length > 1, detAr = det.length > 1;
    const res = parameters.resonance, resAr = res.length > 1;
    const nOut = output.length;
    const inL = input && input[0];
    if (!inL) {
      // Nothing patched in: let the state ring down (a self-oscillating filter keeps
      // singing, as the hardware does) by running on silence.
      const zero = this._zero || (this._zero = new Float32Array(output[0].length));
      for (let c = 0; c < nOut; c++) this._run(zero, output[c], this._s[c], cut, cutAr, det, detAr, res, resAr);
      return true;
    }
    const inR = input[1] || inL;
    const sL = this._s[0], sR = this._s[1];
    // Mono shortcut: identical input AND identical state → identical output, so
    // compute the left once and copy it (state compared BEFORE the left advances).
    let same = nOut > 1 && sR[0] === sL[0] && sR[1] === sL[1] && sR[2] === sL[2] && sR[3] === sL[3];
    if (same && inR !== inL) {
      for (let i = 0; i < inL.length; i++) if (inL[i] !== inR[i]) { same = false; break; }
    }
    this._run(inL, output[0], sL, cut, cutAr, det, detAr, res, resAr);
    if (nOut > 1) {
      if (same) { output[1].set(output[0]); sR.set(sL); }
      else this._run(inR, output[1], sR, cut, cutAr, det, detAr, res, resAr);
    }
    return true;
  }
}

registerProcessor('ladder-processor', LadderProcessor);
