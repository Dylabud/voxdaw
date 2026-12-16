# VOX_PLAN.md — Vox Modular Synthesizer (VoxDAW)

> **Vox Modular — user-facing since Phase 108 (2026-09-28), internal since Vox Phase 110 (2026-10-04).** Every user-facing name says Vox Modular (nameplate `VOX MODULAR SYNTHESIZER · MODEL V-1`, blank panels, home-page button, Workstation `● MODULAR` record button + `♪ MODULAR` region badge, save files `.voxmod`). Since Phase 110 the code says Vox too: folder `src/components/VoxModular/`, `VoxShell.jsx`, `useVoxAudio.js`, `VoxKnob`, `VoxFader`, `VoxPatchContext` (`useVoxPatch`/`VoxPatchProvider`), Root page id `'voxmodular'`, localStorage key `vox-rack-v2`. **Still "Moog" on purpose:** the legacy storage keys `moog-rack-v2`/`moog-rack-dyn-v1` (read-only fallbacks so pre-rename racks load), legacy `.moog` setup files (still load), log entries `Moog Phase 1–109` (history is not rewritten — new phases are `Vox Phase 110+`), and every mention of the **real** Moog company/hardware (Moog 904A/914, Minimoog, "Moog-style"). Module model numbers (901/904/911/914/921/953/960…) are kept as vintage flavour; only `MODEL 55` (a real Moog product name) became `MODEL V-1`.

## How to Use This File

**This is the single source of truth for the Vox Modular sub-project** (called the Moog Modular before Phase 108).
- Do NOT edit root `PLAN.md`, `CLAUDE.md`, or `ARCHITECTURE.md` for Moog work.
- When a Moog phase is completed, move it from **Future Phases** to **Completed Phases Log** with the date and a brief technical summary.
- Prefix all new phases with `Vox Phase N` (110 onward) so they are unambiguous from Workstation/VoxTool phases. Phases 1–109 keep their historical `Moog Phase N` names.
- Add new future phases under the appropriate section header below.
- For Claude: update this file at the end of each session — do not leave it stale.

---

## Project Vision

A massive, photorealistic 1960s-style Moog Modular Synthesizer embedded as a dedicated page within VoxDAW. The synth will eventually support:
- Interactive knobs (drag-to-rotate physics)
- Real Tone.js audio: VCO → VCF → VCA → Envelope signal chain
- Patch cable simulation (dynamic connect/disconnect between modules)
- CV routing (LFO, sequencer, envelope modulation)

**Strict directory rule:** 99% of work stays inside `src/components/VoxModular/`. The only exception is `src/Root.js` routing (done once in Moog Phase 1).

---

## Future Phases

**Roadmap clear (2026-07-12).** Every planned phase is either shipped or resolved with a logged decision — see the Completed Phases Log. New phases go here.


- **BBD remaining (audited 2026-10-05; findings 1–2 shipped as Phase 121):** **3.** DELAY / DEPTH drags step the delay time — Tone.Chorus `depth`/`delayTime` setters write `LFO.min/max` → `Scale._setRange` with plain `.value =` (probable crackle on bright material while turning; ear test). **4.** Feedback resonance tuned 5 ms off the sweep (`BBD_FB_DELAY_S`, needed only because Tone.Chorus has a delay-free internal dry branch), so the regen comb doesn't track the flange. **5.** RATE LED synthetic (`Date.now()`), ignores RATE CV. All three want the **hand-built core** (own two Delays + LFOs, rampable centre/depth, no dry branch) — its own ear-tested round. Also noticed: the Workstation's `doubler` insert effect, if built on Tone.Chorus, carries the same internal-feedback cycle clamp (unverified, outside the Vox rack).


- **912 sub-octave (deferred from Phase 74):** the directive's "Synth Up / Synth Down" modes — a square sub-octave under the dry signal. A proper one is a flip-flop dividing the input's zero crossings by two, which is inherently sample-serial state, so unlike the envelope follower this genuinely *does* need an AudioWorklet (`sub-octave-worklet.js`, plus the loader + deferred-wiring pattern from `hard-sync-worklet.js`). Monophonic and glitchy on chords — true of the real pedal too.

- **Vocoder pitch shift (deferred from Phase 72):** the "Alien" program shifts **formants** (SHIFT scales the carrier band centres — a different-sized head), which is the classic not-human cue but is not a transposition. A true pitch shift — `Tone.PitchShift` on the output, or on the modulator for a chipmunk/ogre modulator — does not exist anywhere on the vocoder. Raised while reviewing the "Formant Talker" directive; Dylan chose to ship the presets + gate first and see whether the formant version is enough.

---

## Completed Phases Log

### [2026-12-12] Vox Phase 140 — VCF CV 2 drives RESONANCE (jacks relabelled FREQ / RES)

Gemini directive (Dylan liked Phase 139): CV 1 = cutoff, CV 2 = resonance, so LFOs / envelopes / sequencers can play the resonance peak. There is no CV attenuator knob on the VCF (declined in Phase 70), so nothing else moved.
- **Engine:** `${id}cv2` is now `Gain(VCF_RES_CV = 0.5)` wired by `wireLadder` straight onto the ladder's `resonance` param (summing with the RES knob's Signal); no longer on the detune bus. The worklet's `resonance` param went **a-rate** (k recomputed per sample only when it moves) so an audio-rate LFO doesn't step per 128-sample block; the sum is clamped 0..1.
- **Panel:** jack labels `CV 1` → **FREQ**, `CV 2` → **RES** (no longer than before — the fit() oscillation trap). Jack ids stay `-cv1` / `-cv2`.
- **Backward compatibility:** `migrateVcfCv2` (exported, VoxShell) runs inside `readRackStore` — the one door every load goes through (localStorage incl. the legacy key, `.voxmod`/`.moog` via loadSetup, undo, saveSetup, the photograph's `getRackSnapshot`). A record without `vcfCv2: 'res'` has each cable on a VCF CV 2 (either direction) moved to that VCF's CV 1 — inputs take any number of cables and both carried `VCF_CV_CENTS`, so an old patch sounds identical. The marker rides every later write (fresh / v1 racks carry it too) and `loadSetup` keeps a file's marker, so a new RES cable is never moved. Edge: the same source already on CV 1 (doubled depth) — a duplicate cable can't exist, so it stays on CV 2 (now RES). A migrated rack's `rackHash` changes → older photographs of it are re-taken rather than reused (harmless).
- Verified: node check of `migrateVcfCv2` (move, reversed cable, duplicate edge, VCA cv2 untouched, marker stops a re-run); new ladder test (RES moves within a block, clamped); 180/180 tests; lint clean. **Dylan's ear test:** an LFO into RES with RES knob mid-way should make the peak "wah" in and out.

### [2026-12-12] Vox Phase 139 — the VCF is a real 4-pole ladder (smooth resonance, self-oscillation, drive)

Round 2 of the audio-fidelity work. Dylan's words (via Gemini): resonance "sharp/screechy instead of warm and musical", and hot levels into the filter give no "rich, creamy analog saturation". **Cause:** every VCF was `Tone.Filter` rolloff −24 = two stacked `BiquadFilterNode`s, each fed the full Q (a Web Audio lowpass reads Q in **dB**) → two peaks stacked, up to ≈ +40 dB at RES max; nothing in it saturated.
- **`public/ladder-worklet.js`** (new): zero-delay-feedback (TPT) transistor ladder — four trapezoidal one-poles, the inverted 4th-stage feedback solved implicitly each sample (one exact peak on the cutoff, stable under audio-rate cutoff FM), `tanh` on the ladder input (`DRIVE 0.5`: one VCO at ±1 loses ≈ 0.4 dB rms, three summed are squeezed ≈ −2.8 dB — soft, never clipped; it also holds self-oscillation steady), `K_MAX 4.25` (self-oscillates from RES ≈ 0.94; level ≈ 0.74 peak at max, the same at 220 Hz–4 kHz), partial bass make-up `RES_COMP 0.5` (bass −4.3 dB at RES 0.9 instead of the bare ladder's ≈ −14). Params: `cutoff` Hz (a-rate) × 2^(`detune`/1200) (a-rate cents) — the old biquad maths, so CV/ENV depths are unchanged; `resonance` 0..1 (k-rate). Stereo with independent state; identical L/R computed once and copied. NaN guard resets the state.
- **`useVoxAudio.js`:** every VCF (statics `vcf`/`vcf2` + dynamic `vcfN`) is a `makeLadderShell(id)`: stable `${id}` (in Gain), `${id}Out`, `${id}Cut` (Signal, CUTOFF knob, `setLadderCutoff` τ 20 ms), `${id}Res` (Signal, RES knob, 0..1), `${id}Det` (Gain bus; CV 1 / CV 2 / ENV cents scalers sum here). `wireLadder` splices the worklet in at load (registry `n.ladderNodes`, `wireLadderRef` for VCFs added later; disconnected in `removeModule` and on unmount — the hard-sync pattern). VCFs are silent until the module loads (as VCOs are). `vcf-out` jacks now point at `${id}Out`.
- **Audible differences to expect:** at the same CUTOFF a 4-pole ladder is −12 dB AT the cutoff (the old pair was ≈ 0 dB there), so patches sit a touch darker; RES now peaks ≈ +20 dB at 0.9 instead of ≈ +36 and sings on its own at the top. No new panel control (drive comes from input level — a DRIVE knob is a possible follow-up).
- Verified: `ladderWorklet.test.js` (7 tests on the real worklet file: 4-pole response, peak ≤ 26 dB, steady self-oscillation, drive, bounded under ×3 input + audio-rate FM, detune = octaves, mono L = R); 179/179 tests; production build compiles. **Dylan's ear test.**

### [2026-12-12] Vox Phase 138 — band-limited VCOs (PolyBLEP / polyBLAMP): high notes stop fizzing

Round 1 of Gemini's "audio fidelity" directive (Dylan agreed to one change per round). **Audit of the directive vs the code:** (1) aliasing — REAL: the Phase 68b worklet core drew naive saw/pulse (logged follow-up). (2) master limiter — already exists (`masterLimit`, Phase 103); blanket tanh "warmth" on every bus rejected (colours every patch; Moog warmth lives in the ladder's drive → proposed with the filter round). (3) VCF smoothing — cutoff already `setTargetAtTime` 20 ms, Q ramped, env→cutoff is audio-rate; **resonance is a real issue**: the VCF is `Tone.Filter` rolloff −24 = two stacked biquads, each with Q up to 20 (dB, for a Web Audio lowpass) → ~+40 dB peak, piercing; and it isn't a ladder. Next round candidate. (4) clicks — envelopes already floor at 10 ms attack/release; no change needed.
- `public/hard-sync-worklet.js`: PolyBLEP at every jump (saw wrap; pulse up-edge at the wrap and down-edge at SHAPE's `w`) and polyBLAMP at every slope corner (triangle at 0/w; saw and sine at the SHAPE bends, zero at w = 0.5), from the RAW phase and `dt = f·ratio` per voice slot, so the warp needs no special case. Skipped on a hard-sync reset sample (sync stays naive) and at dt ≥ 0.5. blamp normalised ±t³/6 (the /3 variant measured 2× over-corrected).
- **Hard-sync detector made one-shot:** a band-limited master spreads its drop over two samples, both > 0.5 → a synced VCO reset twice per cycle above ~1 kHz (measured 3998 resets/s for a 2 kHz master). `_syncArmed` lets only the first fire and re-arms once the master stops falling. Now exact 55 Hz – 8 kHz.
- Verified (node, the real worklet file with stubbed globals, 48 kHz, FFT energy off the harmonic bins up to 20 kHz): saw −20.5 → −40.7 dB at A4, −10.8 → −28.8 at A7; pulse ~−20 dB better throughout; triangle −35.2 → −52.8 at A7; SHAPE 0.25 likewise. Low notes unchanged (110 Hz: tri moves ≤ 0.003, sine 0; saw/pulse move only the one sample at the jump). Scripts: scratchpad `alias.js` / `sync.js`. **Dylan's ear test:** high notes on saw/square should lose the buzzy, out-of-tune fizz; low notes sound the same. A cached old worklet needs a hard refresh (⌘⇧R).

### [2026-12-12] Vox Phase 137 — the Workstation only plays when IT pressed play; leaving it stops the project

Gemini directive from Dylan's two reports: (1) leaving the Workstation for the home page kept the project playing; (2) powering the Vox on (after visiting a project) started the project playing with it.
- **Root cause (shared clock):** the Workstation and the Vox ride ONE `Tone.Transport`. The Workstation treated "Transport running" as "project playing": its Parts and audio regions are scheduled on the Transport, so the Vox's POWER ON (`Transport.start()`) resumed the project from wherever it was paused. (VoxTool's `useAudioEngine` also starts the Transport — same leak, same fix.) And Root keeps pages mounted under `display:none`, so nothing ever "unmounts" — Gemini's "stop on unmount" would never run.
- **Fix — a playback gate:** `useWorkstationAudio` gains `noteLifecycleRef.current.playbackOn` (default false) and `setPlaybackOn(on)` (off also cuts playing/pending audio-region sources). `makePartCallback` returns at the top when it's off (covers glides too); `scheduleRegionAudio` won't start sources. The shell's new `setPlaying(on)` is the single writer: it flips the gate + `isPlaying` together (always BEFORE `Transport.start`), and on off records `parkedTicksRef` = the playhead's place (also updated by a seek while stopped).
- **Play while the Vox owns the clock:** `handlePlayPause` now toggles on `wsPlayingRef`, not `Transport.state`. If the Transport is already running (Vox powered, project stopped) Play rejoins it at `parkedTicksRef` without stopping it — before this, Play there paused the Vox's clock and the project didn't start.
- **Leaving the page:** Root passes `active={page === 'workstation'}`; on false the shell stops the project (gate off, playhead kept) — pausing the Transport only if the Vox isn't powered (else its sequencers would freeze). Skipped while a take is counting in / recording / waking the Vox / photographing (an AUDIO take records on purpose while you tweak the rack).
- Unchanged (pre-existing, not asked): Workstation pause/stop still pause/stop the shared clock, and the Vox's POWER OFF still stops it.
- Verified: lint clean on the changed lines, 172/172 tests. Browser test is Dylan's.

### [2026-11-03] Vox Phase 136 — Wicks runner: a mini-game while the take is photographed

The photograph's progress banner is now a centred window (~half the screen, DAW visible around it) holding the same bar / note counter / time-left / Cancel plus a Chrome-dino-style endless runner: a man in a black suit with a candle flame for a head runs across a moon, jumping meteor rocks and low meteors and ducking shooting stars (head-high ones; high ones only hit a jumper; stars unlock at 150 points). Gemini's plan accepted with two changes: (1) Space already toggles play on the Workstation and during a photo that showed a "playback is paused" toast on every press — the shell's Space handler now returns early while `voxFreezingRef` is set; (2) a **minimize** button folds the window back to the old slim banner (remembered in `localStorage['voxdaw.photoWindowMinimized']`).
- `Workstation/wicksGame.js` — pure, seeded game logic (`createGame` / `step` / `playerBox`), 200×100 logical px, dt clamped to 1/30 s; `wicksGame.test.js` covers rock hit / jump clear / duck under a star / restart lockout.
- `Workstation/WicksRunner.jsx` — memo'd, prop-less; one rAF loop draws the canvas (upscaled `image-rendering: pixelated`) and writes score/HI/message through refs (zero re-render; the banner's 1 s tick never reaches it). Keys on **window capture** (the shell's Space listener stops propagation there, so bubble would never hear it): Space/↑ jump (hold = higher, release = short hop), ↓ duck / fast-fall, tap/click jumps. Gated on `canvas.offsetParent` (hidden page = frozen, keys ignored). Only sound: a jump blip (Dylan's request, like the dino game) — a 0.1 s triangle chirp 260→390 Hz (first try was a square at 520→780 Hz — too shrill over a long game) built on Tone's **raw** AudioContext and wired straight to its destination, so it never touches the rack or the capture taps (the photograph can't hear it); `wicksGame.step` raises `g.jumped` for the one frame a jump starts. High score in `localStorage['voxdaw.wicksHighScore']`. Game screen is always dark (space), the window frame follows the theme.
- `VoxPhotoBanner.jsx/.module.css` — `.window` (centred) vs `.banner` (minimized) layouts.
- Dylan played it and approved the game (2026-12-12); the jump blip still needs his ear check.

### [2026-10-26] Vox Hotfix 135c — POWER ON at the record bar, not during the count-in
- Gemini (Dylan's test): with the playhead at bar 47 the Vox still powered on at the start of the count-in. Now it stays OFF for the whole count-in: `voxPowerTimerRef` fires `wakeRack` (`api.powerOn()`, sets `voxAutoPoweredRef`) at `countInMs − POWER_LEAD_MS` (60 ms). The lead is deliberate: `powerOn`'s `seqMasterGate` ramp is 30 ms from `now()` (look-ahead included), so powering exactly at the downbeat would fade in the first note; 60 ms early the gate is fully open at the downbeat while the Transport is still stopped (no sequencer step can fire early). The downbeat callback (now async) clears the timer and runs `wakeRack` itself as a fallback if the timer ran late; a rack that still isn't powered aborts the take. Timer cleared on count-in cancel, error and unmount; `powerBackOff` (135b) unchanged.
- The count-in-start `resetSequencers` stays (steps/LEDs to step 1 on an unpowered rack); the downbeat one re-arms the Loops once powered.
- Verified: build (no new warnings), 167/167 tests. Ear test is Dylan's.

### [2026-10-23] Vox Hotfix 135b — the take powers the Vox on at the count-in, and back off after
- **Power-on moved to the count-in** (`WorkstationShell.handleVoxRecord`): the click still resumes the context, wakes the Vox (`ensureVoxApi`) and awaits `whenReady`, but `api.powerOn()` now runs right after the Transport is parked at the start bar, just before `resetSequencers` + the first click — the rack no longer sounds while it's loading.
- **Auto power-off** (Gemini asked for "always off"; narrowed, critic's call): `voxAutoPoweredRef` is set only when the TAKE switched the rack on; `powerBackOff()` then calls the new bridge `powerOff` (= `audio.powerOff`) on stop, count-in cancel, error and the lost-API path. A rack Dylan powered on by hand is left running. Timing is load-bearing: an AUDIO take powers down via `finishAudioTake`'s new `onCaptured` callback, AFTER `capture.finish` has drained to `endFrame` (`endTime = Tone.now()` is a look-ahead in the future — powering off at the click would cut the take's last ~100 ms); a NOTES take powers down after `finishVoxTake` (the photograph plays the POWERED rack). Both sit in a `finally`, so a cancelled photo powers down too.
- Verified: build (no new warnings), 167/167 tests. Ear test is Dylan's.

### [2026-10-23] Vox Phase 135 — ● MODULAR wakes the Vox; sequencers start from step 1 every take

Gemini directive from Dylan's report: starting a take from the Workstation left the 960s / chord sequencers stuck on the step they were on. Asked: (1) recording shouldn't need the Vox page opened or powered first; (2) every patched sequencer resets and starts fresh as the count-in begins, like a power-on.

**Root cause of "stuck" (a real bug, not just a missing reset):** `useWorkstationAudio`'s unmount cleanup called **`Tone.Transport.cancel(0)`** on the SHARED Transport. That also cleared the Vox sequencers' `Tone.Loop` events. A `ToneEvent` whose transport events are gone stays in state "started", so `loop.start()` is a no-op and the loop never fires again; only POWER OFF (`loop.stop()`) → ON revived it. React StrictMode's simulated unmount ran that cleanup the first time the Workstation was opened, so opening the Workstation after powering the Vox froze every internally clocked sequencer. The old `resetSequencers` only reset step counters, so it couldn't revive them. **Fix:** the cleanup clears only its own schedules (the stepped-automation repeat by id, the fade-envelope ids, Parts via dispose) and never cancels the whole Transport.

**Reset like POWER ON:** `resetSequencers` now resets every 960 / chord seq to "before step 1", re-phases the chord-seq clock dividers, clears the step LEDs, and re-arms every internally clocked Loop (`stop()` + `start(0)` on the bar grid; external-CLK sequencers are left to their cable). The shell calls it as the count-in begins, with the Transport parked at the start bar, and again at the downbeat. Step 1 lands on the take's first bar line.

**Wake the Vox:** the click resumes the audio context first (inside the user gesture). If the Vox page was never opened, Root's new `ensureVoxApi()` mounts it hidden (the normal `visited` mechanism; `fit()` and the cable layer already handle `display:none` → visible via ResizeObserver) and resolves when it registers (`onBusReady` is now a stable callback). The shell then awaits the new `whenReady()` (the rack's three AudioWorklet loads; the VCOs are silent before them, and the saved rack restore runs before them) and powers it on through the bridge's new `powerOn`, which is `powerOn({ startTransport: false })`: everything POWER ON does except starting the Transport, because a start + immediate stop could fire a stray step or backing note before the count-in. The Vox page's own POWER switch is unchanged. Re-clicks while waking are ignored; a 15 s timeout gives a clear toast.

*Verified: build clean (no new warnings), 167/167 tests. Tone 15.1.22 source read for the mechanism: `ToneEvent.start` only acts from state "stopped", `cancel` clears transport ids, and `Loop` = `scheduleRepeat`. **Not verified here (browser only — Dylan's test):** (a) power the Vox, open the Workstation, record: the sequencers play from step 1 on the downbeat; (b) reload, open only the Workstation, press ● MODULAR: "Starting the Vox Modular…", then the count-in, and the take records the saved rack; (c) the Vox page afterwards shows POWER on and lays out normally.*

### [2026-10-23] Vox Phase 134 — Audio takes: record the Vox live, knob moves and all, from any page

**Hotfix 134b (2026-10-23) — audio takes sounded worse than live; BBD and reverb seemed missing.** Dylan's test. **Cause (playback, not capture):** every Workstation track's `Tone.Panner` defaults to `channelCount: 1` (explicit), which sums its input to MONO before panning. The take was captured in stereo, but the track flattened it. The BBD (Tone.Chorus, L/R LFOs in opposite phase) and the Freeverb reverb (decorrelated L/R combs) partly CANCEL in that sum: the chorus turns comb-filtered and hollow and much of the reverb disappears. A mono source also came out −3 dB at centre (StereoPanner's mono law), where the live rack reaches the speakers at L = R = x. **Fix 1:** `trackPanChannels(t)` → a stereo panner (2 channels) for audio tracks and Vox-photographed instrument tracks, live and in the bounce, switched on instrument change. Stereo input at pan 0 is a pure passthrough, so these tracks are now bit-for-bit what the rack sent. Other tracks keep the mono panner (no level change to existing mixes). This also gives older NOTES-take tracks their stereo and +3 dB back. **Fix 2 — the MASTER limiter:** the per-input taps sit before `masterLimit` (a DynamicsCompressor: ~6 ms look-ahead, automatic make-up gain, peak squashing), so even a perfect capture differed from what was heard. The capture now has a 9th input on `voxBus` (the rack's real output). A **one-input take becomes that output itself**, so it is identical to what you heard. A multi-input take keeps one track per input, shifted by the measured look-ahead and scaled by the measured make-up gain (`matchToOutput`: cross-correlation lag ≤ 20 ms + least-squares level on un-limited samples), so the tracks' sum matches the output. If the inputs ever summed past −1 dBFS the toast says the limiter was working (those peaks can't be split per input). Normalisation now only touches a clip that truly exceeds full scale. *Verified: build clean, 167/167 tests (new: lag/make-up recovered exactly from a synthetic 6 ms + 0.57 dB output, the limiter flag, a stereo input staying stereo through the accumulator, per-input master gain never applied to the output tap). Tone 15.1.22 source checked for Panner's `channelCount: 1` default and the channelCount setter. **Dylan's ear test:** record an AUDIO take with the BBD and reverb patched in; playback in the Workstation should be indistinguishable from the live Vox.*

Dylan's request (from his test of 133, which he confirmed works): record the Vox in the Workstation, then go back to the Vox page while it keeps recording and tweak the rack, with the recording capturing every adjustment as it happens. Audio was fine. **Why a new mode, not a fix:** a NOTES take photographs the patch once at the end, so a mid-take knob turn can't survive it by design. Capturing live tweaks means recording the rack's audio. **Dylan's calls:** a NOTES / AUDIO switch next to ● MODULAR (remembered per machine; NOTES is unchanged), and **one audio track per I/O input** (same rule as note takes).

**Capture (`voxAudioTake.js`).** The photograph's capture worklet (`CAPTURE_PROCESSOR`, now exported from `voxFreeze`) taps all eight `ioCh` channels on separate inputs for the length of the take. The speakers stay on and nothing is muted. It opens at the count-in (the worklet loads asynchronously). At the downbeat the shell starts the Transport at an explicit audio time `t` and calls `begin(round(t·sr))`, so clip frame 0 IS the start bar: sample-accurate, lossless, and aligned with the backing. On stop, `finish(endFrame)` waits until the capture has delivered the last frame (cap 3 s) and returns one clip per input that carried sound. `ClipAccumulator` (`audioClipMath.js`, pure + tested) keeps memory proportional to what was actually played: silent chunks are stored as nothing and L === R chunks keep one channel, so the 8 taps cost almost nothing when one or two are in use. The **MASTER** knob is applied per chunk as a ramp from the previous chunk's gain, so a master move mid-take is recorded smoothly. The taps sit before the master limiter, so a hot input can exceed full scale. It is then stored at 0.98 peak and its track's fader gets the difference back (slider max +8 dB).

**Audio regions.** An ordinary region carrying `audio: { clipId, secPerMeasure }` on an `instrument: 'audio'` track. It follows the same Bottle/Window model as a note region: bottle measure b ↔ clip second b·secPerMeasure, using the take's own tempo frozen at record time, so a later tempo edit moves the audio with its bar but never stretches it. Because of that, move / trim / split / loop / fade / copy / duplicate / mute / track-drag all work through the existing region code unchanged. `audioRegionSegments` / `audioRegionPlan` (pure, tested) turn a region into transport-second play spans, shared by live playback, bounce and the waveform. **Live (`useWorkstationAudio`):** audio regions get a fadeGain but no synth or Part. One-shot `ToneBufferSource`s (5 ms edge fades) start in absolute audio time from the Transport's own `start` event, are cut by `stop`/`pause` and `silenceAll`, and are re-anchored by `recomputeFades` while playing (seek, tempo edit, undo) and by the reconciler when a region's `audioKey` changes. The reference time is `max(now, last start)`, because a seek-while-playing restarts the clock one tick after now. Each scheduled span goes through `onNoteScheduled` so activity pruning keeps the track connected. **Bounce:** the same plan in the offline context, and audio onsets count toward the export start-trim. **Waveform:** `AudioRegionWave` draws the clip's stored peak overview through the region window and subscribes to the clip store itself.

**Storage (`voxClipStore.js`, Tone-free).** Same IndexedDB store as the photographed samples, ids `voxclip:<uuid>`, one 16-bit WAV record per 30 s (structured clones stay a few MB), meta written last. Its own WAV encode/decode (no `decodeAudioData`, synchronous and testable). The cache holds a native AudioBuffer plus peaks, and a fresh take is playable at once (cache seeded before the write). `.voxdaw`: regions carry only the clip id. A **downloaded** file carries the WAVs as `voxClips` (`voxSamplePack`, same pack/ingest paths as `voxSamples`). Additive — SCHEMA_VERSION not bumped.

**Leaving the Workstation.** Pages stay mounted, so a take already kept recording. New `VoxRecIndicator` pill on every other page: REC time, which mode, ■ stop, and back to the Workstation. It also shows the count-in, the save and a NOTES take's photo progress with Cancel. It reads a tiny external store (`voxRecStatus.js`) rather than Root state, because a Root re-render re-renders every mounted page. New **vox ↗** button in the transport. The RegionEditor shows only the effects tab for an audio track, and double-clicking an audio lane no longer creates an empty region.

**Known limits:** audio notes can't be edited (that's what NOTES takes are for); an input first patched mid-take is captured from that moment on; the master limiter isn't applied to the per-input tracks (same as photographs); deleting a take's tracks leaves its clip in IndexedDB (it's needed for undo); a tempo change after recording plays the audio at its original speed, so it drifts against the bars.

*Verified: production build compiles (no new warnings), 156/156 tests (17 new). `audioClipMath.test.js`: plain/split/looped/phased windows, windows sliding off either end of the clip, mute, a tempo change that moves but doesn't stretch; the accumulator keeps only played inputs from the start frame, folds mono, stores silence as nothing but plays it in place, and ramps the master gain. `voxClipStore.test.js`: WAV round-trip, a 70 s take stored as 3 segments and reloaded whole, an incomplete clip loads as missing, the region `audio` field through serialize/deserialize (junk dropped), and pack → wipe → unpack. Tone 15.1.22 source read to confirm Transport start/stop/pause event timing (ticks-setter seek emits stop+start at the next tick). **Not verified here (needs a browser — Dylan's ear test):** live playback and seeking of an audio region, and that the recording lines up with the backing.*

### [2026-10-17] Vox Phase 133 — Sequencer notes run their full length; no pops between notes

Gemini directive from Dylan's test of 132b (the photographed sound now works): (1) recorded sequencer notes ~20–25 % short, leaving a gap before the next; (2) a pop between consecutive notes, even when lengthened to touch.

**1. Lengths.** Notes were recorded at the gate length (80 % of a step). That's right for an ENVELOPED part, but on a rest-gated part (VCA resting open, the 132b case) the sound runs until the sequencer's next step: a following played step changes pitch, a REST mutes the VCO. Engine: the take tap now also emits `{ type: 'step', src, time }` on every 960 / chord-seq advance (REST included), and notes carry `src` + `stepSec`. Shell: steps are kept per sequencer, and after the probe, groups it flagged rest-gated get `off = nextStepOff(on, steps[src], on + stepSec)` (`voxTakePlan`, pure + tested). Taking the next step the sequencer ACTUALLY took means it's right under an external clock too, and the last note falls back to one step. Enveloped groups and the keyboard keep their real lengths.

**2. Pops.** Cause: a rest-gated photo note started as an instant jump from silence to a full-level, mid-waveform drone (its VCO gate switched with `setValueAtTime`, and opened at the pitch write, 30 ms before the gate). Each played-back note began with that step, so every join clicked. Fixes: (a) `VoxLoopSampler` floors each note's fade-in at **5 ms** (`VOX_MIN_FADE_IN`) — this also fixes photos already taken; (b) the photo VCO gate (`setGroupBus`) ramps 5 ms (`cancelAndHoldAtTime` first, so a ramp starts from the real level) and a sequencer group now opens at its GATE (`photoGate`), not at the early pitch write; (c) every photographed note ends on a baked 10 ms fade (`END_FADE_SEC`), so an unlooped note held to its end can't stop mid-waveform. The LIVE rest mute is unchanged (still instant).

*Verified: build clean, 139/139 tests (new: `nextStepOff` cases; the photo-session test checks the baked end fade and that a rest-gated note is present from its onset). `node` model of two back-to-back notes from a droning photo: the join's biggest sample jump is 0.066 with no fade-in (15× the waveform's normal 0.0043 step, an audible click) and 0.0046 with the 5 ms fade-in (indistinguishable from the waveform itself). **Dylan's ear test:** re-record the sequencer take: notes should touch with no gaps and play back with no pops; an OLD take (photo from before this phase) should also have lost its pops, though its lengths need re-recording.*

### [2026-10-16] Vox Phase 132 — Sequencer takes: the 960s and chord sequencers record too; every I/O input is its own track

**Hotfix 132b (2026-10-17) — sequencer takes fell back to the basic synth.** Dylan's test: notes recorded fine, but the track played `analog`. **Cause (my bug, two parts):** (1) The probe measured each input's noise floor with the probed group's VCOs already OPEN. The VCA's GAIN rests open, and a 960 gates such a patch only by muting its VCO on REST steps, so on that patch the "floor" WAS the group's own drone. The probe note never cleared it, the part "reached no input", and a sequencer-only take hit the `unrouted` path → notes kept on `analog`. (2) Even when routed, a droning part's photo notes would never end, because the photo never played a rest. **Fix:** every take group starts muted for the whole probe and sweep; `photoNoteOn` opens only its own group's VCOs (`${vcoId}bus`) at its note. The probe also checks whether the sound is still ≥ 25 % of its held level 2 s after the gate closes; such groups are **rest-gated** and each photo note ends with `photoMute` (the REST-step mute, as live), so their samples end cleanly (release 0.05 s). A third bug surfaced while testing: the floor was read after a FIXED 400 ms sleep, which can land before the capture chunk arrives (lookAhead + chunk latency) and read silence. It now waits until `store.end` covers the window (`waitFrames`). The probe's routing is logged to the console (`Vox take routing`). **New `voxFreeze.test.js`:** the real `openPhotoSession` driven against a simulated rack (8 kHz, 8 inputs, virtual timers): a droning 960 part on IN 1, an enveloped keyboard on IN 2, two chord voices sharing IN 5 and a free hum on IN 3. It asserts every route, that only the open-VCA part is rest-gated, that the hum is never a route, 25 notes per input in ONE pass, cleanly ending rest-gated notes, and kept envelope releases. Run against the Phase 132 probe logic, the same harness reproduces Dylan's failure (`seq-pitch-out → []`). *Verified: build clean, 136/136 tests. Still Dylan's ear test in the browser.*

Gemini directive ("Sequencer Recording Capture"). Dylan's calls: both sequencers in one phase, one track per source, and his refinement that **every I/O input becomes its own track**. What is mixed into one input (three chord voices through one VCF) is one sound and one track; separate paths into separate inputs are separate tracks.

**Capture (engine).** The take tap (`kbdNoteTapRef`, now an event object) also fires from every **played** step: `advanceSeq` (after the probability roll; gate length, the step's audio time) and `advanceChordSeq` (PLAY steps only; one note per patched voice). Events are per **voice group**, i.e. a VCO CV source jack. `takeGroupsFor(origin, hz)` finds every group whose pitch originates at a source, directly or through a quantizer / chord-seq cv-in → cv-out, and the pitch that group plays (`quantizeHzJs` = the worklet's maths minus its hysteresis; `snapToChordHz`; chord voices at their VCO's knob octave). The keyboard tap uses it too, so a keyboard → quantizer → VCO take records the quantized notes. It only runs while a take is recording. `hasTakeSources` replaces `isKeyboardPatched`.

**Photograph (`voxFreeze.openPhotoSession`).** The capture worklet now has 8 stereo inputs, one per `ioCh` I/O channel (post-fader, pre-master; the MASTER gain is applied afterwards; the limiter isn't modelled). **Probe:** one C4 per group, the other recorded groups' VCOs muted (`setPhotoGroupLevels`), measured per channel against that channel's own floor (≥ −54 dBFS and ≥ +6 dB over it). **Plan** (`voxTakePlan.js`, pure + tested): `assignChannels` → a track per reached input, photographed through its busiest group (ties: keyboard, then ROOT); `planPhotoPasses` → groups play together when none leaks into another's input, so it's normally one pass. **Sweep:** each pass plays every selected group on the same note and slices each input separately. Photo drivers (`photoNoteOn/Off/Gate`): keyboard via `keyboardNoteOn`; others write their VCOs' GlideBus directly and fire only ENVELOPE gate actions (a photo note never steps a sequencer or fires a drum). Free-running VCOs are NOT muted, because they may be FM/sync sources of the photographed voice. **Reuse:** exact `photoKey` = `rackHash|channel|group` (format 3); Phase 130/131 photos still play but are never reused. A probe that finds no route, a cancel or a failure all keep the notes (on `analog`); a silent input keeps a basic synth for that track only.

**Shell.** `finishVoxTake` → notes per group (clipped to the take; 960 notes > 20 cents off a key are counted for the toast) → probe → one batched track commit (one undo entry) → passes → per-input `saveSampleSet`. `VoxPhotoBanner` gained a probe phase.

*Verified: build clean (no new warnings), 134/134 tests. New `voxTakePlan.test.js`: chord voices into one input = one track through ROOT; 960 + keyboard on two inputs = two tracks; busiest part photographed with the keyboard winning ties; a split part lands on both tracks; leak-free parts share one pass, a leaking part gets its own; note de-dup. Instrument tests now cover photoKey reuse and format gating. `node` simulation of the 8-input capture worklet + store: contiguous frame-stamped chunks, per-input `lastLoud` / `peaks` / `slice` exact and independent (incl. an unconnected input and a stereo input), and the loop seam re-checked. **Dylan's ear test (browser only):** (1) a 960 bass → VCO → VCF → IN 1: notes match the steps, one track, photo sounds right; (2) chord seq ROOT/3RD/5TH → three VCOs → one VCF → one input: chords land as 3-note chords on one track; (3) 960 on IN 1 + keyboard on IN 2 in one take: two tracks, one ~2.5-min photo; (4) a 960 through a quantizer records the quantized notes; (5) Cancel during the probe keeps the notes.*

### [2026-10-16] Vox Phase 131 — Silent photograph with a progress banner; notes sustain past 4 s

Gemini directive, from Dylan's test of 130b: the photograph worked, but (1) it played all 25 notes out loud, and (2) take notes cut off at 4 s however long they were held or drawn.

**1. Silent, with progress + Cancel.** New engine node **`speakerGate`** (`Gain(1).toDestination()`): `seqMasterGate` used to go straight to the speakers and now goes `seqMasterGate → speakerGate → speakers`, with `voxBus` still tapping `seqMasterGate` BEFORE the mute. Its single writer is `setSpeakerMuted` (30 ms ramp each way, click-free), exposed on the Root bridge. `freezeVoxPatch` mutes at the start of the sweep and unmutes in its `finally`, so cancel, error and unmount all restore the speakers. I checked that every audible Vox path reaches the speakers through `seqMasterGate` (the only other `Destination` connections are gain-0 keepalives). New **`VoxPhotoBanner.jsx`** (+ module CSS, theme tokens only): `Photographing Vox patch N… 12/25`, a progress bar, `about m:ss left` (measured seconds-per-note × remaining; 6.5 s/note before the first finishes), and **Cancel** (aborts → the existing path: instrument deleted, track back to `analog`, notes kept). Its 1 Hz tick re-renders only the banner.

**2. Sustain loops.** **No longer hold** (16 s would mean a ~9-minute photograph); instead each steady note gets a loop. `bakeSustainLoop` (pure) checks [1.5, 3.7] s of the 4 s hold: if the two halves' RMS are within ≈ ±3 dB and above −54 dBFS, it marks that window as the loop and **bakes an equal-power crossfade into the buffer** (the last 0.3 s before loopEnd blends into the 0.3 s leading into loopStart), so the wrap is seamless for any waveform. Decaying notes (plucks) and silence get no loop and play as before. Loops are stored per note (`loop` on the customSampleStore note record → cache `loops`; read/write-WAV + `.voxdaw` pack carry them; junk loops are dropped by `cleanLoop`). **`VoxLoopSampler`** (synthFactory) is a `Tone.Sampler` subclass whose `triggerAttack` is a copy of Tone 15.1.22's, with the loop set **before** `start()` and no scheduled end for looped notes. Why not set `source.loop` after a normal attack: Tone's loop setter calls `cancelStop`, which cancels gain events after start, including the fade-in ramp's target, so any attack > 0 would leave the note stuck at gain 0. It relies on the PRIVATE `_findClosest`/`_buffers`/`_activeSources` (re-verify on a Tone bump, with the ghost-note fix); if they're missing it falls back to the plain Sampler attack. Still a real `Tone.Sampler`, so the ghost-note fix, silenceAll, sampler glide (which no longer truncates at buffer end) and bounce all apply. **Reuse gate:** the def gained `format` (2 = looped); `findVoxInstrumentByRackHash` skips format 1, so a Phase-130 photograph keeps playing but an unchanged rack is re-photographed once.

*Verified: build clean (no new warnings), 123/123 tests (new: loop round-trip through save → pack → wipe → unpack → cache, junk loops dropped at prime, format-1 photos never reused). `node` simulation of `bakeSustainLoop` on the real source: a steady two-partial tone with LFO wobble loops at [1.5, 3.7]; the seam step is 0.005, below the signal's own max sample step of 0.014 (the raw un-crossfaded seam would be a 0.47 jump, a loud click); the decaying pluck, silence and a too-short buffer get no loop; the mono path matches stereo. **Dylan's ear test (browser only):** the photograph is silent, with the banner counting and Cancel working; a note held or drawn 10 s keeps sounding with no click every ~2 s; a pluck patch still fades on its own; speakers come back after the photo and after a cancel.*

### [2026-10-16] Vox Phase 130 — Record a take from the Vox keyboard; the patch becomes an instrument

**Hotfix 130b (2026-10-16) — every photograph failed.** Dylan's first test: the note capture worked, but the photograph failed and the take fell back to `analog`. **Cause (my bug):** `freezeVoxPatch` built its capture node with `new AudioWorkletNode(rawContext, …)`. `rawContext` is a standardized-audio-context wrapper, so the native constructor rejects it, and SAC's `connect()` refuses foreign nodes anyway. This is the quantizer's documented "SAC Compatibility" lesson, and every other worklet in the codebase uses `Tone.context.createAudioWorkletNode`. Fixed to use that; failures now also `console.error` the real error, not just the toast. The rest of the pipeline was audited and is unchanged: voxBus is the same tap the old audio take recorded from, native AudioBuffers into Tone.Sampler are the Phase 157 path, and the slicer was verified by simulation. *Verified: build clean, 121/121 tests. Still Dylan's ear test (the photograph only runs in a browser).*

Gemini directive ("Vox Modular to Workstation Freeze & Independent Instrument Bounce"). **Diagnosis first:** the old take already *was* audio (knob turns after recording couldn't change it). Its real faults were that the audio was pinned to the bar it was recorded at (dragging a clip didn't move the sound; trim and fades were ignored), skipped the track's volume/pan/mute/FX, and lived only until a reload. After that only the pitch-detection transcription was left, playing on the track's default synth (the "falls back to a default synth" report). **Dylan's call:** the keyboard-take model — record what was *played* as notes, keep the sound as an instrument. Keyboard only for now (sequencer-driven takes later), one photographed note every 3rd semitone, 4 s hold, and samples packed into downloaded `.voxdaw` files.

**How it works.** ● MODULAR → 1-bar count-in from the playhead's bar → the take records every note the engine plays from the 953 (new `kbdNoteTap` inside `keyboardNoteOn/Off`, stamped at the gate's own `Tone.now()` → `Transport.getTicksAtTime`; exact keys, timing and velocity, no pitch detection). Stop → `finishVoxTake` adds a new track `Vox take N` (one region, one undo entry). Then `freezeVoxPatch` photographs the patch in real time: it plays 25 keyboard notes (C1–C7, every 3 semitones) at full velocity through the live rack, holds each 4 s, and records `voxBus` with an inline AudioWorklet (lossless and sample-accurate — Tone.Recorder is lossy opus with an unknown start). Each note is cut from its own onset (no threshold scan) to where its release goes quiet (−60 dBFS for 0.25 s, cap 4 s). Glide is suspended during the sweep, playback is blocked, and the ● button cancels. Stereo is stored only if the patch is stereo. The sampler's release is the median measured tail. The result is a `vox:<uuid>` instrument `Vox patch N` (`voxInstruments.js`; samples in `customSampleStore` under the same id) — a real `Tone.Sampler` in `makeSynth`, so the ghost-note fix, sampler glide, audition and bounce all apply unchanged; `synthKeyFor` treats it as always-sampled. A take on an **unchanged rack** (FNV of `readRackStore()`) reuses the last photograph instead of taking a new one. A failed or cancelled photograph keeps the notes on `analog`.

**Files.** `voxSamplePack.js`: `withVoxSamples` adds base64 WAVs (`voxSamples`) to BOTH download paths (Workstation export, dashboard kebab), and `ingestVoxSamples` runs on all three file-read paths (load, import-as-group, dashboard import) before deserialize, writing the sets and stripping the key. The save payload, IndexedDB record and preview hash carry only the small `voxInstruments` defs. Additive — SCHEMA_VERSION not bumped. **Removed:** `hasAudio`, `audioBuffersByRegionId`/`audioPlayersRef`, the Tone.Recorder take, `transcribeAudio.js`, and bounce's `audioBuffers` option. Bridge: Root now hands the Workstation one `getVoxApi()` getter.

**Known limits:** sounds only from keyboard-played patches; a note held past 4 s runs out of photograph; pitch/mod wheel, glide between notes and velocity-dependent brightness are frozen at one full-strength hit (velocity still sets loudness); a free-running LFO is captured at whatever phase it had. The photograph takes about 2–3 minutes, during which the synth is heard playing each note.

*Verified: production build compiles, the only new lint warning fixed. All 121 tests pass, including 9 new ones (`voxInstruments.test.js`): registry ids/naming, rack-fingerprint reuse lookup, project def round-trip, no new key on non-vox projects, pack → wipe store → unpack gives byte-identical WAVs and a playable set, malformed sets skipped. A `node` simulation of the capture worklet + slicer: chunks contiguous and frame-stamped, slices sample-exact, the release-end finder correct. **Not verified here (needs a browser — Dylan's ear test):** the real sweep timing, and whether the photographed sound matches the live patch.*

### [2026-10-11] Vox Phase 129 — Patch the 7TH jack to get a 7th chord

Gemini directive ("Chord Sequencer 7th Interval Bug Fix"). **Diagnosis first — the directive's premise was wrong:** the interval tables were correct (dom7/min7 = 10, maj7 = 11). On a 3-note step (MAJ/min/sus4) the 7TH jack was *designed* (Phase 91) to output root + 12, and Phase 94's per-VCO octave snap folds that onto the root, so a VCO on 7TH doubled the root on every step not set to maj7/min7/dom7. The default progression is all triads, so that's what Dylan heard. He confirmed it, then asked to redesign it modular-style.

**New design (Dylan's call):** chord types are qualities only — `MAJ · min · dom · sus4 · dim` (`maj7`/`min7` removed; `dom` kept as the base quality that adds a ♭7 instead of a maj7). The **7TH jack always carries the quality's own 7th**, and **any cable out of 7TH makes it a 7th chord everywhere**: the quantizer's chord scale, the cv-in snapper, the QNT EXT label and the step chips (`maj7 / min7 / dom7 / 7sus4 / dim7`). Engine: `CHORD_QUALITIES` + `chordTones` / `chordLabelKey` / `seventhPatched` replace `CHORD_VOICE_INTERVALS` and the chord keys in `SCALE_DEFS`. Old saves: `CMAJ7`/`CMIN7` steps load as `MAJ`/`min`, and the 7TH jack gives them the same 7th as before. **Behaviour change:** with 7TH *unpatched*, a quantizer driven by a `dom` (or old maj7/min7) step now snaps to the triad only, where it used to include the 7th.

*Verified: production build clean, no new warnings in VoxShell/useVoxAudio. `node` check reads the real tables from source: every quality's 7TH note and its tones with and without the cable are correct; legacy types map to the right triad + 7th; `chordTones` returns the same array each time (the quantizer's change-check depends on it); `seventhPatched` tells `chordseq` from `chordseq2`. **Dylan's ear test:** put ROOT/3RD/5TH/7TH into four VCOs on the default progression. You should hear Am7 → Fmaj7 → Cmaj7 → Emaj7, with the step chips reading min7/maj7, and no doubled root. Pull the 7TH cable and the chips go back to min/MAJ. Also check that **7sus4** fits on its step chip (it's the longest label, 5 characters).*

### [2026-10-07] Vox Phase 128 — VEL SENS: firm MIDI hits reach full

**Confirmed by Dylan (2026-10-11):** hard MIDI hits now open envelopes and filters all the way, softer touches keep their dynamics, and VEL SENS at 0 gives the exact legacy behaviour.

Gemini directive ("Keyboard Velocity Sensitivity Scaling"). **Diagnosis first:** the engine was already correct — velocity is linear (`d2/127`), an envelope peaks at it, and at 127 a fully-closed VCF with ENV AMT max opens to 20 kHz. Dylan's mouse test confirmed it (mouse = velocity 1, much brighter than his hardest MIDI hit). The real cause is the exponential cutoff: each missing bit of velocity costs a lot of brightness (peak 20·1000^v — 102/127 peaks at 5.1 kHz, 80/127 at 1.6 kHz), and real keyboards top out ~100–110 on a hit that feels hard.

**Directive corrected:** "increase the velocity gain" would push envelopes past 1 (VCF beyond its range, VCAs past unity → clipping). Instead a bounded **curve**, `velCurve(v, k) = min(1, v/top)^pow` in `KeyboardModule.jsx`, `top` 1 → 0.75 and `pow` 1 → 0.5 as the new **VEL SENS** knob goes 0 → 1. k = 0 is linear = the pre-128 behaviour exactly; output always 0..1 and ordered (soft stays softer). Applied **once at the MIDI input** (`handleMidiMessage`), so envelopes (GATE + TRIG), KICK velocity and the VEL jack all see it; mouse / QWERTY send 1 and are unaffected at every setting. **Default = 1 (all the way up, Dylan's call)**, also for racks saved before the knob existed. Persisted under `kbd` (so, like the other keyboard knobs, not undoable). Knob sits after KEY PAN in the non-wrapping control strip.

At VEL SENS max (cutoff 0, ENV AMT max): hit 30 → peak 965 Hz (was 102) · 64 → 5.8 kHz (650) · 80 → 11.2 kHz (1.6 k) · 95 and up → fully open (3.5 k at 95 before).

*Verified: production build clean, no new warnings in KeyboardModule. `vel128.mjs` (scratch) reads the real `velCurve` from source: k = 0 identical to linear for all 127 velocities; bounded (0, 1] and monotone at k 0 / 0.3 / 0.7 / 1; full hit = exactly 1 at every setting. **Dylan's ear test:** Gemini's patch (KBD GATE → ENV → VCF ENV, cutoff min, ENV AMT max) — a hard hit should now be as bright as a mouse click, a soft hit clearly darker; turn VEL SENS to 0 and it behaves like before; check the knob sits on the keyboard strip without crowding.*

### [2026-10-06] Vox Phase 126 — Pick up a cable end and re-plug it; edge auto-scroll while patching

**Confirmed by Dylan (2026-10-06):** repatching from the boot keeps the far end seated, off-target drops snap back, pressing a jack still starts a new cable, edge auto-scroll reaches off-screen modules.

Gemini directive. Phases 124–125 committed (`1ba5fa7`) after Dylan confirmed smooth scrolling.

**Directive corrected on one point.** "Click near where a cable enters a jack → pick up that end" collides with how a jack already works: **pressing a jack always starts a NEW cable**, even when one is already seated — that is the only fan-out gesture (one output → several destinations). Taken literally, grabbing at the jack would have removed it. So the grab handle is the **plug's rubber boot and the first ~30 layout px of cable hanging below the jack** (an invisible `rect`, x ±8, y +3…+33 from the jack centre; endpoint tangents are vertical by construction). The jack's upper half still starts a new cable; the cable body still deletes on click.

**Repatch semantics (`VoxPatchContext.grabCableEnd`):**
- Grabbing pulls the plug: the cable leaves the list and its audio disconnects immediately (real hardware), **with no persistence write**. The drag then runs from the still-seated end (`fromJackId` = anchor) in the cable's own colour.
- Drop on a jack → one new cable anchor→jack + **one** `onCablesChanged` = **one undo step** for the move. A moved cable keeps its colour and does not advance the new-cable palette.
- Drop in empty space, back on its own jack, or onto a duplicate → `putBack` restores the original cable object exactly (audio reconnected, no persistence write). A slip of the mouse cannot lose a cable. (Unplugging entirely is still a click on the body.)
- The handle carries `data-jack-id`, so the camera's `isInteractive` guard never turns a grab into a pan, and a drop onto another cable's boot lands on that jack.

**Edge auto-scroll:** while a cable end is in hand, within 56 px of the rack viewport's edge (the shell insets fit() uses: 16 px sides, 44 px top, 16 px bottom) the camera pans toward it — speed rises linearly to 18 px/frame (~1000 px/s) at the edge and stays full past it, so the pointer can leave the window and keep scrolling. The in-hand cable is redrawn each panned frame (its anchor moves with the rack, the cursor doesn't). New `cameraApiRef.panBy(dx, dy)` from VoxShell's camera (same clamp + apply + transient promotion as a drag-pan; returns false when nothing moved, so an unpannable or end-stopped rack costs nothing) — **prop-drilled into PatchCableOverlay, not put in VoxPatchContext** (that context owns cable state only — the standing rule). At z = 1 the rack fits the window's width (Phase 125), so auto-scroll is vertical unless zoomed.

*Verified: production build clean, lint count unchanged across all Vox files (45 → 45). A temporary Jest + Testing Library test drove the **real** `VoxPatchProvider` (6/6, deleted after): grab → drop on a new jack (other end stays seated, colour kept, one removal + one add to the audio bridge, exactly one persistence write); grabbing either end anchors on the other; cancel restores the identical cable with no persistence write; dropping on its own jack or a duplicate restores; palette rotation unaffected by moves; a second grab while one is in hand is ignored. Edge-speed table checked (0 outside the zone, linear to 18 px/frame, full past the edge). **Dylan's hand test:** grab a plug's boot just below a jack and move it to another jack (the far end must stay put; ⌘Z puts it back in one step); let go over empty faceplate — the cable returns; press a jack that already has a cable — a new cable still starts; click the middle of a cable — it unplugs; drag a cable toward the bottom/top edge — the rack scrolls.*

### [2026-10-06] Vox Phase 125 — The real cause of "lag grows with every module": fit() flip-flopping every frame

Phase 124 did not fix it (Dylan: still laggy, powered on AND off). Instead of a third guess, Dylan recorded a **Chrome DevTools Performance trace** on his Retina Mac (`Vox Modular Lag Test (Lights On).gz`, 40 MB gz / 706 MB JSON, `hostDPR: 2`), parsed here by a line-streaming node script (V8 cannot hold the whole file as one string).

**What the trace showed (24.5 s recording window):**
- GPU process main thread **busy 100 % of the time**; 2 804 `DroppedFrame`s vs ~360 presented; GPU tasks up to 326 ms.
- Renderer main only 20 % busy — but just **88 main frames in 24 s** (3.6 fps), each with a `Commit` (up to 653 ms), a full `#document` / `HTML` **Paint**, ~35 Paint events per frame, 14 451 RasterTasks (29 % of a raster worker) feeding the GPU.
- `fit()` ran **88 times — once per main frame**.
- The cabinet's painted size **alternated every frame** between two layouts: 4690×5636 and 3730×7087 device px = **2345×2818 and 1865×3544 CSS px**, 44 + 44 times in strict alternation.

**Mechanism — the Phase 55 two-candidate-width trap, unconditional.** `fit()` was height-fit floored at fit-width, with width compensation `width = availW / s0`. Dylan's viewport was **1124×1722** (portrait-ish — DevTools docked beside the page may have contributed), so height-fit beat the floor and the compensation **squeezed the layout below the 3010 px design width** to fill the height. The expansion row (`flex-wrap`) and the squeezed modules' own wrapping rows re-wrap at a narrower width → taller natH → smaller height-fit → wider layout → shorter natH → … forever, each lap a full relayout + repaint of the whole rack. The built-in rack alone has no width-sensitive wrapping, which is why it stayed stable and why "even one added module" set it off. Phase 60a's "below the floor the layout width is pinned, so wrapping cannot oscillate" only held when height-fit LOST to the floor — i.e. landscape windows.

**Fix:** `s0 = min(availW / FLOOR_LAYOUT_W, 1)` — **always fit-width**; the layout width is a constant 3010, so natH can no longer feed back into the scale. A window taller than the rack leaves empty space below (top-anchored by `clampPan`); taller racks pan as before. On the usual 1512×945 window the scale is 0.4917 vs 0.4919 — within a pixel. Comment in `fit()`: never reintroduce a height-driven layout width.

**Phase 124 stays** (plain-alpha lamp: identical look, strictly cheaper) but was not the cause. Also seen in the trace, not ours: ~117 000 timer fires of a function `init` from a script with no URL on the main thread (~2 % CPU) — almost certainly a browser extension; harmless here.

*Verified: production build clean, lint count unchanged (44). A node simulation of the fit loop with the trace's own sizes reproduces the old rule's endless flip (≈2329×3544 ↔ 1852×2818, vs the trace's 2345×3544 ↔ 1865×2818) and shows the new rule settling at 3010 wide on the first pass. **Dylan's test:** reload, add several modules, scroll — smooth, in a tall window too; and a new DevTools trace should show `fit` running only on real window/content changes.*

### [2026-10-05] Vox Phase 124 — Scroll lag that grows with every added module: the rack-wide blend overlay

Dylan (after confirming Phase 123, committed `f787c45`): adding even one module — VCO or library — made scrolling noticeably choppier, quickly getting worse; he suspected Phase 109's cause (a panel missing its own GPU layer).

> **Outcome (2026-10-06):** did NOT fix Dylan's lag — the real cause was fit() oscillation, Phase 125. The change itself is kept (identical look, cheaper).

**Not a missing layer.** Every added module renders through the same `.module` element as the built-ins, which carries the Phase 61d `will-change: transform`; the expansion-row slot adds no paint of its own.

**What does scale with each module:** the studio-lamp `.lightOverlay` — `position:absolute; inset:0` over the WHOLE cabinet with **`mix-blend-mode: screen`**. A blend mode forces the compositor to render everything beneath it (the whole rack, every module layer) into an offscreen surface and blend against it, every frame of a camera pan, at Retina density — so its cost grows with rack area, i.e. with every module added. Two diagnostic questions to Dylan pinned it: **laggy with POWER off too** (so not the Phase 61 culling manager — it is dormant unpowered) and **smooth in LIGHTS OUT** (which `display:none`s this overlay — consistent with the long-standing "lights-out is smooth" observation from Phases 61/109).

**Fix:** plain alpha instead of `screen`. For a near-white light the two are the same equation — screen `Cb + a·Cs·(1−Cb)`, normal `Cb + a·(Cs−Cb)`, equal at Cs = 1. With the lamp colour (255,253,246) at its peak alpha 0.13, the worst difference over every backdrop level is **0.00 / 0.26 / 1.17 of 255** (R/G/B) — invisible. Comment in the CSS: **never put a blend mode on a rack-sized element.**

**Watched, not changed:** the Phase 61 culling manager re-checks its 2500 px size gate whenever modules are added, and when it engages (powered racks only) it toggles `content-visibility` while the camera moves — the churn Phase 61b measured at p95 83 ms. It is not the cause here (lag persisted unpowered), but if a large *powered* rack still pans worse than the same rack unpowered after this fix, that is the next suspect (render everything while the camera moves, re-cull once idle).

*Verified: production build clean; colour equivalence computed over all 256 backdrop levels per channel. No headless browser here, so the performance result is **Dylan's test on his Retina Mac**: add several modules, scroll with lights ON (powered and unpowered) — should now feel like the default rack did; the lamp glow should look unchanged.*

### [2026-10-05] Vox Phase 123 — FOLD can go to clean

Dylan confirmed Phases 121–122 by ear and on screen (jack row fits; SYM silent with no input; no choking; smoother highs; SYM CV sweep) — committed as `c58e19b` — and asked for the deferred item.

**Problem:** the curve `sin(4π·d·x)` first folds a full-level input at d = 1/8, and the FOLD knob started at d = 0.2 — so the minimum already folded ~twice per half-cycle (**45 % THD at FOLD 0**). Simply lowering the drive is not enough: below the first fold the curve's output level falls with d (a unit peak comes out at sin(4πd)), so "clean" would also mean "quiet".

**As built:**
- **Knob map (`foldDriveFor`):** the bottom quarter sweeps d exponentially from 0.02 to 0.4 (where the old map stood at 25 %); **from 25 % up it is the original linear map exactly**, so every saved FOLD ≥ 25 % — including the 0.35 default — is unchanged. 0–15 % = clean → warm saturation, 15–25 % = the first folds.
- **Level makeup (`folderMakeup`)** = `1/sin(4πd)` below the first fold (capped at d = 0.02), 1 from it up. Small signals pass at `4πd/sin(4πd)` ≈ unity, so it is clean and level-true at **any** input level.
- **Makeup runs at audio rate:** the drive is now ONE signal — `DriveSig` (knob, sole writer) + FOLD CV summed in `DriveSum` — feeding both the pre-gain (`Drive`, intrinsic 0) and `MkShaper` → `Mk.gain` after the fold. A JS-written makeup would have left a FOLD CV that opens a low FOLD up to 12 dB too loud; measured with CV now: RMS 0.71–0.86 across CV 0…1.
- **SYM thump regression caught before shipping:** the makeup also multiplies the DC that an offset leaves after the curve, so a quick SYM turn at FOLD 0 thumped **0.70 vs Phase 122's 0.17** through the DC blocker (simulated, 50 ms knob ramp). The offset (SYM + SYM CV) is now scaled by `1/makeup` (`InvMkShaper` → `BiasScale.gain`), making the post-curve DC `m·sin(4π·b/m) ≈ sin(4π·b)`: thump back to 0.09 / 0.18 / 0.36 vs Phase 122's 0.09 / 0.17 / 0.41. Exactly 1 from the first fold up.
- The screen preview uses the same map, makeup and offset scaling (clamped to the glass).

*Verified: production build clean, lint count unchanged (44). `fold-verify123.mjs` (scratch, 16 checks — sample-level model incl. Tone's WaveShaper sampling for all three shapers): FOLD 0 THD 45 % → **0.26 %** at full level and clean at 0.25 level, both within 0.2 dB of the input; **FOLD ≥ 25 % identical to Phase 122 at every SYM** (max diff < 1e-6); distortion grows monotonically through the new low range; SYM-turn thump no louder than Phase 122; FOLD CV from FOLD 0 never jumps level; wiring. `fold-verify122.mjs` re-run (13/13) — one text check updated because the DC blocker now follows the makeup stage by design. **Dylan's ear test:** FOLD fully down with SYM centred — a VCO should sound like itself; turn FOLD slowly up — warmth, then the first folds, then exactly the old character from a quarter-turn on; turn SYM quickly at FOLD 0 — no thump; an LFO into FOLD CV from FOLD 0 — the folds bloom without a volume jump.*

### [2026-10-05] Vox Phase 122 — Wavefolder audit: no DC push, no choking past the edge, oversampled, SYM CV

Standard module-perfection checklist on FOLD (Phase 68c). **Checked and correct:** jack wiring, FOLD CV summing onto the knob's drive gain (sample-accurate), fixed panel. **Found and approved by Dylan (all four + SYM CV):**
1. **DC offset from SYM.** An offset before an odd curve leaves an offset after it — with **no input at all** the output sat at `sin(SYM·4π)`: 0.59 of full scale at SYM 0.55, **0.95 at 0.6**, swinging back through 0 at 0.75. A constant push into the next module (a VCA or VCF sees a phantom "always on" signal), lost master headroom, thumps as SYM moved. Same family as the WaveShaper-origin rule (memory: shaper fed silence emits `curve(0)`), except here the offset is deliberate and must be removed *after* the curve.
2. **FOLD never reaches clean** — at minimum a full-level input still folds ~twice per half-cycle. *Deferred to Phase 123* (its own ear round — it changes low-FOLD timbre).
3. **Choking past the edge.** A WaveShaper clamps its input to ±1 and the curve ended there (`sin(4π)` = 0), so drive + SYM + CV past ±1 went **flat-silent** for that part of the wave instead of folding further: 33 % of every wave at FOLD max + SYM max, 50 % with CV on top.
4. **Aliasing** — folding creates harmonics far past Nyquist with no oversampling.

**As built (`addModule('folder')`):** `In → Drive → BiasSum (+ Bias + SymCv) → Norm (1/FOLDER_RANGE) → Shaper → DcBlock → Out`.
- **Wider curve, identical shape:** the curve is `sin(x·FOLDER_RANGE·4π)` over the shaper's ±1 with `Norm` = 1/4 in front, i.e. the old `sin(4πx)` for |x| ≤ 1 (max difference = interpolation only) with 4× more room. Full knob + both CVs at ±1 reach 2.5 — always inside. 8193 points (odd → x = 0 exact; 512 per sine cycle).
- `Shaper.oversample = '4x'`.
- **DC blocker:** 2nd-order 10 Hz highpass after the shaper (−0.26 dB at 20 Hz, −0.02 dB at 40 Hz, nothing above).
- **SYM CV jack** (`-sym-cv`): ±1 V = the SYM knob's full ±0.5 travel, summed into the offset.
- Removed the unused scope analyser + `getFolderScope` (the screen has drawn its shape from the knobs since the still-preview change); the preview's maths is unchanged and is now *truthful* past ±1, where the old engine went flat but the preview kept folding.

*Verified: production build clean, lint count unchanged (44). `fold-verify122.mjs` (scratch, 13 checks — Tone's `setMap` sampling + the ±1 clamp + linear interpolation modelled): same curve within ±1; silence → exactly 0; flat-silent share at FOLD max + SYM max 33 % → 0 % (39 % / 50 % with CV → 0 %); full knob + both CVs fit the curve; DC removed while bass above 40 Hz is untouched; 4× oversampling, DC blocker order and the SYM CV jack wired; old analyser gone. **Panel check for Dylan:** the jack row gained a 4th jack (SYM CV) in the 300 px slot — confirm it stays on one line. **Ear test:** SYM off-centre with nothing playing — no thump when turning SYM; FOLD max + SYM max — keeps folding instead of choking; high notes through FOLD sound smoother; an LFO into SYM CV gives the moving West-Coast timbre.*

### [2026-10-05] Vox Phase 121 — BBD: feedback can no longer sing on its own; the sweep no longer sticks at the bottom

Dylan confirmed Phase 120 by ear, had Phases 111–120 committed (`b7e7efe`), and asked for the two BBD fixes from the audit parked on 2026-10-05.

**1. High-FEEDBACK self-oscillation.** Loop small-signal gain = FBK × 1.2 (the `tanh(1.2x)` slope at 0) × the peak of the two Q-1 biquads in the loop (TONE lowpass × 120 Hz highpass, each bumping ~+1.25 dB at its corner): **1.28 at the old 0.9 clamp** — from FBK ≈ 0.72 a comb peak grew until the tanh held it, a steady tone that outlived the input. **Fix:** `bbdFbFor(feedback, toneHz)` keeps the knob's mapping exactly up to loop gain 0.8 (**unchanged up to FBK 57 %** at every TONE) and eases toward 0.9 above it. The ceiling uses the **real** filter peak for the current TONE (`bbdLoopPeak` — exact digital RBJ magnitudes at the live sample rate, scanned on each FBK/TONE change; verified never optimistic against a brute-force grid at 44.1 and 48 kHz). FEEDBACK has no CV input, so a knob-domain limit is complete. Max loop gain now **0.900**.

**2. The sweep stuck at the bottom — and the cause was deeper than the audit said.** The audit blamed the hand-built return loop; reading Tone's source while fixing it showed **`Tone.Chorus` (a `StereoFeedbackEffect`) carries its own permanent feedback cycle** (`_merge → _feedbackSplit → _feedbackL/R → _feedbackMerge → _split → delays`), wired even at feedback 0. Web Audio clamps every DelayNode in a cycle to ≥ 1 render quantum, so the default sweep (1.78–5.33 ms) sat flat at 2.67 ms (48 kHz) / 2.90 ms (44.1 kHz) for **33–38 % of every cycle**, regardless of FEEDBACK. Two parts:
- `detachToneChorusFeedback` cuts Tone's internal return edge (`_feedbackMerge.disconnect()`) once at construction, static + every dynamic BBD. We never used Tone's internal feedback (kept at 0), so there is no audible change from this alone. **PRIVATE Tone API**, verified on 15.1.22 like the Sampler `_activeSources` fix — a no-op if the field disappears (the clamp would simply return); re-verify on any Tone.js bump.
- `setBbdReturn` keeps OUR return edge (`FbDly → chorus`) connected **only while FEEDBACK > 0**: connect while the Fb gain is still ~0 then ramp; ramp to 0, then cut the edge 120 ms later if FEEDBACK is still 0 (the Phase 141 mute-pruning pattern — click-free both ways). With FEEDBACK at 0 there is no cycle and the sweep has its full range. With FEEDBACK up, the clamp is inherent to any feedback flanger in Web Audio and remains.

*Verified: production build clean, lint count unchanged (44). `bbd-verify121.mjs` (scratch, 48 checks): peak estimate never optimistic (21 TONE positions × 2 sample rates); max loop gain 1.28 → 0.900; knob unchanged up to 57 %; default-sweep floor time 33 % / 38 % → 0 % with FEEDBACK at 0; the internal-loop cut is applied to the static and dynamic BBDs; the return edge is only cut if FEEDBACK is still 0 when the timer fires; timers cleared on removal + unmount. The cycle clamp itself cannot be observed outside a browser — **Dylan's ear test:** FEEDBACK at 0, short DELAY, DEPTH up — the swoosh should travel further and stop "parking" at the bottom of each sweep; FEEDBACK all the way up — strong resonant flanging that stops when the sound stops (no lingering whine); move FEEDBACK between 0 and a little — no click.*

### [2026-10-05] Vox Phase 120 — CHRONOS: TIME CV scales with the time (option D — the CHRONOS series is complete)

Dylan confirmed Phase 119 by ear ("completely eliminated the space gun sweep… TIME CV still works perfectly for intentional tape-warp effects") and asked for option D, which he had accepted would change existing TIME CV patches.

**Problem:** TIME CV had a fixed depth of ±0.15 s for ±1 V in every zone. At mid-zone that is **±1580 %** of a MICRO echo (9.5 ms — a CV could only slam it to the floor and ceiling), ±164 % of MINI (92 ms), and only **±16 %** of MACRO (0.92 s, barely audible).

**Fix:** ±1 V now moves the echo by **±25 % of its current time** (`CHRONOS_TIME_CV_FRAC`) in every zone and in SYNC — MICRO ±2.4 ms (chorus/flange wobble), MINI ±23 ms, MACRO ±0.23 s. Because the depth depends on the time, **each tap owns its own CV depth** (`TimeCvDepthA/B`, replacing the shared `TimeCvDepth`), and `chronosSetTime` writes a tap's depth together with its time **while that tap is silent** — a crossfade never makes the audible tap's CV term jump. The tempo-ramp glide path carries the active tap's depth along with its time. Above the 8 s line Web Audio clamps the delay to `maxDelay` (silent clamp, no error); CV pushing below zero clamps to the in-loop minimum, as before.

*Verified: production build clean, lint count unchanged (44). `chronos-verify120.mjs` (scratch) drives the real `chronosSetTime`: the idle tap's CV depth = 25 % of its new time and is written before it fades in; the audible tap's depth is untouched during a swap; a tempo-drift glide carries the depth; each tap wired to its own depth; the old fixed node is gone. Re-ran the whole CHRONOS series: 116 (11 021), 117 (457), 118 (21), 119 (26) all pass — two Phase 118 checks and one Phase 119 check were **text matches on code that Phases 119/120 deliberately restructured** (`writeChronosTime` → `chronosSetTime`; `TimeCvDepth` → per-tap), updated to assert the same behaviour against the new structure. **Dylan's ear test:** an LFO into TIME CV in MICRO should now give a gentle chorus/flange wobble instead of slamming; in MACRO the same LFO should give a clearly audible tape wobble; switching ZONE / SYNC / TIME while the LFO runs should stay click-free.*

### [2026-10-05] Vox Phase 119 — CHRONOS: time changes crossfade instead of warping (the "space gun" sweep)

Dylan confirmed Phase 118 by ear, then reported a sound present **since CHRONOS shipped**, louder now that SYNC/ZONE make big jumps routine: every TIME / ZONE / SYNC change made *"a 'space gun' laser sweep"*, *"even more aggressive and loud when Stereo mode is active."*

**Mechanism (his words pointed straight at it — the Phase 72–86 lesson):** every time change glided the delay lines' read point with `setTargetAtTime` τ 50 ms. A delay's playback speed is `1 − d(delay)/dt`, so a glide **is** a pitch bend of everything already in the buffer: 250 → 500 ms peaked at **−4×** (the buffer playing backwards at four times speed), 30 → 500 ms on a ZONE change at **−8.4×** — a laser "pew", re-warped on every feedback pass. In STEREO both sides swept at slightly different times (HALO's R offset) and cross-fed, hence "more aggressive". The Phase 68 design called this varispeed a feature; for knob/zone/sync changes it was the bug.

**Fix — two taps and a crossfade (the "buffer crossfading" Dylan asked about).** Each side now has two `Tone.Delay` taps on the same input (`Delay${S}` / `DelayB${S}`, levels `XfA${S}` / `XfB${S}`). `chronosSetTime` (module-level, sole writer of every tap's base time and the four Xf gains) sets the **silent** tap to the new time instantly and crossfades to it over 60 ms — the echo jumps cleanly to its new position with **no pitch movement**.
- **Linear** fade (gains sum to 1), so the loop gain never exceeds the Phase 116 bound mid-fade (equal-power would peak at ×1.41).
- **One fade at a time**: requests during a fade park in `st.target`; the newest runs when the fade ends (60 ms + 25 ms margin), so a fast drag steps through settled positions and always lands on the last value.
- Scheduled at **`Tone.immediate()`, not `Tone.now()`** — `now()` adds the context lookAhead (0.1 s; 0.2 s on reduced quality), which would start each ramp *after* the wall-clock timer had expired and re-aim a still-audible tap.
- **Tiny changes (≤ 0.5 %) still glide** on the active tap — that is the tempo-follow tick tracking a tempo RAMP (Workstation automation), where following the ramp is a gentle, correct speed change and a crossfade per frame would be worse.
- **TIME CV still warps** — it is connected to both taps' delayTime, so it survives a crossfade; tape-skid via CV is the deliberate use.
- Identical requests (REPEATS/COLOR/MIX re-send the whole param set) are no-ops. Pending fade timers are cleared on module removal and unmount. The ring display reads the audible tap's time.
- Cost: one extra Delay line per side (memory ~2× the Phase 118 8 s buffers per instance; CPU negligible).

*Verified: production build clean, lint count unchanged (44). `chronos-verify119.mjs` (scratch, 26 checks) drives the **real** `chronosSetTime` against a fake clock/timers/param recorder: a 30-step fast drag ends exactly on the last value with throttled fades; fades never overlap; a tap is only re-aimed after it has faded to silence; knob/zone/sync changes never glide the read point; paired fade gains sum to 1; a 0.2 % tempo drift glides while a real tempo jump crossfades; unchanged requests write nothing; the second tap is wired to TIME CV; the fade uses `Tone.immediate()`. **Dylan's ear test:** with echoes ringing, turn TIME, click ZONE, toggle SYNC — in STEREO and PING-PONG — the echoes should jump to the new timing with no laser sweep; an LFO into TIME CV should still bend the pitch on purpose.*

### [2026-10-05] Vox Phase 118 — CHRONOS: tempo SYNC

Dylan confirmed Phase 117 by ear (clean L/R bounce, no click switching MODE mid-trail) and asked for option C.

**SYNC chip** (third in the selector row, fixed-width `ChipValue` sized from every reading — `OFF` + all division labels, derived from `CHRONOS_SYNC_DIVS`). Click toggles; the chip's VALUE is the live division, so it doubles as the readout (the LFO/chord one-chip-two-meanings pattern; the label never changes). In SYNC the **TIME knob picks the note length** — 13 divisions shortest → longest: 1/32 · 1/16T · 1/16 · 1/8T · 1/16D · 1/8 · 1/4T · 1/8D · 1/4 · 1/4D · 1/2 · 1/2D · 1 BAR (centre of the knob = 1/4T). **ZONE is dimmed and inert** while synced (`.selectorGroupIdle`, the VOWEL FROM/TO treatment — present, not hidden, so the row never changes). Persisted `sync`, absent = free → saved racks unchanged.

**Engine:** `chronosBaseSec(p, bpm)` (module-level) is free (zone log-map, bit-identical to before) or synced (`beats × 60 / bpm`); `writeChronosTime` is now the single writer of both lines' delay bases. **Tempo follow is POLLED, not hooked into `setTempo`**: the Vox rack and the Workstation share `Tone.Transport`, so the tempo can change from the I/O TEMPO knob/BPM field **or** from the Workstation (incl. its tempo automation). `chronosTempoTick` (rAF, not visibility-gated — it drives audio) re-times only SYNCED instances and only when `Transport.bpm` moved (per-instance `_bpm` delta gate) — a steady tempo costs one comparison per synced delay per frame. The re-time uses the same 50 ms `setTargetAtTime` glide as TIME, so a tempo change glides the echoes into place like tape rather than jumping. **Line size `CHRONOS_MAXD` 4 → 8 s** so a synced 1 BAR stays exact down to ~31 BPM (capped at 7.8 s below that, leaving TIME CV headroom); free zones still top out at 3 s. HALO's R-side drift (up to +3.5 %) still applies in SYNC — set HALO to 0 for echoes exactly on the grid on both sides. `removeModule` drops the instance from the tick's param map.

*Verified: production build clean, lint count unchanged (44). `chronos-verify118.mjs` (scratch, 21 checks) reads the real source: free TIME identical to pre-118 across all zones; @120 BPM 1/4 = 500 ms, 1/8D = 375 ms, 1/8T = 167 ms, 1 BAR = 2 s, etc.; divisions strictly ordered; 1/4 tracks 60 → 1 s and 90 → 0.667 s; longest synced time + TIME CV fits the 8 s line at every tempo 20–300; tick touches only synced instances, only on a tempo change; one writer of the delay bases; old racks free-running; ZONE inert in SYNC; chip readings derived. (One first-run failure was the test's reference skipping the old code's own 0..1 clamp at a float-rounded t — not code.) **Dylan's ear test:** SYNC on with a 960 running — echoes land on the beat; change the I/O tempo and the echoes follow; turn TIME and watch the chip step through note lengths; try 1/8D with PING-PONG.*

### [2026-10-05] Vox Phase 117 — CHRONOS: PING-PONG mode

Dylan confirmed Phase 116 by ear (stereo preserved through CHRONOS, REPEATS bounded at max and under CV) and asked for option B.

**MODE chip** beside ZONE — `STEREO` / `PING-PONG` (fixed-width `ChipValue`, the Phase 113 rule; click toggles). Persisted as `pingpong`; **absent = STEREO**, so saved racks are unchanged.

**Engine — a routing crossfade over five gains, no rewiring:** `InSel{L,R}` (each side's own input leg), `PpIn` (a **mono sum** of the input — `channelCount 1, explicit` — into the **left** loop only), `Self{L,R}` (REPEATS → own side), `PpX{L,R}` (REPEATS → the other side). STEREO = 1·0·1·0 (the pre-117 graph exactly); PING-PONG = 0·1·0·1. Echo 1 lands left, echo 2 right one delay time later, echo 3 left… The feedback amount is still the Phase 116 bounded `FbScale` output, and with self at 0 the most a side receives is fb + cross ≤ cap + cross, so **loop gain stays ≤ 0.95 — every trail still fades**. HALO keeps its cross-smear, diffusion and R-side drift. All five ramp 50 ms, so switching mid-trail doesn't click.

*Verified: production build clean, lint count unchanged (44). `chronos-verify117.mjs` (scratch, 457 checks) — a sample-level model of both loops: ping-pong echoes 0.500 L → 0.290 R → 0.181 L → 0.115 R with the opposite side exactly silent at each; STEREO mode with a mono source echoes both sides together (pre-117 behaviour); ping-pong fades at max REPEATS for every HALO; the fb + cross bound across the knob grid; mono-sum input wired to the left loop only; absent `pingpong` = STEREO. (Two failures on the first run were test mistakes — opposite-polarity L/R test input cancelling in the mono sum, and a whitespace-sensitive source match — not code.) **Dylan's ear test:** MODE → PING-PONG with a short plucky sound, MACRO or MINI zone — echoes should bounce left/right; switch back and forth while echoes ring (no click); max REPEATS still fades.*

### [2026-10-05] Vox Phase 116 — CHRONOS audit: stereo in/out, and every echo trail fades

Dylan asked for the delay audit on CHRONOS (he had first said "Delay (BBD)" — the BBD findings are parked in Future Phases). **Checked and correct:** no zipper on any knob (every write is `setTargetAtTime` / ramped — TIME is a smooth varispeed by design), TIME CV / REP CV are AudioParam connections (sample-accurate), the loop filters are sane (HP 90 Hz Q 0.5, LP Q 0.4 — no resonant bump; allpasses unity), MIX is equal-power, ZONE fixed-width since Phase 113. **Gaps reported:** no true ping-pong (both sides echo together; HALO only drifts R 3.5 % and cross-smears), no tempo sync, TIME CV depth fixed at ±0.15 s regardless of zone. All three approved → Future Phases (B, C, D).

**Fixed — A: stereo sources were folded to mono.** The wet legs reached `Out` through two hard-panned `Tone.Panner`s and the dry leg through both — and `Tone.Panner` forces mono input (the Phase 114 finding). So a stereo source came out at (L+R)/2 **even at MIX 0**. Now dry goes `In → Dry → Out` untouched; the loop input is split (`HpPre → Up` explicit-stereo/`speakers` `→ splitter → SumL / SumR`) so a stereo source echoes in true stereo; the wet legs are merged `[WetL, WetR]` by a ChannelMerger (exactly what a hard-panned mono panner produced: cos 0 = 1, sin 0 = 0). **Mono sources take exactly their old path.** All native edges via `Tone.connect` (Phase 114 hotfix rule).

**Fixed — "always fade out" (Dylan's call).** Loop small-signal gain = 1.2 (the `tanh(1.2x)` soft-clip's slope at 0) × (self + cross); REPEATS at max reached **1.08**, so echoes grew until the tanh held them in an endless wash — and REP CV summed raw onto `Fb.gain` in both directions (positive: more runaway; large negative: inverted feedback, also unstable). Two parts:
- **Knob:** `chronosFbFor(repeats, halo)` is the original mapping up to loop gain 0.85, then eases (tanh) toward `CHRONOS_LOOP_MAX` 0.95. Unchanged up to REPEATS 79 % at HALO 0 (62 % at HALO 1); the top still lengthens the trail. Longest trail now −0.46 dB per repeat (~130 repeats to −60 dB).
- **CV:** `Fb.gain = cap + cap·min(clamp±1((knob − cap + CV)/cap), 0) = clamp(knob + CV, 0, cap)` — `FbNorm` (1/cap) scales the sum onto the WaveShaper's own ±1 input clamp, so the floor at 0 comes free and the 1025-point (odd) `min(x, 0)` curve never changes. `cap = 0.95/1.2 − cross`, written with HALO. Fb gains are now driven only by `FbCap` + `FbScale` (intrinsic 0).

*Verified: production build clean, lint count unchanged (44). `chronos-verify116.mjs` (scratch, 11 021 checks) reads the real constants and models the graph incl. the WaveShaper's sampling and clamp: knob mapping identical below the knee and monotonic everywhere; knob-only loop gain max 0.948 (was 1.080); **loop gain ≤ 0.95 for REP CV anywhere in −20…+20 at every REPEATS × HALO**; feedback never negative; no-CV Fb.gain equals the knob value (≤1e-6); mono I/O identical to the old panner routing; no panners left; native edges via Tone.connect. **Dylan's ear test:** a plain VCO through CHRONOS should sound exactly as before at normal REPEATS; the BBD chorus into CHRONOS should stay wide (try MIX 0 too); REPEATS all the way up — long trail that eventually dies; an LFO into REP CV can no longer make it run away.*

### [2026-10-05] Vox Phase 115 — Vocoder: the Phase 84/86 follower bank is finally connected

Found during the Phase 114 hotfix, approved by Dylan. `wireEnv` (the env-follower worklet splice) connected its native splitter with `split.connect(n[`${vid}ModEnv${i}`].input, i)`; `ModEnv` is a `Tone.Filter`, whose `.input` is a **Tone.Gain wrapper**, so standardized-audio-context threw at band 0. The throw escaped into the worklet `.then()`'s `.catch` ("worklet unavailable, using symmetric filters"), so:
- **Phase 84 (asymmetric followers) and Phase 86 (per-band de-ripple) never ran in the browser** — both were verified only in node simulations (Playwright was gone by then). The DECAY knob kept driving the pre-84 symmetric lowpass cutoffs through its fallback branch.
- **The first vocoder's 100 Hz band had no envelope at all** — its rectifier had already been unhooked from `ModEnv0` and re-routed into a merger that was never connected.
- `wireEnvFollowRef` was never set, so later-added vocoders also stayed on the fallback.

**Fix (one line):** `Tone.connect(split, n[`${vid}ModEnv${i}`], i, 0)` — Tone's helper unwraps to the real node. Checked the rest of the splice for the same class of mistake: `ModRect.connect(merger, 0, i)` (Tone → native, fine), `merger.connect(node)` / `node.connect(split)` (native ↔ native, fine), worklet params `attack`/`release` exist with those names.

**This is a SOUND CHANGE** — it switches on two phases of DSP for the first time: faster consonants with smoother vowels (84), the pitch-rate "static" removed (86), and the 100 Hz band back. Levels were tuned in simulation only; if anything is now too loud/quiet/dull, compare against VOWEL first (the Phase 83 method), don't retune blind.

*Verified: production build clean, lint count unchanged (44). **Dylan's ear test:** reload, enable the mic, vocode a VCO — listen for clearer consonants (s, t, k), smoother vowels, no buzzy static on held vowels, a bit more low end; turn DECAY and hear it change how fast words let go.*

### [2026-10-05] Vox Phase 114 — PANNER audit: stereo sources keep their width, WIDTH knob, real L/R lamps

Gemini directive ("Pan Module Audit"). **Everything it asked to check was already correct:** the law is native equal-power (centre ½√2 per side = −3 dB, constant total power, max gain 1 — cannot clip); PAN CV is an AudioParam connection (sample-accurate, smooth, clamped to ±1 by the node, reads 0 unpatched); the panel has no content-sized controls.

**What it missed — the real defect:** `Tone.Panner` forces its input to **mono** (`channelCount 1, explicit`), so every stereo source patched through a PANNER — BBD chorus, both reverbs, CHRONOS, a KEY PAN keyboard VCO — was folded to (L+R)/2 before panning. The width was silently discarded. (Phase 106 noted the panner's stereo-input law; nobody noticed the input was never stereo at all.)

**As built:** mid/side around the **unchanged** mono panner. `In → Up` (explicit stereo, `speakers` — so mono upmixes to L = R; a splitter is `discrete` and would put mono in L only) `→ splitter →` **Mid** ½(L+R) → the old panner, and **Diff** ½(L−R) → `Side` (gain = `WIDTH · ½√2 · (1 − |pan|)`) → merger as [+s, −s] → `Out`. The effective pan is now one signal, `PanSum` = `PanKnob` (the PAN knob's sole-writer Signal) + CV × DEPTH, driving both the panner (intrinsic 0) and a `1 − |x|` WaveShaper (1025 points, odd, so pan 0 reads exactly 1).
- **Mono sources are bit-for-bit unchanged** (L = R ⇒ Diff is exactly 0, Mid is exactly the old panner input). **WIDTH 0 reproduces the old stereo behaviour exactly.**
- **WIDTH centre (×1) at centre pan = the input image × ½√2** — the same −3 dB the mono law applies, so stereo and mono sources sit at the same level and nothing jumps.
- The side narrows to nothing as the pan reaches an edge: hard-panned = a point in one speaker.
- **Old racks load at WIDTH 0.5 (Dylan's call)** — a stereo source already patched through a PANNER regains its width; mono patches are untouched.
- **L/R lamps now measure the real output** per channel (splitter → two analysers, `getPanLevel(id, ch)`), replacing `getPanMeterData`'s computed input-peak × mono-law estimate, which is wrong once stereo passes. Also halves the per-frame analyser reads (each lamp reads only its channel).

**Known, accepted:** past centre the knob adds side beyond the source's own — at full right an uncorrelated source's L/R correlation is −0.6, which can sound phasey and partly vanishes on a mono speaker (the price of any widener); peak there can reach ~1.40 on fully anti-phase input, caught by the master brick wall. At or below centre the peak is ≤ 1.

**Hotfix (same day) — the first build crashed on load.** Dylan's reload threw *"A value with the given key could not be found"* (`getNativeAudioNode` ← `ChannelSplitterNode.connect` ← `addModule`). Cause: the meter splitter was connected with the native `.connect()` to `Tone.Analyser.input` — which is a **Tone.Gain wrapper, not an AudioNode**; standardized-audio-context looks the destination up in its native-node registry and throws. (`Tone.Gain.input` *is* the native GainNode, which is why the other edges looked fine.) Every splitter/merger edge in the panner now goes through **`Tone.connect(src, dst, out, in)`**, which unwraps Tone objects down to the real node. **Rule: never call a native node's `.connect()` with a Tone object or a Tone object's `.input` unless that `.input` is known to be native — use `Tone.connect`.** My node model could not catch this (it models the maths, not the library's object registry), which is exactly why the browser load is Dylan's test.

**The same mistake was found in the vocoder — since Phase 84.** The envelope-follower worklet wiring does `split.connect(n[`${vid}ModEnv${i}`].input, i)`, and `ModEnv` is a `Tone.Filter`, whose `.input` is likewise a Tone.Gain. It throws at band 0 inside the worklet `.then()`, the `.catch` logs "worklet unavailable, using symmetric filters", and the vocoder silently runs the pre-84 followers — **so the Phase 84 asymmetric followers and the Phase 86 per-band de-ripple have very likely never run in the browser** (both were verified only in node). Worse, the throw lands after band 0's rectifier was already re-routed into the merger, so the static vocoder's **lowest band (100 Hz) gets no envelope at all**. Logged in Future Phases; **not fixed here** — fixing it changes the vocoder's sound (it switches on two phases' worth of DSP for the first time), so it gets its own ear-tested round.

*Verified: production build clean, lint count unchanged (44). `pan-verify114.mjs` (scratch, 15 checks, a per-sample model of the node graph incl. Tone's WaveShaper sampling): mono identical to pre-114 over 20 000 random sample/pan/width cases (max diff 0); WIDTH 0 = old stereo output; centre + natural width reproduces the input image; hard pan silences the far speaker; shaper exact at 0/±1; peak ≤ 1 at natural width; correlation spans 1.00 (WIDTH 0) → 0.00 (centre, a wide source stays wide) → −0.60 (max); single writers; old meter removed. **Dylan's ear test:** patch the BBD chorus (or a reverb) through a PANNER — it should now sound as wide as without the PANNER; sweep WIDTH; sweep PAN with WIDTH centred; a plain VCO through it should sound exactly as before.*

### [2026-10-05] Vox Phase 113 — Every remaining content-sized chip becomes fixed-width

Dylan approved extending Phase 112's fix to the four other chips found in that audit: **vocoder PROGRAM** (`--` ↔ `TALKBOX`, the largest swing) and **GATE** (`OFF/LOW/MID/HIGH`), **CHRONOS ZONE** (`MINI` ↔ `MACRO`), **CHORD SEQ ROOT OCT** (`0` ↔ `+3`). Each is now a `ChipValue` whose reading list is **derived** from the module's own label table (`VOC_PROGRAM_TEXTS` = `'--'` + every program key, `VOC_GATE_TEXTS`, `CHR_ZONE_TEXTS`, `ROOT_OCT_TEXTS`), so a renamed or added option can never leave a chip too narrow. The vocoder's compact header sizing (`.vocHeadSel .selectorValue`) still applies — ChipValue keeps the `.selectorValue` class. PROGRAM's box was already reaching TALKBOX width whenever that program was picked, so the header's fit (Phase 49 note in `VocoderModule`) is unchanged.

**Rack-wide state:** there is now **no** content-sized `.selectorValue` left in `VoxShell.jsx` (grep for `className={styles.selectorValue}>{` → 0). New chips should use `ChipValue` (or a fixed `em` width like `.selectorValueRange`) from the start.

*Verified: production build clean, lint count unchanged (44). Dylan's eye test: click through each of the four — nothing beside them should move.*

### [2026-10-05] Vox Phase 112 — VOWEL: MODE chip stops shifting the row

Gemini directive ("module box expands or shifts when MODE toggles CHAIN ↔ DIRECT"). **The diagnosis was half right.** The module's outer box cannot change: every library module sits in a fixed-width expansion slot (`flex: 0 0 DYN_WIDTH px`, 360 for VOWEL), and nothing in the plate wraps. What did move was **inside** the row: the MODE chip was content-sized, `DIRECT` is one letter wider than `CHAIN`, so FROM and TO slid sideways on every click — the Phase 101 QNT bug in another module.

**Fix:** MODE, FROM and TO are now `ChipValue`s (every reading stacked in one grid cell, box = widest reading). **Rejected from the directive:** "lock the faceplate to fixed pixel width AND height" — width is already locked by the slot, and a hardcoded height fights the rack's own sizing (row height comes from the tallest module; the Phase 55 fit() trap).

**Same latent bug elsewhere — fixed next, in Phase 113:** content-sized chips remain on CHORD SEQ ROOT OCT, CHRONOS ZONE (MINI vs MACRO), vocoder PROGRAM (`--` vs TALKBOX — the largest swing) and vocoder GATE (LOW vs HIGH).

*Verified: production build clean, lint count unchanged (44). The look is Dylan's eye test: click MODE back and forth — FROM and TO should not move.*

### [2026-10-05] Vox Phase 111 — VOWEL audit: screen fix, smooth CV, live vowel readout, RES knob

Gemini directive ("Vowel Module Audit and Feature Enhancement"), reviewed against the code first. **Correct phase number this time** (110 was the last).

**Rejected / already done:**
- *"Add a Tract Size control"* — it exists: **SHAPE** (0.7–1.3 × all three formants, Phase 64) already spans bass → soprano tract lengths.
- *"Filter coefficients may blow up / NaN under extreme modulation"* — checked and they cannot: frequencies are clamped 20 Hz–18 kHz below Nyquist, Q is fixed positive, and writes are plain `setValueAtTime` (no exponential ramps). CV unpatched reads 0 (the knob owns the vowel); knob + CV sum in both modes; overshoot parks at A or U by design (turn the source's level down).

**Found and fixed:**
1. **The formant screen drew every peak ~8% too low on 48 kHz devices** (most Macs): `FormantDisplay` hardcoded a 22050 Hz Nyquist — the exact bug fixed in the FFB/vocoder meters in Phase 70 (`fftBinHz`), missed here. A 1000 Hz peak was drawn at 919 Hz.
2. **Fast FORM CV moved the vowel in audible steps.** `vowelTick` hard-set the three frequencies once per frame (~16 ms); a fast LFO moves a formant several bandwidths per frame, heard as stair-step chatter. Now `setTargetAtTime` with τ = 6 ms (93.8% of each step lands within the frame). The first write after creation or a MODE/FROM/TO change still hard-sets, so jumps land at once. Supporting fix: MODE/FROM/TO are now **delta-checked** before re-arming the delta gate — the module re-sends every param on any knob move, and the old unconditional re-arm would have turned each of those into a hard set. Above ~30 Hz the rAF still cannot follow (true audio-rate formant FM would need a worklet — not worth it).

**Added (Dylan's picks):**
- **Live vowel on the screen.** The `VOWEL · I` knob label only knows the knob; the screen now shows what is actually sounding (knob + FORM CV) via `getVowelLive(id)` → a live object `vowelTick` mutates in place, drawn as an HTML span on the glass with change-only `textContent` writes (Zero-Re-render). Same readout rules as the label (shared `vowelReadout`). On the glass, so it stays lit in lights-out.
- **RES knob** — scales all three Qs together, `2.5^(2r−1)` = ×0.4…×2.5 (F1 Q 4.4…27.5). **Centre is ×1 exactly** and old racks default to 0.5, so nothing changes unless it is turned — load-bearing, because the vocoder was tuned to match VOWEL's sound (Phases 83–85). Makeup tracks `7·√mult` (the vocoder's Phase 83 rule) so level stays within ~±2 dB across the knob. Measured on a saw, vowel I across A2–C4: note-to-note level spread **15.0 dB at centre → 9.5 dB at RES 0**; a ±20-cent vibrato pulses **1.9 → 0.4 dB**. Higher RES = narrower, whistlier, and *more* note-dependent (17.9 dB at RES 1). Param path is the sole writer of the Qs and of `${id}Mix`.

**Follow-up (Dylan, after testing — "everything seems to be working great", RES centre confirmed identical by ear):** the live letter moved to the screen's **lower-left**, and the knob label went back to a plain silkscreened **`VOWEL`** (was `VOWEL · I`). The screen is now the module's only vowel readout, and the short label centres under the knob like every other one.

*Verified: production build clean; lint warnings unchanged (44 → 44 across the two files). `vowel-verify111.mjs` (scratch, 838 checks) reads the real source: RES centre = ×1 and makeup = 7 exactly, old racks default to 0.5, range/clamp/positive Q, glide coverage per frame, **formant frequencies bit-identical to pre-111** across a knob × CV × mode grid, knob label unchanged across 400+ positions, screen uses `fftBinHz`, getter wired end to end, cleanup on remove/unmount, one writer each for Q and makeup. **Dylan's ear/eye test:** add VOWEL, patch a fast LFO into FORM CV (should glide, not chatter); watch the screen letter follow the LFO; sweep RES down (breathier, steadier from note to note) and up (whistly); confirm RES at centre sounds the same as before.*

### [2026-10-04] Vox Phase 110 — Internal rename: Moog → Vox

Dylan (2026-09-30): Phase 108 rebranded only what users see; the code should match. Done as one mechanical pass plus a hand review, with the two persisted names migrated rather than renamed.

**Renamed (via `git mv`, history kept):** folder `MoogModular/` → `VoxModular/`; `MoogShell` → `VoxShell`, `useMoogAudio` → `useVoxAudio`, `MoogKnob` → `VoxKnob`, `MoogFader` → `VoxFader`, `MoogPatchContext` → `VoxPatchContext` (+ each `.module.css`); `MOOG_PLAN.md` → `VOX_PLAN.md`, `MOOG_ARCHITECTURE.md` → `VOX_ARCHITECTURE.md`. Every **compound** code name with Moog in it (`useMoogPatch`, `MoogPatchProvider`, `moogApiRef`, `getMoogBusNode`, `moogBus`, `handleMoogRecord`, the Workstation's `moogRecording…` refs/state, HomePage `.moogBtn`, the cable SVG filter ids, `[MoogAudio]` console tags…) across Root, HomePage, Workstation and the worklet header. Plain-word comments about *our* synth ("the Moog page", "the Moog bus") now say Vox Modular.

**Deliberately NOT renamed:** every reference to the **real** Moog (904A, 914, Minimoog, "the standard Moog knob+CV split", "vintage Moog knob", "Moog-style"); historical `Moog Phase N` labels in comments and this log; the `.moog` file extension (old saves still load).

**Persisted names — migrated, never just renamed:**
- **Rack store** `moog-rack-v2` → `vox-rack-v2`. `readRackStore` reads the new key and falls back to the old one, so a pre-110 rack appears untouched; the first store write lands under the new key carrying the whole record and wins from then on. The old record stays as a backup — **no write on read** (a mount-time write is the Phase 60c StrictMode hazard). **RESET now clears both legacy keys too**: without that, the fallback would bring the pre-rename rack straight back after a reset. `moog-rack-dyn-v1` (the 60c format) still migrates.
- **Page id** `'moogmodular'` → `'voxmodular'`. Root maps an old `sessionStorage['voxdaw-return-page']` value, so a reload requested by a tab running older code still lands on the modular page.

**Git branch:** the working branch `moog-vocoder` was renamed **`vox-modular`** (locally and pushed to GitHub) and this phase was fast-forwarded onto `main`. The old remote `moog-vocoder` branch was then deleted by Dylan.

**Caught along the way:** the Workstation's recorded-region badge still read **`♪ MOOG`** — the one user-visible "Moog" Phase 108 missed. Now `♪ MODULAR`.

*Verified: production build compiles; warning list identical to the pre-rename build apart from line numbers (59 → 59). Zero leftover compound Moog names in code (`grep`); every remaining plain "Moog" reviewed by hand and is real-hardware, historical, or a legacy key/extension. A scratch node test runs the real `readRackStore` / `updateRackStore` / reset source against a fake localStorage — 7/7: an old-key rack loads intact, the first edit copies modules + cables + settings to the new key, the old copy is untouched, the new key wins over a stale old one, RESET leaves no rack to resurrect, a 60c-format rack still migrates, a fresh browser starts empty. Dylan's check: open the Vox Modular page — your last rack, cables and knobs should be exactly as you left them; record a take into the Workstation with ● MODULAR to confirm the bridge still finds the bus. **Gemini needs the new file names** (VoxShell.jsx, useVoxAudio.js, VOX_PLAN.md, VOX_ARCHITECTURE.md).*

### [2026-09-30] Moog Phase 109 — Scroll lag returns: the keyboard missed the 61d layer promotion

Dylan: scrolling became choppy right after the Phase 105–106 keyboard work — fresh default rack, no patches, **even powered off** (so compositing, not animation). Gemini's "Phase 109" directive (will-change on the cabinet, `overflow-y` scrolling on the shell, `contain: strict` on modules, shadow audit) was **rejected point by point**: cabinet-level will-change is the Phase 53 black-tile bug; shell scrolling breaks `fit()`; `contain: strict` includes size containment (every module would collapse to 0×0); scroll handlers already write no React state and cables only recompute on resize; the shadow audit was Phase 61's, and shadows weren't the cost. Dylan's constraint: no visual trade-offs.

**Root cause.** Phase 61d's fix — `will-change: transform` on every `.module`, so a pan slides ~30 cached textures — never covered the **953 keyboard**, which is not a `.module`. It was re-rastered on every pan frame, the case 61d measured as catastrophic (~3781 ms vs ~400 ms GPU-busy). Tolerable at 61 × 30 px keys; Phases 105–106 grew it to 88 × 40 px keys (+14 px taller), under a keybed-wide `filter: drop-shadow`, plus a 5th knob, the POLY/MONO lamp, HOLD and octave controls — enough to tip the whole rack into choppiness.

**Fix:** `will-change: transform` on `.keyboard` (KeyboardModule.module.css) — one cached layer, zero visual change. `VoxKnob` already transiently re-promotes a dragged knob, so the keyboard's knobs rotate crisply. **Rule going forward:** any panel added to the cabinet outside a `.module` needs the same promotion.

*Verified: compiles; **Dylan confirmed on his Retina Mac (2026-09-30): smooth again.**

### [2026-09-28] Moog Phase 108 — Rebrand: "Moog Modular" → "Vox Modular"

Gemini directive, trimmed after review. **Done (user-facing only):** nameplate `MOOG MODULAR SYNTHESIZER` → `VOX MODULAR SYNTHESIZER`, `MODEL 55` → `MODEL V-1` (the one real Moog product name on the panel), blank panels `MOOG` → `VOX`, home-page `[ Moog Modular ]` → `[ Vox Modular ]`, Workstation record button `● MOOG` → `● MODULAR` plus its tooltip and six toasts (Gemini's plan missed both the home page and the Workstation), SAVE SETUP now downloads `vox-modular-setup-YYYY-MM-DD.voxmod` and LOAD accepts `.voxmod` **and** `.moog` (identical JSON — only the extension changed).

**Rejected from the directive:** renaming localStorage "save slots" (`moog-rack-v2` — a new key would present every existing rack as wiped, for zero visible gain); renaming CSS classes, variables, file names or comments (invisible to users, thousands of lines of churn, and it would orphan every doc/CLAUDE.md reference); "undo/redo snapshot labels" (none exist — Phase 107 history is unlabelled snapshots). Dylan chose to keep the module model numbers (953, 960, 914…) as vintage flavour.

*Verified: dev build compiles; no user-visible "Moog" string remains in the Moog shell, home page, or Workstation (grep of quoted/JSX text).*

### [2026-09-28] Moog Phase 107 — Undo / Redo

Dylan: *"undo and redo buttons… press a back button or CMD Z to undo something, and a forward button… so that they can get something back."*

**Design: undo = step through snapshots of the rack store.** The Phase 63 store already captures the whole setup (library modules, cables, every module's knob/switch/step settings) and every user change already writes through `updateRackStore` — so one observer there records history with zero changes to the ~20 modules. Restore reuses the page-load path: write the snapshot, pull extra cables, remove/re-add library modules, **remount only the modules whose settings changed** (keyed epochs — they re-seed from the store and push to the engine in their mount effects, exactly as on reload), then add missing cables from a provider-last `UndoBridge` once jacks exist. The alternative — teaching every module an external "set my knobs" API — would have touched ~20 components and duplicated each one's seeding logic.

Details: 700 ms coalescing for repeated writes to one module's settings (one knob drag = one step); cables/modules never coalesce; 100-step cap; mount-time writes fold into the baseline; a 400 ms fold-in after each restore so remounted modules' debounced persists don't create phantom steps (which would silently wipe the redo branch). Shortcuts ⌘Z / Ctrl+Z, ⇧⌘Z / Ctrl+Shift+Z / Ctrl+Y, gated on the Moog page being visible and focus not in a text field. New `removeCablesNotIn` in `VoxPatchProvider` (no persistence write, like `restoreCables`).

**Not undoable (by design, logged in VOX_ARCHITECTURE):** power, lights-out, library hide/show (session-only), vocoder mic, and the 953 keyboard's own knobs (excluded — remounting the keyboard mid-performance would strand held notes).

*Verified: dev build compiles; VoxShell lint count unchanged vs HEAD (37 pre-existing). Dylan's hand test: knob drag → ⌘Z → knob + sound return; patch/unpatch a cable → undo/redo; add/remove a library module → undo brings it back with its cables and knob positions; ⇧⌘Z redo; typing in the BPM field keeps its own text undo.*

### [2026-09-24] Moog Phase 106b — HOLD becomes a per-key toggle

Dylan, after testing 106: *"when it's on, it should hold and keep any note that is pressed on… until i press the note again then it will turn it off."* The 106 HOLD replaced the latched chord on the first key after all fingers lifted (arpeggiator-style latch). Now: with HOLD on every key pressed stays on, and pressing a held key again turns that note off — build up any set of notes and remove them one by one. `press()` checks "held only by the sustain source + HOLD on" → `dropNote` and consumes the press (its source is never added, so the pointer/QWERTY/MIDI release is a no-op). The replacement scan is gone. Pedal behaviour unchanged (accumulate; re-strike re-articulates). Switching HOLD off still releases everything it kept.

### [2026-09-24] Moog Phase 106 — 953 performance controls + KEY PAN

Dylan approved all six Phase 105 suggestions and added one: *"panning based on how high or low the note is… if multiple notes are being played at once, then it will pan across the speakers according to the location of where the note is."*

**Shipped:** QWERTY octave (Z / X + ◀ ▶ buttons, C1–C7, persisted) · MIDI sustain pedal (CC64) + on-panel **HOLD** latch (latched chord is replaced by the next chord played after all fingers lift; the pedal accumulates) · **glissando** (mouse and touch slide across keys) · MIDI **pitch bend** (±2 st, whole chord bends, PITCH jack bends too) + **mod wheel** (adds vibrato depth, not delayed by VIB DLY) · **velocity** on the GATE (envelopes/kick peak at key velocity — mouse/QWERTY = 1 = old behaviour) + a **VEL** CV jack · CC123/CC120 all-notes-off · **KEY PAN** knob.

**Velocity design call.** The suggestion was "VEL into a VCA → harder is louder", but a VCA's CV inputs **sum** with the envelope: a held velocity level would leave the VCA open after the note (a drone). Loudness therefore rides the gate (Tone's `triggerAttack(time, velocity)` scales the envelope peak), and the VEL jack is for everything else (filter brightness etc.). Caveat documented in §21.

**KEY PAN mechanism.** Per-voice pan has to exist *before* the shared VCF/VCA, so it lives in the VCO worklet: output grew from 4 to **8 channels (L/R per waveform)**, re-paired by `ChannelMerger(2)`s into the existing taps. Position = voice's current frequency on A0…C8 (log scale, ≈E4 centre) × spread, smoothed 20 ms per block, **balance law** (centre = unity both sides). **Nothing changes unless the knob is up:** at 0 the worklet writes L === R and the taps are forced `channelCount 1 / explicit` (downmix (L+R)/2 = identical). Keeping taps stereo permanently was rejected — `StereoPannerNode` uses a different pan law for stereo input, which would have altered every existing PANNER patch (+3 dB at centre). Mono-only worklet inputs (VCO sync, quantizer) were made `explicit` mono so a panned source isn't read left-only.

*Verified: dev build compiles, no new lint warnings. Worklet: spread-0 output downmixed is bit-identical to the Phase 105 core (0 max diff across FM sweep/detune/SHAPE/hard sync, 400 blocks); at spread 1 an A1/A6 pair settles at exactly the formula's −0.724 / +0.655. Tone velocity argument positions checked against the installed Tone source. Dylan's hand/ear tests: KEY PAN on a chord across the range, bend/mod/pedal on a MIDI keyboard, HOLD + changing chords, Z/X, sliding across keys, soft vs hard MIDI hits.*

### [2026-09-23] Moog Phase 105 — 953 keyboard: 88 keys, paraphonic chords, input audit

Dylan: *"make it full 88 keys like a full piano… make it where more than one note can be played at a time but whenever the glide is activated, then it will only play one note at a time."* Then, on the design: *"can we just make it where the keyboard has the ability to play multiple notes with just one vco connected to it?"*

**Design decision — paraphonic, inside the VCO.** Two options were weighed first (spread held notes across several patched VCOs, or PITCH/GATE 1–4 voice jacks); Dylan's own idea beat both: **one VCO plays the whole chord**. The VCO worklet grew from one phase accumulator to 12 **voice slots** that all read the same params, so every note is that VCO's exact sound at another pitch. Gemini then proposed full per-voice polyphony (poly cables; every VCF/ENV/VCA instancing per-voice copies). **Rejected for now, Dylan + Gemini agreed:** it is a rewrite of most of `useVoxAudio.js`'s single-value assumptions (glideBus writers, gate actions, rest-muting, quantizer, analysers) and would reopen every module just audited; it stays a possible future project built on this one. Gemini's phase number ("63") also collided — renumbered to 105.

**Engine (`hard-sync-worklet.js`).** Slot freq = `slaveFreq × ratio`; the keyboard writes the chord's first note to the GlideBus and posts the rest as ratios (`{ voices: [{ id, ratio }] }`) — a chord change is a message, never a second GlideBus writer. 4 ms fade-in / 12 ms fade-out per slot, 1/√N smoothed level compensation, sync resets all slots. **Default (`'m'`, ratio 1) is bit-identical to the pre-105 core** — measured 0 max diff vs the old processor over 400 blocks of FM sweep + detune 13 c + SHAPE 0.37 + hard sync toggling. Every non-kbd source gets the mono voice back (`connect`/`disconnect`/late `wire()`).

**Note engine (`useVoxAudio.js`).** `updateKeyboard(hz, gate)` → `keyboardNoteOn(midi)` / `keyboardNoteOff(midi)` + shared `fireKbdGates`. Poly while GLIDE = 0, mono above (`setKbdGlide` re-voices on the boundary, mid-chord too). First key of a chord mints fresh voice ids; releasing one key of a chord fades that note alone; the last key up releases the gate but leaves the voices ringing for the envelope's tail. PITCH jack = newest held note (QNT / KICK / chord seq stay single-note by nature — documented limit). Mono legato no longer re-fires the gate or steps a CLK↓ on key release.

**Bugs found and fixed:**
1. **Stuck notes:** holding a QWERTY key through a tab switch / ⌘-Tab (keyup never arrives), through leaving the Moog page (keyups were page-gated too), or pressing ⌘ while holding one (macOS swallows those keyups). Fix: blur/visibility release, keyups ungated, `Meta` keyup releases all QWERTY notes.
2. **Shortcuts played notes** — ⌘S = D4, ⌘A = C4 (no modifier guard; the Workstation listener has had one for ages).
3. **Any mouse click released a QWERTY-held note** (QWERTY set `pressedByMouseRef = true`).
4. **QWERTY had no legato stack** — hold A, tap S, the sound stopped with A still down. Replaced wholesale by the one de-duplicated held map (`midi → Set<source>`), which also makes QWERTY and multi-touch chords work.
5. **Right/middle click played notes.**
6. **Knob settings never persisted** — GLIDE/VIBRATO/VIB RATE/VIB DLY reset on reload and were absent from SAVE SETUP files. Now under settings id `kbd`.
7. **`:active` pressed visual stuck to the mousedown key through a drag** — removed (DOM `.keyPressed` only, the Workstation rule).
8. **Last white key never got its right border** — `.whiteKey:last-of-type` can't match: the black keys are later `<div>` siblings. Now an explicit class.
9. **Glide-off pitch lag** — the GlideBus waited for the next rAF frame after the gate had already attacked (up to ~16 ms on the old pitch). Written immediately now.

**UI.** 88 keys at `WW 40 / BW 24 / WH 130 / BH 83` (was 61 at 30/18/116/74; same ratios, so the QNT-mirror claim holds). Keybed 2080 px, inside the ~3009 px rack width — no width change to the cabinet; +14 px height. POLY/MONO read-only lamp (the LFO ModeIndicator recipe, red live word) next to GLIDE. Key labels 8 → 10 px. Subtitle `88 KEYS · 8-NOTE CHORDS`.

*Verified: build clean (no new warnings). Worklet: mono bit-identical to the old core (above); 3-voice chord and release-to-one exercised in node with the real processor (slots allocate, the released voices free after their fade). Dylan's ear/hand tests: chords on one VCO, C-E-G on A-D-G keys, release one key of a chord, GLIDE up → MONO lamp + single notes, ⌘S no longer plays, a note held through a tab switch lets go. Hard-refresh once so the browser picks up the new worklet file.*

### [2026-09-21] Moog Phase 104 — I/O: knobs → faders, and 4 input channels become 8

Dylan: *"give the IN jack in the i/o a volume knob like all the other ones… make it IN 5… we need more in jacks… using up the space that is already given in the module not making it any wider or longer… change the volume aspect from a knob to a fader."*

**The fader is the whole mechanism, not a style choice.** A `sm` `VoxKnob` reserves **52 px** of width for its tick ring; the new `VoxFader` reserves **26 px**. That halving is what let the channel count double inside an unchanged plate: the column is now sized by the **jack** (29 px), not by the level control. Measured from the real constants — eight fader channels come to **253 px** against the old five knob channels' **276 px**, so the module actually got *narrower* per channel while gaining three.

**`VoxFader`** is a late-60s console fader: a slot milled into the faceplate (deep inset shadow, machined lip catching the lamp upper-right), a knurled aluminium cap riding in it with a pointer line, and etched travel ticks flanking the slot. Materials follow the rack's existing lamp-at-upper-right convention, same as `VoxKnob`, `.jack` and the screws. Whole body is the grab target, not just the cap — that is how a real fader behaves and makes a 26 px control easy to hit. Double-click resets, matching `VoxKnob`'s gesture. **`cursor: ns-resize` is load-bearing**, not decoration: it is what tells the cabinet's `isInteractive` check this is a control rather than faceplate to grab and pan the rack with.

**The one real hazard was the jack id.** `io-in` — the old unmixed "IN ✦" — becomes channel 5, but **its id stays `io-in`, not `io-in5`**. Saved racks persist cables as `{ from: jackId, to: jackId }`, so renaming it would silently orphan every cable anyone has ever patched to it. Only the panel *label* says "IN 5". `IO_JACK_IDS` carries the historical id in position 5 with a comment, and the test asserts both that `io-in` survives and that `io-in5` was never introduced.

Channel 5 also **gains what it never had**: it used to run straight into `master` with no fader and no meter, which is precisely the inconsistency that prompted the request. It now has both, like every other channel.

**Saved racks migrate rather than reset.** Pre-104 settings hold a four-entry `chVols`; a bare `?? [...]` would have kept the short array and left channels 5–8 reading `undefined`. The seed pads to eight, **preserving the user's existing four fader positions** and opening the new channels at the default. Non-arrays and holes fall back safely.

Routing and meters moved to one `for` loop over `IO_CHANNELS`, and the four hand-written level getters became one memoised array — the memo matters, because an unstable array identity restarts every `Led`'s rAF on each shell re-render.

**Lights-out, corrected after Dylan spotted it.** The first version hid only `.faderLabel`, on the reasoning that the cap and slot are real objects that should persist in the dark — which had the rule backwards, and left the faders plainly visible with the lights off. **Being a physical control is exactly why it disappears**: with the room dark there is no light for its aluminium cap to catch. `VoxKnob` has always hidden its whole `.knobGroup`; `.faderGroup` now does the same. Only emissive things — LEDs, the QNT screen, the scope — stay lit.

*Verified: build clean (2 pre-existing warnings, unchanged). `io-verify104.mjs` (53 checks): the jack-id compatibility case from both directions, all eight gain nodes + meters + jacks present and loop-routed, the migration driven through five stored shapes (4-entry preserved, empty, non-array, hole, absent), the width arithmetic computed from the real constants, JS travel vs CSS slot height in lockstep, the `ns-resize` camera contract, and a regression pass on Phases 102–103. Look and feel is Dylan's eye test.*

---

### [2026-09-21] Moog Phase 103 — I/O: real PEAK/CLIP lamp, output brick wall, true-silent MASTER

Three of the four suggestions from the Phase 102 audit, approved by Dylan. (The fourth — a level knob + meter for the legacy `IN ✦` — was declined.)

**1. PEAK became an actual peak/clip lamp.** It was labelled PEAK but fed `getMeterValue('master')`: a **smoothed RMS** meter, clamped to 1. Both halves were wrong for the job. The clamp meant full scale and 3× over read *identically*, so the one thing a peak lamp exists to tell you — you are out of headroom — was the one thing it could not. And smoothing averages away exactly the short transients that clip: a measured 1-sample spike of 1.4 reads `peak 1.40` but `rms 0.080`.

New `getMasterPeak()` takes max |sample| over the waveform analyser already tapping `master` (the scope's buffer — no new node), and returns it **uncapped**, so `> 1` means clipping. `Led` gained an optional `clipAt`; PEAK passes `0.99`.

**The latch is the part that makes it usable.** A clip is often a single sample, which at 60 fps you would see in ~0.125% of frames — i.e. never. Any reading at/over `clipAt` now pins the lamp hot-red for 900 ms (~54 frames). Class writes are diffed, keeping the Phase-61 rule that an unchanged style never invalidates paint.

**2. Output brick wall.** Four channels summing into `master` can pass 0 dBFS, and past that the DAC hard-clips — the ugly digital crunch. VOWEL and the vocoder both already carry a limiter; the master had none. `masterLimit` is the same hard-knee recipe (`threshold −1, ratio 20, knee 0`) and explicitly **not** `Tone.Limiter`, whose 30 dB soft knee barely compresses (the Phase 64a finding). Computed: +12 dB in → −0.35 dB out; −6 dB passes through untouched.

**Placement is the load-bearing decision: `master → masterLimit → seqMasterGate`, with PEAK and the scope still tapping `master` PRE-limiter.** They must show what you are *feeding* the output. Tapping post-limiter would mean the lamp could never light — the limiter would have already fixed it — so the rack would silently compress with no indication why it sounded squashed. Now the limiter protects the speakers *and* the lamp tells you it is working.

**3. MASTER at zero is true silence.** The bottom of the travel was −60 dB: 0.1% amplitude, quiet but audible on a loud patch. A knob turned fully down on real hardware is *off*. Values ≤ 0.005 now map to `-Infinity` dB (`Tone.Volume` converts that to a gain of exactly 0). The threshold rather than a bare `v === 0` avoids a dead zone at the end of the travel; everything above it is unchanged (max still +6 dB, default 0.7 still −13.8 dB).

*Verified: build clean (2 pre-existing warnings, unchanged). `io-verify103.mjs` (34 checks) reads the real source AND computes the DSP claims rather than asserting them: the old clamp proven to collapse loud and clipping to one value, the transient proven to survive peak but not RMS, the unlatched-visibility arithmetic that justifies the latch, the limiter's transfer curve at 0/+6/+12 dB with quiet signal untouched, the volume map at 0 / 0.7 / 1.0 and just above the threshold, plus a regression section confirming Phase 102's gate and tempo fixes survive. Ear and eye test is Dylan's.*

---

### [2026-09-21] Moog Phase 102 — I/O audit: POWER OFF now actually powers off

Module-perfection pass reaches the I/O. Two real bugs found and fixed; the feature suggestions are with Dylan and nothing has been added.

**1. POWER OFF did not silence the rack.** `seqMasterGate` is the sole gateway to the speakers, and `powerOff` *re-opened* it (`gain.value = 1`). That was Phase 71 reasoning — a sequencer stopping should not leave the gate shut — but the per-seq GateNodes that could shut it are gone, and `powerOff` is now the node's only writer. The effect was that power-down relied on every **source** stopping rather than on the **output** being cut.

Most sources do stop. **The microphone does not** — it is a `Tone.UserMedia` with its own enable/disable lifecycle that `powerOff` never touches. So mic on + vocoder **CLARITY** up + `voc-out → io-in` played straight through a power-down. CLARITY is the part that makes it reachable: it is a direct voice blend that needs no carrier, and the carriers *are* what stops.

Fixed by gating the **output**: `powerOff` ramps `seqMasterGate` to 0, `powerOn` ramps it back to 1 **before** starting the sources (so nothing ever arrives at a shut gate). Ramped, not stepped — a hard gain jump on a live signal clicks. Chosen over adding the mic to `powerOff`'s stop list because gating the one gateway covers every future source like it, instead of chasing each one.

**Confirmed after the fact that the bug was WIDER than the mic.** Dylan, on testing: *"i remember there was a bug where even if i turned the i/o off but i was using the delay module, there would still be a humming from the delay module… now that doesn't happen anymore."* That is the same root cause in a different place — CHRONOS has a **feedback loop**, so audio already circulating inside it keeps circulating and feeding the output no matter what the sources do. The reverb tail and the BBD chorus are the same shape. The mic was simply the instance traceable by reading the graph; **any node that rings, loops or self-oscillates leaked through**, which is precisely why gating the single gateway was the right call over enumerating sources. A long-standing symptom nobody had written down, fixed as a side effect and only identified once Dylan recognised it was gone.

*Accepted limitation:* the delay's buffer is muted, not cleared, so powering straight back on can replay a moment of the old tail. Arguably correct — analogue hardware behaves the same — and left alone deliberately.

**2. A restored tempo was never validated.** `readSavedTempo` ended in `?? 120`, which only catches `null`/`undefined` — a string, a `NaN` or an out-of-range number went straight to `Transport.bpm.rampTo`. This value can come from a hand-edited `.moog` file or from either of the two older storage layouts it migrates, neither of which was ever clamped. Every *other* route to the tempo is bounded (the knob's 0–1 map, the BPM field's commit); this was the one that was not. Now `Number()` → finite check → clamp to `BPM_MIN…BPM_MAX` → round.

*Verified: build clean (2 pre-existing warnings, unchanged). `io-verify102.mjs` (31 checks) reads the real source: both gate transitions present, ramped, and ordered (open before sources start); the old re-opening line gone; the mic→CLARITY→`io-in`→gate chain that made the bug reachable traced node by node; the tempo validator driven through nine stored values (absurd high/low, numeric string, garbage, NaN, null, fractional); and a regression sweep that MASTER is still the single writer of `master.volume`, PEAK still taps post-MASTER, the scope still taps master, all four channel meters still tap post-fader, and `io-in` still lands on master. One check initially failed on my own new comment matching a regex meant for code — the assertion now strips comments first.*

---

### [2026-09-20] Moog Phase 101 — QNT chips stop resizing themselves

Dylan: *"whenever i turn [LEARN] on it jumps to below scale and root and snap buttons and jumps back… hardware can't randomly adjust to a different size."*

**The bug had two halves and needed both fixed.** The chip row was `flex-wrap: wrap` (added in Phase 96 as a "safety net" when the row gained a fourth control — this is it turning into the failure it was meant to prevent), and every chip sized itself to its own text. So LEARN going `OFF` → `PLAY…` widened the row past the plate, the row wrapped, and controls jumped to a second line — then jumped back when it changed again. SCALE had the same latent problem: `MAJOR` → `CHROMATIC` is four characters wider.

**Fix 1 — two explicit rows, `nowrap`.** SCALE / ROOT / OCT / GLIDE, then SNAP / LEARN. SNAP and LEARN now live below permanently instead of being wherever the text length put them. (GLIDE moved up beside OCT at Dylan's request straight after; a knob is a fixed size already, so it cannot re-flow a row either way.)

**Fix 2 — every chip is a fixed box, measured rather than estimated.** New `ChipValue` renders **every reading the chip can take** into one CSS grid cell and hides all but the current one, so the box is exactly as wide as its longest option *in the real font*. The alternative — a hand-tuned `px` width per chip, like the older `.selectorValueRange` — would have meant guessing font metrics I cannot see, and re-guessing every time a label is reworded. `visibility: hidden` is load-bearing here, not `display: none`: the hidden copies must stay in layout or they contribute no width and the whole mechanism silently does nothing.

The reading lists are **derived, not retyped** (`Object.values(SCALE_LABELS)`, `OCT_STEPS.map(octText)`, `SNAP_MODES.map(…)`), so adding a preset or rewording a label cannot leave a chip too narrow for its own text. `octText` is shared between the chip and its sizing list for the same reason — two formatters would be two chances to disagree. Widest readings: SCALE `CHROMATIC` (of 15, including `CUSTOM` and the chord-seq `CHORD`), ROOT `C#`, OCT `-3`, SNAP `NEAR`, LEARN `PLAY…`.

Checked while here: LEARN uses `cursor: pointer` rather than the drag chips' `ns-resize`, and `pointer` is already in the camera's `isInteractive` allow-list — so clicking it does not grab the rack and pan.

*Verified: build clean (2 pre-existing warnings, unchanged). Phases 98–100 all still pass. New `qnt-verify101.mjs` (32 checks) reads the real source: rows are `nowrap` and there are exactly two of them with the right controls in each, all five chips route through `ChipValue`, no raw content-sized `.selectorValue` remains in the module, each box is proven to cover **every** reading it can display (15 / 12 / 7 / 3 / 2), the lists are derived from the label tables, and the glow / drag / click behaviour of each chip survived. Width is asserted structurally — no headless browser here — but "every reading is always in the box and nothing in it can change size" is the property that matters, and that is exact. How it looks is Dylan's eye test.*

---

### [2026-09-20] Moog Phase 100 — QNT: hysteresis, SNAP direction, SCALE LEARN, and the TRP keyboard-root bug

Four items off the post-Phase-99 audit, all approved by Dylan.

**1. The keyboard lit the wrong notes under a 960-driven TRP.** Phase 96 taught the display to follow a **chord sequencer** in TRP (`chordOverride`), but any *other* TRP source — a 960's pitch out — sets only `transposeActiveRef`, so the cable owned the root for the audio while the keyboard kept drawing the scale from the **knob's** root. The lit notes and the audible notes disagreed. Found while building Phase 99 and deliberately left alone rather than quietly widening that job. The panel now publishes the external root as state (`extRoot`, written from the TRP rAF's existing delta check, so one `setState` per note change, not per frame) and the display resolves **chord seq → any TRP cable → knob**.

**2. Hysteresis — the one with teeth.** The quantizer picked the nearest note per sample with no deadband, so a CV sitting near a boundary flipped on every wobble. It always did; Phase 96 made it *audible* by firing TRIG↑ on each change, turning the flutter into a machine-gunned envelope. Measured on a 2 s E4→F4 sweep that should produce exactly **2** note changes:

| wobble | before | after |
|---|---|---|
| 0 cents | 2 | 2 |
| 10 cents | 6 | **2** |
| 25 cents | 14 | **2** |
| 50 cents | 26 | 10 |
| 120 cents | 26 | 26 |

`HYST_SEMI = 0.35`. The rule is **"re-snap the input, biased back toward the note being held"** — if the biased input still resolves to the held note, we have not travelled far enough. That formulation is **mode-agnostic**, which matters because a plain distance comparison is correct for NEAREST (boundary at the midpoint) and *wrong* for UP/DOWN (boundary on the note itself). 50 cents legitimately does not collapse to 2: a ±50-cent vibrato genuinely spans a semitone, so retriggering is real movement, not chatter — suppressing it would be a stuck quantizer. Mirrored into `snapMidiHeldJs` for **quantized FM**, which is the other path an LFO can chatter through; held per VCO. **Not** applied to knob-stepper — a knob is not a noisy source and the stickiness would just feel wrong.

**3. SNAP direction** — `NEAR` / `UP` / `DOWN` chip. UP and DOWN resolve to the next in-scale note above/below, so a rising sweep climbs without overshooting. Correct across gaps: in A minor pentatonic, UP from A♯ lands on C (the next *scale* note), not B. Chip values ARE the worklet's `SNAP_*` codes, so there is no lookup table to drift.

**4. SCALE LEARN** — arm, play the notes you want, disarm. Hooks **`updateKeyboard`**, the single function every keyboard note already passes through, so the 953's mouse clicks, QWERTY and MIDI all work with no changes to any of them. Note-ON only. The first note clears the scale (`learnFreshRef`), and learned notes go through the same `commitMask` path as clicks — so Phase 99's identification runs and you watch the name appear as you play. Deliberately **not persisted**: a rack restored mid-learn would silently eat your first notes.

**A detour worth recording, because the lesson is reusable.** The cross-check comparing the worklet against its `quantizeHzJs` mirror reported 8 disagreements at exact ties. I "fixed" them with a half-up tie-break in both copies — then the count went 8 → 30 → 28, which is what finally made me look instead of guess. The real cause: **the test fed the two implementations different inputs.** Audio buffers are `Float32`, so a value that is an exact tie in double precision stops being one the moment it enters the buffer; the mirror was being handed the pristine `float64` note number. The tie case is **unreachable through the audio path**, the two implementations never disagreed, and my "fix" had added a branch to a **per-sample loop** for a case that cannot occur. **Both edits reverted**, the test now feeds the mirror the Float32-rounded value, and it passes 873/873 against the original code. A comment now records why that `<` stays a `<`.

*Verified: build clean (2 pre-existing warnings, unchanged). Phases 98 and 99 pass (two Phase-99 string assertions updated — `commitMask` reads a ref now; behaviour unchanged). New `qnt-verify100.mjs` (52 checks) drives the **real** worklet and the **real** JS mirror: the chatter table above, hysteresis proven never to park on the wrong note (a full-semitone jump is followed immediately, and the margin is under half a semitone by construction), all three snap directions including across a 3-semitone pentatonic gap, worklet↔mirror agreement over 873 mode×scale×pitch cases, held-note release on a scale change and on cable pull, and wiring sweeps for the TRP fix, learn and snap. Feel is Dylan's test.*

---

### [2026-09-20] Moog Phase 99 — QNT names the scale you built instead of saying CUSTOM

Dylan: *"instead of the scale display saying custom when i manually select the notes… have it actually just display what the scale is."*

`CUST` was a shrug — the panel knew the notes and refused to name them. `identifyScale(mask, root, lockRoot)` (pure, module-level, tested) now names them.

**The interesting part is that the request is ambiguous, and the ambiguity is real music theory, not a gap in the spec.** A set of notes is *several scales at once*: the white keys are C major **and** D dorian **and** A minor **and** four more. Worse for this request specifically — Dylan's own two examples collide. **G lydian is the identical seven notes as D major.** Nothing in the note set alone separates them.

**ROOT is the tiebreaker, so ROOT is tried first.** The set is tested against the user's current root before anything else, which is exactly what makes his second example work: with ROOT on G, lydian-from-G reads `LYDIAN`; the same notes with ROOT on D read `MAJOR`. Both are true, and the root says which is meant. Only when no preset explains the set at the current root does the search widen to the other eleven — and then **the ROOT chip moves too**, which he asked for (*"and of course on root: C"*). Preference order for naming (`SCALE_ID_ORDER`) is deliberately **not** `SCALE_KEYS`: the chip's order is brightest→darkest for drag-feel, but naming leads with MAJ/MIN, the labels a musician reaches for.

**Moving the root is a relabelling, never a retune.** `rebaseMask` re-expresses the same absolute notes against the new root (`newMask[o] = mask[o + (new − old)]`). The worklet allows pitch classes `(root + interval) mod 12`, so preserving that set means the audio is byte-identical before and after — asserted directly, and exhaustively across all 12×12 root pairs for every preset.

**Two constraints fell out of the existing design.** Identification runs **inside the click handler, not in an effect on `mask`** — a successful identification can move ROOT, which rewrites the mask, which would re-fire that effect: a loop. One handler, one decision, one render. And a **cable in TRP owns the root**, so `lockRoot` forbids moving it there; such a set is either nameable where it stands or it is CUSTOM. Fighting a patched cable for control of ROOT would have been the obvious bug.

**LOCRIAN added** (panel + engine), completing the seven modes. Without it the white keys at ROOT B — a perfectly ordinary thing to build — came back `CUSTOM`, which would have looked like the feature failing rather than like a missing preset.

`CUST` survives for sets that genuinely have no name (two notes, `C D E`, and so on). That is honest rather than a failure.

*Verified: build clean (2 pre-existing warnings, unchanged). Phase 98's 38 checks still pass. New `qnt-verify99.mjs` (38 checks) drives the **real** `identifyScale`/`rebaseMask` sliced out of `VoxShell.jsx`: **both of Dylan's examples verbatim**, all seven modal readings of the white keys, the G-lydian/D-major collision proven to be one note set read two ways, root-moves-when-it-must with the absolute set proven unchanged, `rebaseMask` exhaustive over 12×12×13, every preset nameable at every root (156/156 keep their own name at their own root), unnameable sets still CUSTOM, the TRP lock in both directions, and the panel↔engine table identity that Phase 96 flagged as the standing drift risk. Feel on the panel is Dylan's test.*

---

### [2026-09-20] Moog Phase 98 — The QNT keyboard becomes a phosphor SCREEN

Dylan: *"make it look more like a digital screen that would be on an actual module in real life. i want the whole moog modular to always have a look of it being actual hardware."*

Phase 97 built a literal miniature piano — ivory keys, ebony keys, a drop shadow under the keybed. Correct as a keyboard, wrong as *hardware*: no 1960s module has a tiny piano bolted to its faceplate, but plenty have a **display** showing one. Same information, honest housing.

**No new visual language was invented — the rack already has two screens**, and this is deliberately both of them at once:
- from the I/O **oscilloscope** (`Oscilloscope.module.css`): near-black phosphor bed, the two-axis graticule, the tube vignette, and the scanline recipe *exactly* (1 px dark every 3 px)
- from the **Aura OLED**: the `#767066` chrome mounting ring over a dark outer ring, the recessed inner darkening, and the studio-lamp sheen in the upper right — *"catches the studio lamp like all hardware"*, which is the line in that file that made the decision

Mint phosphor rather than the scope's green, because the QNT's indicators were always mint.

**The three key states stopped being materials and became lit segments**, which is what a monochrome display actually does: out-of-scale is a dim phosphor outline (an unlit segment), in-scale fills and glows, and the note sounding is driven to full brightness with a bloom spilling past its own edges. Geometry is untouched from Phase 97 — the 953's derived layout, black keys still on the higher z-index for overlap *and* click priority.

**Two details that make it read as glass rather than as a dark box.** The sheen (`::before`, z 5) and the scanlines (`::after`, z 6) both paint **over** the keys, so the keys are *on* the display rather than objects sitting in it; both are `pointer-events: none` so neither eats a click. And in **lights-out the screen stays lit** like the scope and the Aura, but the chrome ring swaps for the dark ring + brighter phosphor halo — chrome has no lamp to catch in the dark. The note names moved *out* of the lights-out hide list in the same change: they are on the glass now, not printed on the faceplate.

**One real hazard, caught by the test.** `litKeyStyle` gained a `borderColor` write (the segment's lit edge), and `dimActiveLed` has to clear **exactly** the properties the press sets or a released key keeps a bright border forever. The suite asserts the two property lists are identical rather than eyeballing them.

*Verified: build clean (2 pre-existing warnings, unchanged). New `qnt-verify98.mjs` (38 checks) compares the **real** CSS against the **real** `Oscilloscope.module.css` and `.auraScreen` rules — so "matches the rack's language" is asserted, not asserted-by-me: shared chrome ring, shared sheen placement, identical scanline period, scanlines/sheen above the keys and click-transparent, no ivory or moulded gradients left anywhere, press/release property symmetry, the lights-out bezel swap, and a section proving Phases 96–97 survived the reskin (refs still keyed by semitone, inline write intact, keys still edit the scale, chord takeover still drives the display, geometry constants unchanged). **The 95/96/97 suites could not be re-run — the scratchpad was cleared between sessions** — but §7 of this suite covers their cross-phase invariants, which is the surface a reskin can break. How it actually looks is Dylan's eye test.*

---

### [2026-09-07] Moog Phase 97 — The QNT scale editor becomes an actual keyboard

Dylan: *"let's make the keyboard on it bigger and look more like a keyboard that way it's easier for the user to understand."*

Phase 96 made the 12 lights clickable and called them a scale editor, but they were still twelve identical 9×12 rectangles in a row — accurate and unreadable. Finding F♯ meant counting rectangles. **The rack already contains a keyboard**, so this is not a new visual language: the QNT's is built the same way as the 953's (`KeyboardModule`), which is also the module Dylan already likes the look of.

**Geometry is derived, not hand-placed.** Black-key lefts come from `nextWhiteIdx × WW − BW/2` with the same `BLACK_NEXT_WHITE` table the 953 uses — five hand-typed offsets would have been the obvious shortcut and exactly the kind of constant that drifts. Sizes: `WW 48 / BW 28 / WH 64 / BH 40`, giving a 336×64 keyboard (**1.8× wider and 5.3× taller** than the strip) whose black/white width and height ratios sit within 0.02 of the 953's, so the two read as one instrument at two sizes. Fixed px like every other module — the camera scales the cabinet, panels do not reflow. 336px fits the module's existing ~300px chip row without widening the rack.

**The scale is now shown by material rather than by brightness.** An out-of-scale key is drawn "switched off" (the ivory/ebony, darkened and desaturated); an in-scale key looks like a real key. So the scale reads as *these keys exist* instead of *these rectangles are lighter*, which is the actual comprehension win. The layering is four-deep and order matters: material class → `.qntKeyInScale` compound rules → root marker → the **inline** mint write for the note sounding. `dimActiveLed`'s Phase-96 contract gets more load-bearing, not less: it still CLEARS the inline props rather than repainting, because the resting look is now **four** cases (white/black × in/out) and only React knows which — a hardcoded repaint would turn every released key into an out-of-scale white one.

**Two small additions in service of the same goal.** White keys carry their note name (black keys are too narrow and are unambiguous from the whites they sit between; the 953 labels even more sparsely, C keys only). And **the root note gets a mint dot** — the mask is stored as offsets *from* the root, so seeing where the root sits is what makes a transposed pattern legible rather than arbitrary.

Black keys keep `z-index: 2`, which is doing two jobs at once: it is what makes them overlap the whites they sit between, and what makes them win the click in the shared hit area.

*Verified: build clean (2 pre-existing warnings, unchanged). Phases 95 (24) and 96 (113) still pass. New `qnt-verify97.mjs` (55 checks) evaluates the **real** geometry block sliced out of `VoxShell.jsx` and cross-checks it against the **real** 953 constants: 7 white + 5 black with the right note names, white keys tiling edge-to-edge with no gap or overlap, **every black key centred exactly on its white/white seam**, the two-then-three grouping (no black key at E|F or B|C — the thing that makes it read as a piano at a glance), nothing escaping the bounds or colliding, both keyboards proven to share one derivation rather than one set of copied numbers, size-vs-the-old-strip, click-target minimums, and a sweep asserting the LED-callback wiring survived the rewrite. How it actually looks is Dylan's eye test.*

---

### [2026-09-06] Moog Phase 96 — QNT gains a scale editor, seven scales, TRIG↑ and GLIDE

Second half of the QNT perfection pass — Phase 95 fixed what was broken, this adds what was missing. Four features, all approved by Dylan up front.

**1. The 12 note lights ARE the scale now.** They were display-only: they lit the note being played and nothing else. Click one to add or remove that note, and SCALE flips to `CUSTOM`. Three resting looks instead of one — out-of-scale white, out-of-scale black (the piano-echo dimming, kept), and in-scale — while the *playing* look stays the inline mint write it always was. That layering is the one subtle part: **`dimActiveLed` now CLEARS the inline props rather than painting a resting colour**, because which of the three resting looks applies is React's knowledge, not the callback's; the old hardcoded repaint would have redrawn every extinguished light as out-of-scale.

The mask is stored as **offsets from ROOT, not absolute notes**, so dragging ROOT transposes the pattern (C major → D major lights F♯ and C♯) rather than scrambling it, and presets and custom sets behave identically under it. **The last lit note cannot be switched off** — an empty scale makes both snap implementations fall through to "nearest chromatic", which reads as broken; one note left is legitimate and musical (every input snaps to octaves of it), and is in fact Phase 94's chord-voice trick.

**2. Seven more scales** — LYDIAN, MIXOLYDIAN, DORIAN, PHRYGIAN, HARM MIN, BLUES, WHOLE — bringing the chip to twelve, ordered chromatic → modes brightest-to-darkest → gapped, so a drag walks through neighbouring sounds. `SCALE_INTERVALS` in the panel duplicates `SCALE_DEFS` in the engine (the panel needs them to seed the lights; the engine stays the audio authority). **That duplication is the drift risk this phase introduces, so the test asserts the two tables are identical key-for-key**, plus the modal identities (MAJ rotated to its 2nd degree == DOR, 5th == MIX, 6th == MIN).

**3. `TRIG↑` jack** — a pulse on every *new* quantized note, so an ENV can re-articulate per step and a slow CV sweep gets a plucked attack. Cost almost nothing: gate outs in this rack are purely logical (`{ type: 'out', node: null, isGate: true }`), so one jack entry plus a `dispatchStepActions` call reaches ENV gate/trig, KICK **and** a 960's CLK↓ with no new plumbing. Fired from **all three** places a note can change — worklet port message, knob-stepper, quantized FM — each already delta-checked except `applyVcoKnobQuantize`, which wrote the display unconditionally; harmless for a self-diffing callback, but it would have fired TRIG on every pixel of knob travel, so it is delta-checked now too. Width is a fixed 20 ms *trigger*, not a gate: a quantizer knows when a note starts and has no idea when it ends, so holding the gate open would be a guess.

**4. `GLIDE` knob** — 0–1.5 s, same range/size/units as the 960's. Applies to the worklet note path and to knob-stepper (whose old fixed `0.02` de-click ramp became the floor, so GLIDE at 0 is byte-identical to before). **Deliberately NOT applied to `qntFmTick`**, whose whole purpose is crisp stepped modulation — a glide there smears the steps back into the smooth sweep quantized FM exists to replace. This knob wins over `glideForPitchSource`; gliding *into* a quantizer is largely pointless (the staircase eats it), so the source glide stays a fallback for racks built before the knob.

**One new lie, found and closed in the same phase.** Making the lights mean "the scale" created an inconsistency that did not exist when they only showed the playing note: **while a chord sequencer drives TRP it owns root AND scale**, so the lights would have been asserting the panel's mask while the audio followed the chord. The chord-label callback (Phase 95) now carries the chord's **intervals** as a third argument, so the lights render the live chord — Am7 lights A C E G — the SCALE chip reads `CHORD` and takes the same mint glow as the ROOT chip beside it, and note clicks refuse rather than accepting an edit the override rAF would overwrite within a frame. Chord-follow is now legible instead of invisible: you can see the chord you are locked to. This is React state written once per chord (a bar or more) — nowhere near the rAF path the Zero-Re-render Rule governs.

*Verified: build clean (2 pre-existing warnings, unchanged). Phase 95's 24 checks still pass. New `qnt-verify96.mjs` (113 checks) slices the **real** constant tables out of both source files rather than transcribing them: panel↔engine scale identity, every preset well-formed (root-first, 0–11, no dupes, ascending), music-theory spot checks incl. the three modal rotations, mask↔intervals round-trip for all twelve, ROOT-transposes-the-pattern, the engine sanitiser against duplicates / out-of-range / non-integers / empty, chord-takeover light math (Am7, C, Fmaj7), and a wiring sweep asserting every call site exists. Panel feel — click targets, glow, GLIDE by ear, TRIG↑ into an ENV — is Dylan's test.*

---

### [2026-09-05] Moog Phase 95 — Module-perfection pass: QNT (audit, BYPASS removal)

Module-by-module perfection pass reaches the quantizer. Full read of the panel, the engine wiring and `public/quantizer-worklet.js`. **The snapping core was correct** — a chromatic sweep quantizes exactly right in every scale — so everything here is edges.

**Four real defects, all in the panel layer; the audio was never wrong.**

1. **Dynamic instances had no chord label.** `chordMapRef` was passed at the static call site only, so QNT 2/3/4 rendered the EXT chord-quality span with `ref={undefined}` — a slot nothing could ever write to.
2. **The label was addressed by the wrong key.** `setChordSeqChordCallback` bound to `'chordseq'` and wrote one shell-owned ref pointing at QNT 1, with **no check that the two were patched together**. So chordseq2 lit nothing, and chordseq1 stamped its chord onto QNT 1 even when its TRP cable went somewhere else. The engine had the correct pairing the whole time in `qntChordOverrideRef` (qid → csId) — the audio override used it; the label didn't. **Fix: the label is now keyed by QUANTIZER** (`qntChordLabelCbRefs[qid]`, `setQuantizerChordLabelCallbackById`), fired from inside the same `Object.entries(qntChordOverrideRef)` walk that already pushes the scale, at `drawAt` time with the step LED. The per-chord-seq callback (`chordSeqChordCbRefs` + both setters) is deleted — it could not express the pairing, so keeping it was keeping the bug's shape.
3. **Display and LEDs never cleared on cable pull.** The worklet posts `hasSignal:false`, the IN LED went dark, then `if (noteClass === null) return` left the note LED lit and the Hz readout frozen on a note nothing was playing. Now the callback clears both on that transition — **and the worklet resets `_lastMidiNote = -1` on every `hasSignal` change**, without which re-patching the *same* source at the *same* pitch is swallowed by the delta check and the panel stays blank.
4. **The chord name outlived its sequencer.** Nothing ever cleared it; the EXT row was only hidden. Patch a 960 into TRP afterwards and you got a live root beside a dead chord quality. Cleared now on TRP disconnect, on chord-seq removal, and on EXT re-connect; filled immediately on connect rather than at the next bar.

**BYPASS removed.** Dylan: *"i never use it and everything works great without it. check to see if it's even needed."* It is not. Phase 22 shipped it as a patching aid — *"useful to confirm cable patching without quantization"* — never as a fix, and nothing depends on it for correctness. It later picked up two incidental musical uses (a smooth LFO slide in Phase 58's modulation mode; returning a qnt-patched FREQ knob to continuous in Phase 57's knob-stepper), and **both are just "don't route through the quantizer"** — one cable pull, which is the modular answer. Gone from the worklet, `quantizeHzJs`, `qntFmTick`, `applyVcoKnobQuantize`, `knobQuantizedVcoIds`, `applyQuantizerParams`, the panel chip and the persisted blob. `saved.bypass` may still sit in old localStorage racks; it is ignored, which is the intended migration.

Removing it also **dissolved a design wart rather than forcing a decision on it**: OCT was silently inert while BYPASS was on (verified: C4 at OCT ±2 stayed C4), because both `_quantize` and `quantizeHzJs` applied `octShift` *inside* the branch bypass skipped. With no branch, OCT always applies.

**Two smaller items.**

- **`applyQuantizerParams` had a missing-braces trap:** `if (bypass !== undefined) notifyKnobQuantize(); recomputeQntFmRef.current?.();` — one statement guarded, the next only *looking* guarded because it shared the line. Harmless (both idempotent) but it is precisely the invisible drift that cost us the 7TH in 94b, so it does not get to stay. `notifyKnobQuantize` is gone from here entirely: post-BYPASS the glow depends only on cable state, which this function cannot change.
- **Output clamp (`QNT_HZ_MIN/MAX`, MIDI 0…127), mirrored in the worklet and `quantizeHzJs`.** Two paths could hand a VCO an unrenderable frequency: modulation mode is `baseHz · 2^v` bounded only by `MOD_MAX = 8`, and Web Audio **sums** multiple cables into one `cv-in`, so a few stacked modulators reach 8 octaves above base — measured 56,320 Hz, past Nyquist; separately C7 + OCT +3 measured 16,744 Hz. `0` passes through unclamped: it is the no-signal value, not a pitch.

**ROOT chip glows while TRP overrides it.** A TRP cable outranks the chip, but the chip kept showing and scrubbing its stale number with no indication — while the analogous case on the VCO FREQ knob has had a mint glow since Phase 57. New `.chipOverridden` (same 1.6 s mint pulse, `box-shadow` rather than `filter` so it sits clear of the chip's inset shading) keeps **one indicator with one meaning**: *this control is being driven from somewhere else.*

*Verified: build clean (2 pre-existing warnings, unchanged). Node script (scratchpad `qnt-verify95.mjs`) drives the **real** `QuantizerProcessor` — loaded from `public/` with the AudioWorklet globals stubbed — and the **real** `quantizeHzJs` sliced out of `useVoxAudio.js`, so it tests shipped code rather than a transcription: 24/24 pass covering a snapping regression guard, OCT at ±2, both clamp ends, 0-stays-0, worklet↔mirror agreement, and a three-block connect/pull/reconnect sequence proving the same note re-posts. Panel behaviour (glow, label clearing, multi-instance labels) is Dylan's ear-and-eye test.*

---

### [2026-08-27] Moog Phase 94b — The 7TH took the wrong branch in connect()

Dylan: *"it all seems to work perfectly except for the 7th."*

**My bug, from Phase 91.** Adding the 7TH output touched seven places and I updated six. The one I missed decides how a chord output is *wired* when patched to a VCO:

```js
const chordOutKind = effFrom.match(/^(chordseq\d*)-(cv|root|3rd|5th)-out$/);   // no 7th
```

With `chordOutKind` null, the 7TH failed the managed-source test and fell into the **audio pass-through** branch — `from.node.connect(glideBus)`. So that VCO's GlideBus had **two writers at once**: the chord loop's snapped `setValueAtTime` *and* the raw `SeventhOut` Signal summing in through the cable. A Tone.Signal adds its connected input to its offset, so the VCO played roughly the sum of the two — sharp, and unresponsive to the FREQ knob, since the raw term ignores the octave snap. The other three voices were fine, which is exactly why only the 7th looked broken.

I'd updated `CHORD_OUT_SUFFIX` in the very next line to include `'7th': 'SeventhOut'`, which made the miss invisible on review: the seed lookup was ready for a match that could never happen.

**Fix — remove the ability to drift.** `CHORD_VOICE_KINDS = ['root','3rd','5th','7th']` is now the single source, and all three lookups derive from it: `CHORD_VOICE_OUT_RE` (octave-select eligibility), `CHORD_OUT_RE` (managed-source test + seed), and `CHORD_OUT_SUFFIX` (node-name composition), all colocated at module level rather than one being buried inside `connect()`. Adding a 9th is one array entry plus a suffix.

*Verified: build clean. Node script (scratchpad `voice94b.mjs`) replays `connect()`'s branch decision under the old and new regexes for all five chord outputs — 7TH is the only one that changes, moving from pass-through to managed; node-name composition resolves for every kind incl. `chordseq2-7th-out → chordseq2SeventhOut`; `cv-out` correctly stays OUT of octave-select; and an assertion that no kind in `CHORD_OUT_SUFFIX` is unmatched by `CHORD_OUT_RE`, which is the drift this phase removes.*

---

### [2026-08-26] Moog Phase 94 — Chord voice → VCO: the knob picks the octave

Dylan: *"if the root is patched to the cv of a vco, then it overrides the frequency knob… and the only way to change the octave is by changing root oct on the chord sequencer but that changes all the octaves. we should make it where … you can go up or down an octave by turning the frequency knob. it kind of begins to act like a quantizer but only quantizes to the nearest octaves of the same note."*

Exactly the right framing, and the rack already had the pattern: this is the 902's **knob-stepper** mode (Phase 57) with a coarser grid — a quantizer whose scale is *the octaves of one pitch class*.

**`snapVoiceToKnobOctave(voiceHz, knobHz)`** = `voiceHz · 2^round(log2(knobHz / voiceHz))`. The chord owns the note; the knob owns the register. Rounding in **log2** space puts each switch-over a **tritone** above the octave — the widest possible dead zone either side, so a knob sweep steps cleanly instead of chattering near a boundary.

**Applied at three sites, and all three are needed.** Miss any one and the knob feels broken:
1. the chord loop's voice write (each new chord lands in the knob's register);
2. `updateVcoParams` — re-snaps off a new `chordVoiceLastHzRef` so the knob responds **while a chord is held**, not only at the next chord;
3. `connect()`'s seed — otherwise patching parks the VCO on the chord's own octave until the next step moves it.

**The FREQ knob takes the same mint glow as quantizer knob-stepper mode.** `knobQuantizedVcoIds` now returns chord-voice VCOs too, so one indicator keeps one meaning: *this knob is stepping — its position is not literally the pitch.* Without it the knob reads 220 Hz while the VCO plays 261.6 and nothing explains why.

**ROOT OCT is mathematically absorbed for a knob-controlled VCO.** Octave-shifting a note cannot change the set of its own octaves, so the knob always wins — verified across ROOT OCT −2…+2, all landing on the same pitch. That is the intended trade (per-voice registers were the entire request), and ROOT OCT still governs any voice patched somewhere other than a VCO `cv-in`. Flagged to Dylan rather than left to be discovered.

**Unplanned bonus worth recording:** because each voice's octave is now independent, **inversions and open voicings are hand-buildable** — at some knob positions the 5th naturally sits below the root. That is a manual subset of the auto voice-leading discussed as future work (#5), which lowers the value of building the automatic version first.

*Verified: build clean, no new warnings (also cleared a stale `dispatchStepActions` dep warning left by 92). Node script (scratchpad `octave94.mjs`): pitch class preserved at every knob position across all four voices; step points land on F# for a C voice; ROOT OCT absorbed; zero/negative Hz guarded.*

---

### [2026-08-26] Moog Phase 93b — CLK ÷ folded into CLOCK DIV

Dylan on 93: *"the clk ÷ … essentially does the same thing the clock div does, which is a feature that i want. is it possible to just take away the clk ÷ and have the clock div do the same thing when the 960 is synced to the chord sequencer?"*

Right, and I should have built it this way. Both chips answered one question — *how long does a chord last* — and only the unit differed with the clock source. Two controls where one has a spare state is clutter, and the rack already had the pattern for this: the **LFO's RATE becomes a musical division in sync mode** (Phase 65), one control whose meaning follows the cable.

- **`CLK ÷` deleted.** CLOCK DIV now scrubs `CHORD_DIVS` (½–4 BAR) when unpatched and `CHORD_CLK_DIVS` (÷1–÷8) when a cable is on CLK↓ — one `dragChipProps` call with the value list chosen by `extClocked`.
- **Both values persist independently**, so patching and unpatching never loses the other setting — the LFO's behaviour across free/sync.
- **The label stays `CLOCK DIV`.** Phase 70 settled this: *"a real faceplate is silkscreened — it never relabels itself."* The VALUE carries the mode instead, and a `÷` prefix cannot be mistaken for a bar count.
- The chip no longer greys out while externally clocked — it is live in both modes now, so the old `EXT` placeholder (which said "this does nothing right now") is gone with it.

---

### [2026-08-26] Moog Phase 93 — CYCLE↑: picking which 960 a chord progression follows

Dylan: *"since there's two 960s and there could be more added, it's hard to tell the chord sequencer which 960 to follow in terms of steps so that we could get a 3/4 or 5/4 etc chord progression."*

**The Phase 92 clock jacks answered "which 960" but not "how often".** CLK↑ pulses once per *step*, so patching it into a chord seq's CLK↓ changed the chord on every eighth note — three chords per bar of 3/4, not one. What was missing is a pulse at the **top of the cycle**.

**`${seqId}-cycle-out` — one pulse per completed cycle.** Picking which 960 a progression follows is now a cable, in the module's own idiom: patch that 960's **CYCLE↑** → chord seq **CLK↓**.

**Detection is derived, not counted, and that is the whole point.** The step scan only ever moves forward and wraps, so landing on the **first playing step** means the cycle just came round — `idx === firstPlaying`, recomputed per step. So CYCLE↑ tracks the 960's *real* length as skips are edited **mid-run**: skip down to 3 steps and the chords change every 3 with nothing else to touch. The obvious alternative — a "divide by N" setting on the chord seq — would have made the user keep N in step with the 960 by hand, which is exactly the coordination problem being reported. The per-step scan costs one pass over ≤16 array entries at a few steps a second.

- **CYCLE↑ is a pulse, not a gate.** On a step that is not the top of the cycle it emits *nothing* — it does not release, the way an unfired GATE↑ does. `dispatchStepActions` gained `cycleSrc` / `isCycleStart` for this rather than a second dispatch path, so the shared clock-recursion guard still covers it.
- **Also added: a divider** (1/2/3/4/6/8 incoming pulses per chord). *Beyond the literal ask* — with CYCLE↑ alone a progression can only change every bar, and "every two bars" is too common to leave out. Shipped as a separate `CLK ÷` chip and **folded into CLOCK DIV in 93b** (below) after Dylan pointed out the duplication.
- **Divider phase is "advance on the FIRST pulse, then every Nth."** Counting the other way swallows the downbeat and leaves the opening bar chordless while the counter warms up. Re-phased by `powerOn`, `resetSequencers` (so a Workstation take opens on chord 1) and any CLK ÷ change.

*Verified: build clean, no new warnings. Node script (scratchpad `cycle93.mjs`) replays the scan + divider — 4/4, 3/4, 5/4 and 7/8 each advance the chord exactly once per bar at ÷1; 3/4 at ÷2 advances every 6 steps; chord 1 always lands on the downbeat; a skipped first step correctly moves the cycle top to step 2; a single-playing-step 960 pulses every tick.*

---

### [2026-08-24] Moog Phase 92 — CHORD SEQ reaches parity with the 960; one drag gesture everywhere

Dylan, in one batch: drag selectors on the chord seq's CLOCK DIV / ROOT OCT **and the quantizer**; the chord seq should **follow the 960**; per-chord **turn-off** so a 7-bar or 3-bar progression is possible; **clock jacks**; **gate out**; and drag for the per-step root/quality.

**1. Per-step PLAY / REST / SKIP — the 960's Phase 89 contract, instance-for-instance.** SKIP leaves the cycle (3- and 7-chord progressions); REST advances the chord but fires no gate, so a progression can move underneath a sustained note without re-articulating it. Same bounded scan, same all-skipped early return, same three-state lamp — the chord step reuses `.seqGateBtn` / `.seqGateOn` / `.seqGateSkip` **wholesale**, so the two modules are the same control rather than lookalikes: one place to restyle, identical colour semantics. Plate subtitle carries the live length (`8-CHORD CYCLE (1 SKIPPED)`).

**2. GATE↑.** Fires on every PLAY chord at 80 % of the instance's division. Chord stabs no longer have to borrow a 960's gate, which fires on *its* rhythm rather than the chord's.

**3. CLK↓ / CLK↑ — the chord seq follows the 960.** Same contract as Phase 87's: CLK↓ stops the internal Loop and each pulse advances one chord; CLK↑ pulses once per executed step. `advanceChordSeq` extracted from the Loop body exactly as `advanceSeq` was, plus `applyChordSeqClockSource` (connection-counted, not a boolean, so two cables into one CLK↓ don't have the first removal re-arm the internal clock) and the `powerOn` ext-clock skip.

**The one genuinely new hazard: a MIXED clock cycle.** 960 CLK↑ → chord CLK↓ → chord CLK↑ → 960 CLK↓ is a legal patch and an infinite mutual recursion *inside the audio callback*. That is why the gate/clock dispatch was **extracted into a shared `dispatchStepActions`** rather than copied into the chord loop: the depth guard has to be **one counter across both module types**, and two copies would each have had their own. Verified capped, no overflow.

**4. One drag gesture for every value chip.** `beginDragSelect` now backs nine chips — VCO RANGE, 960 CLOCK, chord CLOCK DIV / ROOT OCT / per-step root + quality, QNT SCALE / ROOT / OCT. **Drag to scrub, click to step one**, so single nudges stay one click (the old click-cycle behaviour is preserved, not replaced). `wrap: true` on the circular lists — pitch class and chord quality — because clamping made B→C a twelve-step crawl; ordered ranges clamp so their ends are felt. QNT BYPASS stays a plain click: it is binary, there is nothing to scrub.
   - **Scope note:** this also converted **VCO RANGE**, which Dylan didn't ask about. It was the duplicate implementation everything else was being matched to, and leaving it forked would have meant two drag gestures to keep in step. Its drag behaviour is unchanged; it *gains* click-to-step.
   - `ns-resize` on the chips is load-bearing, not decoration — it is what the cabinet's `isInteractive` check reads to know this is a control rather than empty faceplate (the pan listener is native on `.cabinet`; React dispatches from `#root`, an ancestor, so `stopPropagation` cannot reach it — the Phase 87c lesson).

*Verified: build clean, no new warnings. Node script (scratchpad `chordseq92.mjs`): 3-chord / 7-chord / mid-gap cycles, all-skipped (no hang), gate-vs-clock firing per step state, the mixed 960⇄chord recursion cap, and a pre-92 chord step with neither key still playing and gating.*

**Answered but not built:** inversions / voicings (#5) — explained to Dylan rather than implemented, pending his call. **Declined by Dylan:** 16 chord steps (#6).

---

### [2026-08-22] Moog Phase 91 — LFO waveform glyphs + CHORD SEQ audit

**LFO waveform taps now match the VCO.** Dylan: *"the lfo has the wave forms listed as abreviations… make it like the vco where it is the symbol of the wave form and have it be in the same order."* Swapped the `SIN/TRI/SQR/SAW` text for the existing `<WaveIcon>` glyphs and reordered to the VCO's **SIN · TRI · SAW · SQR**. They are the same four shapes on both modules, so a word-vs-symbol split plus a swapped saw/square order made two identical rows read as unrelated. **Jack ids are untouched** (`-sqr`, `-saw`) — a saved rack stores cables by jack id, so only render order moved and existing patches reload correctly.

---

**CHORD SEQ audit — four fixes.**

**1. The chord-type selector barely affected the sound.** `CHORD_VOICE_INTERVALS` has always held **four** tones per chord and the loop computed all four — but only three jacks existed, so `voiceHz[3]` was discarded every step. Measured: ROOT/3RD/5TH emitted `[0,4,7]` for **CMAJ, CDOM and CMAJ7 alike**, and `[0,3,7]` for **CMIN and CMIN7**. Choosing "dom7" or "maj7" changed the panel label and the quantizer scale but not one note of the chord you could actually patch. Added the **7TH output** (the 7th on a 7th chord, the octave on a triad) across its seven touchpoints — static node + jack map, dynamic node + jack map + disposal `nodeNames`, `CHORD_OUT_SUFFIX` in `connect()`'s seed lookup, the loop write, the `VOICE_HZ` glide map, and the panel. Verified: all seven chord types are now distinct. *This adds a jack to the panel* — the only visible change in this phase, and the reason the defect is worth calling a defect rather than a missing feature: the code's own comment said "4-note chords use all four tones."
   - Deliberately **not** added to `cvPassthroughInput`, per Phase 90 — it is the chord seq's own program, not an incoming note travelling onward.

**2. Step LED and chord-name label fired `lookAhead` early.** They were called straight from the `Tone.Loop` callback, which runs 100 ms ahead of the audio (200 ms at reduced performance quality) — so the LED and the chord name ran ahead of the chord you could hear. This is exactly the Phase 79 `drawAt` fix the 960 already had; the chord seq never got it. Both are pure DOM writes, so draw time is where they belong. The quantizer `postMessage` deliberately **stays** at schedule time — it is audio-domain config that must land *before* the audio does.

**3. Hardcoded `% 8` with no step guard** — the same class as the 960's `% 16` fixed in Phase 87. A steps array that is not exactly 8 long reads `undefined`, and the next line (`step.rootClass`) throws **inside the audio callback**, killing the Loop for the session. Now `% steps.length` with a `!step` bail.

**4. Same unguarded index in the snapper rAF** — worse there, because one bad instance throws out of the loop that serves **every** chord seq in the rack, not just itself. Optional-chained with a `continue`.

*Verified: build clean, no new warnings. Node scripts (scratchpad `chordaudit.mjs`, `chord7.mjs`) quantified the LED lead time and proved the voice-out collisions before → all seven types distinct after.*

**Deliberately NOT changed:** the chord seq's CLOCK DIV / ROOT OCT are still click-to-cycle while the 960's CLOCK is now a drag selector. Click-to-cycle is the rack's majority pattern (the quantizer's four selectors sit right beside these), so converting them is a design call for Dylan, not a bug fix to make unilaterally.

---

### [2026-08-21] Moog Phase 90 — A 960 rest was muting the chord sequencer's voice outs

**Dylan-reported.** Patch: `seq pitch-out → chordseq cv-in`, plus VCOs driven from the chord seq's `root-out` / `3rd-out` / `5th-out`. Turning a step OFF on the 960 silenced those chord-voice VCOs too — *"the sequencer's note being off shouldn't affect anything else except itself."*

**Cause — a Phase 76 over-reach, not a new regression.** The rest-step mute walks `resolveCvOrigin` to find which VCOs a 960 drives, and `cvPassthroughInput` declared **all four** chord-seq outputs to be pass-throughs of its `cv-in`:

```
chordseq*-{cv,root,3rd,5th}-out ← chordseq*-cv-in
```

Only `cv-out` actually is. The voice outs are generated from the chord sequencer's **own step program** — `CHORD_BASE_HZ · 2^(rootClass/12)` scaled by ROOT OCT and the chord intervals — and `buildChordSeqLoop` fires them *"always… regardless of cv-in state"*. They never carry the incoming 960's note. So a VCO on ROOT resolved back to `seq-pitch-out` and got gated by a step that has nothing to do with it. The bug needed a 960 **and** a chord seq **and** a VCO on a voice out to show up, which is why it survived from 76 to here.

**Fix:** one regex — `(cv|root|3rd|5th)` → `cv`. A rest may only silence the note it is a rest *for*.

**The general rule, written on the function**, because this is the natural failure mode of a transitive walk and the list will tempt future additions: an output belongs in `cvPassthroughInput` only if *the value at that output is literally the value that arrived at the input*. `cv-out` qualifies (snapped to the chord, but the same note travelling onward); ROOT/3RD/5TH do not.

*Verified: build clean. Node script (scratchpad `mute.mjs`) transcribing `cvPassthroughInput` + `resolveCvOrigin` over Dylan's exact patch — on a rest, `cv-out`-fed and directly-patched VCOs mute; ROOT/3RD/5TH-fed VCOs do not. Both Phase 76 behaviours regression-checked: a quantizer in the path still resolves to its 960 (`seq2 → qnt → vco` ⇒ `seq2-pitch-out`), and a chord seq running its own program with nothing in `cv-in` still terminates at itself rather than gating to an unrelated 960.*

---

### [2026-08-14] Moog Phase 89b — SKIP becomes a lit red lamp

Dylan: *"for the third one, it doesn't go dim and have a red line through the button, but instead let's make it where the button lights up red and the buttons don't go dim and the red button indicates that the step is skipped."*

Better than what I shipped, and for a reason worth writing down: I had treated skip as an *absence* (unlit button, struck through, whole column faded), but the user's model is three **positive** states — green lamp, dark, red lamp. A lamp colour is read instantly; a slash plus a fade is read by comparison against neighbours.

- `.seqGateSkip` rebuilt on exactly the `.seqGateOn` recipe — same radial gradient geometry, same inset highlight, same outer glow — in the red family already established by `.seqLedActive`. The two states now read as one control with two colours rather than two different treatments.
- `.seqStepSkipped` deleted outright (both the rule and its JSX application); nothing dims. Grepped clean, no dead references.
- **Lights-out follow-through:** its rule was `.seqGateBtn:not(.seqGateOn)` → hide, which would have hidden the new red lamp. Lights-out hides what *isn't lit*, and skip is now a lit state, so the selector gained `:not(.seqGateSkip)`. Both lamps survive the dark; only REST vanishes.

---

### [2026-08-14] Moog Phase 89 — Per-step SKIP: odd time signatures on a 16-step 960

Dylan: *"give it the ability to not only turn off a note and have it not be played, but also have it be skipped… my goal is to make it possible to have songs with different time signatures… right now everything is set to be 4/4 because of the 16 step sequencer."*

**The distinction is time.** A REST holds the gate low but still consumes its slice of the bar — 16 steps of anything is still 16 steps long. A **SKIP leaves the cycle**: `advanceSeq` now walks forward to the next non-skipped index, so a skipped step never becomes current and never costs a tick. Skip 13–16 and the 960 is a 12-step sequencer. Workflow for a meter: **CLOCK = the denominator, playing steps = the numerator** (3/4 = CLOCK `1/4` + 3 steps; 7/8 = CLOCK `1/8` + 7).

- **`step.skip`, additive.** Steps saved before this phase have no such key; `undefined` is falsy, so every existing rack loads as a full 16-step cycle. Rides the existing wholesale `steps` persistence — no store migration.
- **The scan is bounded by `steps.length`.** An all-skipped sequencer would otherwise spin forever *inside the audio callback*. It returns early having consumed the tick, writes no pitch, fires no gate, and clears the position LED.
- **CLK↑ still pulses once per played step** — one Loop tick resolves to exactly one non-skipped step, so a chained 960 advances in lockstep rather than in the master's un-skipped time. Fell out of the design; verified rather than assumed.
- **UI: three states on the one button** (PLAY → REST → SKIP), not a second per-step control — 16 columns have no room for another affordance, and cycling is how hardware step switches behave. SKIP renders as an amber **slash across an unlit button**, deliberately not just "darker", because REST is already dark and the two must not read the same. The whole column dims to 0.34 so pattern length is legible at a glance, with the gate button exempted back to full opacity (it is the way *out* of skip, so it must not be the hardest thing to see). Skipped columns stay interactive — a step can be pre-dialled while skipped, and skipping never destroys programming.
- **The plate subtitle now carries the LIVE length** (`SEQUENTIAL CONTROLLER · 12-STEP CYCLE (4 SKIPPED)`) instead of a fixed `16-STEP`. Counting greyed-out columns by eye is precisely what this feature exists to avoid. The dynamic string is *shorter* than the old fixed one in every case, so it cannot grow the tier and re-scale the rack (the Phase 87d lesson).
- **Known and intended:** the cycle floats free of the Transport bar line. 12 steps at `1/8` is 1.5 bars of 4/4, so it phases against a chord seq at `1m` and against the Workstation timeline. That is a modular sequencer behaving correctly — its cycle is its own length — not a drift bug.

*Verified: build clean, no new warnings. Node script (scratchpad `skip.mjs`) transcribing the advance block across wrap-around, `3/4`/`5/4` tail-skips, a mid-pattern gap, skip-step-1, a single playable step, **all-skipped (no hang)**, an 8-entry legacy array, and the pre-89 step shape with no `skip` key. Feel is Dylan's ear test.*

**Follow-up worth considering:** a **LENGTH** control (play steps 1..N) would be one gesture for the common "just make it 12 steps" case, where skip is four clicks. Skip stays strictly more general — it can punch a hole mid-pattern, which LENGTH cannot — so the two complement rather than replace each other.

---

### [2026-08-09] Moog Phase 88 — Two notes per step through the chord sequencer

**Dylan-reported.** Patch: `seq pitch-out → chordseq cv-in`, `chordseq cv-out → vco cv`, `vco out → vca in`, `env out → vca cv`, `seq gate-out → env gate`. *"there seems to be two notes playing on a single step… it sounds like it's playing the previous note and going to the correct note real fast"*, worst on a step that is switched **off**.

**Cause: the pitch was polled while the gate was scheduled.** Everything a 960 step does is scheduled sample-accurately at the step's audio `time` — pitch Signal, rest-step VCO mute, and the env gate, all `lookAhead` ahead of now. But a chord seq's `cv-in` is an **analyser**, and the pitch reached the VCO only when the snapper rAF next polled it: an analyser buffer plus up to a frame of wall-clock latency. So the envelope attacked at exactly `time` while the VCO was still on the **previous** step's pitch, and the correct pitch arrived tens of ms later. Two notes, every step.

The rest-step case is louder for a reason worth recording: with a rest before it, the previous note's release has fully died, so the late pitch gets a **fresh gate opening on the wrong note** — a distinct articulation — instead of blending into a note that is already ringing. Nothing was wrong with the rest itself; Phase 76's transitive mute resolves `chordseq-cv-out → chordseq-cv-in → seq-pitch-out` correctly and does gate the VCO. The rest just exposed the race.

**Fix — split ownership by source kind, the same split `connect()` already applies at a VCO's `cv-in`.** Polling is right for a genuine audio source (an LFO, a VCO) and wrong for a 960, whose value and timing the step loop already knows. New module-level `managedPitchSourceFor(csId, connections)` returns the 960 feeding a chord seq's `cv-in`, or null:
- **`advanceSeq`** now writes that chord seq's `PitchOut` and every downstream VCO `glideBus` — snapped to the chord seq's current step — at the step's `time`, right beside the direct-VCO write it already did. Glide is the **seq's**, which is what `glideForPitchSource` resolves for this path today.
- **The snapper rAF stands down** for a managed instance (Single Writer). It flags `chordSeqInputActive` true by definition rather than inferring it from the analyser — no warm-up dependency — and clears its delta gate so a cable pull resumes cleanly.
- **`buildChordSeqLoop` re-snaps on chord change**, via a new `seqLastHzRef`. Without this the fix would be half-done: at a bar line the held pitch would stay snapped to the *previous* chord until that 960's next step, because the 60 fps rAF that used to cover it has just stood down.

**Order-independence, verified rather than assumed.** At a bar line both Loops fire at the same `time` and both write the same param. A same-time `setValueAtTime` replaces the earlier event, so whichever Loop Tone runs second wins — and by then both refs it reads (`seqLastHzRef`, `chordSeqCurrentStepRefs`) are current. Node script (scratchpad `seqchord.mjs`, transcribing `managedPitchSourceFor` + `snapToChordHz`): seq-first and chord-first both land on **261.6256 Hz**, so the result does not depend on Loop creation order. Source detection also checked against a plain-audio source (`lfo-out`, → null, snapper keeps it) and an unpatched second instance (→ null).

*Out of scope, deliberately:* `kbd-pitch-out → chordseq-cv-in` still polls. The same race exists but is far milder — the keyboard writes at `Tone.now()` with no lookAhead to open a gap — and fixing it means a second write site in `updateKeyboard`, tangled with the vibrato rAF that owns kbd-connected glideBuses. Logged here rather than half-done.

*Verified: production build clean, no new warnings; convergence + detection unit-tested as above. The audible result is Dylan's ear test.*

---

### [2026-08-08] Moog Phase 87e — BPM field back to chip type scale

Dylan: *"now the bpm stays the same size but it's kind of small. make it bigger like the size it was before while insuring that it stays that size always."*

My bug, introduced in 87c and carried through 87d. `.bpmInput` was written as a chrome-stripping layer over `.selectorValue` and included `font-size: inherit`, `letter-spacing: inherit`, `font-weight: inherit` alongside the `font-family: inherit` that was actually needed. A form control doesn't inherit `font-family` by default — but it *does* pick up `font-size`/`weight`/`letter-spacing` from `.selectorValue`, which the element also carries. `.bpmInput` is declared later at equal specificity, so each `inherit` **won**, and the field rendered at the body's ~13 px while every chip beside it stayed at 21. Fixing the box in 87d was correct and unrelated; the type was the visible problem all along.

- Dropped the three unwanted `inherit`s; kept `font-family: inherit`, with a comment on the rule saying why the other three must not come back.
- Width `3.6em → 3.2em`. The `em` now resolves against the element's own restored 21 px rather than the inherited 13 px, so the old value would have made the chip far wider than its neighbours. 3.2em fits "300" plus caret room and stays fixed, so digit count never reflows the row.
- Swept the rest of the stylesheet for the same pattern: no other rule uses `font-size`/`letter-spacing`/`font-weight: inherit`.

---

### [2026-08-08] Moog Phase 87d — BPM field: stop rescaling the rack, commit on click-away

Dylan on 87c: *"when i select the bpm to type in one that i want, the whole display get's smaller and then back to the normal size when i press enter… also if i select it but then tap a different area, then it will automatically unselect it."*

**1. The rack was rescaling, and the BPM chip was only the trigger.** 87c swapped a `<span>` readout for an `<input>` on click. Both carried the same `.selectorValue` + fixed-width `.bpmValue`, so the *width* matched — but as flex items both are blockified, and an `<input>`'s intrinsic content height comes from the browser's own field metrics, not the span's line box. A 1–2 px difference in one module grows the tier, which grows the cabinet's natural height, which makes `fit()` recompute the global scale: the **whole rack** shrinks on click and springs back on commit. Exactly the mechanism `tierRow2`'s extra VCF width exists to avoid ("a wrap adds ~110px to the tier and shrinks the whole rack via fit()") — this one just needed 1 px, because `fit()` doesn't care how big the delta is.

Trying to match the two boxes pixel-for-pixel would be a guess against browser field metrics. **The fix is to make the question unaskable: the field is an `<input>` in both states and is never swapped.** Unfocused it renders `String(tempo)` (so the knob still drives it); focused it renders the draft. "Editing" is now just `:focus`, no element mounts or unmounts, and there is no second box to differ.

- That moved the mint editing cue into CSS, where it promptly lost: `.selectorGroup:hover .selectorValue` is (0,3,0) and a bare `.bpmInput:focus` is (0,2,0), so the border reverted to the hover colour whenever the cursor sat on the field being edited. Rescoped to `.selectorGroup .bpmInput:focus` and placed after the hover/active rules so it wins the tie on source order.

**2. Click-away didn't commit, and blur is the wrong tool for it.** `onBlur` was already wired. It never fired, because most rack controls — jacks, `VoxKnob`, the RANGE and CLOCK selectors — call `preventDefault()` on mousedown to own their drag, and preventDefault on mousedown suppresses the browser's focus change. Click a knob mid-edit and the BPM field simply kept focus. Fixed with a **capture-phase `window` mousedown listener** bound only while editing: capture so a target that `stopPropagation`s can't hide the click, and `contains(e.target)` so clicking inside the field is not a click-away. It calls `commitBpm()` then `blur()`; `commitBpm` is idempotent behind an `editingBpmRef` guard because that `blur()` re-fires it.

**Note for the next control like this:** `editingBpmRef` / `bpmDraftRef` are written **eagerly in the handlers**, not only by the render-time inline sync. A focus and a blur that both land before the next render would otherwise leave the ref stale, `commitBpm` would early-return, and the edit would vanish silently.

---

### [2026-08-07] Moog Phase 87c — CLOCK becomes a drag selector; BPM becomes typeable

Dylan: *"move the clock cycle to the right of the glide knob and make it like range button on the vco's where you can scroll up and down to change it… for the tempo on the i/o, make it where the bpm is displayed that it can be selected and a user can type in what bpm they want."*

- **CLOCK chip moved into the 960's `.knobRow`, right of GLIDE**, and converted from click-to-cycle to the **VCO RANGE gesture** — `handleClockDragStart` is a direct peer of `handleRangeDragStart` (window mousemove/mouseup bound on mousedown, `CLOCK_DRAG_PX` 16 px per step, clamped rather than wrapped). `.seqBpmDisplay` deleted; nothing else used it.
- **`SEQ_DIVS` reordered slowest → fastest** (`1m … 16n`). RANGE's convention is up = higher pitch = "more", so up must mean *more steps per bar*, i.e. the shorter division. Click-cycling had no direction, so the old fastest-first order was arbitrary; a drag gesture makes it meaningful.
- **The chip is inert while `extClocked`** — `handleClockDragStart` early-returns and the `ns-resize` cursor is dropped, so an externally-clocked sequencer can't be scrubbed to a division that isn't in effect.
- **I/O BPM is click-to-type.** Click swaps the readout for a text input carrying the same `.selectorValue` chrome plus a shared `.bpmValue` fixed width, so the chip doesn't resize on entry; `.bpmInput` only strips browser field chrome and recolours the border mint as the editing cue. Enter/blur commits clamped to 20–300 (`BPM_MIN`/`BPM_MAX`, now also feeding the knob's mapping so knob and field share one range constant), Escape reverts via `escapeRef`, empty/non-numeric keeps the old tempo.
- **Camera-pan interaction, and a correction to a comment that has been wrong since the VCO RANGE shipped.** The pan listener is native and lives on `.cabinet`; React dispatches from `#root`, an *ancestor*, so a React `stopPropagation` runs **after** the pan handler and cannot stop it. What actually protects an interactive control is the camera's own `isInteractive(e.target)` guard — `closest('button, input, select, [data-jack-id]')` or a computed cursor in its allow-list. The BPM input was already covered by `closest('input')`; the readout was **not**, so `'text'` was added to the cursor list (cursor is an inherited property, which is also why the CLOCK chip's `ns-resize` on the wrapper protects the spans inside it). `stopPropagation` genuinely does work for **keydown**, because those listeners (QWERTY notes, Escape reset-view) are on `window`, *below* `#root` in the bubble order, and React's synthetic `stopPropagation` calls the native one — so Escape-to-cancel can't also reset the camera.

---

### [2026-08-07] Moog Phase 87b — Master clock moves to I/O

Dylan, on the Phase 87 shared-tempo store: *"since the tempo for the whole rack is always going to be one tempo, i'm thinking we should take away all the tempo knobs from the sequencers and have there be one tempo on the i/o that will control all the tempo."* Correct, and simpler than what 87 shipped — 87 kept N knobs in sync; this removes N−1 of them.

- **TEMPO knob + BPM readout deleted from `SequencerModule`**, along with its `onTempoChange` prop and all three call sites (seq1, seq2, dynamic `seq3+`). A 960 no longer has *any* tempo concept — only CLOCK DIV, its own subdivision of the master clock.
- **`IoModule` owns it.** It already owns the other two rack-wide controls (POWER, MASTER volume), so the master clock belongs in the same row: `lg` TEMPO knob + BPM chip beside MASTER, subtitle now `4-CH MIXER · MASTER CLOCK · OUTPUT · POWER`. `IoModule` is the sole caller of `audio.setTempo` — a real Single Writer, not N writers kept in agreement.
- **The Phase 87 shared store is gone** (`useSharedTempo` / `tempoSubs` / module-level `sharedTempo`). With one owner the subscriber machinery was dead weight; `tempo` is now plain `useState` persisted in the existing `io` settings blob. What survives is `readSavedTempo()`, which walks the migration chain `io.tempo → tempo.bpm → seq.tempo → 120` so racks saved under either earlier layout restore their BPM.
- **GLIDE promoted `sm` → `lg`** into the space TEMPO vacated. Keeps the left column's height matched to the step grid (a short column would have shrunk the module and re-scaled the whole rack through `fit()`) and glide is a fine-adjustment control that genuinely wants the bigger knob and its tick numerals.
- CLOCK DIV chip moved to its own fixed-width class (`.seqClockValue`, 5em) — `.selectorValueRange`'s 3em would have clipped `1 BAR`, and a fixed width stops the column jittering as the label cycles.

---

### [2026-08-07] Moog Phase 87 — 960 audit: dead CLK ports, stuck rest-mute, one shared TEMPO

Module-perfection pass moves from the vocoder to the 960. Five defects, all found by reading the module against VOX_ARCHITECTURE §3 rather than by report.

**1. CLK↓ / CLK↑ were dead jacks — since Phase 9.** Both were registered as `{ dest: null }` / `{ node: null }` with no `isGate` flag, so `connect()` hit its `if (to.dest === null) return` / `if (from.node === null) return` no-ops. The jacks rendered, accepted cables, drew the cable, and did **nothing** — exactly the 911 TRIG class of bug fixed in Phase 78, and the same silent-no-op signature. §3 has listed both as functional ports since day one.

Fixed by putting them in the **gate domain**, not the audio domain (a clock is a pulse, not a signal to route):
- `${seqId}-clk-out` → `{ type: 'out', node: null, isGate: true }`. Fires from the step body on **every** step — a clock is a metronome, so unlike GATE↑ it ignores the step switch and the probability roll.
- `${seqId}-clk-in` → `{ type: 'in', dest: null, isGate: true, isSeqClock: true, seqId }`. `connect()`'s gate branch gets an `isSeqClock` case ahead of the kick case; the action advances that sequencer.
- **External clock replaces the internal one** (§3: "Overrides internal clock"). `applySeqClockSource(seqId)` counts live `isSeqClock` connections for that instance and `loop.stop()`s / `loop.start(0)`s accordingly. Counted over connections rather than kept as a boolean so two cables into one CLK↓ (cables fan in) don't have the first removal re-arm the internal clock. `powerOn` skips ext-clocked loops — starting one would run the sequencer at two rates at once.
- **Recursion guard.** seq1 CLK↑ → seq2 CLK↓ → seq2 CLK↑ → seq1 CLK↓ is a legal patch and an infinite loop. `seqClockDepthRef` + `SEQ_CLOCK_MAX_DEPTH = 4` turns a cycle into a harmless truncation instead of a stack overflow inside the audio callback.
- Any gate-domain source drives CLK↓, so **KBD GATE↑ → CLK↓ = one step per keypress**, for free.

**2. A pulled cable could mute a VCO permanently.** The rest-step mute writes `${vcoId}bus`, and the 960's step loop is that gain's single writer. Pull the cable while the sequencer sits **on a rest** and nothing ever writes it again — the VCO is silent until the next power cycle (`powerOff` has had a re-open loop for exactly this reason since Phase 76). Worse through a quantizer or chord seq: pulling the cable feeding *that* module leaves the VCO's own cable intact, so the mute becomes unreachable and permanent. New `reopenUngatedVcoBuses()` runs after every disconnect (both the `isVcoCv` branch and the generic tail — the tail is what covers the transitive case) and on `removeModule('seq')`. It re-opens only VCOs whose resolved CV origin is no longer a live sequencer, so it never fights the loop for a VCO the loop still owns.

**3. Every 960 wrote the same global TEMPO.** Each module had its own TEMPO knob → `Tone.Transport.bpm`. With two sequencers the knobs fought, each panel displayed its own stale number, and whichever mounted last silently won — a Single Writer violation hiding as a feature. Tempo genuinely *is* one shared value (the Transport is the rack's master clock), so it now lives in one module-level store (`useSharedTempo`, subscriber set + `useModulePersist` under the pseudo-id `tempo`, migrating from seq1's old saved value). Every 960 reads and writes the same number.

**4. Per-sequencer speed had nowhere to live — new CLOCK DIV.** The loop interval was a hardcoded `'8n'`, so with tempo shared there was literally no way to run two sequencers at different speeds. Added `seqDivisionRefs` + `setSeqDivisionById` (the same shape as the chord seq's `setChordSeqDivisionById`, which has shipped since 60e) and a CLOCK selector chip: 1/16 · 1/8T · 1/8 · 1/4T · 1/4 · 1/2 · 1 BAR. The chip reads **EXT** and goes idle-styled when a cable is on CLK↓ (cable-derived, the LFO SYNC-chip pattern) — a stopped sequencer whose knob no longer does anything otherwise reads as a dead module. **Gate length now follows the instance's own division**; it was computing `Tone.Time('8n')` regardless, which would have held envelopes for the wrong slice of every non-8n step.

**5. Two smaller ones.** The plate silkscreen still read `8-STEP` after the 16-step expansion (Phases 14–18). And the step modulo was a hardcoded `% 16` — a rack saved with an 8-entry array would have indexed `undefined` and thrown inside the audio callback; it is now `% steps.length` with a `!step` guard.

**Bonus, adjacent:** `updateKeyboard`'s gate loop destructured `{ env }` unconditionally and called `env.triggerAttack()`. A kick action carries **no env**, so patching **KBD GATE↑ → KICK GATE IN** threw a TypeError on every keypress instead of playing the drum. It now branches on `isKick` and triggers the kick properly (same body as the step loop's), plus a `!action.env` guard.

*Verified: production build clean (no new warnings). The audible behaviour — clock chaining, EXT freeze, rest-mute recovery, division timing — is Dylan's ear test.*

---

### [2026-08-07] Moog Phase 86 — Vocoder: kill the pitch-rate ripple (the "static")

**Files modified:** `useVoxAudio.js`

Dylan: "the sound still seems kind of loose and it almost seems like when I speak there's like a static sound of the wave sound."

**"Static" is an artefact, not a tonal balance — and Phase 84 caused it.** That reframing is what finally located this. The 1.5 ms attack introduced in 84 is fast enough to track individual **glottal pulses**, so the follower re-imposes the speaker's PITCH onto the carrier as amplitude modulation. Measured on a voiced 730 Hz formant with 120 Hz glottal pulses:

| configuration | pitch ripple | consonant 90 % rise |
|---|---|---|
| symmetric 8 ms (pre-Phase-84) | 28.7 % | — |
| **asym 1.5/27 ms, flat 300 Hz post (shipped in 84)** | **18.9 %** | 8.4 ms |
| asym, flat 60 Hz post (best single value) | 7.4 % | 15.1 ms |
| **asym, per-band 20 → 121 Hz post** | **6.0 %** | **12.5 ms** |

Phase 84 *did* improve it (28.7 → 18.9 %) but nowhere near enough, and the residue is plainly audible — which explains the otherwise puzzling "I can hear DECAY but it didn't make much difference": **release was never the culprit, and the post-filter was parked at 300 Hz, far too high to reject a 120 Hz ripple.**

**Why per-band rather than one lower number.** Pitch ripple (~120 Hz) and consonant onset bandwidth (~30 Hz) are barely a decade apart, so a flat cutoff always trades one for the other — 60 Hz flat still leaves 7.4 % ripple *and* slows consonants to 15 ms. But the two problems live in **different bands**: pitch ripple is a VOICED phenomenon concentrated low and mid, while consonants are HIGH and mostly unvoiced noise with no pitch ripple to reject at all. `vocEnvPostHzFor(f) = 20 · (f/100)^0.41` (20 Hz at the 100 Hz band → 121 Hz at 8 kHz) therefore beats the best flat value on **both** axes simultaneously.

Implemented by giving each band its own cutoff on the existing `ModEnv` filters at worklet-wire time — no new nodes, and the worklet-absent fallback (DECAY writing those same cutoffs) is untouched.

**Verified numerically:** ripple/rise tables above; per-band cutoff table. Production build clean. **Not browser-verified** — Dylan's ear.

### [2026-08-07] Moog Phase 85 — Vocoder: sharpen the ANALYSIS bank (the other half of Phase 83)

**Files modified:** `useVoxAudio.js`

Dylan after Phase 84: "I can hear the decay difference but it really didn't cause much of a difference. Still looking for cleaner and clearer. The VOWEL module still sounds better and is the kind of sound I'm going for."

**Phase 83 fixed half the problem and I did not notice.** It raised the CARRIER bank's Q (1–7 → 1–20) so the bank could cut formant-shaped peaks. But the MODULATOR bank stayed at `VOC_BANDS`' Q of **4** — and at that width a single vocal formant is not resolved to one band at all:

| 730 Hz formant → analysis band | 430 | 580 | 770 | 1035 | 1385 |
|---|---|---|---|---|---|
| response at Q 4 | 22% | 47% | **92%** | 33% | 18% |
| response at Q 12 | — | 18% | **62%** | — | — |

So every formant was being reproduced as a **smeared cloud of five carrier peaks**. Phase 83 made those peaks sharp; there were still five of them. VOWEL renders the same formant as exactly **one** peak — which is precisely the difference he keeps hearing, and it explains why raising RES helped but never arrived, and why DECAY barely moved the needle (a time-domain control cannot fix a frequency-domain smear).

**As built:** `vocAnalysisQFor(carrierQ)` = `clamp(carrierQ × 0.8, 4, 14)`, written alongside the carrier Q in the RES branch. One knob now sharpens analysis and synthesis together.
- **Floored at 4**, the historical value, so RES at or below centre is byte-identical to pre-85.
- Formant isolation by setting: centre → 3 bands (unchanged), NUVO (aQ 8.3) → 2, **TALKBOX (aQ 12.6) → 1**, max (aQ 14) → 1.
- **Accepted trade-off:** a constant-Q bank rings for ≈ `Q/(π·f)`, so narrow low bands ring longest — 40 ms at 100 Hz, 17 ms at 240 Hz, 5.5 ms at 730 Hz, 1.6 ms at 2.5 kHz. Worst exactly where it matters least: the 150 Hz highpass and the pre-emphasis tilt (−8.4 dB at 100 Hz) already suppress that region, and Phase 84's 1.5 ms attack tracks an onset before the ring settles.

**Carrier density is now load-bearing** and worth telling the user: a Q-20 carrier band at 1 kHz is ~50 Hz wide, so a single low saw can have no harmonic inside it at a given instant and that band drops out. Denser carrier (several detuned VCOs / a chord) or a little HISS/BUZZ — which exist exactly to fill carrier-bank gaps — is the fix.

**Verified numerically:** the leakage tables above; RES → carrier Q → analysis Q → bands-opened mapping; ring times. Production build clean. **Not browser-verified** — Dylan's ear.

### [2026-08-07] Moog Phase 84 — Vocoder: asymmetric envelope followers (AudioWorklet)

**Files added:** `public/env-follower-worklet.js`. **Modified:** `useVoxAudio.js`

Dylan on Phase 83: "sounds better and clearer with the RES up and in TALKBOX mode, but still not as clear and clean as I'd like — we are stepping in the right direction." Greenlit the asymmetric-tracking idea held back from 82/83.

**The problem, stated precisely.** The 16 `ModEnv` envelope followers were `Tone.Filter` lowpasses — **symmetric**, one time constant for both rise and fall. That forces a trade with no winning setting: fast → consonant onsets punch but the rectification ripple rides through and roughens vowels; slow → vowels smooth but consonants smear into the vowel that follows, i.e. *"the vocals aren't clear"*. DECAY was a knob for choosing which artefact you preferred.

**Measured (120 Hz band, consonant burst → vowel):**

| follower | consonant peak by 30 ms | vowel ripple |
|---|---|---|
| symmetric 8 ms (old centre) | 0.410 | 0.031 |
| symmetric 3 ms (old fast end) | 0.518 | 0.082 |
| **asymmetric 1.5 ms / 27 ms** | **0.829** | **0.020** |

Asymmetric wins on **both** axes simultaneously — 2× the consonant definition of the old centre *and* the lowest ripple of the three — because a slow release holds the envelope near the ripple's peak between cycles instead of averaging through it. It rejects ripple *better* than a symmetric filter of the same speed, not worse.

**Why a worklet here, having rejected worklets twice.** I pushed back on Gemini's worklet directives (72, 74) because that DSP was already sample-accurate on native nodes and a worklet's 128-sample block would have made it *worse*. This is the opposite case: **no native Web Audio node smooths asymmetrically.** WaveShaper holds no state; a DelayNode feedback loop is block-quantised and needs a nonlinear element inside the cycle. Per-sample state is the entire job — the same test that justified the deferred 912 sub-octave.

**As built:**
- `16× ModRect → ChannelMerger(16) → env-follower-processor → ChannelSplitter(16) → 16× ModEnv → CarrVCA.gain`; one worklet node per vocoder instance covering all 16 bands.
- **Output re-enters through the EXISTING `ModEnv` filters**, keeping their `→ CarrVCA.gain` edges: no 16 adapter nodes, and no raw-splitter-to-Tone-param connection (SAC would object). They park at 300 Hz as a light de-stepper.
- **Load-failure safety is the shape of the block.** `ModRect → ModEnv → CarrVCA.gain` stays wired at construction and is only unhooked inside the `.then()`, so a 404/refused module degrades to exactly the pre-84 symmetric behaviour rather than silence. `applyVocoderParams`'s DECAY branch mirrors it — worklet release when present, filter cutoffs when not.
- **ATTACK pinned at 1.5 ms, no knob** (the useful range is tiny; 1 vs 3 ms isn't worth panel space). DECAY becomes RELEASE, 6 ms → 120 ms, centre ≈ 27 ms. One control, deliberately, after the Phase 82 lesson.
- Deferred wiring via `wireEnvFollowRef` for vocoders added after load (the `wireHardSyncRef` pattern); `vocDecayRefs` replays the knob so a late-wired instance doesn't reset. Teardown disconnects (never disposes) the native nodes on `removeModule` and unmount, before the `nodeNames` sweep takes their neighbours.

**Verified:** simulation table above; DECAY→release mapping; production build clean with `env-follower-worklet.js` present in `build/`. **Not browser-verified** — Dylan's ear.

### [2026-08-04] Moog Phase 83 — Vocoder: reach VOWEL's resonance (RES range + limiter)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

**Dylan's reference, and it was the useful one:** "I like how the vowel module sounds — very clean and really morphs the sound wave to sound like a certain vowel. I want the vocoder to sound pretty much the same, but morphing to the word being spoken." Plus: more like a talk box / DigiTech Talker.

That turns a taste problem into a **diff between two modules in the same file**, and the diff is stark:

| | resonance |
|---|---|
| VOWEL formants (liked) | **Q = 11 / 13 / 15** |
| Vocoder carrier bands | **Q = 1 … 7**, ~4 typical |

The vocoder's bands were **3–4× too broad to ever make that sound**. No amount of drive, tilt or preset tuning could have got there; the range simply didn't reach.

**Phase 73 aimed at the wrong target, and this supersedes it.** It derived Q ≈ 3.45 as the point where adjacent bands' −3 dB skirts exactly meet, and called contiguous coverage "clean". But contiguous coverage means the carrier's spectrum passes through **largely intact** — which is precisely the "loose synth sound" being complained about. VOWEL has three filters with enormous gaps between them and reads as clean and strongly vocal *because everything between the formants is discarded*. A talk box is the same principle: a resonant tube with a few strong peaks and near-nothing between. **Sparse and resonant, not flat and continuous.**

**As built:**
- **RES is now `Q = 20^res`** (1 → 20). Chosen so the lower half barely moves — 0.408 → 3.39 vs the old 3.45, centre → 4.5 vs the old 4.0 — while the upper half opens into VOWEL/talk-box territory for the first time.
- **Q-tracking output makeup.** A bandpass holds unity gain at its centre but its bandwidth shrinks as 1/Q, so energy passed from a broadband carrier falls as amplitude ∝ √(1/Q). Without compensation, turning RES up just goes quiet and the resonance reads as "thin" rather than "vocal" — which would have made the new range feel broken. `vocOut` makeup is now `VOC_OUT_MAKEUP · √(Q/VOC_BASE_Q)`: ×3 at the base Q as before, ×4.8 at NUVO, ×6.7 at maximum. Sole writer of that gain.
- **Hard-knee limiter (`vocLimit`) before VOLUME**, copied from VOWEL's output stage — `threshold −1, ratio 20, knee 0`, explicitly **not** `Tone.Limiter` (30 dB soft knee, barely compresses — the Phase 64a finding). It catches what the makeup lets through and is a large part of why VOWEL reads as "clean". Placed before VOLUME so the user's level control isn't fighting it; CLARITY still sums after it, so the real voice bypasses the bank's limiter exactly as in VOWEL. Also in the dynamic factory + dispose list.
- **Programs retuned to resonance**: NUVO 0.78 (Q 10.3, ≈ VOWEL's F1), TALKBOX 0.92 (Q 15.7, past VOWEL's F3), ALIEN 0.86 (Q 13.1). The Phase 73 values were the flattest possible setting — the opposite of the goal.

This also finally delivers the **output compression** flagged as a "next lever" in Phase 73 and again in 82, arriving here for a structural reason (Q compensation) rather than as a blind character change.

**Verified numerically:** the full RES → Q → makeup table; backward compatibility across the lower half; VOWEL's Qs now reachable (they were not before). Production build clean. **Not browser-verified** — RES is the knob to move, and Dylan's ear decides where.

### [2026-08-04] Moog Phase 82 — Vocoder: DRIVE exposed (the "loose synth sound")

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`

**Dylan:** "the vocoder gives off a more loose synth sound and the vocals aren't very clear" — wanting a clean Daft-Punk robot.

**Method change.** Two previous rounds (72, 73) picked DSP values blind and did not land. This one ships **one knob and one listening instruction** instead of a bundle of retuned constants, because the parameter that governs his exact complaint has been a hardcoded constant since Phase 42 and neither of us can pick its value without hearing the room, the mic and the carrier.

**Diagnosis — "loose synth sound" is a measurable state, not a vibe.** `VOC_ENV_DRIVE` (8) scales each band before rectification. Too high and every band's detector pins against the rectifier ceiling, so the carrier VCAs sit near maximum *whatever you say* — and sixteen bandpasses of a saw, all open, sum back to roughly the saw. You hear the synth with vague vocal colour instead of a voice. Measured at the shipped value of 8:
- the 8 kHz band pins at any band level above **0.031**;
- a 4× change in voice level moves that band only **0.638 → 0.853**, i.e. it barely tracks speech at all.

**Phase 73 made this worse at the top**, which is consistent with it not fixing his complaint: the pre-emphasis tilt multiplies the drive by up to 4× on the high bands, so exactly the bands carrying consonant detail were pushed hardest into the ceiling. The tilt was right for *brightness* and wrong for *headroom*, and with drive fixed there was no way to have both.

**As built:** DRIVE knob, exponential, **centre = the historical 8** so saved racks are byte-identical until touched, range 2 → 32. Writes all 16 `${vid}ModDrive${i}` gains, each keeping its own pre-emphasis tilt; sole writer of those nodes (set at construction, only touched here after). Measured band response across the knob (gain at a quiet vs loud voice, 0.01 → 0.06):

| knob | drive | 100 Hz | 1 kHz | 8 kHz | 8 kHz spread |
|---|---|---|---|---|---|
| 0.00 | 2 | 0.01→0.05 | 0.03→0.19 | 0.08→0.48 | 0.400 |
| 0.25 | 4 | 0.02→0.09 | 0.06→0.37 | 0.16→0.84 | **0.677** |
| 0.50 | 8 | 0.03→0.18 | 0.12→0.72 | 0.32→0.85 | 0.533 |
| 0.75 | 16 | 0.06→0.37 | 0.25→0.85 | 0.64→0.85 | 0.215 |
| 1.00 | 32 | 0.12→0.71 | 0.50→0.85 | 0.85→0.85 | 0.000 (pinned) |

Peak responsiveness is around **knob 0.25–0.3**, i.e. *below* where it has been fixed all along — which is the direction his complaint points.

**Deliberately NOT bundled** (one change at a time, so the experiment isn't confounded), in the order I'd try them if DRIVE alone doesn't finish it:
1. **Asymmetric envelope followers** — fast attack, DECAY controlling release only. The followers are symmetric `Tone.Filter` lowpasses, so DECAY currently trades consonant smearing against vowel ripple and can't win both. Same principle as the 912's SPEED and the one technically sound idea in the Gemini envelope-filter directive.
2. **Output compression** — flagged as the next lever back in Phase 73 and still unbuilt. Daft Punk's vocoder is heavily compressed; that is where "dense and present" comes from.

DRIVE is also excluded from the PROGRAM presets on purpose — it is tuned to a particular voice, mic and carrier, and a preset stomping it mid-hunt would be maddening.

**Layout:** knob grid 6 → 7 columns (13 knobs = 7 + 6). Widened rather than adding a third row: this module is tier row 3's `max-content` column so both axes cost, but Phase 49 spent real effort trading its height down and a third row would undo that.

Production build clean. **Not browser-verified** — and this time that is the point: the value is Dylan's to find.

### [2026-08-04] Moog Phase 81 — Vocoder audit: shared-mic single-writer + status desync

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

Bug sweep of the vocoder (tone was explicitly out of scope — Dylan set that aside after Phase 73). Two real defects, both in the same place: the mic is a **singleton** but its controls are drawn **per instance**, and both were wired straight through.

#### MIC knob — two knobs, one node
`updateExtMicParams` was the sole writer of the shared `extMicGain.gain`, and BOTH the static and dynamic vocoders bound their MIC knob to it. With two instances (the cap), turning voc2's MIC silently moved voc1's and the two knob positions disagreed with the actual level — a straight single-writer violation of the kind the last several phases have been clearing out. Each instance now owns `${id}MicGain` (`extMicGain → ${id}MicGain → ${id}ModRaw`), written by the new id-scoped `updateVocMicGain(vid, { gain })`. `extMicGain` is no longer written at all: it stays at unity as the shared tap point for the mic and its SIG meter. `removeModule` severs the shared edge at the new node, and `${id}MicGain` joins the dispose sweep.

#### Mic STATUS — two buttons, one mic
`micStatus` was per-instance `useState`, so enabling the mic on one vocoder left the other's button reading "○ MIC" for a mic that was live, and clicking it would have re-run `enableMic` (idempotent, but the UI was simply lying). Lifted to `VoxShell`, which now owns the async enable/disable and passes `micStatus` to every instance. `toggleMic` drops its local state writes and its `async` (it no longer awaits anything).

#### Checked and found correct — not changed
- **All 14 knobs are live.** The UI's param object and `applyVocoderParams`'s destructure match exactly — no dead controls, which is worth stating given how many the last few modules had.
- **Dynamic/static parity holds** through Phases 72–73: `${id}ModDrive${i}` (drive + pre-emphasis tilt) and `buildVocGate` are both present in the factory, and `sourceNames` carries HissNoise/BuzzNoise/CarrOsc so powerOn/powerOff reach them.
- **`vocShiftTick` is correctly NOT visibility-gated** — it writes carrier band frequencies, i.e. audio, and must keep running while the page is hidden (the QNT transpose-loop rule). The 16-LED meter loop, which *is* visual, is correctly gated on `offsetParent`.
- **RES (`CarrBPF.Q`) and the shift rAF (`CarrBPF.frequency`) are disjoint writers** on the same filters.

**Known limitation, logged not fixed:** removing or hiding every vocoder leaves the singleton mic open with no button left to close it (the OS indicator clears on page unload, which does `close()` + `dispose()`). The engine has no visibility into which modules are currently rendered, so fixing it properly means teaching it about UI presence — out of proportion to the edge case.

Production build clean, no new lint warnings. **Not browser-verified** (no Playwright) — Dylan's ear.

### [2026-08-03] Moog Phase 80 — KICK: CLICK TONE + TUNE CV

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

The two additions flagged at the end of the Phase 79 audit, both taken.

#### CLICK TONE — the cheapest real improvement on the module
`kickClickFilter` (highpass on the beater transient) was hardcoded at 2 kHz. The node already existed; only a knob was missing. Range is built **around** the old value so knob CENTRE is exactly 2000 Hz and saved racks are unchanged until touched: ratio 36 → √36 = 6 → min = 2000/6 ≈ 333 Hz, max = 2000×6 = 12 kHz. Soft mallet thud through to sharp beater tick. Written with `setTargetAtTime`, matching every other frequency-type param on the rack (`rampTo` dispatches an exponential ramp, unsafe near 0). Zero new nodes.

#### TUNE CV — Hz-domain, because that is this rack's pitch convention
Worth stating explicitly since VOX_ARCHITECTURE's header describes 1V/oct: **the implementation is Hz-domain.** Every pitch out here — `seq-pitch-out`, `qnt-cv-out`, `chordseq-*-out`, `kbd-pitch-out` — emits the frequency itself, which is what the VCOs' glideBus consumes. A ±1-volt-style TUNE CV would therefore have been incompatible with every pitch source on the rack and only drivable by an LFO. So the jack takes the signal's **value as the fundamental**, which is what actually delivers sequenced tom fills and melodic drums.

- **The TUNE knob stays live** — with a cable present it becomes a **transpose** around the incoming pitch rather than an absolute frequency, exactly as a VCO's FREQ knob behaves against its CV. Knob centre (40·√5 ≈ 89.4 Hz) is unity; the span works out to **±13.9 semitones**. Avoiding a knob that goes dead when you patch something is the whole lesson of Phases 70–71.
- **Engagement is CABLE-driven, not level-driven** — a patched-but-idle pitch source reads 0, indistinguishable from no cable (the `isLfoSync` / FFB-sweep reasoning). Resolved at trigger time by scanning `connectionsRef` for `→${kid}-tune-cv` rather than cached: a kick fires a few times a second, so the scan is free next to a connect/disconnect invalidation surface. Same trade as Phase 76's `resolveCvOrigin`.
- Sampled from a per-instance `Tone.Analyser('waveform', 128)` at trigger time — a nonlinear "read the pitch when the drum fires" lookup, not something an AudioParam connection can express.
- Clamped to **20–2000 Hz**, so a silent source or a wildly out-of-range one degrades to a thud rather than something inaudible or screaming.

**Layout follow-up (80a, Dylan-directed):** TONE was first placed in `.knobRow`, which made five knobs and wrapped the row onto a second line — taller module. Both beater controls moved to the **TRIG row** instead: `[lamp][TRIG][button] [CLICK] [TONE]`, leaving TUNE / P.ENV / DECAY alone on the knob row. That row's height was previously set by the 26 px button, so two `sm` knobs cost almost nothing, and the knob row drops from ~342 px to ~218 px so it can no longer wrap. Grouping CLICK (level) next to TONE (highpass) also reads correctly — they shape the same transient. `.gateBtnRow` is `align-items: center`, so both centre against the lamp and button with no CSS change.

**Verified numerically:** TONE centre lands on exactly 2000 Hz with 333 Hz / 12 kHz endpoints; TUNE CV passes 110/220/55 Hz through unchanged at knob centre, transposes to 67.9 / 178.3 Hz at knob 0.2 / 0.8, and the clamps floor 5 Hz → 20 Hz and ceil 4000 Hz → 2000 Hz. Production build clean, no new lint warnings. **Not browser-verified** (no Playwright) — Dylan's ear.

### [2026-08-03] Moog Phase 79 — Module-perfection pass: KICK

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

Next module in the pass. Two real bugs — one of them a crash that was already logged as a rare race and turns out to be trivially reachable — plus a timing defect shared with the sequencer.

#### The trigger-time crash is NOT a rare race (retires the Phase 62 candidate)
`VOX_PLAN` logged this as "surfaced once in ~18 heavy-rack stress runs … reachable whenever the main thread stalls past the Transport lookAhead". Reading the two trigger sites shows a far more direct path:
- the **sequencer** schedules its hits `lookAhead` (~0.1 s) **into the future**;
- the **manual TRIG button** fires at `Tone.now()` — i.e. **in the past relative to an already-pending step**.

So clicking TRIG while the sequencer is driving the same kick is a guaranteed `Source.start()` assert — *"Start time must be strictly greater than previous start time"* (`tone/build/esm/source/Source.js:133`) — which throws inside the step loop. Not load-dependent at all.

Fixed with the clamp the candidate proposed, applied at **both** sites and to **both** voices (MembraneSynth and the click NoiseSynth, which is equally a Source): module-level `nextKickTime(lastMap, kid, time)` keyed per instance, `KICK_MIN_GAP_S` 1 ms — far below audibility on a drum. Verified: a manual hit at 9.950 against a pending step at 10.000 now lands at 10.0010 instead of throwing; a stalled loop repeating 5.000 walks forward 5.0000 / 5.0010 / 5.0020; instances are independent. Map cleared on unmount. **Future Phases entry removed.**

#### Rhythmic LEDs led the sound by ~100 ms
Both the kick lamp and the 960's step LED were fired straight from the Tone.Loop callback, which runs `lookAhead` **before** the audible moment. At 120 BPM that is 40% of an eighth note — visible. Tone's own `Draw` docs name this exact trap: Transport callbacks "always happen _before_ the scheduled time and are not synchronized to the animation frame so they are not good for triggering tightly synchronized visuals and sound."

New `drawAt(time, fn)` wraps `getDraw().schedule`, with a fallback to calling immediately if the context exposes no Draw — so the worst case is today's behaviour, never a throw. Applied to the kick lamp (both sequencer and manual paths, the manual one at its *clamped* time so the lamp matches the nudged hit) **and to the 960 step LED**. The sequencer's LED is strictly outside this module, but fixing only the kick's would have left the two visibly disagreeing by 100 ms — worse than the shared lead.

#### Small
`flashTimer` is now cleared on unmount, so a removed instance can't touch a detached node 80 ms later. Harmless today (the callback guards on `ledRef`), free to do properly.

#### Checked and found correct — not changed
- **ACCT (`-click-in`)** correctly lands on `kickClickGain.gain` as a summing CV while the CLICK knob owns the intrinsic value — the standard knob+CV split, on statics and dynamics alike.
- **DECAY drives both** `envelope.decay` and the note duration passed to `triggerAttackRelease`, so the hit's length tracks the knob. Deliberate, not a double-write.
- **The click voice's length** is `decay * 0.1`, keeping the transient short regardless of body length.
- **The LED-callback registration effect** references `flash` before its `const` appears in source order, which is fine — the effect body runs after the component function has fully evaluated.
- **TUNE mapping** `40 · 5^x` → 40–200 Hz exponential; **P.ENV** → 0–5 octaves; **DECAY** → 0.05–2 s. All sane.

**Verified numerically:** the clamp across the reachable crash path, the stall path, and per-instance isolation. Production build clean, no new lint warnings. **Not browser-verified** (no Playwright) — Dylan's ear.

### [2026-08-03] Moog Phase 78 — Module-perfection pass: ENV

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

Next module in the one-by-one pass (68/69 VCO+Noise, 70 VCF/LFO/REV/BBD/914, 71+77 VCA). Three real bugs, all fixed; the module is otherwise sound.

#### TRIG was a completely dead jack — since Phase 1
`env{n}-trig` was `{ type: 'in', dest: null }` with **no `isGate` flag**. In `connect()` a gate source (`node: null`) bails at `if (from.node === null) return`, and anything else bails at `if (to.dest === null) return; // deferred jack — silently no-op`. So the jack rendered on the faceplate, accepted a cable, drew it, and did **nothing whatsoever** — for seventy-seven phases. The jackMap comment even admitted it ("trig deferred"). Same dead-affordance class as the VCA's LOG/LIN lever (71) and the LFO's FREE/SYNC toggle (70).

**Wired rather than stripped**, because the GATE/TRIG distinction is real and useful:
- **GATE** holds Sustain while high → note length comes from the *source*.
- **TRIG** fires a one-shot attack → decay → release → note length comes from the envelope's *own A+D knobs*, so a clock pulse or a single-step gate plays a percussive hit regardless of how long the source is held.

Implemented as `isGate: true` + `isTrig: true` on the jack (statics ×3 and the dynamic factory), the flag carried into `gateActionsRef` by `connect()`, and both firing sites — the 960 step loop and `updateKeyboard` — branching through a shared `triggerEnvOneShot(env, time)`. Duration is `attack + decay` (reaching the sustain point then releasing, so the knobs still shape it), floored at 2 ms so an all-zero envelope clicks rather than doing nothing. A rest step doesn't fire, and key-up does nothing — a trigger has no "off".

#### The manual GATE button could cut a note it never started
`onMouseUp` and `onMouseLeave` both fired `triggerRelease` unconditionally. So merely dragging the pointer across the button — or releasing a click that began elsewhere — sent a release to that envelope, cutting a note a patched sequencer or keyboard gate was holding open. Fixed with a `gateHeldRef` so the button only releases what it itself opened. A ref, not state: pointer bookkeeping has no business re-rendering the module.

#### `powerOff` left envelopes stuck open
An envelope is not a source, so nothing stops it. Holding the manual GATE (or a patched gate) while powering down parked the `Tone.Envelope` at its sustain level with nothing to bring it back — the next power-up then started with that VCA already wide open and droned until something released it. `powerOff` now releases every envelope, statics and dynamics. Same class as the Phase 76 VCO bus-gate reopen sitting a few lines below it.

#### Checked and found correct — not changed
- **The LED works on a DC signal.** `Tone.Meter.getValue` is RMS over the waveform buffer, and RMS of a constant *v* is *v*, so an envelope's level reads correctly. Worth confirming rather than assuming, since a meter that stripped DC would have read zero forever.
- **A/D/R mapping** `0.01 · 1000^x` → 10 ms … 10 s, exponential. Sane range, sane taper.
- **SUSTAIN** is a level (0–1), correctly passed straight through rather than time-mapped.
- **Multiple gate sources into one envelope** are keyed by full cable key, so a sequencer and the keyboard can both drive one ENV independently. (Whichever releases first wins — inherent to one envelope having one state, not a defect.)

**Verified numerically:** A/D/R taper across the knob range; TRIG one-shot length at the module defaults (99 ms), at A/D half (632 ms) and at zero (floored to 40 ms). Production build clean, no new lint warnings. **Not browser-verified** (no Playwright) — Dylan's ear.

### [2026-08-03] Moog Phase 77 — VCA: second control input

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

Dylan asked what the VCA was still missing after the Phase 71 pass. The honest answer was "very little" — one modest gap and one deliberate omission (soft saturation, flagged but not built, because it retunes every existing patch and I cannot hear the result). He picked the gap.

**The gap.** Cables fan in, so an envelope and an LFO could already both be patched to `-cv` and would sum. But they shared the single attenuator, so they could only be scaled together. The failure case is a **weak envelope with strong tremolo**: turning the attenuator down to soften the envelope also kills the tremolo, and the LFO's own DEPTH can't exceed maximum to compensate. Verified: targeting "envelope peaking 0.3, tremolo ±0.5", one shared attenuator caps the tremolo at **±0.30**; two independent ones deliver **±0.50** with the envelope still at 0.30.

**As built:**
- `buildVcaCv` mints a second attenuator `${id}Cv2`; both feed the SAME `${id}CvShape`. New jacks `-cv2` on all three statics and the dynamic factory; `cv2Amt` added to `applyVcaParams`, so statics and dynamics stay on one code path.
- **The two CVs sum BEFORE the response curve.** That matches a real control port (several voltages meet at one node and the lin/exp response acts on the sum) and is why there is one shaper, not two. Shaping each separately and adding would make two half-open CVs read as two small gains rather than one large one — measured in LOG, two CVs at 0.5 give **1.000** summed-first vs **0.061** shaped-separately, i.e. near-silent and plainly wrong. Web Audio sums at a node's input, so this needed no extra summing node.
- **Backward compatible in both directions.** The jack keeps its original id `vca-cv` (NOT renamed to `-cv1`), so cables in saved racks still resolve; only the panel label changed to "CV 1". The persistence key stays `envAmt` for the same reason — renaming it would have silently reset the attenuator to 1.0 in every rack where it had been dialled in. An unpatched CV 2 contributes exactly 0, so a CV-1-only rack is bit-identical to pre-Phase-77 (verified across the curve).
- **CV 2 defaults to full**, matching CV 1: a patched cable that does nothing until you hunt for a second knob is the dead-control trap in reverse — the exact class Phases 70/71 spent their time removing.
- **Layout:** both attenuators are now `sm` rather than CV 1's old `md`, so they read as a matched pair and the added knob costs ~48 px of row width instead of ~76. `.knobRow` and `.jackRow` both wrap, so a narrow column degrades to two lines rather than overflowing — the adaptive behaviour is why the knob went in the existing row rather than a forced second one.

**Verified numerically:** unpatched CV 2 contributes 0 across the curve; the tremolo/envelope balance case above; sum-before-curve vs shape-separately in LOG. Production build clean, no new lint warnings. **Not browser-verified** (no Playwright) — Dylan's ear.

**Still deliberately unbuilt:** soft saturation on the VCA output. `VOX_ARCHITECTURE` describes the module as able to "drive into soft clipping at extreme settings", and with GAIN at its default plus a full envelope the VCA genuinely does exceed unity — so it is being driven. Not added unprompted: it changes the tone of every existing patch, and two blind character changes this week (the vocoder rounds) failed to land.

### [2026-08-03] Moog Phase 76 — Rest steps mute through the quantizer / chord sequencer

**Files modified:** `useVoxAudio.js`

**Dylan-reported:** turning a step off on a 960 silences the VCO when the pitch is patched **directly** to `vco-cv`, but the same rest plays right through if the pitch is routed via the chord sequencer or the quantizer first.

**Cause — the mute keys on jack identity, one hop only.** `buildSeqLoop` mutes with
`if (vcoActiveCvRef.current[vcoId] === `${seqId}-pitch-out`)`, and `connect()` stores the **immediate** upstream jack in `vcoActiveCvRef`. Direct patch → the value is literally `seq-pitch-out` and matches. Insert a processor → it becomes `qnt-cv-out` or `chordseq-cv-out`, which can never match, so the gate write never happens for that VCO and it drones through every rest. Nothing logged an error; the feature just stopped existing depending on routing.

**Fix — resolve the source transitively.** New module-level `cvPassthroughInput(jackId)` (the two module types that pass a pitch CV onward: `qnt*-cv-out ← qnt*-cv-in`, `chordseq*-{cv,root,3rd,5th}-out ← chordseq*-cv-in`) and `resolveCvOrigin(jackId, connections)`, which walks those links through the live `connectionsRef` map back to the originating jack.

**The important constraint: only the GATE loop resolves transitively.** The glide/pitch write immediately above it in the same callback must keep matching on the IMMEDIATE source, because whoever sits directly upstream owns the pitch — the quantizer's own callback is already writing that VCO's GlideBus. Resolving both would have put two writers on one bus and broken the single-writer rule, quietly, in the hardest place to debug.

**Termination and cost:**
- Stops at a non-pass-through jack, at an unpatched pass-through input (that module is then the origin — so a chord sequencer running its own program correctly does NOT gate to an unrelated 960), or at a 4-hop guard that also makes a cable cycle harmless rather than a hang.
- Resolved per step rather than cached on cable changes, deliberately: the origin depends on cables that never touch the VCO (patching `seq→qnt-cv-in` changes it for a VCO already fed by `qnt-cv-out`), so a cache would need invalidating from every connect/disconnect site — more failure surface than the few microseconds it saves at four steps a second. A `=== pitchSrc` short-circuit means direct patches never pay for the walk at all.

**Also fixed while in there:** `powerOff` now reopens every `${vcoId}bus`. Powering down on a rest step left that VCO's gate at 0, so it stayed silent on the next power-up until the sequencer happened to reach a gated step. Latent before this phase and easier to hit now that the mute reaches more VCOs.

**Verified:** 10-case resolver test — direct, via QNT, via chord seq, a chord VOICE out (3rd), a chained seq→chordseq→qnt, a `seq2`/`qnt2` instance pair, and three cases that must NOT resolve to a sequencer (unpatched QNT, chord seq on its own program, keyboard through a QNT) — all pass, plus the cycle guard terminating. Production build clean. **Not browser-verified** (no Playwright) — Dylan's ear confirms the musical result.

### [2026-08-03] Moog Phase 75 — VOWEL: DIRECT morph mode; 912 removed

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`

**Dylan found the sound he was after using existing modules, and asked to scratch the 912.** What he wanted instead was per-note control of *which* vowel goes to *which* — "start at U and go to A, or I to O — and go there directly rather than passing through the other vowels to get there."

#### The 912 is removed (Phases 74 / 74a reverted)
Every trace: the factory branch, `envfTick`, `fireEnvfGates`, all six `envf*` refs, the ENVF_* constants and curves, the param case, `getEnvFollowLevel`, `removeModule` cleanup, the `DYN_TYPES` entry, `EnvFollowModule`, its binding and render row. **Verified safe for saved racks first**: `addModule` returns `null` for an unknown type and the restore loop is `if (res) restored.push(...)`, so a rack containing an `envf` instance silently drops it instead of crashing, and its cables fail endpoint validation and are stripped. One orphaned `}, []);` was left by the first removal pass and caught by the build. Everything is recoverable from git if it is ever wanted back.

#### The real limitation, and why it needed new code
`vowelFreqsAt` treats the five vowels as an ordered **road** — A→E→I→O→U. Position 4 is U and position 0 is A, so travelling U→A necessarily drives the whole road backwards: **halfway through the move it is literally sounding the vowel I** (270/2290/3010). That is correct for a continuous morph and completely wrong for "start at U, land on A". No amount of knob or CV routing fixes it, because the path is baked into the mapping.

**`vowelFreqsBetween(from, to, t)`** blends the two chosen endpoints' formant triples directly, so the sweep only ever contains shades of those two vowels. U→A at 50% is 515/980/2340 — genuinely between them, and not any other vowel.

#### As built
- **MODE selector: CHAIN / DIRECT.** CHAIN is the default and is the pre-Phase-75 behaviour bit-for-bit, so every saved rack is untouched and the feature is inert until clicked.
- **FROM / TO selectors** (A/E/I/O/U each), defaulting to U → A. Rendered **dimmed but present** in CHAIN (`.selectorGroupIdle`) rather than hidden — hiding them would change the module's height between modes, and "real hardware, currently dark" is already the rack's language for this (the LFO division screen, Phase 70).
- **Both modes read the same morph knob + FORMANT-CV sum**, so a CV drives either identically; only the path through vowel space differs. In DIRECT the knob is the manual position along the FROM→TO line and the CV rides on top, so a full-scale envelope with the knob at 0 travels exactly FROM → TO.
- `vowelTick` remains the sole writer of the three formant frequencies; the mode/from/to refs are written by the param path only, and each change re-arms the delta gate so a mode flip is applied immediately.

#### No gate input, deliberately
Dylan chose driving it from the **existing ENV modules** (`kbd-gate-out → env1-gate`, `env1-out → vowel-cv-in`) over a built-in GATE + TIME knob on VOWEL. That gives full ADSR shaping of the vowel travel — ATTACK is how fast it reaches TO, SUSTAIN is the vowel held while the key is down, RELEASE is the drift back to FROM — with no second envelope generator on a rack that already has three. Same reasoning that had just retired the 912.

**Verified numerically:** DIRECT endpoints land on the exact table values (t=0 → U 300/870/2240, t=1 → A 730/1090/2440); a 0→1→0 envelope traces a clean U→A→U with no third vowel appearing; the same sweep in CHAIN passes through 478/1930/2586 (an E/I blend) as expected; I→O direct verified. Production build clean, no new lint warnings. **Not browser-verified** (no Playwright) — the feel is Dylan's test.

### [2026-08-03] Moog Phase 74a — 912 VOW mode (Gemini "critical fix" directive, partly acted on)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

**The directive:** the 912 "sounds too generic and acts like a simple low-pass filter"; replace it with parallel formant filters, raise Q, add a diode-style snappy/decaying envelope, and put soft clipping inside the filter feedback loop.

**Flagged before acting — the premise was unverified.** Gemini has no codebase or audio access and cannot have heard the module; Dylan had not yet reported back on it. Said so rather than making a third round of blind DSP changes (the Phase 73 vocoder round had just failed to land). Two observations from actually reading the code:
- **"Acts like a simple low-pass filter" is literally true — LP is the default TYPE.** Switching to BP and raising RES gets most of the requested vocal quack for free. My default choice, not an architecture problem.
- **The rack already has a formant filter** (VOWEL, §13), and the 912's ENV jack drives it: `912 ENV → VOWEL FORM CV` is a complete talking wah with one cable. Verified VOWEL averages its CV buffer, so a 0–1 envelope sweeps the morph A→U.

**Rejected outright:** *"soft clipping inside the filter feedback loop"* is not possible as written — `Tone.Filter` is a BiquadFilterNode with no accessible internal feedback path. It would need a hand-built ladder or state-variable filter, and Phase 70 built exactly that (Huovilainen worklet) and **reverted it because Dylan preferred the biquad**. Not silently re-litigated. Post-filter saturation was offered instead. Also noted SENS already scales the detector, so the "SENS should alter the sweep width" request was already satisfied.

**Dylan chose the in-module VOW mode** over the one-cable patch and over the asymmetric-envelope option, having been shown the duplication cost. Built as asked, with the cost minimised:
- **TYPE gains a fourth position, VOW**, which crossfades from the single biquad to a parallel 3-formant bank (`PathFilt` / `PathVow`) — a crossfade so a mid-note switch can't click, and so each path gain keeps one writer. The biquad's `type` is left untouched in VOW so switching back lands where you left.
- **The formant table, interpolator, Qs and gains are SHARED with VOWEL**, not copied (`VOWEL_FORMANTS` / `vowelFreqsAt` / `VOWEL_Q` / `VOWEL_GAIN`). The duplication is ~8 audio nodes only, and the vowel table still moves both modules together. This is the mitigation for the concern I raised.
- **Knobs are reused, none added.** RANGE = resting vowel, DEPTH (still bipolar) = how far/which direction a hit pushes it, RES = formant Q 0.4×–2×. Labels stay fixed silkscreen (the Phase 70 LFO rule); only hover hints change, plus a **SWEEP** readout showing the rest→peak vowel pair.
- **`envfTick` extended as the sole writer of the three formant frequencies**, delta-gated at 1 Hz — a nonlinear map from one envelope to three correlated frequencies can't be an AudioParam connection, the `vowelTick` reasoning reused rather than rediscovered. Costs nothing when TYPE isn't VOW (single `continue`).
- **Level handling mirrors §13 exactly** — ×7 makeup into a hard-knee limiter, because the parallel bank is ~7× down and open A peaks ~4× the closed I/U, so a fixed makeup alone clips A.
- **Also fixed:** SENS default 0.5 → 0.3. At 2× a rack-level source (raw VCO, kick) rectifies to ~1.0 and pins the envelope wide open, making SENS useless in its top half.

**Verified numerically:** RANGE 0 / DEPTH 1.0 walks a hit A→E→I→O→U with the exact table frequencies at each step; DEPTH 0.5 gives exactly zero sweep; DEPTH 0 sweeps backwards; RES spans Q 4.4–30. Production build clean. **Not browser-verified** (no Playwright) — whether it sounds like the pedal is Dylan's ear.

**Still on the table if VOW isn't enough:** the asymmetric attack/release. The follower is one lowpass, so it rises and falls at the same speed; a real diode detector is fast-attack/slow-release and that asymmetry is a genuine part of the "snap then fall back" character. This was the one technically sound idea in the directive and it remains unbuilt.

### [2026-08-02] Moog Phase 74 — 912 Envelope Follower (Gemini "Phase 62 X-Series Synth Wah" directive, redesigned)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

**A genuinely new module** — unlike the last directive, nothing in the rack could turn a signal's own dynamics into control voltage. The ENV modules are gate-triggered ADSRs; the vocoder's followers are internal. Real gap, correctly identified.

**Critical review of the directive (Dylan chose the redesign after seeing the comparison):**
- **Phase number collision, again** — 62 is a logged Future Phases candidate and 61–73 are used. This is 74. Also renamed: the real **Moog 912 IS an envelope follower**, which fits this rack far better than "X-Series Synth Wah".
- **The AudioWorklet instruction was wrong and would have made it worse.** A follower is rectify → lowpass, both native, and its output drives a filter's frequency param at **audio rate, sample-accurate**. A worklet processes in **128-sample blocks**, adding granularity to exactly the transient snap the directive wanted to protect. "Zero-latency envelope tracking" is also self-contradictory — the follower's attack time *is* its latency; that tradeoff is the circuit.
- **The spec omitted attack/release time entirely** (SENS / CONTROL / RANGE / TYPE). That is the knob that decides whether the thing snaps on a snare or swells on a pad — it matters more than any of the seven modes. Shipped as **SPEED**.
- **Four of the seven modes aren't separate circuits.** Envelope Up/Down = one polarity flip → a **bipolar DEPTH knob** that can also sit anywhere in between. "Filter" = a filter-type choice → **TYPE (LP/BP/HP)**. **"Auto-Wah" was dropped** — an LFO patched into the CV jack already is one, and the rack has two LFOs; building it in would duplicate patching.
- **The real miss: the envelope never left the module.** Gemini used it only to move its own filter. Exposing it as a **CV jack** costs nothing and lets a drum loop drive the VCF, a VCA (ducking), the VOWEL morph, the PANNER, the wavefolder — the whole rack. Same for replacing the "Step Filter" mode with a **TRIG** jack.
- **Deferred:** the sub-octave (modes 3/4). A proper one is a flip-flop dividing zero crossings — inherently sample-serial state, so it genuinely does need a worklet. Ironic, given where the directive put the worklet.

**Correction made mid-build:** I had told Dylan TRIG could clock the 960. It can't — `seq-clk-in` is a `dest: null` placeholder and the sequencers run on `Tone.Transport`. TRIG drives ENV/KICK gate inputs (the more useful target) and any CV input. Said so before building.

**Design decisions worth keeping:**
- **Hand-built follower, not `Tone.Follower`** — it wraps `OnePoleFilter`, the node whose `frequency` setter disposes and rebuilds its IIRFilter (Phase 70's scratching + dead AudioContext). SPEED is a live knob, so the smoother is a plain `Tone.Filter` lowpass instead: an ordinary biquad AudioParam, freely rampable. Rolloff **−24**, because rectification produces ripple at twice the input frequency and at −12 a 200 Hz ripple is only 21 dB down (audible buzz on the cutoff) vs 42 dB at −24.
- **Cutoff modulation in CENTS on `detune`** (the Phase 70 VCF rule), so a given DEPTH is the same musical interval wherever RANGE sits. RANGE owns `frequency.value`, cables own `detune`.
- **Detector taps the RAW input**, not the filter output — post-filter would let the resonance feed its own cutoff and self-oscillate.
- **Both WaveShaper curves odd-length (1025)** so silence maps to exactly 0. Straight application of the rule Phase 73 established: a leaky rectifier would permanently detune the cutoff, a leaky trigger shaper would hold its gate open forever.
- **TRIG jack carries `node` AND `isGate`** — `connect()`'s gate branch claims it for ENV/KICK gate inputs, and it falls through to a normal audio connection for CV inputs. One jack, both behaviours.
- **`envfTick` scans the analyser BUFFER, not one level per frame.** A frame is ~16 ms ≈ 800 samples, so a hit that rises and falls between frames would be missed entirely — a functional bug, versus the ~16 ms of timing jitter that remains (musical, not sample-accurate). Hysteresis via `envfArmedRef`; attack on the rising crossing, release on falling, so a patched envelope's gate length follows the source's dynamics. **Not visibility-gated** — it drives audio, not pixels.

**Verified numerically:** both curves return exactly 0 at silence; RANGE 20 Hz–20 kHz; SPEED τ 159 ms → 2.7 ms; DEPTH ±6 octaves bipolar with centre = exactly 0 cents; defaults sweep 224 Hz → 1795 Hz on a full hit. Production build clean; the only new lint entry is `fireEnvfGates` joining the setup effect's pre-existing omitted-deps list, alongside `buildSeqLoop`/`buildChordSeqLoop` for the same reason. **Not browser-verified** (no Playwright here) — patching and feel are Dylan's test.

### [2026-08-02] Moog Phase 73 — Vocoder sound quality: the constant-carrier bug, rectifier contrast, analysis pre-emphasis

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

**Dylan's report after getting Phase 72 working:** "a constant low buzz from the saw wave, the vocals aren't very clear, and it's not much of a Daft Punk robotic sound." Three symptoms; the first two turned out to share the analysis rectifier as their cause.

#### The constant low buzz was a real, shipped bug — an even-length WaveShaper
`vocModRect{i}` was `new Tone.WaveShaper((x) => Math.min(1, Math.abs(x) * VOC_ENV_DRIVE))` at Tone's **default length of 1024**. `setMap` samples the mapping at `x = (i/(len−1))·2 − 1`, so with an even length **x = 0 falls between samples 511 and 512** — and because the mapping is `|x|·8`, both neighbours evaluate to 0.0078. Web Audio interpolates, so the curve returned **0.0078 for a silent input**.

That is a permanent 0.0078 gain on all 16 carrier VCAs, whether or not anyone is talking. Summed across 16 bands and through the ×3 output makeup it is **raw carrier at about −8.5 dB, constantly** — and loudest wherever the carrier has the most energy, i.e. a sawtooth's fundamental. Exactly "a constant low buzz from the saw wave". It also explains why the Phase-72 gate didn't cure it: the gate stops the *modulator*, but this DC was manufactured by the shaper itself regardless of its input. Fixed by making `VOC_RECT_POINTS` **odd** (2049) so x = 0 lands exactly on a sample. **Verified: `curve(0)` is now exactly 0.**

**Third time this class has appeared** — the VCA LOG/LIN curve (71) and the mic gate (72) were both built to pass through the origin for precisely this reason; this one predates them and was found by looking for it. Written into VOX_ARCHITECTURE §11 as a rule: *any WaveShaper feeding an AudioParam must pass exactly through the origin, because a shaper fed silence still emits `curve(0)`.*

#### "Vocals aren't clear", part 1 — the hard clip was destroying formant contrast
`Math.min(1, …)` pinned **every band at or above 1/8 scale to exactly 1.0**. Vowel identity *is* the relative height of the formant peaks, so flattening the tops smears one vowel into the next. Replaced with a soft knee — linear below `VOC_RECT_KNEE` (0.6), asymptotic to 1 above — so contrast survives where it matters, nothing pins, nothing exceeds unity. Measured on a 4× input change at the 1 kHz band: old **0.16 → 0.64 with both ends clipping**; new **0.25 → 0.85**.

Also moved the drive OUT of the curve into a per-band `ModDrive{i}` Gain. The shaper now sees an already-amplified signal spanning the full [−1, 1] domain, so every band gets the table's full resolution — with the drive inside the curve, a band driven ×32 would have used ~1/32 of the table and quantised its envelope into a few dozen steps.

#### "Vocals aren't clear", part 2 — no analysis pre-emphasis
Speech energy falls ~6–9 dB/octave above ~500 Hz. With a flat analysis bank the low bands sit wide open on the voice fundamental (adding to the droning bottom end) while the consonant bands at 2–8 kHz barely crack — a muffled robot. Every real vocoder pre-emphasises the analysis path; this one didn't. `vocBandTilt` now scales each band's drive gain by `(f/500)^0.6` (≈3.6 dB/oct) clamped to [0.35, 4.0] → **−8.4 dB at 100 Hz … +12 dB at 6–8 kHz**. One fix, both remaining symptoms: less low-end dominance *and* consonants that actually open their bands.
- **Before the rectifier, not after the envelope** — tilting the *detector* makes low bands less sensitive and high bands more sensitive while every carrier VCA stays bounded at unity. Tilting after the envelope would push high carrier bands past unity and make the output level a function of the tilt.
- **Deliberately partial** (3.6 dB/oct against a 6–9 dB/oct falloff). Full compensation measures "more correct" and sounds hissy.
- Costs 16 Gain nodes per instance and no new controls.

#### Band coverage — NUVO's RES is now derived, not chosen by ear
Bands sit a fixed ratio **1.339** apart (0.421 octave). A bandpass's −3 dB width is `fc/Q`, so adjacent skirts exactly meet at **Q = (1+r)/(2(r−1)) = 3.45**. Above that there are literal holes in the spectrum between bands, which reads as hollow and phasey. The base `VOC_BANDS` Q of 4 is slightly gappy and Phase 72's NUVO made it worse at 0.62 (Q 4.7) — I had reasoned "sharper = more defined formants", which is wrong when the bands stop touching. NUVO now sets **RES 0.408** (Q 3.45, contiguous coverage) with CLAR/HISS trimmed since the pre-emphasis is doing that job now. TALKBOX and ALIEN keep high RES on purpose — resonant is the point there.

#### Not changed, and why
No output glue compressor. Daft Punk's vocoder is heavily compressed, and it is the obvious next lever, but it is a taste call I cannot make without hearing the result — PRESENCE and VOLUME exist and the three fixes above are large enough that they should be judged alone first.

**Verified numerically:** `curve(0)` exactly 0 (was 0.0078 = −42 dB per band); tilt table −8.4 → +12 dB across the 16 bands; soft-knee contrast on a 4× input swing; contiguous-coverage Q derived from the band ratio. **Not browser-verified** (no Playwright here) — whether it now sounds like Daft Punk is Dylan's ear.

### [2026-08-02] Moog Phase 72 — Vocoder: PROGRAM presets + modulator noise gate (Gemini "Phase 61 Formant Talker" directive, largely rejected)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`

**The directive:** build a new "Formant Talker" module (DigiTech Talker emulation) — dual carrier/modulator inputs, an 8–16 band filter bank spanning 100 Hz–8 kHz, envelope followers driving matching carrier bands, a high-pass sibilance booster for consonants, NuVo/Talk Box/Alien program modes, MIC GAIN with a tracking gate, EFFECT MIX, and the whole filter bank moved into an AudioWorklet.

**Critical review — rejected, with Dylan's agreement after seeing the comparison:**
- **Phase number collision (fourth time).** Phase 61 shipped (powered-rack frame rate); 71 shipped yesterday. This is 72.
- **The module already exists.** The Vocoder (Phase 42–49) is not similar to the spec — it *is* the spec. `VOC_BANDS` is 16 log-spaced bands at **exactly 100 Hz → 8000 Hz**; `voc-mod-in`/`voc-carr-in` are the dual inputs; MIC knob + ENABLE MIC + SIG LED are the mic front end; MIX is the dry/wet balance; **HISS** (high-passed noise into the carrier bank) and **CLARITY** (high-passed real voice straight to the output) are the sibilance/consonant boosters, done twice over; **SHIFT** (+ SH RATE / SH AMP) is the formant-shift "Alien" routing. Building a second one means a second ~80-node bank, and the vocoder is already capped at 2 instances for CPU.
- **The AudioWorklet instruction is backwards for this DSP.** Each modulator band's envelope follower connects **directly to the matching carrier band's `Tone.Gain.gain` AudioParam** — a native audio-rate connection, sample-accurate, zero polling, running in the browser's optimized DSP. A worklet runs the same maths in JS on the audio thread: slower, not faster. Nor does it deliver the stated benefits — "zero phase distortion" is a property of the *filters* (biquads shift phase wherever they run; only linear-phase FIR avoids it, at the cost of latency, the opposite of "instantaneous"), and tracking speed is set by the envelope-follower cutoff, which is already the **DECAY** knob.
- **Genuinely valuable, and kept:** the **PROGRAM selector** (the module has fourteen knobs — a one-click voicing is the difference between a lab instrument and something playable) and the **mic gate** (correctly diagnosed; the one real gap).
- **Noted for later:** "Alien" as specified wants *pitch* shifting. SHIFT moves formants only (a different-sized head, not a transposition). Real pitch shift does not exist on the module; Dylan chose to leave it out for now.

#### Modulator noise gate — the real fix
The mod pre-chain was `HP(150) → Compressor(−28 dB, 4:1)`. That compressor is what makes vocoding consistent, but at a −28 dB threshold it also pulls **room noise up between words**. New shared `buildVocGate(n, id)` splices a gate in — and **before** the compressor, because after it the compressor has already flattened the speech-vs-noise difference and no threshold works. Static id is `voc` and its nodes are named `vocModHP`/`vocModComp`, so the composed names match the dynamic factory's exactly and one helper serves both (the `buildVcaCv`/`buildNoiseColors` pattern).
- **NOT `Tone.Gate`, though it exists and looked like an exact fit.** Tone.Gate is Follower → `GreaterThan` → gain, and GreaterThan emits a hard **0/1 step** — the gain snaps open the instant the threshold is crossed, clicking on every word and chattering on breaths. Its `smoothing` smooths *detection*, not the gain. Replaced the comparator with a soft-knee `WaveShaper` (smoothstep across the 6 dB below threshold); same three-stage shape, no switching artefact.
- **Threshold scales the detector into a FIXED curve** (`x = followerAmp / thresholdAmp`) rather than rebuilding the curve per setting — one plain rampable gain param, curve table never rewritten (the reverb-DAMP rebuild-storm lesson). WaveShaper **clamps input to [-1,1]**, which is exactly right at the top: at or above threshold → `x ≥ 1` → fully open.
- **`curve(0) = 0` is load-bearing** — a WaveShaper fed silence still emits `curve(0)`, so a curve missing the origin would park a DC offset on the gate gain (Phase 71's VCA lesson, second time it has mattered).
- **`VOC_GATE_SMOOTH` (40 ms) is fixed at construction and never written.** `Tone.Follower` wraps a `OnePoleFilter` — the node whose `frequency` setter disposes and rebuilds its IIRFilter, and which killed the whole AudioContext in Phase 70. At 1/0.04 = 25 Hz it is nowhere near the `sr/π` stability ceiling, and never being written means no rebuild storm either.
- Side-chain taps **before** the gate so a closed gate can still reopen. Default **OFF**, so saved racks are byte-identical until you touch it — a gate threshold is room-dependent, like mic gain, so it is not something to switch on for someone.
- **Verified numerically:** OFF passes 1.00 at every level down to −70 dBFS (transparent); LOW/MID/HIGH thresholds land at −55/−43/−30 dB with a 6 dB knee; `curve(0)=0`, `curve(≥1)=1` exactly.

#### PROGRAM presets
`VOC_PROGRAMS` — NUVO / TALKBOX / ALIEN, click-to-cycle. Presets **write the knob state** (they visibly move and persist normally) rather than applying a hidden offset underneath: the knobs stay the single source of truth, so you can tweak straight from a preset and nothing fights. They touch **voice character only** (SHIFT/RES/DECAY/PRES/CLAR/HISS/BUZZ/S.RT/S.AMP) — never MIX, VOL, MIC, C.MIX or GATE, which are your level, routing and room. The readout is the last program *pressed* and is **not re-applied on mount**, or every reload would stomp knobs tuned afterwards (the Phase 60c "user events only" rule). Voicing rationale: TALKBOX sets CLAR low and HISS off on purpose — you genuinely cannot say "S" through a physical talk box.

#### Placement — the constrained part
Both controls went in the **plate header**, in the dead space beside the title, and that is a deliberate layout decision rather than an aesthetic one. The vocoder is tier row 3's **`max-content` column**, so its width sets the rack's floor width; and Phase 49 spent real effort trading its height down (knob grid 4×3 → 6×2, mic button moved under the knobs). Both axes are therefore expensive: a 7th grid column widens the whole rack, a 3rd grid row undoes Phase 49, and the left column is uniformly packed to ~140 px by `.vocMicTop`. The header costs neither — the title block is ~215 px inside a ~484 px module, and `.vocHeadSel`'s compact type keeps the pair **shorter** than the two-line title, so the header box stays title-sized. Reused the existing click-to-cycle `.selectorGroup` hardware language (VCO RANGE / QNT SCALE), which is period-correct and, being real controls with handlers, avoids the dead-affordance trap Phases 70–71 kept cleaning up.

**Verified:** production build clean, no new lint warnings; gate curve and threshold mapping checked numerically across four settings and seven input levels. **Not browser-verified** — Playwright is not installed in this environment, so the audible checks (gate cutting room hiss between phrases without chopping word starts, and whether the three program voicings are worth keeping as tuned) are Dylan's ear test. The preset values are first-pass and expected to be adjusted.

### [2026-08-02] Moog Phase 71 — Module-perfection pass: VCA

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`, `VoxKnob.jsx`

Next module in the one-by-one pass (68/69 = VCO + Noise, 70 = VCF/LFO/REV/BBD/914). The VCA turned out to be the least-finished module on the rack: of its four faceplate controls, **two were wired to nothing**, and its only OUT jack was secretly gated by a sequencer. Same two Phase-70 themes — kill dead affordances, fix things that were quietly wrong.

#### ENV AMT wired (dead knob since Phase 2)
The `-cv` jack landed **straight on the `Tone.Gain`'s `gain` param**, so the ENV AMT knob had nothing to write to. New shared `buildVcaCv(n, id)` inserts `-cv → ${id}Cv (attenuator) → ${id}CvShape (LOG/LIN) → .gain`, built identically for the three statics and the `addModule` factory. Default 1.0 = the old unity path, so saved racks are unchanged **unless the user had already dragged the (inert) knob** — those patches now genuinely attenuate. Same class as Phase 70's VCF ENV AMT fix.

This also settles the Phase-70 attenuator debate in the VCA's favour. CV 1/CV 2 attenuators were declined on the VCF because "an LFO has its own DEPTH knob" — correct there, but the VCA's usual CV source is an **envelope**, which has no level knob at all. Phase 70's own note flagged level-less sources as the gap in that decision; this is that gap.

#### LOG/LIN wired (dead switch — the item Phase 70 explicitly deferred here)
`<ToggleSwitch labels={['LOG','LIN']} />` had **no click handler and no `active` prop**, so the lever sat between positions and neither word lit — worse than the LFO switch Phase 70 replaced, which at least reported real state. Now a real switch: `ToggleSwitch` gained an optional `onToggle` (present → `.toggleGroupLive` cursor + click; absent → read-only display, so the dead-affordance trap can't recur silently).
- **DSP:** `${id}CvShape` is a `Tone.WaveShaper` on the CV path. LIN = identity. LOG = dB-linear over `VCA_LOG_RANGE_DB` (60 dB), the 902's LIN/EXP response — a linear envelope ramp fades perfectly evenly instead of holding loud and dropping off a cliff at the end.
- **Both curves pass through the origin, which is load-bearing.** A WaveShaper fed silence still emits `curve(0)`, so a curve missing the origin would park a permanent DC offset on every VCA's gain with nothing patched. Verified numerically: f(0) = 0 exactly, f(1) = 1 exactly, LOG hits −60.1/−30.3/−18.1/−6.0 dB at CV 0.1/0.5/0.7/0.9. `VCA_CURVE_POINTS` is **odd** (1025) so x = 0 lands on a sample rather than being interpolated between two.
- Negative CV clamps to 0 in LOG (there is no negative dB-domain gain); LIN passes it through, preserving the pre-existing behaviour where a bipolar LFO subtracts from the GAIN bias.
- Curve writes are **delta-checked against a `vcaLinRefs` map, not against `node.curve`** — the param effect re-sends the whole object on every knob move, and Web Audio copies the array on set so read-back is not a reliable identity check. Cleared on `removeModule` and on unmount (a remount rebuilds every shaper at LIN, so a stale cache would swallow a saved LOG rack).

#### VCA 1's OUT was hardwired to sequencer 1 — real bug
`vca-out` tapped `seqGateNode`, a gain node written per step by seq 1's `Tone.Loop`. **With no cable patched anywhere near the sequencer, VCA 1's output was chopped to seq 1's rhythm.** VOX_ARCHITECTURE has forbidden hardwired audio paths since Phase 10. Worse, its twin `vca-out2` (`seq2GateNode`) existed in the jack map but was never rendered by `VcaModule` — an unreachable orphan jack. Both nodes deleted; `-out` now taps the `Tone.Gain` on every instance, so vca1 finally matches vca2/vca3/dynamics. `buildSeqLoop`'s `n[`${seqId}GateNode`]?.gain` write is optional-chained and is now a no-op for statics exactly as it always was for dynamic seqs — whose gate paths (env/kick gate cables + per-VCO bus gating) are untouched, so normal sequenced patches sound identical.

#### I/O PEAK lamp was metering the wrong node
`masterMeter` was fed from `seqGateNode` — i.e. VCA 1's seq-gated output — so the master PEAK lamp was **blind to the MASTER knob and to every patch that didn't run through VCA 1**. The adjacent comment claimed it tapped `n.master`, which it hadn't since Phase 15 (when the VCA tap was chosen because `n.master`'s −14 dB read too low for the LED — a rationale that stopped applying once MASTER became a knob). Retapped to `n.master`, so it now reads what actually leaves the rack. Expect it to sit dimmer at low MASTER settings — that is correct for a peak indicator; flag if it reads too dim in practice.

#### Added: OUT lamp (the only signal-path module with no indicator)
`buildVcaCv` also mints `${id}Meter` as a dead-end tap on the **output** (the Phase 56 post-effect rule), driving a green `Led` on the faceplate. The VCA is the one module where "is anything getting through?" is the entire question, and it had nothing.
- **Placed in the JACK row, beside OUT — deliberately.** `.knobRow` and `.jackRow` both `flex-wrap`, so each row's min-content is its widest single child; adding a 17 px lamp to the narrower row (jacks ≈ 134 px vs knobs ≈ 210 px) changes neither the module's min-content nor its line count, so the `0.85fr` grid column, `natH` and `fit()` are all untouched (Phase 55 oscillation trap). The header would NOT have been safe — `.plateHeader` doesn't wrap, so a lamp there adds ~25 px of min-content. `.vcaOutLed { align-self: center }` because `.jackRow` is `align-items: flex-end` (for the jack captions), which would otherwise drop a captionless lamp to the baseline.

#### Small
- `VoxKnob` gained an optional `hint` prop appended to the Phase-12 native tooltip, for controls whose job isn't obvious from a 3-letter label. Used on GAIN ("initial gain — the level that passes with no CV patched") and ENV AMT.
- `applyVcaParams(id, params)` replaces three near-identical static updaters (the `applyLfoParams`/`applyChorusParams` pattern); `updateVcaParams`/`2`/`3` are now id-bound one-liners and `updateDynModuleParams` case `'vca'` delegates to the same body, so no instance can drift again. Declared above `updateDynModuleParams` so it can sit in that callback's dep array.
- Stale comments corrected: the `seqMasterGate` block claimed the step loops gate it (they deliberately don't — that would silence the other sequencers; `powerOff` is its only writer), and the `masterMeter` line claimed a tap it didn't have.

**Verified:** production build clean, no new lint warnings; response-curve endpoints and dB law checked numerically. **Not yet verified in-browser** — Playwright is not installed in this environment, so the audible checks (ENV AMT sweep, LOG vs LIN decay character, PEAK lamp brightness, VCA 1 no longer chopped by seq 1) are Dylan's ear test.

### [2026-08-01] Moog Phase 70 — Module-perfection pass: VCF · LFO · Reverb · BBD · 914

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`

A module-by-module "perfect them" session (VCO + Noise were done in 68/69), Dylan driving the calls. Two themes ran through it: **removing dead affordances** (controls that looked interactive but weren't) and **fixing meters/params that were quietly wrong**.

#### VCF
- **KBD knob REMOVED** (knob + state + persistence). Never wired to anything — no node, no jack, no engine path — and it is a **Minimoog** feature, not a 904A one. Stale `kbd` values in saved racks are inert and drop on the next VCF knob write.
- **ENV AMT wired** — visual-only since Phase 2. The ENV jack worked but at a hardcoded `Gain(1000)`, which the knob now owns (sole writer of `vcfenv.gain`).
- **CV summing moved from `frequency` (Hz) to `detune` (cents)** for ALL THREE inputs (ENV, CV 1, CV 2). Native BiquadFilter computes `frequency · 2^(detune/1200)`, so modulation is **exponential**: equal depth = equal musical interval at any cutoff. Linear-Hz summing made one envelope a 3.5-octave slam at a low cutoff and inaudible at a high one. Cents also sum correctly across the three inputs (= multiply in Hz), matching 1V/oct. `Tone.Filter` fans `detune` to both cascaded biquads (verified `node_modules/tone/.../Filter.js:117`).
- **Depth is FULL-RANGE**: `VCF_ENV_CENTS = round(1200·log2(1000))` ≈ **11959**, derived from the CUTOFF knob's own 20 Hz→20 kHz span, so ENV AMT at max lifts a fully-closed cutoff to the top of the dial (verified 20 Hz → 20001 Hz). The first pass shipped 6000 (5 oct) — half the dial, which is what Dylan reported as a weak spike. `VCF_CV_CENTS = ENV/2` deliberately: CV is **bipolar**, so half the span each way already covers the range.
- **CV 1 / CV 2 attenuators: declined** (Dylan) — an LFO has its own DEPTH knob. Correct for one-source-one-destination; noted as genuinely missing for **fan-out** (one LFO to several destinations shares one DEPTH) and for **sources with no level knob** (ENV, seq pitch out, kbd pitch out, VCO outs).

#### LFO
- **Knob labels FIXED at RATE / DEPTH / MOD** — they used to swap to DIV/OFFSET while synced; a silkscreened faceplate never relabels itself.
- **FREE/SYNC `ToggleSwitch` → read-only `ModeIndicator`.** The old one drew a full bat-handle lever with **no click handler** — mode is cable-driven, so it was a dead affordance. Now two fixed words, the live one burning **red** (`.modeWordOn`, the POWER jewel-lamp language rather than the app's mint), the other near-black like an unpowered segment.
- **Division chip → permanent `.lfoDivScreen`** — was a `.selectorValue` box that looked pressable. Now always-mounted hardware (auraScreen glass + chrome bezel), **dark until a clock is patched**, then lit with green phosphor.
- **WAVE selector REMOVED** — waveform is chosen by **which output jack you patch**, like the real module. Safe because `connect()` sets the oscillator type *and* keeps `lfoWaveRefs` in step (`useVoxAudio.js:2903`), so free AND sync follow the cable; cable restore re-fires `connect()` so shape survives reload. Removed a second writer of the same state. `waveType` no longer persists; an LFO with no output cable sits at its constructor default (sine).
- **Lights-out**: sync screen + lit mode word stay visible. The exemption **must** live on the row (`.selectorRowEmissive`) — `opacity` on a parent creates a stacking context a child can never opt out of, so `opacity: 1` on the screen is a no-op under `.selectorRow { opacity: 0 }`. Equal specificity → must also sit AFTER that rule.
- **RATE range widened** to **0.01 Hz – 100 Hz** (was 0.1–30). `LFO_RATE_MIN_HZ` × `LFO_RATE_SPAN` (10000) lands on a **decade per quarter-turn** (0.01/0.1/1/10/100), which keeps a knob this wide readable. The low end finally meets VOX_ARCHITECTURE §2's stated 0.01 Hz floor; the top crosses into audio-rate FM. SYNC is unaffected (it stores the raw 0..1 knob in `lfoRateRefs`, never Hz). **Saved racks shift**: rate persists as knob position, so an LFO parked at 1.7 Hz now runs at 1 Hz.

#### Quantized FM (VCO ← LFO through the quantizer)
Dylan: an LFO into VCO **FM** slid pitch straight through the scale, ignoring a quantizer on the VCO's CV. First report of this class was a patching fix (LFO → `qnt-cv-in` uses the worklet's Phase-58 modulation mode); he then asked for the **FM jack itself** to respect the quantizer.
- **`qntFmTick` rAF** — SOLE writer of the GlideBus for any VCO whose CV is quantizer-driven AND whose FM jack is patched. Quantizing is a nearest-note LOOKUP, not a sum, so it cannot be an audio connection; FM sums into `slaveFreq` *after* quantization. Same reasoning/shape as `vowelTick`. Reads the raw modulator, maps ±1 → ±`QNT_FM_SEMITONES` (12) around the FREQ knob, snaps via `quantizeHzJs`, writes GlideBus. QNT BYPASS passes the exponential sweep unquantized.
- **New FM tap chain**: the jack now lands on `${id}fmIn` (unity) → `${id}fm` (×500 → slaveFreq) + `${id}fmAnalyser`. The analyser must sit BEFORE the ×500 stage because quantized FM mutes `${id}fm` to stop the smooth slide playing under the stepped one.
- **Rate gate** `QNT_FM_MAX_HZ` (10): above it, quantized FM disengages and the direct audio-rate path takes back over — 60 Hz sampling cannot resolve a faster modulator, and the widened RATE knob's fast half stays useful for FM growl.
- **No keyboard-vs-quantizer conflict exists** (I had proposed a precedence rule): `vcoActiveCvRef` holds exactly ONE CV source per VCO, so a quantizer-driven VCO is by construction not kbd-driven and `vibratoTick` skips it.

#### Reverb
- **ROOM CLAMPED to `REV_MAX_ROOM` (0.95)** — a real bug. Freeverb wires `roomSize` straight to the feedback gain of 8 comb filters (`roomSize.connect(lowpassCombFilter.resonance)`); at 1.0 feedback hits unity, the tail never decays and the combs sum into a runaway. Workstation `effectDefs` already capped this and CLAUDE.md lists it as load-bearing; the Moog reverb never got it.
- **DAMP knob added** — exposes Freeverb `dampening`. Range is **sample-rate-derived**, midpoint pinned to exactly 3000 Hz (the old hardcoded value), so a centred knob is byte-identical to pre-knob behaviour. ≈916 Hz–9.8 kHz at 44.1 kHz.
  - **STABILITY CEILING (crash, Dylan-reported):** `dampening` reaches `OnePoleFilter`, coefficients `a0 = 2π·f/sr`, `b1 = a0 − 1`, fed to `createIIRFilter([a0,0],[1,b1])`. A one-pole IIR is stable only while `|b1| < 1`, i.e. **f < sr/π** (≈14 kHz @44.1k). An 18 kHz ceiling shipped briefly: the filter diverged, NaN flooded the comb FEEDBACK loop and the **whole AudioContext died** (rack-wide silence, reload required). Now capped at 70% of the limit — verified `|b1| ≤ 0.951` worst case across 44.1/48/96 kHz.
  - **EVERY WRITE REBUILDS NODES (scratching, Dylan-reported):** `OnePoleFilter.frequency`'s setter calls `_createFilter()`, disposing and re-creating its IIRFilter and re-wiring — ×8 combs per write. The param effect re-sends `damp` unchanged on every ROOM/MIX move, so any knob caused a rebuild storm that sounded like loud scratching. Fixed by `scheduleRevDamp`: delta-check (identical target = no-op, which is what stops ROOM/MIX touching it) + **120 ms debounce** (a continuous DAMP drag produces ZERO writes, one lands when it settles). Timers cleared on instance removal and unmount.
- **MIX CV jack** — sums onto Freeverb's `wet` (a CrossFade fade Signal, connectable, self-clamping 0..1). Unity gain; depth belongs to the source, matching the VCF attenuator decision.
- **Layout**: IN/OUT paired with MIX CV centred beneath (centred per-row, not a grid — "MIX CV" is a wider label than either above it), Aura screen to their right and **top-aligned** against the knob/jack divider (`-4px` to pull through `.plateBody`'s 5px gap).

#### BBD
- **Now a COMPOSITE**, not a bare `Tone.Chorus`: `In ─┬─► Dry ─┐ / └─► Chorus(wet 1) ─► Tone ─► Wet ─┴─► Out`. The BBD colour filter must be on the WET path only; Tone's own dry/wet is internal, so a filter after it would darken the dry too. Same shape as the Workstation delay's dry-through.
- **FEEDBACK (FBK)** — Tone's internal `feedback` is left at 0 and the loop is **hand-built**: `Tone → FbHp(120 Hz) → Sat(tanh) → Fb(gain) → FbDly → chorus input`. Tone's own loop is a bare gain: nothing damps the resonance and nothing stops LF accumulating, so at high settings the comb peak (≈190–560 Hz at DELAY 3.5 ms / DEPTH 0.5) sang as a **low bee-like hum, one per channel offset by the 180° spread** — Dylan-reported. In-loop TONE + highpass + tanh fix it. Clamped to `BBD_MAX_FEEDBACK` (0.9), the roomSize lesson.
  - **`BBD_FB_DELAY_S` (5 ms) is LOAD-BEARING.** Web Audio MUTES any cycle containing no DelayNode, and Tone.Chorus has an internal DRY branch (input → CrossFade → output) with no delay in it — so feeding back into the chorus input made a delay-free cycle and Chrome **silenced the whole loop**. Symptom (Dylan-reported): wet path dead, MIX only made things quieter, every wet-side knob did nothing. Cycle detection is **topological**, so `wet: 1` muting that branch does NOT help. 5 ms clears one render quantum at every sample rate.
- **DELAY knob** (2–20 ms, default ≈3.56 ms = the old fixed 3.5) and **TONE knob** (700 Hz–14 kHz lowpass, default 0.75 ≈ 6.6 kHz — mild analog roll-off, so saved racks are slightly darker than before; max = fully clean). TONE doubles as the in-loop resonance tamer.
- **RATE CV jack** → `Gain(3)` → `chorus.frequency` (CV ±1 → ±3 Hz).
- **DEPTH + DELAY delta-checked** — both are plain setters re-sent on every unrelated knob move (the reverb DAMP class, far cheaper here: no node rebuild).
- **Rate LED bugs**: seeded from a hardcoded 0.3 instead of the restored rate; and being **synthetic** (`Date.now()`-driven, not meter-fed) it never went dark on an unpowered rack, unlike every other LED. Now seeded from `saved.rate` and gated on `isPowered`.

#### 914 Fixed Filter Bank
- **Analyser tapped the INPUT, not the output** — so the per-band LEDs showed the raw incoming signal and were blind to the band knobs and master entirely. Retapped to `ffbMaster` (the Phase 56 post-effect rule the reverb already followed).
- **Bin math was wrong twice.** `Tone.Analyser('fft', N)` sets `fftSize = N*2` and returns N bins, so a bin spans `sampleRate/(N*2)` — the code used `44100/512`, i.e. **double the true width AND a hardcoded rate**. Every band LED read roughly **an octave low** (the "1k" LED metered 345–732 Hz; 375–797 Hz at 48 kHz). Now `fftBinHz(512)` from the shared `voxSampleRate()`. **The identical bug was in the vocoder's 16-LED meter** and is fixed by the same helper.
- **FLAT button** — 14 knobs is a lot to reset by hand; returns every band to unity.
- **MSTR CV jack** → sums onto `ffbMaster.gain`.
- **SWEEP CV jack** — moves a resonant gain hump across the 14 bands (filter-bank formant sweep). Needed **its own gain stage per band** (`filter → Sweep → Gain → sum`) so single-writer holds: the `ffbSweepTick` rAF owns Sweep, the knobs own Gain. Engagement is **cable-driven** (`recomputeFfbSweep`, the `isLfoSync` pattern) — a patched-but-silent CV reads 0 V, indistinguishable from no cable, so without the flag an unpatched bank would sit permanently humped at its centre band. `FFB_SWEEP_FLOOR` 0.10 / `FFB_SWEEP_SIGMA` 2.2.

#### Built and REVERTED — Moog ladder VCF (do not silently re-attempt)
A real 4-pole Huovilainen nonlinear ladder worklet (`public/moog-ladder-worklet.js`, 2× oversampled, tanh per stage, cutoff+detune params so the Phase-70 CV architecture carried over unchanged, plus a DRIVE knob) was built to replace the cascaded-biquad `Tone.Filter` — motivated by a Moog System 55 demo video where the filter sounded unreachable with the current core. **Dylan listened and preferred the existing biquad**, so the whole thing was reverted (worklet file deleted, In/Out wrappers, loader, deferred wiring, DRIVE knob and bookkeeping all removed; `Tone.Filter` restored). Verified post-revert that every `useCallback` definition and every returned hook key still matched git HEAD.

**Keep for reference:** the biquad's shortcomings are real and unchanged — Q fans into BOTH cascaded biquads (resonance effectively squared → spiky rather than throaty), no self-oscillation, no passband thinning, no drive. Dylan prefers that character. If the ladder is ever wanted again, ship it as a **separate library module** so this VCF is left alone, not as a core swap.

#### Known dead control, NOT addressed → **RESOLVED in Phase 71**
`VcaModule`'s `<ToggleSwitch labels={['LOG','LIN']} />` (`VoxShell.jsx`) has no click handler **and** no `active` prop, so the lever sits between positions and neither word lights — worse than the LFO switch, which at least reported real state. LOG vs LIN is a real feature (ear-matched vs mathematically linear VCA response). Wire or strip during the VCA pass. **→ Wired in Phase 71** as a dB-linear CV response curve, along with the module's other dead control (ENV AMT).

### [2026-07-29] Moog Phase 69 — Noise module: six colours, retro scope, LEVEL CV

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`

Expanded the Noise module from white/pink to **six colours per instance**, each with its own output jack (3×2 grid, full-word labels WHITE / PINK / RED / BLUE / VIOLET / GREY):
- **RED** = native `Tone.Noise('brown')` (−6 dB/oct); **BLUE** (+3 dB/oct) = the PINK source through a first-difference IIR differentiator (`createIIRFilter([1,-1],[1])`); **VIOLET** (+6 dB/oct) = the WHITE source through the same differentiator; **GREY** = white through an inverse-equal-loudness voicing (+lowshelf 500 Hz, −9 dB peaking @3.5 kHz, +highshelf 9 kHz). A biquad shelf can't make a constant broadband slope — the first shelf attempt sounded like white, which is why the differentiators were needed (Dylan feedback: "actually produce that type of noise").
- Shared `buildNoiseColors(n, id)` builds/wires all colours for the 3 statics **and** the `addModule` factory; blue derives from pink, violet/grey from white, so only ONE extra running source (brown) is added. Per-colour makeup (`NOISE_LEVEL_GAINS`, `[suffix, makeup]`) balances loudness at the shared LEVEL; `updateNoiseParams` iterates it and stays the single writer of all six gains. Jack ids `-wht/-pnk/-brn/-blu/-vio/-gry` (kept `-brn` internally though the label reads RED). Backward compatible — `-wht/-pnk` ids unchanged; only `level` persists.
- **Retro CRT scope** (`NoiseScope`) — a procedural noise trace (noise is random, so no analyser tap is needed) tinted to whichever colour is patched (reads `useVoxPatch().cables`, most-recently-patched wins); trace character varies per colour (RED smooth → VIOLET spiky), amplitude tracks LEVEL. Own `.noiseScope` CRT bezel + scanlines + phosphor persistence; Phase-61 visibility gates (offsetParent / checkVisibility). Lights-out keeps it emissive-bright with an I/O-oscilloscope-style dark ring + green glow — the **same lights-out treatment was extended to `.auraScreen`** (reverb / vowel / chronos / fold displays).
- **LEVEL CV jack** (69b, to the right of the LEVEL knob): an LFO/CV fans through per-colour makeup scalers into each colour gain's AudioParam, so it scales level makeup-balanced exactly like the knob (knob owns intrinsic `.value`, CV sums — the Moog knob+CV pattern).

### [2026-07-22] Moog Phase 67 / 68 — VCO worklet core + new FX/util modules; VCO UI polish; layout de-wooding

**Files modified:** `public/hard-sync-worklet.js`, `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`, `VoxKnob.jsx`, `VoxKnob.module.css`

- **VCO worklet CORE (Phase 68b):** rewrote `hard-sync-worklet.js` from a sync-only slave into the full oscillator core — one phase accumulator → **4 simultaneous waveforms** (sine/tri/saw/pulse) on a 4-channel output → `coreGate` (power) → `bus` (seq gate) → `ChannelSplitter` → four tap gains → the sin/tri/saw/sqr jacks (all live at once, like a real 921/901 core). Replaced `Tone.Oscillator` for every VCO; per-VCO `GlideBus`/`DetuneSig`/`WidthSig` Signals sum into a-rate worklet params (`slaveFreq`/`slaveDetune`/`pulseWidth`), FM + PW-CV sum on top. HARD SYNC is now the worklet's `syncEnabled` param (resets the shared phase → all 4 outs sync together); `coreGate` silences the ever-running worklet while unpowered. New **SHAPE** knob + **SH/PW** jack phase-warp all four waveforms (pulse duty). **Known limitation → see Future Phases:** the core is naive (non-band-limited) → aliasing on high notes, a regression vs the native `OscillatorNode` it replaced; PolyBLEP is the fix.
- **VCO UI polish:** RANGE selector changed from click-cycle to **hold-and-drag vertical scrub** (up = higher range); RANGE value box fixed-width (`selectorValueRange`, em-based) so single/double-digit ranges never reflow neighbours; jack-row alignment fix (`.jackLabel` = fixed-height centred box so text labels line up with the wave-icon labels). A `.vcoBig` ~1.25× enlargement was added then **reverted** to the original size on request (SHAPE knob + RANGE changes kept; `sm` SHAPE knob).
- **New dynamic, library-addable modules:**
  - **PANNER (Phase 67)** — VC stereo panner: `Tone.Panner` (equal-power) + CV depth attenuator summing onto `pan.pan`; L/R meter LEDs (`getPanMeterData`). Jacks in / cv-in / out.
  - **CHRONOS (Phase 68)** — mono→stereo multi-zone delay: hand-built stereo feedback loop (native `Tone.Delay` L/R + in-loop highpass/lowpass + two allpass diffusers + tanh soft-clip; self + cross feedback for width), **MICRO/MINI/MACRO** zones (`CHRONOS_RANGES`, log-mapped TIME), TIME/REP CV, echo-ring display (`getChronosDisplay`). Jacks in / time-cv / rep-cv / out.
  - **WAVEFOLDER (Phase 68c)** — West-Coast sine folder: FOLD drive into a fixed multi-fold `Tone.WaveShaper` (`sin(x·π·4)`), SYMMETRY DC bias for even harmonics, FOLD-CV, folded-wave scope (`getFolderScope`). Output-domain (works on any audio in), unlike the VCO's phase-domain SHAPE. Jacks in / fold-cv / out.
  - Registered in `DYN_TYPES` (PAN / DELAY / FOLD) + `nextInstNumRef` + `bindingsFor` + expansion-row render; all dynamic-only (num starts at 1).
- **Layout (2026-07-22):** cases de-wooded/flattened to one continuous dark field (labels removed, `gap: 0`); the dynamic expansion row relocated from Case 1 to the bottom of Case 3. `VoxKnob` gained an `xxl` size tier (added for the VCO enlargement; now unused after the revert).

### [2026-07-13] Moog Phase 66 — Cross-page hooks for Workstation Moog-record (pointer; full log in root PLAN.md Phase 155)

Moog-side additions so the Workstation can drive a count-in Moog recording (see root PLAN.md Phase 155 for the full feature):
- **`useVoxAudio`**: `resetSequencers()` (restart every 960 + chord seq from step 0 — same reset `powerOn` does; used by the Workstation count-in so a take begins at the top) and `getIsPowered()` (live power via `isPoweredRef`, since the `isPowered` boolean in the return is a render snapshot). Both added to the return.
- **`VoxShell`**: `onBusReady` widened from a bare bus getter to a control surface `{ getBusNode, resetSequencers, isPowered }`; new `recordingActiveRef` prop threaded to `KeyboardModule`.
- **`KeyboardModule`**: the QWERTY window listener's hidden-page guard (`offsetParent === null`) now also passes when `externalActiveRef.current` is true — so while the Workstation records the Moog, computer keys play it. **MIDI already worked** (its handler never had the guard). Nothing else in the Moog changed.

### [2026-07-13] Moog Phase 65 — LFO tempo-sync (patchable, phase-locked to the sequencer)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`

**Goal (Dylan):** an LFO shuffling the VOWEL module never lined up with the sequencer because it free-ran at an unrelated rate. Wanted the LFO cycle locked to Transport tempo, with control over *where* the cycle starts (which vowel is on the downbeat) and how wide it sweeps — a "quantize the LFO to the sequencer" idea. Gemini's directive (Phase 56) was mostly right but I corrected two things after reading the code:
- **It said "add a SYNC jack"** — the jack (`lfo-sync`) and a FREE/SYNC toggle already existed as dead placeholders. Wiring job, not new UI.
- **It said "hard-reset the LFO on every clock pulse"** — that contradicts the actual use case (one *slow* cycle spanning the whole sequence: A on the downbeat, U mid-sequence, back to A). The right model is **continuous phase-lock to Transport at a chosen division** (incl. multi-bar), not per-pulse reset. Also dropped Gemini's redundant extra Division switch + separate OFFSET knob + S&H (deferred) in favour of reusing existing knobs.

**Decisions (asked Dylan):** RATE → division · DEPTH → spread · **MOD knob doubles as OFFSET** in sync mode (rate-mod is meaningless when tempo-locked — no new knob) · cable-driven engagement · smooth sync now, **Sample & Hold deferred** to a follow-up.

**Key finding — `Tone.LFO.sync()` is unusable here.** Probed empirically (v15.1.22): it does NOT phase-lock repeatably — **0.28** mean phase error at equal Transport position across runs (a deterministic value scored 0.000). So sync is computed deterministically from `Transport.seconds` in a new **`lfoSyncTick` rAF** (the `vocShiftTick`/`vowelTick` pattern): `phase = frac(t/periodSec + offset)`, written to a per-LFO `${id}SyncSig` `Tone.Signal` (delta-gated, sole writer). Because the LFO output must stay an audio signal (it can also patch VCF/VCO), the output now routes through `${id}Out` with `osc→${id}OscGain` and `syncSig→${id}SyncGain` crossfaded click-free by `applyLfoMode` (free keeps the smooth oscillator for fast rates; sync mutes it, divisions ≤ 1/8). Engagement keys off an `isLfoSync` jack flag in `connect()`/`disconnect()` (multi-cable-safe); the UI `synced` flag derives from `useVoxPatch().cables` (matched on `toJackId`/`fromJackId` — the cable objects use those, NOT `from`/`to`, which was a real bug I hit). Shared `applyLfoParams(id, …)` now backs both static updaters + the dynamic case (note the static `lfo` mod-gain is legacy-named `lfo1modGain`). `ToggleSwitch` gained an `active` prop (lever position + mint active-label); persistence/removeModule/stopAudio all extended.

**Verified (Playwright, headless, powered):** sync engages on cable (oscGain 0 / syncGain 1) + UI swaps to **DIV / DEPTH / OFFSET** knobs + **SYNC** division chip + toggle throws to SYNC · **phase-lock determinism 0.001** (vs Tone.sync 0.28) · OFFSET knob shifts the start phase · free mode unregressed (oscillator-driven, moves over time) · unpatch reverts click-free (oscGain→1, RATE label, 0 cables) · **end-to-end: a synced LFO morphing the VOWEL module locks its F1 formant to the grid within ~2 Hz across loops** — the vowels line up with the beat every cycle (Dylan's exact goal). Zero console errors.

**Deferred:** Sample & Hold (stepped/snapping vowels) — needs a real sample-hold node; own follow-up.

### [2026-07-13] Moog Phase 64 — VOWEL / Formant filter-bank module (new, library-addable)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

**A new module** that colours a raw signal into human vowel sounds via a 3-formant resonant filter bank. Genuinely new (unlike the recent Gemini directives, which were mostly already-shipped). **Critical-review notes:** Gemini's "Phase 55" collides (typography pass shipped as 55) → this is **Phase 64**; and Gemini underspecified the FORMANT CV — you can't morph vowel *presets* by wiring a CV to a filter AudioParam (it's a nonlinear mapping to 3 freqs), so it's implemented as a single-writer rAF (the vocoder-shift/quantizer pattern).

**As built (dynamic-only type `vowel`):**
- **Engine (`useVoxAudio.js`):** factory branch builds `In → fan to 3 bandpass formant filters (F1/F2/F3) → per-formant gains → Out`, plus an FFT tap (`${id}Analyser`) and a CV analyser (`${id}CvAnalyser`). `VOWEL_FORMANTS` = classic male-voice table for A/E/I/O/U; `vowelFreqsAt(pos)` interpolates between adjacent columns. **`vowelTick` rAF is the SOLE writer of the 3 filter frequencies** — it combines the morph ref (VOWEL knob), the shape ref (SHAPE knob, a 0.7–1.3 tract-length scale), and the sampled FORMANT-CV level, with a per-instance delta gate so an idle module costs zero writes. `updateDynModuleParams` case `'vowel'` writes the refs ONLY. Per-instance refs (`vowelIdsRef`/`vowelMorphRefs`/`vowelShapeRefs`/`vowelLastFreqRefs`), reset on cleanup; `removeModule` drops the id from the rAF list.
- **UI (`VoxShell.jsx`):** `VowelModule` (VOWEL selector knob showing the live letter `VOWEL · A…U`, SHAPE knob, IN/FORM-CV/OUT jacks) + `FormantDisplay` (Aura-style OLED canvas showing the log-frequency output spectrum — the bandpass resonances literally draw the vowel's formant peaks). Persistence is automatic via the Phase 63 hooks.
- **First dynamic-ONLY type** (no static instance) → `nextInstNumRef.vowel = 1`, and `addModule`'s desiredNum guard relaxed `>= 2` → `>= 1` (the rack store only holds real dynamics, so num 1 is safe; this also stops a StrictMode remount drifting `vowel1 → vowel2`). DYN_TYPES `+ VOWEL` (max 4, width 360).

**Verified (Playwright):** added from the store → renders with all 3 jacks; default formants = **[270, 2290, 3010]** (exactly vowel 'I' = knob default 0.5); audio passes through to the I/O; dragging VOWEL to 'A' → formants become **[730, 1090, 2440]** (exact 'A' table); an LFO patched to FORM CV sweeps F1 across **[278, 730] Hz** (full A↔U); module + settings restore across reload; zero errors. Screenshot confirms the Moog-styled plate + display.

**Follow-up 64a — output too quiet (Dylan-reported):** the raw bank output measured RMS **0.069** vs a raw VCO's 0.484 (~7× down — parallel bandpasses throw away most of the source energy). Naïve fix (one big makeup gain) clips, because the vowels are wildly unequal: at ×7.5, open **A** peaked **1.77** (hard clip) while closed **I/U** sat at ~0.85. First limiter attempt (`Tone.Limiter(−1)`) barely moved it (1.65 → 1.64) — Tone.Limiter carries a **30 dB soft knee**, so peaks pass almost untouched. **Fix:** `${id}Mix` = ×7 makeup → `${id}Out` = `Tone.Compressor({ threshold:−1, ratio:20, knee:0 })` (hard-knee = a real brick-wall limiter). Result: all vowels land at **RMS ~0.43–0.48** (matching a raw VCO — ~6–7× louder than before, well-balanced), A/O brick-walled just above unity (peak ~1.1, which the master attenuates to ~0.18 in practice). VOX_ARCHITECTURE §13 signal chain updated. Node restructure re-validated (render/audio/morph/persistence all green).

### [2026-07-12] Moog Phase 63 — Full project persistence: per-module settings + `.moog` save/load + reset

**Files modified:** `VoxShell.jsx`, `VoxShell.module.css`, `Root.js`

**What shipped:** the whole rack — modules, cables, AND every knob/switch position — now survives reload and is portable as a `.moog` file, with a reset-to-default. Completes what Phase 60f started (60f persisted modules + cables but NOT control positions, which reset to defaults on reload).

**Critical review of the directive (Gemini "Phase 54"):** most of it was already shipped or wrong for the as-built code, and was rejected/redirected:
- **Phase number collision** — Moog Phase 54 already shipped (Rack densification). This is Phase 63.
- **CASE_CONFIG + CABLE_PATCHES persistence — already done** (Phase 60f `moog-rack-v2`). Not re-implemented.
- **Cable schema** — Gemini's 4-field `(SrcModule, SrcPort, DstModule, DstPort)` is redundant: cables store globally-unique jack ids `{from, to}` where the id already IS `moduleId-port`. Kept the 2-field form.
- **`RackManager` / `cases` array / "total DOM re-render"** — none exist; the rack is `dynModules` state + the store helpers + a wrapping expansion row, and the architecture is deliberately no-remount. Not introduced.
- **The one genuine gap = knob/switch VALUE persistence** (`MODULE_SETTINGS`) — every module's positions were local `useState` lost on reload. This was the real work. (Dylan chose the full-vision scope.)

**As built:**
- **Store schema** — `moog-rack-v2` gains `settings: { [instanceId]: {values} }`, keyed by canonical instance id (the jack prefix — `vco1`, `vcf`, `seq2`, `env1`, `io`…). `readRackStore` defaults it to `{}`; `SCHEMA` unchanged so old records load fine.
- **Two tiny hooks** (next to `readRackStore`): `useSavedSettings(id)` reads a module's saved values ONCE at mount (lazy `useState`) to seed defaults; `useModulePersist(id, values)` debounces (200 ms, coalesces a knob drag) and writes the module's full snapshot — but ONLY when it differs from what's stored, so mount-time seeding and StrictMode's double-effect never write (honors the 60c "user events only" rule; merge-only so it can never wipe modules/cables). JSON-string dep covers nested arrays (seq/chord steps, FFB bands).
- **All 15 module types wired** (VCO/VCF/LFO/VCA/ENV/Reverb/Chorus/Kick/FFB/Noise/960/CHORD/Vocoder/QNT/IO): id computed before `useState`, each `useState` seeded `saved.x ?? default`, one `useModulePersist` call. The uniform `p = number===1 ? base : base+number` id derivation made this mechanical. Vocoder `micStatus` excluded (runtime, not a setting).
- **SAVE/LOAD/RESET reuse the Phase 60f restore path** — the store holds the entire setup, so SAVE serializes it to a `.moog` download, LOAD writes it + `window.location.reload()`, RESET clears it + reload. Reload is deliberate: it reuses the proven, StrictMode-safe mount-time restore instead of an error-prone in-place teardown, and gives the "fresh instrument" a reset wants.
- **Return-to-Moog after reload** — a reload lands on Root's default home page, so reset/load set a one-shot `sessionStorage['voxdaw-return-page'] = 'voxmodular'` that `Root.js` honors on next mount (minimal routing change — the documented Phase 1 exception).
- **Toolbar** — centered `[⟲ RESET] [▼ SAVE SETUP] [▲ LOAD SETUP]` in the top bar (same chrome as home/library/lights-out), + a hidden file input. Reset confirms via `window.confirm`; load validates `Array.isArray(parsed.modules)` and alerts on a bad file.

**Verified (Playwright):** drag VCO1 FREQ → reload → knob restored (135° preserved, not reset to 0°); SAVE download has `{modules, cables, settings}` incl. `settings.vco1`, filename `moog-setup-<date>.moog`; LOAD a crafted `.moog` (freqBase 0.9 → 108°) applies after reload; RESET returns to default (0°) and lands back on the Moog; zero console/page errors. Toolbar screenshot confirms clean placement.

**Follow-up 63b — mount-ordering fix (Dylan-reported):** after loading a setup the knob POSITIONS restored but the AUDIO stayed at each node's hardcoded default until the knob was moved. Root cause: the engine's node-creation effect in `useVoxAudio.js` was a passive `useEffect` — a PARENT passive effect, which React runs AFTER the child module passive effects — so each module's mount-time `onParamUpdate` hit `nodesRef.current === null` and no-op'd (the existing line-597 comment already noted this for VCO). Invisible pre-63 because every node was built at the same default the knob started at; Phase 63 made saved values diverge from those defaults, exposing it. **Fix (one line): the node-creation effect is now `useLayoutEffect`.** React fires ALL layout effects before ANY passive effect, so nodes exist by the time every module's passive param effect runs on mount → saved values apply with no knob interaction. Uses each module's own value→param derivation (no duplication). **Verified:** loaded a `.moog` with chorus wet 1.0 / reverb wet 0.8 / master 0.2 / vcf cutoff 0.1, powered on WITHOUT touching a knob, read the live audio nodes → `chorus.wet=1.0`, `reverb.wet=0.8`, `master.volume=-46.8 dB` (default is −13.8), `vcf.frequency=39.9 Hz` (default ~20 kHz). All applied; zero errors.

**Follow-up 63c — HARD SYNC: enable-state restore + unpowered leak (Dylan-reported):** Dylan hit "hard sync not working" plus "enabling sync + patching the VCO to the I/O makes noise even when the synth is off." Investigation (Playwright + a temporary worklet message-port probe + FFT of the slave output) proved the **worklet DSP is fully correct** — master reaches the input, the >0.5 downward-jump detector fires ~1×/master-cycle, the slave phase-locks (with the master patched, slave-freq energy drops ~60 dB and the output locks to the master fundamental). **The "not working" was a patching mistake (SAW → VCO2 CV instead of → VCO2 SYNC↓); hard sync itself is fine.** Two REAL bugs were found and fixed:
1. **Enable state not restored (same class as 63b):** `VcoModule` only called `onSyncChange` from the click handler, never on mount — so a `syncOn` restored from a saved `.moog` showed the switch ON but never told the engine. **Fix:** `useEffect(() => onSyncChange?.(syncOn), [syncOn, onSyncChange])` (mount + change); `handleSyncToggle` is now just `setSyncOn(v => !v)`. Relies on 63b's `useLayoutEffect` ordering.
2. **Unpowered slave leak:** the hard-sync worklet runs continuously (`process()` returns true forever), so `powerOff` force-gates `syncOut` to 0. But `setVcoNSyncEnabled`/`setVcoSyncEnabledById` opened `syncOut=1` based only on `enabled`, ignoring power — so enabling sync (or the 63c-#1 mount restore) while unpowered leaked the free-running slave straight to the I/O. **Fix:** `syncOut` opens only when `enabled && isPoweredRef.current` (all 5 statics + the dynamic variant); the enabled-ref is still recorded so `powerOn` restores the crossfade. **Verified:** enabling sync while unpowered now keeps `syncOut=0` (was 1 → leak), power-on opens it to 1; reload with `syncOn=true` restores correctly; zero errors.

Diagnosis note for future: a hard-synced saw's spectral PEAK sits at the slave formant, not the master fundamental — don't mistake that for "free-running." Confirm sync by A/B-ing with vs without the master patched (the slave-freq energy vanishes when synced).

### [2026-07-12] Moog Phase 61d — Retina scroll fix: MODULE-level layer promotion (final; nothing hidden)

**Files modified:** `VoxShell.module.css`, `VoxKnob.module.css`, `VoxKnob.jsx`, `VoxShell.jsx`

**The fix Dylan kept.** Every component stays visible, full-res and animating, with no scroll lag on a Retina display.

**Root cause (confirmed at DPR 2 — Dylan is on a Retina Mac, 4× the pixels; DPR-1 tests were blind to this):** during a pan the GPU re-composites the whole photoreal rack every frame, and the dominant cost was **~130 per-knob compositor layers** (each `.knob` carried a permanent `will-change: transform`). Blending 130 full-res knob textures every frame at 2× saturates the GPU.

**The fix (one lever):** move layer promotion UP from each knob to each **`.module`** — `will-change: transform` on `.module`, removed from `.knob`. A pan now translates ~30 cached module textures (knobs painted into them) instead of blending 130 knob layers. `VoxKnob.jsx` re-promotes ONLY the knob being dragged (transient `will-change` on mousedown, cleared on mouseup) so live rotation stays crisp without re-rastering its whole module. Measured at DPR 2, real pan (short viewport so the rack actually overflows/pans): baseline ~1000 ms GPU-thread busy → **~370–430 ms warm, p95 9 ms, ~2 dropped frames — smoother than even lights-out (545 ms)**, with knobs/glow/shadows/overlay/LEDs all visible and animating. Knob drag verified (rotation 0°→135°, transient will-change applies then clears). Full-render screenshot confirms zero visual regression (crisp text, 3D knobs, glow all intact).

**CRITICAL testing lesson — measure a REAL pan:** the default rack (natH 1799) FITS a normal-height viewport, so wheel events hit the zoom path and early-return at z=1 *without panning*. Every earlier "scroll" measurement (tall viewport) was actually IDLE animation, not a pan — which sent me down two wrong paths (below). Use a SHORT viewport (≤ ~650 px) at DPR 2 so the rack overflows and wheel truly pans; confirm via a transform before/after check.

**Two approaches tried and DISCARDED (do not retry):**
- *Motion mode* (hide knob layers via `opacity:0` during scroll): worked (smooth) but **Dylan rejected the visual** — knobs/glow vanishing during a pan. Also carried two landmines if ever revived: (a) NO `transition: opacity` on `.knobGroup` — animating opacity over 130 will-change layers is ~30× worse; (b) the hide/show attribute must never flicker — each toggle create/destroys 130 layers, jamming the thread longer than a frame, so a fixed `setTimeout(clear)` races its own jam into a runaway (needs a self-rescheduling idle poll).
- *Animation freeze* (pause LED/meter/canvas rAF writes during a pan via an `isCameraBusy` flag / `viewportActivity.js`): keeps everything visible but only ~25 % off a real pan (the knob-layer composites dominate, not the animation) — not enough alone, and it froze the LED/display animation during scroll (a behavior change). Superseded by module promotion, which is both smoother AND keeps animation live. `viewportActivity.js` deleted.
- Also measured-worse at real pan: removing knob `will-change` entirely (raster-on-pan, 3781 ms — catastrophic); flatten-to-one-cabinet-layer.

**Why module (not knob, not cabinet) is the sweet spot:** knob layers = 130 per-frame composites (too many); no layers = whole-cabinet raster-on-pan (catastrophic); one cabinet layer = over-rasterized huge texture; ~30 module layers = few composites AND bounded raster-on-pan (each module cached after first exposure). GPU memory drops too (30–60 module layers < 130 knob layers). Black-flash risk not increased (modules are small/bounded, and knobs were already permanently promoted).

### [2026-07-12] Moog Phase 61b — Smooth powered scrolling: SIZE-GATE the culling manager

> **Follow-up (see 61c above):** 61b was necessary but NOT sufficient. It removed the culling-manager churn (real, and it fixed large-rack scroll regressions), but the default-rack lag Dylan felt was a *different* cost — Retina GPU compositing of the knob layers — invisible to 61b's DPR-1 tests. 61c is the actual default-rack fix.

**Files modified:** `VoxShell.jsx`

**Problem (Dylan-reported):** scrolling the rack while POWERED was still slow and choppy — even on the DEFAULT rack (no added modules). Decisive clue from Dylan: **with LIGHTS OUT the scroll is completely smooth.** Lights-out sets `opacity: 0` on the knob groups, so the diagnosis is paint/raster cost of the photorealistic content, not the LED writers.

**Root cause (Playwright matrix, headed for real GPU raster):** it is **Phase 61's own culling manager**. Toggling a module's `content-visibility` invalidates the layer tree → one `Layerize` pass per toggle; during a scroll the visible band moves every frame, so the manager churns toggles → a `Layerize` every frame → main thread saturates, and because the camera's wheel handler is non-passive (main-thread), wheel input lags too. On the default rack (1799 px / 29 modules) the manager still culls 21/29 at idle and re-promotes them on every scroll frame — **pure cost**: the rack idles fine at 8 ms without culling. Isolation on the default rack, powered: lights-on+manager **p95 83 ms**; lights-out **p95 9 ms, 0 frames >25 ms**; lights-on with the manager force-disabled (all modules pinned rendered) **p95 16 ms**. The last two ≈ each other and crush the first → the manager is the differentiator.

**Two hypotheses tested and REJECTED before landing the fix:**
- *Writer-pause* (pause LED/meter/canvas/chase writes during gestures via a `viewportActivity` busy flag): implemented across 5 files, then **reverted** — it did not move the needle (the writers were never the scroll cost; the manager's toggling was) and added cross-file complexity. Dylan also disliked it.
- *Remove knob `will-change: transform`* (the ~278 permanent compositor layers): made large-rack scroll **worse** (p95 58 → 117 ms). `will-change` correctly keeps each knob on a GPU layer so a pan is a cheap texture move; removing it forces repaint-on-pan. **Kept as-is.**

**Fix (one gate, ~6 lines):** the manager engages only when `cabinet.offsetHeight > CULL_MIN_NATH` (2500 layout px — between the default rack's 1799 and a genuinely large rack's 3415; offsetHeight is layout height, zoom/viewport-independent, so the gate is stable). Below the threshold the effect clears all `content-visibility` and returns → the default rack (and any modest custom rack) renders every module and scrolls like lights-out. Large custom racks still cull (their 30 fps idle problem is real; their scroll is layer-bound and laggy either way, so keeping the idle win is the right trade). `moduleVisRef` is left null when gated off — the camera's `apply()` already `?.`-guards it.

**Verified (Playwright, powered):** DEFAULT rack scroll **p95 83 → 9.3 ms (locked 60 fps+)**, all 29 modules `content-visibility: unset` (gate off), idle unchanged 8.5 ms. LARGE rack unchanged — gate on (18 modules culled), idle 17.6 ms, cables 18/18. Zero console/page errors. The Phase 61 LED/meter write dedupe (harmless, real idle win) stays.

### [2026-07-12] Moog Phase 61 — Powered-Rack Frame Rate: camera-driven content-visibility module culling

**Files modified:** `VoxShell.jsx`, `Led.jsx`, `Oscilloscope.jsx`, `PatchCableOverlay.jsx`

**Problem (measured 2026-07-11, full evidence chain in the profiling-session entry below):** on a large custom rack, every visual invalidation re-runs compositor layerization (`PaintArtifactCompositor::Update`/`Layerize`) at ~31 ms per pass (31 added instances, 11.5k DOM nodes, cabinet 3420 layout px); the per-frame LED/meter/canvas writers pull that trigger every frame → the page locks near 30 fps while powered, even at idle. JS is idle (<5%) — the writers are triggers, not costs.

**As built:**
- **Visibility manager** (new VoxShell effect, deps `[dynModules, hiddenModules, audio.isPowered]`): stamps exact `contain-intrinsic-size` on every `.module` from measured layout boxes (gBCR ÷ current scale — the getSvgCoords trick), then toggles `content-visibility` between `'visible'` (pinned rendered) and `'auto'` (browser-skippable) from the camera's `apply()` via `moduleVisRef` (the camera publishes its live `view` object through `cameraViewRef`). **Activity-adaptive bands:** while the camera moves, promote 0.5 viewports ahead / demote only past 1.0 (hysteresis); after 1.2 s of camera stillness, sweep to a deep 0.05-viewport band. (Fixed generous margins were a shipped-then-fixed mistake — at the fit-width floor one viewport ≈ 1800 layout px, wider than the whole test rack, so nothing was ever skipped.) Promotions are time-sliced ≤2/frame so first-render paint bursts land a screen ahead of the visible edge, never mid-viewport. Far state is `'auto'`, never `'hidden'`: a banding miss degrades to browser-rendered content — a perf miss, not a visual hole (a skipped module still paints its own faceplate = blank plate). **Power-gated:** unpowered racks have no per-frame writers and thus no layerization pressure — the manager stays dormant and clears its styles, so unpowered scrolling keeps every module rendered (pre-61 behavior, pristine). Layout invariants: intrinsic size == rendered box → cabinet natural height byte-identical (3420 px probe-verified), no fit() oscillation (the Phase 55 trap), no ResizeObserver feedback; the manager's own debounced RO on the cabinet re-measures after fit()'s width-compensation rewraps; `document.fonts.ready` re-stamps sizes.
- **Trigger-side hygiene:** `Led`, FFB meter, and vocoder meter rAF loops quantize opacity to 1/64 steps and skip-if-unchanged (an identical style string never invalidates paint — silent/steady LEDs stop re-triggering layerization); Aura + Oscilloscope canvas loops skip drawing when `checkVisibility({ contentVisibilityAuto: true })` reports their module skipped (the scope also gained the previously missing hidden-page `offsetParent` gate). The QNT TRANSPOSE CV loop is untouched (deliberately ungated — it drives the worklet root while hidden).
- **PatchCableOverlay hardening:** zero-size jack rects now return null from `getSvgCoords`, and a per-cable last-good endpoint cache (`lastCoordsRef`) covers transient nulls — a redraw that catches a jack mid-promotion keeps the cable in place instead of dropping it; the next healthy redraw refreshes.

**Verified (Playwright, 31-instance/18-cable seeded rack + default rack, headless final gate, zero attributable errors):** powered idle improved from 33–42 ms p50 (pre-61 baselines) to ~22–24 ms managed; a within-run A/B (managed vs all-modules-forced-visible, thermally fair) confirms the culling delta, and the write-dedupe alone lifted the everything-rendered state from ~34 to ~25 ms. The test rack is only 1.9 viewports tall (skip ceiling ~50%) — wins scale with rack height, which is exactly the failure mode this phase targets. Unpowered scroll untouched (manager dormant, p50 8.3 ms); default rack byte-identical (powered idle 8.4 ms, all 29 modules untouched); cables 18/18 across reload, redraw-while-skipped, zoom, and reorder; mid-fling and settled-bottom screenshots fully rendered.

**Methodology notes:** (1) headed Playwright runs on the live desktop were polluted by stray physical pointer clicks — one landed on a cable and removed it via click-to-remove, a red herring that cost a debugging round (the persistence machinery was never at fault); perf gates now run headless with a stray-click detector. (2) The one-off Tone start-time race seen here was diagnosed and fixed in Phase 79 — it was never load-dependent (the manual TRIG button schedules behind the sequencer's lookAhead).

### [2026-07-11] Profiling session — external "Phase 52 scroll optimization" directive rejected; real bottleneck identified

**Files modified:** none (measurement only; Playwright harness lives in the session scratchpad)

Gemini's directive (react-window module virtualization, `will-change` on knobs/LEDs, canvas cable rendering with culling, scroll-event throttling) was rejected on evidence: the rack is a single transform-driven camera surface, not a DOM scroller — off-screen content isn't painted during pans, the cable overlay lives inside the transformed cabinet and pans for free, knob/LED `will-change` already exists, and no scroll-driven UI updates exist to throttle. Unmounting off-screen modules would break `jackRefs`-based cable endpoint resolution (committed cables read jack rects at render time). The phase number also collided: Phase 52 shipped 2026-06 as the period-correct System 55 visual pass. Measured reality (near-cap 31-instance rack): unpowered scroll is flawless (p50 8.3 ms @ 120 Hz); the actual defect is the **powered** rack idling at ~30 fps from per-frame ~31 ms compositor layerization passes — shipped as **Moog Phase 61** (entry above). Key isolation results retained here: JS was idle (<5% incl. GC) while `Layerize` consumed 2.6 s of every 3 s; suppressing all app rAF loops restored 9.7 ms means; neutralizing all 278 knob `will-change` layers, freezing opacity writes, freezing canvas draws, and killing CSS animations each did NOT help individually (any one surviving writer class suffices). **Non-causes (do not revisit):** cable SVG count, scroll-event handling, static knob/LED `will-change` layers, power-lamp flicker animation, feTurbulence plates (pre-rasterized background-image data URIs, not live filters). Side observation: the Realtime AudioWorklet thread runs ~52% busy on this rack (10 hard-sync VCOs + 3 QNT worklets) — a separate budget with no main-thread impact.

### [2026-07-11] Moog Phases 8b + 60f-2 + 12 — Noise LEVEL Wiring, Drag-to-Reorder, Knob Tooltips (roadmap close-out)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`, `VoxKnob.jsx`

**Phase 8b — Noise LEVEL wiring (the knob was visual-only since Phase 1.5):** each noise module (3 static + dynamics) gets a `${id}WGain`/`${id}PGain` pair between the sources and the WHT/PNK jacks; one LEVEL knob drives both via id-keyed `updateNoiseParams(id, { level })`. **Mapping is knob 0–1 → gain 0–1.43× with unity at the 0.7 default**, so every pre-8b patch (which had no gain stage) sounds identical until the knob moves. Jacks re-point at the gains; dynamic factory + `nodeNames` updated.

**Phase 60f-2 — Drag-to-reorder expansion modules:** each `dynSlot` gains a machined grip tab (`.dynGrip`, absolute-positioned so it never affects layout — the Phase 55 fit() trap; z-index 40, under the cable overlay). HTML5 DnD: dragged id in a ref (Zero-Re-render during the drag), drop splices the `dynModules` array, persists the order (array order = store order), and dispatches a `resize` on the next frame — **committed cables read jack rects at render time, so without the nudge they would keep pointing at the modules' old positions** (the overlay's existing resize reposition handles it). `e.dataTransfer` guarded for synthesized test events.

**Phase 12 — resolved:** ✅ knob tooltips — native `title` on every `VoxKnob` (`"FREQ: 5.0 / 10 · shift = fine · double-click = reset"` — also the only in-UI documentation of fine mode and reset). ❌ **Module-level bypass switches — rejected as superseded:** every insert-FX module already has a transparent state (REV/BBD MIX at 0, VCF fully open, QNT BYPASS toggle exists since Phase 22) and the Phase 59 library removes whole modules; a second bypass affordance would clutter the photorealistic plates for no routing gain. ⏸ **Mobile/narrow fallback — deferred with reasons:** the 60a fit-width floor + vertical scroll already keeps narrow desktop windows usable; true mobile needs a touch-event camera (pinch/pan) and touch cable drags — a self-contained subproject — and VoxDaw is desktop-first (MediaPipe hand tracking).

**Verified (Playwright, zero console/page errors):** FFB band meter driven by `noise-wht` at LEVEL default 0.57 → **0.08 at LEVEL zero → 0.61 restored**; grip-drag swapped [vco6, kick2] → [kick2, vco6] **and the order persisted across reload** (cables repositioned); tooltip text present on VCO 1's FREQ knob.

### [2026-07-11] Moog Phase 60f — Cable & Rack Persistence with Stable Instance IDs (Dynamic Rack series)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxPatchContext.jsx`

**The whole custom rack — dynamic instances AND patch cables — now survives reloads.** The "deterministic rewire-on-load" design the proposal called for:

- **Stable ids (the linchpin):** `addModule(type, desiredNum)` — the restore path passes the PERSISTED instance number so jack ids (and therefore cables) stay valid across reloads; honored only when free (collision → fall back to minting, the Workstation projectIO duplicate-id lesson) and the mint counter is bumped past it either way. User adds keep minting monotonically.
- **v2 rack store** (`moog-rack-v2`): one record `{ modules: [{id,type,num}], cables: [{from,to,color}] }`; v1 (types only) migrates transparently on read. **Writes only from user events:** module add/remove handlers write the modules slice; a new provider callback `onCablesChanged(cables)` (fired outside setState updaters on drag-commit / click-off / library strip, and deliberately NOT by restores) writes the cables slice — the 60c StrictMode wipe rule extended to cables.
- **`VoxPatchProvider.restoreCables(stored)`:** validates both endpoints against the live jack registry (repair — cables to removed modules are dropped), dedupes, draws in one setState, fires the audio bridge per cable. `completeDrag`/`removeCable` switched to eager `cablesRef` mirror updates (value-form setState) so same-tick strip loops read correctly.
- **`CableRestorer`** (rendered as the provider's LAST child — sibling effects run in tree order, so its effect fires after the restored modules' Jack registration effects in the same commit): gated on `dynRestored`, restores from the store, then re-fires `audio.connect` on an **idempotent retry schedule (0.8 s / 2.5 s)**. The retries cover the two rewire-ordering gaps: (1) worklet-deferred jacks (`qnt*-cv-in` is `dest:null` until the async worklet load) and (2) the StrictMode double-mount, where the restorer's effect re-runs BEFORE the parent's engine-rebuild effect — the immediate pass no-ops against the disposed engine and the retries land on the fresh one. `connect()` dedupes committed keys, so every retry is safe.

**Verified (Playwright, zero console/page errors):** 3-cable rack (dynamic kick gate + worklet-deferred `seq-pitch-out → qnt-cv-in` + plain `vco1-saw → vcf-in`) → reload → **same ids (kick2/vco6), all 3 cables redrawn, and the kick fired 12×/3 s (exact 8n)** — the audio bridge fully survived the reload; the restored worklet-deferred cable drives the QNT display (F3 174.6 Hz) proving the retry pass; clicking a cable off persists (2 after reload); removing kick2 via the library persists (kick2 gone, vco6 intact, 2 cables). **Remaining from the 60f line:** drag-to-reorder (pure UX, deferred).

### [2026-07-11] Moog Phase 60e (part 4) — Dynamic QNT Instances — ALL 14 MODULE TYPES NOW DYNAMIC (Dynamic Rack series)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

**The quantizer — the deepest-entangled type (worklet + Phase 57/58 knob-stepper + chord override) — goes dynamic** (`+ QNT`, cap 4, width 442 measured). This completes the migration: every removable module type can now be instantiated from the bank.

- **Per-instance worklets, hardSyncNodes-style:** `n.qntNodes` registry (assigned synchronously, keys appear at load); the quantizer load `.then()` defines an idempotent `wire(qid)` — creates the SAC-wrapped AudioWorkletNode, connects it to `${qid}Out.input`, flushes that instance's buffered config, installs a **per-instance `port.onmessage`** (display callback, lastQuantizedMidi, and glideBus writes filtered by `${qid}-cv-out`), and patches the `${qid}-cv-in` jack live — then sweeps `qntIdsRef` (covers restore-before-load) and parks in `wireQntRef` for later adds. Static rename: `quantizerOut` → `qntOut` so `${qid}Out` composes; `qntKeepAlive`/`qntTransposeAnalyser` already composed.
- **Params/callbacks id-keyed:** `quantizerParamsRefs` / `lastQuantizedMidiRefs` / `quantizerStepCbRefs` maps; `updateQuantizerParams` → `applyQuantizerParams(qid, p)` (+ static wrapper). `updateDynModuleParams` dispatches `'qnt'` through an **inline-synced ref** (`applyQuantizerParamsRef` — the App.js mappingsRef pattern) because the applier depends on knob-stepper helpers declared after it (TDZ in the dep array otherwise).
- **Phase 57/58 knob-stepper parameterized by instance:** new `qntIdForVco(vcoId)` derives the owning qid from `vcoActiveCvRef` (which already stores the full jack id); `qntHasCvInput(qid)`, `knobQuantizedVcoIds` (per-VCO instance resolution), `applyVcoKnobQuantize` (snaps against the owning instance's config, mirrors to ITS display), `updateVcoParams` baseHz posts to the owning instance's worklet. All connect/disconnect literals became `qnt\d*` regexes (managed-source seed, glow transitions, cv-in removal fallback).
- **Chord override per quantizer:** `qntChordOverrideRef` string → **map qid → owning csId** (any chord seq can own any quantizer's transpose-in; last patch per quantizer wins). The chord loop pushes to every quantizer it owns; `qntOverrideTick` iterates the map with per-qid delta gates; disconnect clears only the matching owner; removing a chord seq clears every quantizer it owned; removing a quantizer clears its own entry.
- Factory: Out + KeepAlive→Destination (the Chrome tail-time keepalive each instance needs) + TransposeAnalyser + jacks; `removeModule` disconnects the native worklet BEFORE its neighbors are disposed.

**Verified (Playwright, 2 probes, zero console/page errors):** qnt2's 3 jacks live; **knob-stepper per instance** — `qnt2-cv-out → vco1-cv` lit the FREQ-knob glow, and dragging the knob stepped qnt2's display through **10 distinct C-major notes (A3→C6)**; **melody-quantize mode** — `seq-pitch-out → qnt2-cv-in` turned the glow off (worklet owns pitch) with qnt2's display following the sequencer while the static QNT stayed idle at "--"; **clicking that cable off returned knob ownership (glow back)**; removing qnt2 while patched cleared the glow and disposed cleanly; reload restored `qnt3` whose knob-stepper glow works.

### [2026-07-10] Moog Phase 60e (part 3) — Dynamic VOCODER Instances (Dynamic Rack series)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

**The 16-band vocoder goes dynamic** (`+ VOCODER`, cap 2 — the ~70-node cost from the proposal table; width 586, measured). All static node names already used the `voc` prefix, so `${vid}Wet` / `${vid}CarrBPF${i}` composition needed zero renames.

- **`updateVocoderParams` → `applyVocoderParams(vid, p)`** (id-keyed single writer; static export wraps `'voc'`; dynamics dispatch through `updateDynModuleParams` case `'voc'`). `getVocAnalyserData(id = 'voc')` went id-generic.
- **Spectral-shift rAF per instance:** the SHIFT/SH RATE/SH AMP refs became id-keyed maps + `vocIdsRef` instance list; `vocShiftTick` iterates instances with per-id delta gates — each instance's 16 `CarrBPF` frequencies are scaled by its own knobs (sole writer preserved per instance).
- **Factory mirrors the static recipe exactly** (~70 nodes: modulator pre-chain HP+comp, 16×(BPF→rect→envLP→VCA.gain), carrier ext/osc crossfade + HISS/BUZZ excitation into the bank only, wet/dry → OUT(×3) → PRESENCE → VOLUME, CLARITY bypass, FFT tap). `sourceNames` carries HissNoise/BuzzNoise/CarrOsc so powerOn/powerOff just work.
- **Shared mic fan-out:** the singleton `extMicGain` connects into every instance's `ModRaw` (matching the static hardwire) — the MIC button on any instance grabs the one `Tone.UserMedia` and feeds all instances. **Removal order note:** `removeModule` severs `extMicGain → ${id}ModRaw` BEFORE the dispose sweep — `node.disconnect()` only drops a node's own outputs, never its inputs, so disposal alone would leave a dangling edge on the singleton.

**Verified (Playwright, 2 probes, zero console/page errors):** voc2's 3 jacks live; fit stable at the 0.4917 floor; **per-instance analysis proven** — `noise-wht → voc2-mod-in` lit voc2's 16-segment meter (0.56) while the unpatched static voc stayed at the 0.08 idle floor; **end-to-end audio proven** — `vco1-saw → voc2-carr-in` + `voc2-out → io-in1` raised the I/O CH 1 meter 0.12 → 0.50; removal while 3 cables patched disposes cleanly; reload restored `voc3` whose meter lit after re-patching (jackMap preservation regression holds).

### [2026-07-10] Moog Phase 60e (part 2) — Dynamic CHORD Sequencers (Dynamic Rack series)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

**The chord sequencer goes dynamic** (`+ CHORD`, cap 4, width 491 — measured), reusing the 960's template from part 1 plus the chord-specific entanglements:

- **Node rename for composition:** the 5 static nodes `chordSeq{PitchOut,RootOut,ThirdOut,FifthOut,InputAnalyser}` → `chordseq*` so `${csId}PitchOut` composes for `'chordseq'` (static) and `'chordseq2'`+ (dynamic) alike.
- **Refs → id-keyed maps** (`chordSeqStepsRefs` / `CurrentStepRefs` / `StepCbRefs` / `ChordCbRefs` / `DivisionRefs` / `RootOctaveRefs` / `GlideRefs` / `InputActiveRefs` / `LoopsRef` + `chordSeqIdsRef` instance list); **`buildChordSeqLoop(csId)`** replaces the hand-written static loop. `setChordSeqDivisionById` writes the instance's live `loop.interval` — verified: a dynamic instance at ½ BAR advanced 5 steps in 4.5 s while the static at 1 BAR advanced 2 (independent clocks).
- **`qntChordOverrideRef` bool → owning instance id (string|null):** any chord seq's `cv-out → qnt-transpose-in` patch makes THAT instance the quantizer's root+scale writer (last patch wins; Single Writer preserved). `connect()` matches `/^chordseq\d*-cv-out$/`, `disconnect()` only clears when the OWNER's cable is removed, the loop pushes only when `override === csId`, the `qntOverrideTick` rAF reads the owner's current step, and `removeModule` clears the override if the owner is removed.
- **`chordSnapTick` rAF generalized:** iterates `chordSeqIdsRef` — each instance's cv-in analyser snaps to ITS OWN current chord and drives ITS OWN cv-out + connected VCO glideBuses (per-id delta gates).
- **`connect()` managed-CV:** chord outs matched by `/^(chordseq\d*)-(cv|root|3rd|5th)-out$/` with a suffix map to composed node names for glideBus seeding (replaces 4 hardcoded ternary lines).

**Verified (Playwright, 2 probes, zero console/page errors):** chordseq2's 5 jacks live; fit stable at the 0.4917 floor (natH 2189); per-instance CLOCK DIV independence (see above); `chordseq2-root-out → vco1-cv` managed-source patch clean; `chordseq2-cv-out → qnt-transpose-in` override commit + removal-while-patched (2 cables incl. the override) disposes cleanly and clears ownership; reload restores a fresh instance (`chordseq3`) whose loop steps on power-on.

**Remaining (60e part 3):** QNT (per-instance worklet + params/callback maps + Phase 57/58 knob-stepper coupling), VOCODER (~70-node factory, `vocShiftTick` per instance, shared mic fan-out), library v2.

### [2026-07-10] Moog Phase 60e (part 1) — Dynamic 960 Sequencers + Restored-Instance JackMap Fix (Dynamic Rack series)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

**First Tone.Loop-owning type goes dynamic** (`+ 960`, cap 4, width 737 — measured against the static sibling at `FLOOR_LAYOUT_W`). The pattern established here (id-keyed state maps + a loop builder + loop lifecycle in add/removeModule) is the template for CHORD in part 2.

- **Per-seq refs → id-keyed maps:** `seqStepsRefs` / `seqCurrentStepRefs` / `seqStepCbRefs` / `seqGlideRefs` / `seqLoopsRef`, keyed `'seq'` (static 1) / `'seq2'` / `'seq3'`+ (dynamic). Node names compose (`${seqId}PitchOut`, `${seqId}GateNode`).
- **`buildSeqLoop(seqId)`** — ONE generic loop body replaces the two near-identical hand-written static loops (~110 lines deduped). Reads every per-seq value from the maps at fire time; gate actions filter by `${seqId}-gate-out`; VCO glide/gating filter by `${seqId}-pitch-out`. **Dynamic seqs have no VCA tap** (the statics' `vca-out`/`vca-out2` jacks are seq-gated taps on the VCA module); the `GateNode` write is optional-chained so it's a no-op for them — their musical gate paths are env/kick gate cables + per-VCO bus gating, which both work per-instance.
- **Loop lifecycle:** `addModule('seq')` builds the loop and — when already powered — `start(0)`s it against the running Transport immediately; powerOn/powerOff/cleanup iterate the loop map (statics + dynamics uniformly); `removeModule` stops + disposes the instance's loop before deleting its map entries. Tempo stays Transport-global (all TEMPO knobs write `Transport.bpm`, last writer wins — the documented 2×960 behavior).
- **`connect()` generalization:** the MANAGED-source set now recognizes any `seq\d*-pitch-out` via regex (open-ended seq ids) and seeds the glideBus from the composed `${seqId}PitchOut` node; `glideForPitchSource(srcId)` replaces the two hardcoded seq/seq2 glide ternaries (chord snap tick + quantizer port handler).
- **JackMap wipe bug fix (latent since 60c):** the quantizer worklet's `.then()` did `jackMapRef.current = buildJackMap(n)` — a statics-only rebuild that WIPED the jack entries of any dynamic instance restored from localStorage during mount (restore runs synchronously; the worklet fetch resolves later). Cables drawn to restored instances then silently no-op'd in `connect()`. The rebuild now re-merges every registered instance's entries on top: `{ ...buildJackMap(n), ...dynEntries }`.
- SequencerModule shows a `plateNum` badge for `number > 1` (static 960 #2 gains a "2" — two identical plates were already ambiguous).

**Verified (Playwright, zero console/page errors):** seq3 jacks live; fit floors stable at 0.4917 (natH 2088); seq3's LED chase advances; `seq3-gate-out → kick-gate-in` flashed the kick **12× in 3 s (exact 8n @ 120 BPM)**; `seq3-pitch-out → vco1-cv` connects as a managed source; removing seq3 with both cables patched strips + disposes cleanly (no zombie loop callbacks); **regression test for the wipe fix: after reload, the RESTORED instance (`seq4`) was patched to the kick and flashed 12×/3 s** — before the fix this connect() was a silent no-op.

**Remaining (60e part 2):** QNT (per-instance worklet + params/callback maps + Phase 57/58 knob-stepper coupling), CHORD (loop + `chordSnapTick`/`qntOverrideTick` entanglements), VOCODER (~70-node factory, `vocShiftTick` per instance, shared mic fan-out).

### [2026-07-10] Moog Phase 60d — Dynamic KICK + 914 FFB + Per-Instance Hard Sync (Dynamic Rack series)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`

**Bank now offers 10 types** (`+ KICK` cap 8 / 360px, `+ 914` cap 4 / 526px — widths measured against the static siblings at `FLOOR_LAYOUT_W`). The 60c leftovers with callback/loop entanglements are now dynamic:

- **KICK — id-keyed state:** `kickTuneRef`/`kickDecayRef`/`kickTrigCbRef` converted from single values to objects keyed by kick id (`'kick'` = the static module; dynamics are `kick2`+). New `applyKickParams(kid, p)` single writer — static `updateKickParams` delegates to `'kick'`, dynamics dispatch through `updateDynModuleParams`; `triggerKickById` / `setKickTrigCallbackById` exports for per-instance TRIG buttons and LED flash callbacks. **Gate actions now carry `kickId`** (`connect()` copies it from the jack entry, defaulting to `'kick'`), and both seq-loop trigger sites resolve `n[`${kid}Synth`]` + per-id tune/decay/flash at fire time. `KickModule` gained a `number` prop (jack prefix = engine instance id).
- **914 FFB:** factory mirrors the static recipe (In/Sum/Master/Analyser + 14 filter→gain pairs); `getFFBAnalyserData(id = 'ffb')` went id-generic via name composition (`'ffbAnalyser'`/`'ffb2Analyser'`); `updateDynModuleParams` case `'ffb'` maps bands/master. `FFBModule` gained `number`.
- **Per-instance HARD SYNC:** `n.hardSyncNodes` converted from a `VCO_IDX_MAP`-indexed array to an **id-keyed object assigned synchronously at node creation** (all 7 write sites now key by `vcoId`; `VCO_IDX_MAP` deleted). The worklet-load `.then()` wires via an idempotent `wire(vcoId)` swept over `allVcoIdsRef` — covering dynamic VCOs added before the async load resolves (the localStorage restore runs first) — then parks the closure in `wireHardSyncRef` so `addModule` wires later instances inline. **Cleanup nulls `wireHardSyncRef` so a StrictMode remount can never wire against the previous mount's disposed nodes.** Dynamic VCO factory now creates `syncIn`/`syncOut` + sync jacks; `setVcoSyncEnabledById` crossfades with per-id state in `dynVcoSyncRef`; powerOn restores and powerOff force-gates dynamic syncOuts (the "worklet runs forever" trap the statics already guard). Expansion-row VcoModules receive `onSyncChange` so they render the full sync row. `removeModule` disconnects the instance's worklet (native node — no dispose) **before** disposing its syncIn/syncOut neighbors.
- `updateDynModuleParams` guard relaxed from `n[id]` to registry-presence — kick/ffb compose ALL their node names (`kick2Synth`, `ffb2In`…); no bare `n[id]` exists for them.

**Verified (Playwright, 3 probes, zero console/page errors):** fit stable 0.4919 default → floors at 0.4917 expanded (natH 2138, stable across 1.5s); all 8 dynamic jacks live; `seq-gate-out → kick2-gate-in` flashed the kick LED **12× in 3 s = exactly 8n at 120 BPM** (per-id gate routing confirmed); `noise-wht → ffb2-in` lit the per-instance band LEDs (0.57 peak); vco6 sync toggle crossfaded normal→worklet with the meter LED staying hot (0.55→0.63) and restoring on toggle-off; **power cycle: OFF gates the dynamic worklet to silence (0.63→0.12), ON restores the enabled sync state**; removing kick2 while patched stripped the cable then disposed cleanly; reload restored instances with fresh ids (`vco7` — StrictMode double-mount mints new ids by design, per 60c).

**Still static-only (Phase 60e):** QNT / 960 / CHORD / VOCODER — per-instance quantizer worklet + knob-stepper maps, `Tone.Loop` lifecycle, singleton mic.

### [2026-07-09] Moog Phase 60c — Dynamic Instances for 6 More Types + Rack Persistence (Dynamic Rack series)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`

**Bank now offers 8 types:** VCO, NOISE, VCF, LFO, VCA, ENV, REV, BBD — each with per-type caps and expansion-row widths (`DYN_TYPES`). Factories mirror the static recipes exactly (VCF + 3 CV scaler gains; LFO + modGain + WaveAnalyser; ENV + Meter with `envId`-tagged gate jack — `triggerGate`/`updateEnvParams` are already id-generic; REV mints `reverb<n>` ids + post-reverb Aura analyser; BBD mints `chorus<n>` — ChorusModule gained a `number` prop). New generic APIs: `updateDynModuleParams(id, params)` (dispatch by instance type, mappings copied from the static updaters), `getLfoInstantById(id)` (name-composed — works for static + dynamic), `getReverbAuraData` now accepts instance ids. Shell caches per-instance bindings (`bindingsFor(id)`: meter/lfoLed/aura/params closures) so Led rAF loops and module effects never restart. Verified: dynamic→dynamic patching works (lfo3-sin → vcf3-cv1 cable committed + audio-bridged).

**Persistence (60e-lite):** the type list persists in localStorage `moog-rack-dyn-v1` and restores on mount (fresh ids minted; cables not persisted — 60f). **Hard-won rule: persistence writes happen ONLY from user event handlers, never from a mount-phase effect.** A save-on-change effect observes stale-empty state under StrictMode's double-mount and wipes the stored list before the restore's setState flushes (restore run 2 then reads the wiped storage → data loss — this exact bug was caught in verification). The restore effect prefers the synchronous `dynModulesRef` mirror (StrictMode remount) over storage, and re-adds instances to the fresh engine. Verified: add 5 types → reload → all restored with live jacks; remove one → reload → 4 persist; zero errors.

**Still static-only (Phase 60d):** KICK + 914 (callback/loop entanglements), QNT/960/CHORD/VOCODER (worklets, Tone.Loops, singleton mic), per-instance HARD SYNC for dynamic VCOs.

### [2026-07-09] Moog Phase 60b — Engine Instance Registry + VCO/Noise Pilot (Dynamic Rack series)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`

**Users can now add and remove real module instances.** Library modal gained an EXPANSION section: `+ VCO` (cap 10) / `+ NOISE` (cap 8) buttons and a removable list of live instances; new modules render in an expansion row inside the Voice Case at fixed per-type widths (435/262px — matching static siblings at `FLOOR_LAYOUT_W`), wrapping onto new lines that grow the rack into the 60a floor+scroll.

**Engine (`useVoxAudio.js`):** `addModule(type)` / `removeModule(id)` + registries (`dynInstancesRef`, `allVcoIdsRef`, `nextInstNumRef` — monotonic mint, ids never reused). **Key design: instance nodes are registered into `nodesRef.current` under the same composed names as the static graph** (`vco6`, `vco6GlideBus`, `vco6Meter`, `vco6fm`…), so every existing name-composed lookup — `updateVcoParams`, `getMeterValue`, `connect()`'s glideBus/isVcoCv path, knob-stepper — works on dynamic instances with zero changes. All 9 `for (const vcoId of VCO_IDS)` sites (seq/seq2/chordseq loops, vibrato rAF, qnt port fanout) + 3 Phase-57/58 helpers now iterate `allVcoIdsRef.current`. Power on/off starts/stops dynamic sources; unmount cleanup disposes them via the existing `Object.values(n)` sweep and resets the registries (StrictMode-safe). **Removal order is load-bearing:** LibraryModal strips cables by `${id}-` prefix (firing audio disconnects) BEFORE `removeModule` disposes — never dispose a patched node. Dynamic VCOs ship without HARD SYNC (per-instance worklet = Phase 60d); `?.` guards make the absent sync node a no-op everywhere.

**Verified (Playwright, full flow):** add VCO6+NOISE4 → natH 1799→2125, scale floors at 0.4917 (modules keep full size); dynamic jacks live; **qnt-cv-out → vco6-cv lights the knob-stepper glow on the dynamic VCO** (Phase 57/58 machinery works through the combined list); removing VCO6 while patched strips the cable then disposes cleanly; re-add mints vco7 (no id reuse); zero console/page errors.

### [2026-07-08] Moog Phase 60a — Camera Fit-Width Floor + Vertical Scroll (Dynamic Rack series)

**Files modified:** `VoxShell.jsx` (camera effect only)

First phase of the Dynamic Rack series (proposal in VOX_ARCHITECTURE.md). `fit()` scale is now `clamp(availH/natH, availW/FLOOR_LAYOUT_W, 1)` — auto-shrink stops at the scale that renders a **`FLOOR_LAYOUT_W = 3010`**-wide layout at exactly screen width (chosen just under the default rack's 3009px layout width at 1512×945, so today's rack is byte-identical: 0.4919 height-fit still wins by a hair). When the floor engages (any added case, or a shorter window): the rack overflows the viewport bottom and becomes **vertically pannable at z=1** — plain wheel scrolls (`overflowsV()` gate; ctrl/pinch still zooms; once zoomed, wheel zooms as always so default-rack UX is unchanged), empty-faceplate drag pans (grab cursor extended to the floored state), Esc/double-click returns a scrolled rack to the top (reset guard now checks tx/ty, not just z). `clampPan` needed no changes — it already handled taller-than-viewport content.

**Verified (Playwright):** default 1512×945 — scale 0.4919, stable, no grab cursor, plain wheel zooms (unchanged). Short 1512×700 — scale floors at exactly 0.4917 (=1480/3010) instead of shrinking to 0.3558; wheel scrolls ty 0→−200; drag pans to the −244.6 clamp; Esc returns to 0; scroll clamps at top; zero errors.

### [2026-07-08] Moog Phase 59 — Case System: Aesthetic + Module Library (Gemini directive, descoped with Dylan's approval)

**Files modified:** `VoxShell.jsx`, `VoxShell.module.css`

**Dylan-approved scope (via option question):** case *aesthetic* + module *library over the fixed inventory*; **fit camera kept** (Gemini's "forbid transform:scale" rejected — native scale is 2930×1685px, ~⅓ visible on a laptop). **Rejected:** dynamic module instantiation (a useVoxAudio rewrite — every node is statically created/wired; per-module lifecycle means jack-registry rebuilds + cable preservation + node disposal), implicit "global bus routing" (jack ids are already globally unique — cables cross rows today), per-module "✕" buttons (clutter on photorealistic faceplates; the library modal handles both directions), and RackManager/CaseContainer/ModuleRegistry as separate files (three case wrappers + one modal inside VoxShell.jsx match the existing single-file structure).

**Case aesthetic:** the 4 tiers now sit in 3 walnut road-cases inside the cabinet — VOICE CASE (rows 1–2), PERCUSSION & FX CASE (row 3), SEQUENCER CASE (row 4) — each with a stamped label strip, wood-grain frame, dark `.caseInterior` mounting area, and 12px rail gaps (`.rack` gap). Lights-out blacks the wood + labels. **Cost: natH 1685→1799, fit scale 0.525→0.492 (~6% smaller modules)** — accepted tradeoff for the approved look.

**Module library:** `MODULE_REGISTRY` (28 removable modules; I/O + keyboard fixed) with per-module jack-id prefixes chosen collision-free (`'vca-'` cannot match `'vca2-…'`). `hiddenModules` Set in VoxShell (session-only); hidden modules render `<BlankPanel />` **in the same grid cell** so tier templates and row heights never change (Phase 55 oscillation trap avoided — verified fit stayed byte-identical through remove/re-add). `LibraryModal` lives inside VoxPatchProvider: removal strips every cable touching the module's jacks via `removeCable(id)` (each firing the audio-bridge disconnect — so e.g. removing QNT correctly restores knob pitch/glow through the existing disconnect handlers), then hides. Modal is always-dark (overlay-terminal rule), grouped by case, mint status dots.

**Verified (Playwright):** fit stable+consistent (0.4919) before/during/after; removing QNT stripped its live cable (1→0) and rendered 1 blank panel; re-install restored it; zero console/page errors.

### [2026-07-08] Moog Phase 58 — Quantizer Modulation Mode (stepped LFO pitch; Gemini directive, mostly rejected)

**Files modified:** `public/quantizer-worklet.js`, `useVoxAudio.js`

**The patch `lfo-sin → qnt-cv-in` + `qnt-cv-out → vcoN-cv` now produces stepped scale runs.** The worklet gained modulation mode: per-sample, input with |v| ≤ `MOD_MAX = 8` is modulator-range CV (LFOs emit ±1·depth; real pitch CV is ≥ 32.7 Hz) and maps to `baseHz · 2^v` — ±12 semitones around a center — before quantization; Hz-range input keeps the existing direct behavior. `baseHz` = the qnt-patched VCO's FREQ knob (posted from `updateVcoParams` + seeded at cable connect; last-moved knob wins if several VCOs share qnt-cv-out), so the knob transposes the sweep center live and LFO DEPTH sets sweep width (full = ±1 octave). **BYPASS outputs the unquantized sweep** (`baseHz · 2^v` raw) — smooth slides back without unpatching, per the directive's intent. Verified live: quantized pass = 15 distinct readouts, all C-major tones centered on 220 Hz; bypass pass = 25 readouts including chromatic off-scale values; zero errors.

**Gemini directives rejected:** (1) the literal "CV summing bus" (knob+kbd+LFO+qnt summed, routed through QNT) — pitch sources are Hz-valued and exclusively owned (`vcoActiveCvRef`, Single Writer); summing two Hz signals is pitch garbage, and all 5 VCOs share ONE worklet, so implicit routing would force identical pitch on every patched VCO. (2) Implicit insertion of the quantizer when an LFO is patched directly to `vco-cv` — hidden rewiring breaks the modular patch metaphor; the explicit LFO→QNT→VCO patch is the supported path (and now actually works). (3) "Add a QNT BYPASS switch" — it has existed since the QNT module shipped; no work done. Phase number stale again ("50" → 58).

### [2026-07-08] Moog Phase 57 — VCO Knob-Stepper Mode (Quantized FREQ knob; Gemini directive, corrected)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxKnob.jsx`, `VoxKnob.module.css`

Patching `qnt-cv-out → vcoN-cv` with **nothing feeding `qnt-cv-in`** puts that VCO's FREQ knob in note-stepper mode: the knob stays live but its Hz is snapped through the quantizer's current scale/root/oct config before hitting the glideBus, so it steps note-to-note. The QNT display/LEDs mirror each snapped note. The FREQ knob's indicator line pulses mint (`VoxKnob glow` prop → `.knobGlow .knobCap` drop-shadow animation). BYPASS reverts the knob to continuous and kills the glow.

**Mode ownership (Single Writer):** the glideBus writer for a qnt-patched VCO is exactly one of: worklet `port.onmessage` (when a CV source feeds `qnt-cv-in` — the existing melody-quantize path, unchanged) or the knob-stepper path (when the quantizer is idle). Transitions re-apply/notify at every boundary: connect/disconnect of `qnt-cv-out→vco-cv`, connect/disconnect of `*→qnt-cv-in` (`qntHasCvInput()` scans connection keys), and `updateQuantizerParams` (config changes re-snap live; bypass toggles the glow via `notifyKnobQuantize`).

**Gemini spec corrections:** no `quantizeValue()` exists — quantization lives in the AudioWorklet on the audio-rate CV path and never sees knob values; added `quantizeHzJs()` as a JS mirror (nearest in-scale MIDI note + octShift). Gemini's premise "QNT patched → quantize the knob" unconditionally would have broken the existing melody-quantize patch (kbd→qnt-in, qnt-out→vco-cv) and double-written the glideBus; the no-input-patched condition makes the modes mutually exclusive. Phase number was stale again ("49" → this is 57).

**UI plumbing:** `setVcoQuantizedCallback(fn)` fires `fn(vcoIds[])` on every mode-boundary change (and immediately on registration); VoxShell holds `quantizedVcos` React state (event-driven, not per-frame — Zero-Re-render applies to rAF loops) → `quantized` prop → FREQ knob `glow`.

**Verified (Playwright, full flow):** power on → patch qnt→vco1 → glow ON; dragging FREQ steps the QNT display through discrete in-scale notes (A3→B3→D4→E4→F4… in C-MAJ); BYPASS ON → glow off / OFF → glow back; patching kbd→qnt-in → glow off (worklet owns pitch); clicking that cable off → glow returns. Zero console/page errors.

### [2026-07-07] Moog Phase 56 — Reverb "Aura" Display (Gemini directive, corrected)

**Files modified:** `VoxShell.jsx`, `VoxShell.module.css`, `useVoxAudio.js`

Both REV modules gained a rectangular 100×60 frosted-glass OLED screen in the bottom-right slack beside the IN/OUT jacks (`revBottomRow`: jacks left, screen right, bottom-aligned): a rotating ice-blue **wireframe gridded sphere** (Dylan iterated from the initial circular halo; chose Gemini's blue over the green-phosphor alternative). **Sphere radius tracks ROOM (roomSize)**; **spin rate tracks MIX (wet) + live FFT energy**; per-vertex shimmer is signal-only (each vertex's radial jitter reads its own FFT bin, so the grid ripples with the actual spectrum). Spin angle is **integrated per frame** (`angle += dt * speed`, dt clamped to 0.1s for tab-return gaps) — a naive `t * speed` would snap the rotation discontinuously whenever MIX changes. Idle = small dim deep-blue sphere; active = expanded sky-blue/white. 6 meridians × 5 parallels × 28 segments, per-segment depth-based alpha/width (back lines fade → reads as 3D), mild perspective, fixed 0.42-rad axis tilt. Chrome bezel matches the jewel-lamp housings; lamp-aligned glass sheen; lights-out kills the bezel but keeps the emissive sphere (oscilloscope rule).

**Gemini spec corrections applied:** it referenced `Tone.Reverb` with `.mix`/`.decay` — the actual nodes are `Tone.Freeverb` (`wet`/`roomSize`, no decay param), so mappings were remapped wet→size, roomSize→activity. It said "replace the knob feedback" — knobs kept (they're the only control affordance); display added above them. There is no `ReverbModule.jsx` (it's in VoxShell.jsx), there are TWO reverbs (both got displays via one `getReverbAuraData(num)` getter), and its "Phase 48" number was stale.

**Implementation:** `reverbAnalyser`/`reverb2Analyser` (`Tone.Analyser('fft', 256)`) tap each reverb's **output** (dead-end side connections) so the halo keeps shimmering through the tail after the source stops. `AuraDisplay` component: 144px canvas backing (2× for zoom), rAF loop with `offsetParent === null` hidden-page skip, knob values read through ref mirrors (`wetRef`/`roomRef`) so the loop never restarts or stale-captures — zero React state per frame. Halo = 48-point jittered loop (per-point sinusoid + FFT bin), smoothed through quadratic midpoints, drawn as interior radial haze + 3 stroke passes (wide/faint → tight/bright) for the frosted glow. Verified: natH unchanged (1685, fit scale 0.5252 stable+consistent — the display fits inside the REV modules' tier-2 slack), zero console errors, screenshot shows idle + active states.

### [2026-07-07] Moog Phase 55 — Typography Legibility Pass (Dylan-driven)

**Files modified:** `VoxShell.jsx`, `VoxShell.module.css`, `VoxKnob.module.css`, `Led.module.css`, `KeyboardModule.module.css`

Dylan: "the words are hard to read — increase the size of all words, lettering, numbers, and the wave symbols, without overlap; adjust modules to use the extra space."

**Type scale raised everywhere** (~1.25× on medium text, up to 1.8× on the tiny lettering): plate titles 22→27, subs 11→13, knob labels 13→16, jack labels 13→16, selector values 17→21, toggle/gate labels 11→14, tick numerals 8→10, LED labels 7→10, quantizer LED/monitor/EXT text 6–10→9–13, chord-seq buttons 20/13→24/16 (heights 42/30), nameplate 11/15/10→14/19/13, mic + chrome buttons 8–9→10–11. WaveIcon SVGs 22×9→31×13 (viewBox unchanged, stroke thickens proportionally). 953 keyboard strip: title 10→20, sub/MIDI/hint 5–5.5→11, jack labels 5.5→16, key note/shortcut 5→8; **strip jacks replaced with the Phase-51 photorealistic chrome socket** (29px conic ring + hex-nut facets + threaded recess — the old 18px bordered jack was a stale pre-redesign copy).

**Height givebacks so fit() barely drops** (natH would have hit 1854 / scale 0.477; final **1685 / 0.525** vs 1744 / 0.539 before): VCO sync jacks moved from a dedicated jack row into the sync-switch row (−57px tier 1); LFO's 2+4 jack rows merged to one 6-jack row; VCA's LOG/LIN toggle merged into the knob row; vocoder knob grid 4×3→6×2 (mic button + SIG LED moved under the MIX/MIC knobs to keep the max-content column narrow); CHORD's two jack rows merged to one 5-jack row; tierRow2 rebalanced (`1.25 1.25 1 1 0.7 0.7 0.75 1.45`) so VCF's 4-knob row never wraps; `.knobRow` gap 14→10.

**Two hard-won invariants:**
1. **`.knobRow` has `padding-top: 10px`** — xl/lg tick numerals extend 10px above the knob wrap and collide with the plate subtitle otherwise.
2. **fit() width-compensation oscillation:** fit() sets `width = availW/s0`, so two candidate layouts exist (~2758px vs ~2930px at 1512×945). Any row that wraps at the narrow width but not the wide one makes natH differ between them and fit() **flip-flops forever** (ResizeObserver loop). Two such rows were found and fixed: VCF's knob row (fixed by "RES" label — "RESONANCE" at 16px is 119px wide — plus the tier-2 rebalance) and the ENV/KICK knob rows (fixed by slimming the vocoder's max-content column). **When adding labels/knobs to a row, verify `885/natH ≈ applied scale` stays consistent and stable across a 1.5s wait** — the Playwright probe in this session's workflow does exactly that.

**Verified (Playwright):** scale stable + consistent across time, zero console errors, full-rack + per-module zoom screenshots checked for overlap (QNT chromatic LED labels needed `gap: 7px`; subtitle/tick-numeral clearance confirmed on VCF).

### [2026-07-04] Bug Fix — Black-Flashing Modules (GPU layer thrash from Phase 53's `will-change`)

**Files modified:** `VoxShell.jsx`, `VoxShell.module.css`

**Symptom (Dylan):** modules flashed black for ~a second on ENV gate-button presses and when switching back to the tab.

**Root cause:** Phase 53 put a static `will-change: transform` on `.cabinet`, permanently promoting the entire rack (~2900×1750 px of turbulence textures, layered shadows, and a blend-mode overlay) to a single giant composited GPU layer (~80 MB at DPR 2). Any small invalidation inside it (the gate button's `:active` transform — the handler itself touches no React state) forced tile re-rasterization of the giant layer, and slow tiles paint **black** until ready. Tab switch-away evicts the layer's GPU memory → tab return re-rasters everything → same flash.

**Fix — transient promotion:** removed the static `will-change`; the camera now sets `el.style.willChange = 'transform'` imperatively on wheel/pan/reset activity and releases it 500 ms after the camera settles (`touchWillChange()` + debounced timer). At rest the rack paints as normal screen-space tiles (nothing to evict, small cheap repaints); during zoom it's composited and smooth. Side benefit: releasing the layer re-rasters the rack at the current zoom scale, so a zoomed-in view snaps crisp instead of staying blurry-scaled.

**Verified (Playwright):** willChange `(empty)` at rest → `transform` immediately after wheel → `(empty)` 800 ms later; gate press causes no promotion churn; Esc reset exact; zero console errors; build compiles.

### [2026-07-04] Rack Densification — Maximize On-Screen Component Size (Phase 54, Dylan-driven)

**Files modified:** `VoxShell.jsx`, `VoxShell.module.css`, `VoxKnob.jsx`, `VoxKnob.module.css`, `Led.module.css`, `KeyboardModule.jsx`, `KeyboardModule.module.css`

Dylan: "everything is too small — maximize the modules." Under fit(), uniform px inflation is a no-op (Phase 53 lesson), so the win came from **non-uniform** changes: cutting vertical slack (raises the fit scale) + growing components into under-filled space. Measured-first with a Playwright geometry script (per-tier heights, per-module slack).

**Result: controls ~28% bigger on screen.** natH 1858→1744, fit scale 0.506→0.539, on top of components ~+20% natural size. No overlaps (verified full-rack screenshot + zoom drive).

- **Row 4 de-stack (the big one):** the two 960s were stacked in `.seqStack`, making tier 4 **616px — ⅓ of the rack** — and forcing CHORD/QNT/I/O to stretch double-height. Now side-by-side: `tierRow4` = 5 cols `1.5fr 1.5fr 1fr 0.9fr 1.1fr`. Tier 4: 616→409px. (`.seqStack` CSS left as dead class.)
- **I/O slimming (it was the next row-4 driver):** power switch + lamp folded into the MASTER knob row; 4 channel strips converted from stacked rows to a 4-across `.ioChGrid` with the legacy `io-in` jack as a 5th column (`.ioChColSpacer` baseline-aligns it).
- **Component bump ~+20%:** knobs xl 54/94→64/104, lg 42/76→50/86, md 32/58→38/66, sm 25/46→30/52, xs 18/22→22/26 (BODY_PX/WRAP_PX + `.knob_*` classes must stay in sync). Jacks 24→29 (socket 16→20, hole 8→10). LED bezel 14→17 / glass 9→11; seq/kick/power/ffb/voc/qnt LEDs all bumped. Toggles 11×22→13×26. Gate button 22→26.
- **Typography:** plateTitle 20→22, plateSub 10→11, knobLabel 11→13, jackLabel 11→13, selectorValue 15→17, toggle/selector/gate labels 10→11, ledLabel 5→7, tickNum 7→8, qntDisplay 8→10.
- **Slack trims:** plate padding 11→10 (+gap 6→5), cabinet padding 18/22→14/18, kbdBarrier 20→14.
- **Coupled geometry updated:** `.seqCtrl` min-width 86→96 (lg wrap); `.seqProbSlider` 84px/−42px → 96px/−48px (step height).
- **Keyboard widened to fill its strip:** WW 20→30, BW 12→18; `SEMI_BLACK` now **derived** from the documented formula (`nextWhiteIdx × WW − BW/2`) instead of hardcoded. **Gotcha found:** white keys are flex children sized by CSS (`.whiteKey width`) while black keys use inline `WW`-derived lefts — the CSS width must equal `WW` or black keys detach (comment added).

**Verified:** geometry re-measured (tiers 360/344/329/409); zoom camera re-driven post-layout (knob drag doesn't pan, Esc restores base scale 0.539); zero console errors; production build compiles.

### [2026-07-04] Viewport Camera — Wheel Zoom + Drag Pan (Phase 53, from a Gemini blueprint — largely rejected)

**Files modified:** `VoxShell.jsx`, `VoxShell.module.css`, `VoxKnob.module.css`

Gemini's "High-Readability" phase. The legibility complaint was real; the prescription was mostly wrong — the one sound idea (a zoom/pan viewport) was implemented, the rest rejected.

**Implemented — viewport camera (`VoxShell.jsx` fit effect, rewritten):**
- `transform: translate(tx,ty) scale(s0·z)` on the cabinet, origin `0 0`; `s0` = fit scale (the zoomed-out home state, unchanged math), `z` = user zoom 1–8×. Cabinet gains `align-self: flex-start` so its layout origin is the shell's content corner — translate math needs no centering compensation (horizontal centering at rest comes from fit's width compensation making scaled width == availW exactly).
- **Wheel/pinch zooms toward the cursor** (`t' = p − ((p−t)/S)·S'`; ctrlKey = trackpad pinch, larger factor). **Drag empty faceplate pans** when zoomed. **Esc / double-click empty plate** animates back (0.35s transition, cleared after).
- **Interactivity detection with zero per-component markup:** `cursor` is an inherited CSS property and every control in the rack resolves to `pointer`/`ns-resize` (knobs, jacks, keys, selectors, cables) while bare faceplate resolves to `auto` — one `getComputedStyle(target).cursor` check (+ `closest('button, input, select, [data-jack-id]')`) gates pan/dblclick-reset. Knob drags, cable drags, and piano keys all work while zoomed.
- All view state in the effect closure; direct style writes only (Zero-Re-render Rule). Pan clamped so the rack never detaches from the viewport. `will-change: transform` on the cabinet. Cables need no changes: the overlay lives inside the cabinet (transforms with it) and `getSvgCoords` derives scale from bounding-rect ratios (new drags while zoomed land correctly — verified).
- Label contrast bump (~+0.08–0.10 alpha on knob/jack/plate-sub/toggle/selector/gate labels) keeping the Phase 52 worn warm tone. Cap polish: brushing-ring contrast halved + specular tamed so caps read clean at 8×.

**Rejected from Gemini's blueprint (with reasons):**
- **"+25% components / +30% fonts" — a mathematical no-op under fit():** `scale = availH/natH`; inflating components inflates natH, fit() scales down by the same factor → identical on-screen size. Only a camera can change perceived size in this architecture.
- **"Scrolling rack" (`overflow-y: auto`)** — the exact documented fit()-breaking proposal from Phases 27–29 (feedback memory item #6); also sacrifices the whole-instrument view. Zoom subsumes it (a zoomed view pans vertically).
- **"High-contrast crisp sans-serif"** — reverses Gemini's own Phase 52 "worn heat-stamped, NOT crisp modern print" directive (third self-reversal in three phases). Kept the period lettering; slight alpha bump only.
- **Module glow/borders** — real System 55 modules don't glow; contradicts Phases 51–52 photorealism.
- **Phase number 46** — already taken (vocoder Daft-Punk chain).

**Verified (Playwright-driven):** wheel zoom to 8× clamp toward cursor; knob drag while zoomed does not pan the view; pan works and clamps; cable drawn while zoomed lands dead-center on jacks; Esc restores the exact base transform (`translate(0,0) scale(0.50592)`); zero console errors; production build compiles.

### [2026-07-04] Period-Correct System 55 Component Pass (Phase 52, from a Gemini blueprint — partially rejected)

**Files modified:** `VoxKnob.module.css`, `VoxShell.module.css`, `Led.module.css`, `PatchCableOverlay.jsx`

Refinement pass on Phase 51 toward the exact vintage System 55 components. All static paint; no JSX changes except the cable layer removal. (Gemini labeled this "Phase 45"; renumbered — 45 was Vocoder Synth Expansion.)

- **Spun-aluminum knob caps:** new `.knob::before` (inset 22%) — brushed-metal disc via concentric `repeating-radial-gradient` brushing rings blended over a radial falloff, seated with an inset ring shadow. Pseudo-element ⇒ no JSX change; it rotates with the knob (physically correct) and concentric rings are rotationally symmetric so rotation never shimmers. `.knobCream::before { content: none }` — cream 960 dials stay solid bakelite.
- **Two-segment pointer line:** `.knobCap` now runs rim→center (top 6%, height 44%) with a single gradient: white-filled tick on the skirt (0–35%) → dark engraved line across the aluminum cap (37–100%); breakpoint = cap edge at (22−6)/44 ≈ 36%. Gemini's "black line to the skirt edge" was rejected as physically incoherent (invisible on a black skirt); the real 900-series fills the skirt segment.
- **Deeper cast shadows:** `.knobShading` outer pair bumped to `-7px 10px 16px` + `-3px 4px 6px` (long-soft + short-hard sells skirt height). Still screen-fixed via the counter-rotation identity.
- **Worn heat-stamped lettering:** all label classes (`plateTitle/plateSub/jackLabel/toggleLabel/selectorLabel/gateBtnLabel/knobLabel`) moved from pure white to warm off-white `rgba(234,229,217,…)` + faint ink-bleed `text-shadow`.
- **Abrasive plate finish:** grain turbulence bumped (baseFrequency 0.85→0.95, 3 octaves, alpha 0.16→0.22).
- **Jack thread:** concentric micro-rings on `.jack::before` — open-frame Switchcraft mounting-thread read inside the recess.
- **Cables → smooth rubber:** braid dash layer removed (Gemini reversed its own Phase 51 braid directive; rubber is the period-correct jacket anyway); sheen dulled and broadened (0.25/1.6px → 0.12/2.6px).
- **Jewel-lamp facets:** `.led::after` cut-glass facet overlay (repeating-conic wedges + warm hotspot). Lives on the glass so it fades with the rAF opacity — facets show only when lit.
- **Wood:** grain streak alpha raised (0.55→0.68) for more visible walnut figure.

**Rejected from Gemini's blueprint (with reasons):**
- **"Maintain upper-left lighting"** — nothing to maintain; lamp has always been upper-right and Dylan settled this in Phase 51. Kept upper-right.
- **Grey/black-only cables** — the 6-color palette is load-bearing UX for tracing patches on a dense rack; texture changed, palette kept.
- **"Sync-Lock / Cycle-Peak / Prob. Flicker LEDs"** — still-hallucinated feature names; facet treatment applied to the real `Led` component.
- **Phase number 45** — already taken.

**Verified:** production build compiles (warnings pre-existing); Playwright full-rack + close-up screenshots, zero console errors.

### [2026-07-04] Photorealistic Material Overhaul (Phase 51, from a Gemini blueprint — partially rejected)

**Files modified:** `VoxKnob.jsx`, `VoxKnob.module.css`, `VoxShell.jsx`, `VoxShell.module.css`, `Led.jsx`, `Led.module.css`, `PatchCableOverlay.jsx`

Full material/lighting pass — all static CSS/SVG paint, zero runtime cost, Zero-Re-render Rule untouched. (Gemini labeled this "Phase 44"; renumbered — 44 was Vocoder Loudness.)

- **Knobs (flagship):** silver knobs → **black skirted vintage bakelite** with white pointer line; **cream/ivory variant** on the 960 step dials (photo-accurate two-tone). New `variant` prop on `VoxKnob` (`'black'` default | `'cream'`). Fluted skirt = `repeating-conic-gradient` on the rotating `.knob` (physical — flutes spin with the value); dome cap = opaque-center radial layer above it. **Shadow physics:** `.knobShading` counter-rotates (−θ inside +θ ⇒ net screen transform is identity), so both its speculars AND the new directional outer drop shadow (`-5px 7px`, lamp upper-right → shadow lower-left) render screen-fixed at every knob position; only rotationally-symmetric ring shadows stay on `.knob`.
- **Faceplate:** glossy piano-black → matte crinkle-black with micro-grain via inline SVG `feTurbulence` data-URI (rasterized once, tiles as background-image); specular toned down.
- **Screws:** 7→8px, lamp-aligned highlight (68% 22%), cast shadow lower-left, per-corner slot rotation (18/−11/−27/7°).
- **Jacks:** hex mounting-nut facets — `repeating-conic-gradient` 60°-period seam lines over the chrome ring; directional cast shadow.
- **Cables (`PatchCableOverlay`):** each committed cable is now a 5-layer group — blurred cast-shadow path (`translate(-3,6)`, `feGaussianBlur`), base stroke (6px, sole interactive layer), braid dash overlay, cylindrical sheen line, and **plug hardware at both ends** (nickel collar + cable-colored strain-relief boot; endpoint tangents are exactly vertical because the bezier control points sit directly below the jacks, so plugs are axis-aligned rects). Active drag path unchanged (imperative).
- **LEDs:** new `.ledBezel` wrapper (chrome conic ring + recessed seat) around the lamp glass — separate element because the rAF fades `opacity` on the glass only; the housing must not fade. **Lights-out:** bezel background/box-shadow killed via `:global([data-lights-out])` (an unlit bezel reflects nothing in a dark room — without this, grey dots float in the darkness).
- **Toggles:** bat-handle chrome levers + mounting collar. **Power lamp:** chrome jewel bezel (persists when dark — class-swap, not opacity).
- **Wood:** deepened to reference walnut (`#522410`–`#904c24`), organic grain via horizontally-stretched `feTurbulence` (baseFrequency `0.009 0.11`); kbdBarrier matched.
- **Lamp:** `.lightOverlay` warmed + brightened (`rgba(255,253,246,0.13)` peak).

**Rejected from Gemini's blueprint (with reasons):**
- **Light from upper-left** — the entire existing system (lamp overlay, plate speculars, jack conics, knob shading) is built around the upper-right lamp at `78% 18%`; mirroring everything = pure churn for zero realism gain. Kept upper-right, deepened instead (Dylan approved).
- **"Sync-Lock / Cycle-Peak / Prob. Flicker LEDs we added"** — hallucinated feature names; the `Led` component already rendered jewel lamps. Only the bezel was missing.
- **"Flexible cable physics"** — cables already droop via gravity bezier (Phase 7); "physics" scoped to draped cast shadows + plug hardware.
- **Phase number 44** — already taken.

**Verified:** production build compiles (all warnings pre-existing); Playwright screenshots of full rack, module close-ups, patched cables, and lights-out mode.

### [2026-07-02] Chord Seq glide + bigger chord buttons, Keyboard glide staircase fix (Phase 50)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`

Two independent items.

**Chord Sequencer — GLIDE knob + larger chord display buttons (`ChordSeqModule`):**
- Added a `GLIDE` knob (in the selector row beside CLOCK DIV / ROOT OCT) that portamentos the **root/3rd/5th** voice CV outs. Knob maps 0–1 → 0–1.5 s (same convention as the 960 seq + 953 keyboard). New `onGlideChange` prop → `audio.setChordSeqGlide` → new `chordSeqGlideRef`.
- Glide is applied **at each connected VCO's `glideBus`**, not on the `chordSeqRootOut/ThirdOut/FifthOut` signals themselves — those still jump instantly (`setValueAtTime`) because they also feed the analyser/quantizer paths; ramping them would smear the CV other modules sample. This mirrors the established `seq-pitch-out` convention (instant signal, ramp at the bus), so portamento lands *after* any quantizer and never staircases. In the chord `Tone.Loop`, the per-VCO glideBus write is now `chordGlide < 0.001 ? setValueAtTime : rampTo(vhz, chordGlide, time)`. At glide 0 the behavior is byte-for-byte identical to before.
- Enlarged the chord display buttons: `.chordSeqRoot` 26→38px / 14→20px font; `.chordSeqType` 18→26px / 10→13px font.

**Keyboard glide — staircase → pure smooth glide (`vibratoTick` rAF):**
- The kbd glide+vibrato rAF (sole writer of kbd-connected VCO glideBuses) delivered each per-frame Hz with `_param.setValueAtTime(hz, now)` — a **zero-order hold**, so a portamento sweep rendered as ~60 discrete pitch steps (the audible staircase). The JS glide trajectory (`kbdCurrentHzRef` exponential lerp) was already smooth; only the AudioParam delivery was stepped.
- Fix: when glide is active (`glide ≥ 0.001`) use `_param.linearRampToValueAtTime(hz, now + rampAhead)` (rampAhead = `max(dt*2, 1/30)`, ~2 frames of lookahead so the param is always mid-ramp and never holds flat) — audio-rate linear interpolation between frame targets = continuous glide (and smoother vibrato on held notes). Glide-off keeps the instant `setValueAtTime` so note attacks stay snappy (no 32 ms slur on every keypress). Stays in the native `_param` lane (matching the existing deliberate avoidance of Tone's Param event queue); sole-writer means the successive ramps chain cleanly.

### [2026-06-26 → 06-28] Vocoder Condense, Row 3 placement + faceplate rework (Phase 49)

**Files modified:** `VoxKnob.jsx`, `VoxKnob.module.css`, `VoxShell.jsx`, `VoxShell.module.css`

Visual-only (no audio/behavior changes). Moved the vocoder into **Row 3** (8th column; `tierRow3` extended to 8 cols). Added a new ultra-compact **`xs`** knob size (18px body, **no tick ring**, 7px label, tight group gap) — globally available but used only by the vocoder grid. Shortened grid labels (VOL/C.MIX/PWID/S.RT/S.AMP/PRES/CLAR); meter LEDs 5→4px.

Final faceplate (`.vocLayout`, two columns hugging each other, `gap: 2px`):
- **Left** (`.vocLeft`): **MIX + MIC** knobs side by side (same `md` size, MIX left of MIC), with the **ENABLE MIC** button over the **SIG** LED to their right (`.vocMicTop`/`.vocMicCtrls`); the **MOD/CARR/OUT** jacks in a **horizontal** row beneath (`.vocLeftJacks`).
- **Right** (`.vocRight`, `flex: 0 0 auto` so it shrinks to content and sits flush against the left): the remaining **12 knobs** in a spread-out **4×3 `sm` grid** (`.vocKnobGrid`, `gap: 10px 8px`).
- **Spectrum meter** (`.vocMeter`): full-width row of 16 LEDs along the **module bottom**, below both columns.
- **Module width:** the Row 3 vocoder track is `max-content`, so the module hugs its content (no empty faceplate); the other 7 modules share the remaining rack width via `fr`.

### [2026-06-26] Merge EXT IN into the Vocoder (Phase 48)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`, `VOX_ARCHITECTURE.md`

The standalone EXT IN module existed only to feed the vocoder modulator, so it was merged into the Vocoder as a single module.

- **Audio:** added a permanent `extMicGain → vocModRaw` connection (the modulator pre-chain front). Enabling the mic + a carrier now vocodes instantly with **no patching**; the `MOD` jack still accepts external sources (they sum at `vocModRaw`). Removed the `ext-out` jack from `buildJackMap`. `enableMic`/`disableMic`/`updateExtMicParams`/`extMicGain`/`extMicMeter` unchanged — only the routing + UI host moved.
- **UI:** deleted `ExtInModule`; added a mic row to `VocoderModule` (ENABLE MIC button, SIG LED, MIC IN knob) via new props `onMicEnable`/`onMicDisable`/`onMicGainChange`/`getMicLevel` (wired to the same hook fns + `getExtMicLevel`). New `.vocMicRow` CSS. Row 4 drops back to seq stack / chordseq / qnt / I/O.

### [2026-06-26] Vocoder Knob Cleanup — single VOLUME (Phase 47)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VOX_ARCHITECTURE.md`

Consolidated the two level knobs (OUT makeup + VOL) into one **VOLUME**. `vocOut` now carries a fixed ×3 internal makeup (the band bank is intrinsically quiet); the single VOLUME knob drives `vocVolume` (the jack node) at 0–2× — so it scales the **whole module** including the CLARITY blend, and combines with the fixed makeup to the same ≤6× ceiling as before. Defaults preserve the prior loudness (VOLUME 0.5 → ×1 → ×3 net). `updateVocoderParams` drops `out`, renames `vol` → `volume`. Grid: 14 → 13 knobs.

### [2026-06-25] Vocoder "Daft Punk" Pre/Post Chain (Phase 46, from a Gemini blueprint — partially rejected)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VOX_ARCHITECTURE.md`

Implemented the genuinely useful parts of Gemini's Phase 43 plan; rejected the rest with reasons.

**Implemented:**
- **Modulator pre-processing (always on):** `voc-mod-in` now lands on `vocModRaw → vocModHP (highpass 150 Hz) → vocModComp (Tone.Compressor −28/4:1, atk 3 ms, rel 120 ms) → vocModIn`. Removes rumble/plosives + evens drive into the envelope followers. Voice-optimized (a sub-150 Hz modulator loses lows). Filters/compressor need no power start/stop.
- **PRESENCE knob:** peaking EQ (~2.7 kHz, Q 1) on the vocoded output, `vocOut → vocPresence → vocVolume`, knob 0–1 → 0..+12 dB. CLARITY still bypasses it (sums at vocVolume).

**Rejected (with reasons — per the "be critical of Gemini" directive):**
- **Autotune/PitchShifter on the modulator** — fundamental vocoder misunderstanding: output pitch comes from the **carrier**, not the modulator. Retuning the voice barely affects the vocoded output. Gemini conflated a vocoder (play the carrier melody) with autotune (T-Pain). The Daft-Punk robot pitch already comes from the carrier (keyboard→VCO or internal osc).
- **"Hiss" knob** — already exists (Phase 42 HISS = high-passed noise excitation into high bands).
- **"Dry/Wet" knob** — already exists as MIX (Phase 42).
- **Auto-patch "dual sawtooth" carrier** — already solved differently via the internal carrier osc + CARR MIX (Phase 45); programmatic fake patch cables would fight the manual-patch architecture. (Offered: optionally enrich the internal carrier to a detuned dual-saw.)

### [2026-06-25] Vocoder Synth Expansion — 9 new controls (Phase 45)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`, `VOX_ARCHITECTURE.md`

Added fully-functional controls (no skeletons): PWIDTH, CARR MIX, SHIFT, RES, SH RATE, SH AMP, DECAY, VOL. (A FREQ knob for the internal carrier was added then removed at the user's request — the internal osc now runs at a fixed 130 Hz; PWIDTH/CARR MIX still apply.)

- **Internal carrier oscillator:** `vocCarrOsc` (`Tone.PulseOscillator`) → `vocCarrOscGain`; external `voc-carr-in` → `vocCarrExtGain`; both sum into new `vocCarrSum`, which feeds the band bank **and** `vocDry`. **CARR MIX** crossfades ext↔internal (`vocCarrExtGain`/`vocCarrOscGain`). **PWIDTH** → osc `width` (−0.95..0.95, 0.5=square); osc pitch fixed at 130 Hz (construction). Osc added to all 3 power start/stop arrays. Lets the vocoder run standalone (mic + internal carrier, no patched VCOs).
- **Spectral shift (SHIFT/SH RATE/SH AMP):** new rAF loop (`vocShiftTick`, peer of `vibratoTick`) scales the 16 carrier BPF center freqs by `ratio = base · 2^(ampOct·sin(2π·rate·t))`. SHIFT (ref `vocShiftBaseRef`, ±1 oct), SH RATE (`vocShiftLfoRateRef`, 0.05–10 Hz), SH AMP (`vocShiftLfoAmpRef`, 0–1 oct). **Sole writer** of `vocCarrBPF*.frequency`; delta-gated (`vocShiftLastRatioRef`) so a static shift settles to zero writes. Can't be done with a connected `Tone.LFO` — it's a per-band *multiplicative* ratio across 16 different base freqs.
- **RES:** carrier band Q (1–7, 0.5≈base 4) via `updateVocoderParams` (writes `vocCarrBPF*.Q` — disjoint from the rAF's frequency writes). **DECAY:** the 16 env-follower LP cutoffs (~56 Hz snappy … ~7 Hz smeary, 0.5≈20 Hz) via `vocModEnv*.frequency`.
- **VOL:** new final `vocVolume` node (the `voc-out` jack now taps it); CLARITY routed to `vocVolume` (bypassing the OUT makeup gain) so chain is `wet+dry → vocOut(OUT) → vocVolume(VOL) ← clarity`.
- `updateVocoderParams` now takes `{ mix, out, vol, carrierMix, freq, pwidth, shift, res, shiftRate, shiftAmp, decay, clarity, hiss, buzz }`. All audio-param writes remain single-writer; SHIFT trio are ref-only (consumed by the rAF). UI: 14-knob 4-col grid (`.vocKnobGrid`).

### [2026-06-25] Vocoder Loudness + Intelligibility (Phase 44)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VOX_ARCHITECTURE.md`

Two user-driven improvements: the vocoder was too quiet when mixed with other instruments, and the words were hard to make out.

- **OUT (makeup gain):** `vocOut` was a fixed `Gain(1)` with no writer; now `updateVocoderParams({ out })` owns it, knob 0–1 → 0–6× (default 0.5 = 3×). Addresses the "intrinsically quiet" nature of a band-gated vocoder (speech only excites a few of the 16 bands at once, so the sum is far below the raw carrier — turning VCOs down doesn't change the *relative* level).
- **CLARITY (voice intelligibility):** new `vocModIn → HP(1.5 kHz) → vocClarityGain → vocOut` path blends the **real voice's** consonants/sibilance straight into the output (bypassing the band bank), knob 0–1 → 0–0.9×. The strongest legibility lever — keeps vocoded vowels while real consonants (s/t/sh/f/k) carry word recognition. Preferred over forcing a faster (buzzier) envelope follower, which would have hurt the smooth synth tone the user also wanted.
- `updateVocoderParams` extended to `{ mix, hiss, buzz, out, clarity }`; all six gains remain single-writer (env followers still own the per-band VCA gains). UI: VocoderModule now has MIX/OUT (lg) on row 1 and CLARITY/HISS/BUZZ (sm) on row 2.
- **Why not HISS for clarity:** HISS is *synthetic* noise-sibilance through the high bands; CLARITY is the *actual* voice — far more intelligible. Both retained (different character).

### [2026-06-24] EXT IN — External Mic Input (Phase 43)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`, `VOX_ARCHITECTURE.md`

Added a live microphone as a patchable audio source so the user can sing through the vocoder (`ext-out → voc-mod-in`, VCOs → `voc-carr-in`, `voc-out → mixer`). Built as a dedicated **EXT IN** module rather than folding into I/O (keeps I/O uncluttered; consistent with recent dedicated-module phases).

- **Audio:** `extMicGain` (`Tone.Gain`, INPUT level + `ext-out` jack node) + `extMicMeter` (`Tone.Meter`, SIG LED via `getMeterValue('extMic')`). `extMicRef` holds a lazily-created `Tone.UserMedia`.
- **`enableMic()`** (async) — `await Tone.start()`, `new Tone.UserMedia()`, `await mic.open()`, connect into `extMicGain`; returns bool (false on permission denial). Idempotent. **`disableMic()`** + unmount cleanup `close()`+`dispose()` to release the device / clear the OS mic indicator. **`updateExtMicParams({ gain })`** sole writer of `extMicGain.gain` (knob 0–1 → 0–2×, 0.5 = unity).
- **Jack:** `ext-out` (type:out → `extMicGain`) in the I/O section of `buildJackMap`; existing `connect/disconnect` handles it with zero new logic.
- **UI:** `ExtInModule` in Row 4 before I/O — INPUT knob, SIG LED, and an ENABLE MIC button with off/connecting/on/error states (mint when live, red on DENIED). New `.micBtn`/`.micBtnOn`/`.micBtnErr` CSS.
- **Decision — Tone.UserMedia over native getUserMedia:** proven in `useAutotune`, connects cleanly to Tone nodes, lives in the shared context. Tradeoff: browser AEC/AGC defaults may be on — documented headphone recommendation + the native-constraints fallback path if raw quality is needed.

### [2026-06-24] 16-Band Vocoder (Phase 42)

**Files modified:** `useVoxAudio.js`, `VoxShell.jsx`, `VoxShell.module.css`, `VOX_ARCHITECTURE.md`

Added a self-contained, patchable 16-band spectral vocoder built on the shared Tone.js context (NOT reusing `useVocoder.js`, which spins its own AudioContext + internal carriers — both forbidden by `VOX_ARCHITECTURE.md`). Modeled structurally on the 914 FFB.

- **`VOC_BANDS`** — 16 log-spaced bandpass bands (100 Hz → 8 kHz, ratio ≈ 1.339, Q 4), exported like `FFB_BANDS`.
- **DSP:** `vocModIn` fans to 16 modulator bands `BPF → rectifier(Tone.WaveShaper |x|·VOC_ENV_DRIVE) → envLP(20 Hz)`; each env follower connects directly to the matching carrier band's `vocCarrVCA.gain` AudioParam (audio-rate, zero polling). `vocCarrIn → 16× carrBPF → carrVCA → vocSum → vocWet`. **MIX** crossfades `vocDry` (raw carrier passthrough) ↔ `vocWet` via `updateVocoderParams({ mix })`. `vocAnalyser` (FFT 512) taps `vocModIn`.
- **Single-writer compliance:** env followers own the VCA gains; `updateVocoderParams` owns wet/dry. Both confirmed disjoint.
- **Jacks (fully manual, no default patch):** `voc-mod-in`, `voc-carr-in`, `voc-out` — handled by existing `connect/disconnect` with zero new logic.
- **UI:** `VocoderModule` in Row 2 beside FFB — MIX/HISS/BUZZ knobs + 16-segment LED spectrum meter (reuses the FFB per-band-peak rAF pattern via `getVocAnalyserData`). New `.vocMeter`/`.vocLed` CSS.
- **HISS/BUZZ excitation:** `vocCarrBank` inserted between `vocCarrIn` and the filter bank. HISS = white noise → HP(3.5 kHz) → `vocHissGain`; BUZZ = pink noise → LP(250 Hz) → `vocBuzzGain`; both sum into `vocCarrBank` so they're vocoded by the modulator envelope but **never leak into `vocDry`** (dry taps raw `vocCarrIn`). Knob 0–1 → gain ×0.5 (hiss) / ×0.7 (buzz). Noise sources started/stopped in `powerOn`/`powerOff` + cleanup arrays. `updateVocoderParams` extended to `{ mix, hiss, buzz }`.
- **Tradeoff noted:** ~80 always-on band nodes; gating to "both inputs patched" deferred as a future CPU optimization.
- **Pre-existing bug fixed:** the `powerOff` node-stop array omitted `vco5` (stopped vco1–vco4 only), so VCO5 kept oscillating after power-off. Added `n.vco5` to the `powerOff` array (it was already in the `powerOn` and cleanup arrays); VCO5 now follows the same start/stop/start cycle as the other VCOs.

**Critique of Gemini:** his "own module" instinct was correct for a modular synth (a vocoder needs both a carrier and a modulator audio path; the keyboard, a CV/gate controller, has neither — so "build it into the keyboard" had no signal home). But he assumed a mic modulator — there is no `Tone.UserMedia` input in the Moog engine, so the modulator must be an internal source for now. Reusing `useVocoder.js` wholesale would have violated the shared-context rule. HISS/BUZZ deferred per scope.

### [2026-06-11] MIDI-to-CV Integration (Phase 34)

**Files modified:** `KeyboardModule.jsx`, `KeyboardModule.module.css`

Internalized Web MIDI API into the 953 Keyboard Controller. Physical USB MIDI keyboard drives existing PITCH OUT and GATE OUT patch jacks with no extra modules or wiring.

- **`navigator.requestMIDIAccess({ sysex: false })`** called on mount; attaches `onmidimessage` to all current inputs; `onstatechange` handles hot-plug connect/disconnect.
- **`onUpdateRef` pattern** — MIDI handler reads a ref instead of closing over `onUpdate` prop directly; MIDI `useEffect` never re-runs on prop change, so listeners are never torn down mid-performance.
- **Mono legato (`heldMidiNotesRef` stack)** — all held MIDI note numbers tracked; note-off restores the previous held note (gate stays open) rather than cutting. Enables natural legato on monophonic patches.
- **`pressedByMouseRef` guard** — `pointerup` release early-returns when `pressedByMouseRef` is false, preventing mouse events from cancelling a MIDI-held gate.
- **MIDI LED** — DOM-mutated directly via `midiLedRef`. Dim = no device; steady green = connected; 80ms flash on every note-on. `midiConnectedRef` mirrors state for stale-closure-safe timeout callback.
- Mouse, computer keyboard, and MIDI all work simultaneously; no fallback mode required — all three are always active.

**Gemini corrections:** `953KeyboardController.jsx` rename rejected (breaks imports). `onUpdate` direct closure would tear down listeners on every render — `onUpdateRef` is the correct pattern. `pressedByMouseRef` guard not mentioned by Gemini. Mono legato stack not addressed by Gemini. "Automatic fallback" is not needed since all input methods coexist.

---

### [2026-06-11] 61-Key Keyboard + Wooden Barrier

**Files modified:** `KeyboardModule.jsx`, `KeyboardModule.module.css`, `VoxShell.jsx`, `VoxShell.module.css`

- **61 keys (C2–C7):** `buildKeys()` loops 5 octaves (C2–B6) + appends top C7. `WW` 28→20px, `BW` 17→12px; `SEMI_BLACK` recalculated for new geometry (`[null,14,null,34,null,null,74,null,94,null,114,null]`). All 61 keys share the same `onPointerDown` handler.
- **Wooden barrier (`kbdBarrier`):** `<div className={styles.kbdBarrier} />` between `.rack` and `<KeyboardModule>`. Horizontal grain via `repeating-linear-gradient(90deg)`, walnut color matching cabinet (`#b46030`–`#c87038`), `border-top`/`border-bottom` for physical depth.

---

### [2026-06-11] Visual Aesthetic Overhaul

**Files modified:** `VoxShell.module.css`, `VoxKnob.jsx`, `VoxKnob.module.css`

**Glossy black faceplates:** `.plate` background replaced from warm charcoal micro-texture with piano-black `#080808` + right-to-left ambient diffuse gradient. `.plate::after` changed from centered hotspot to directional `to bottom left` specular matching lamp at `78% 18%`.

**Unified studio lamp:** `.lightOverlay` div (`position:absolute; inset:0; z-index:49; mix-blend-mode:screen`) inside `.cabinet` replaces per-module specular. Single `radial-gradient(ellipse at 78% 18%)` illuminates modules based on their physical position in the rack. `mix-blend-mode:screen` brightens knobs, jacks, and labels proportionally without obscuring them.

**Chrome jacks with conic ring:** `.jack` background replaced with `conic-gradient` + `radial-gradient` specular. `::before` adds inner socket body (16px); `::after` is the plug hole (8px). Three-layer depth: chrome ring → socket → hole. Ring brightness peaks at 52° (2 o'clock) matching the lamp.

**White knobs with fixed shading:** `.knob` base uses `radial-gradient(circle at 50% 50%)` — rotationally symmetric so it looks the same at any value. Directional specular/shadow lives entirely on `.knobShading` (new counter-rotating `<div>` inside `.knob` with `transform: rotate(${-rotateDeg}deg)`). Inset edge shadows also on `.knobShading` so they never spin. Lamp-matched shading: primary specular `72% 14%`, diffuse lit area `68% 24%`, shadow `22% 82%`, inset `inset -1px 1px` bright / `inset 1px -1px` dark.

**White text + white dials:** All module labels, jack labels, knob labels, selector values, BPM displays, chord/seq buttons, quantizer labels → `#ffffff` or `rgba(255,255,255,X)` with hierarchy preserved. Nameplate text kept dark (black on brass). Knob body → white gradient `#ffffff→#686868`. Tick marks and numbers → `rgba(255,255,255,X)`.

**Brighter wood:** Cabinet base gradient `#1c0c04–#472010` → `#7a3a14–#c06c34`. Vignette opacity `0.52→0.32` to let the brighter base show through. Ring shadow colors updated to match. Cabinet padding `8px 10px 10px` → `18px 22px 22px` (thicker frame). `border-radius` `10px→14px`.

---

### [2026-06-10] LFO Rate Modulation (Cascading LFOs)

**Files modified:** `VoxShell.jsx`, `useVoxAudio.js`

Added rate FM input and MOD DEPTH knob to both LFO modules, plus waveform-analyser-driven LEDs.

- `useVoxAudio.js`: Added `lfo1modGain`/`lfo2modGain` (`Tone.Gain(0)`) — permanent wired to `lfo.frequency`/`lfo2.frequency`; `lfoWaveAnalyser`/`lfo2WaveAnalyser` (`Tone.Analyser('waveform', 32)`) dead-end taps on each LFO; `lfo-fm`/`lfo2-fm` jacks → the mod Gain nodes; `updateLfoParams`/`updateLfo2Params` extended with `modDepth` param → `safeRamp(lfo1modGain.gain, modDepth * 10)` (0–10 Hz swing range); `getLfoInstant`/`getLfo2Instant` callbacks read `data[last]` from each waveform analyser, normalized `(v+1)/2`, guarded by `isPoweredRef` so LED stays dim when off.
- `VoxShell.jsx`: `LfoModule` gains `modDepth` state + `MOD` sm-knob; jack rows split: inputs (`SYNC`, `FM`) above outputs (`SIN`, `TRI`, `SQR`, `SAW`); `getLfoInstant`/`getLfo2Instant` stable getters added to `VoxShell` and passed as `getLedValue`.

**Gemini corrections:** `LFOModule.jsx` rejected (co-location rule). JS formula for rate calculation is impossible for audio-rate CV — the correct architecture is a `Tone.Gain` scaler node feeding `lfo.frequency` (same as `vcfenv` pattern). Smoothed `Tone.Meter` doesn't pulse at LFO rate; waveform analyser `data[last]` does. `isPoweredRef` guard prevents 50%-brightness LED when synth is off (analyser returns 0 → `(0+1)/2 = 0.5` without the guard).

**Patch: cascading LFOs:** `lfo2-sin → lfo1-fm` with MOD depth raised → LFO 1's rate wobbles at LFO 2's speed.

---

### [2026-06-10] BBD Chorus Module

**Files modified:** `VoxShell.jsx`, `VoxShell.module.css`, `useVoxAudio.js`

Added a patchable BBD Bucket Brigade Chorus effect module to Row 2.

- `useVoxAudio.js`: `n.chorus = new Tone.Chorus({ frequency:1.5, delayTime:3.5, depth:0.7, wet:0.0 })`; added to `powerOn`/`powerOff`/cleanup start+stop arrays; `chorus-in`/`chorus-out` jacks in buildJackMap; `updateChorusParams({ rate, depth, wet })` — rate uses exponential `0.1*50^rate` mapping (0.1–5 Hz), depth uses direct assignment (plain JS setter, not AudioParam — `safeRamp` would throw), wet uses `safeRamp`.
- `VoxShell.jsx`: `ChorusModule` co-located; RATE LED uses a `useCallback` getter that computes `Math.abs(sin(Date.now()*hz))` against a `rateHzRef` updated in the param `useEffect` — stable reference so Led's rAF never restarts. Knobs: RATE (md), DEPTH (md), MIX (md). Jacks: IN, OUT.
- `VoxShell.module.css`: `.tierRow2` updated to `1.1fr 1.1fr 1fr 1fr 0.75fr 0.75fr 0.8fr` (7 col).

**Gemini corrections:** `ChorusModule.jsx` rejected (co-location rule). `Tone.Chorus.depth` is a plain JS setter not an AudioParam — `safeRamp` would have thrown. `chorus.start()`/`.stop()` not mentioned by Gemini. "Processor tier" doesn't exist — placed in Row 2. Rate range narrowed to chorus-appropriate 0.1–5 Hz (not LFO's 0.1–30 Hz).

**Patch:** `vco-saw → chorus-in` → `chorus-out → vcf-in` (or I/O directly). MIX at 0 = unity gain (transparent).

---

### [2026-06-10] VCF 2 — Second Voltage Controlled Filter

**Files modified:** `VoxShell.jsx`, `VoxShell.module.css`, `useVoxAudio.js`

Added a second independent VCF module to Row 2.

- `useVoxAudio.js`: Added `vcf2: Tone.Filter(20kHz, lowpass, -24)` + `vcf2cv1/vcf2cv2/vcf2env` Gain scalers (×5000/×5000/×1000); permanent scaler→frequency connections; `vcf2-in/cv1/cv2/env/out` jacks in buildJackMap; `updateVcf2Params` callback.
- `VoxShell.jsx`: `VcfModule` gains `number = 1` prop; jack IDs derived as `vcf` (n=1) or `vcf${n}` (n>1); plate header now shows `plateNum`; second instance `<VcfModule number={2} onParamUpdate={audio.updateVcf2Params} />` added to Row 2.
- `VoxShell.module.css`: `.tierRow2` updated from `1.5fr 1fr 1fr 0.75fr 0.75fr` (5 col) to `1.1fr 1.1fr 1fr 1fr 0.75fr 0.75fr` (6 col).

**Row 2 is now:** VCF 1 + VCF 2 + LFO 1 + LFO 2 + Rev 1 + Rev 2

---

### [2026-06-10] Rack Expansion, UI Polish, Pitch Architecture Overhaul & Chord-Seq Routing

**Files modified:** `VoxShell.jsx`, `VoxShell.module.css`, `VoxKnob.module.css`, `useVoxAudio.js`

**Global font size pass (~30% bump):** All module labels, jack labels, knob labels, selector values, plate titles, nameplates, and quantizer display text bumped across `VoxShell.module.css` and `VoxKnob.module.css`. Chord seq root buttons 7→14px, chord type buttons 5→10px; button heights increased to match.

**CP3 Mixer removed:** Component, 5 `Tone.Gain` nodes (`cp3ch1–4`, `cp3bus`), 5 jacks, and 4 internal `connect()` calls all deleted. Row 2 grid updated from 4 to 3 columns.

**Chord sequencer grid:** Switched from `repeat(8, 1fr)` to `repeat(4, 1fr)` — 8 steps now display as 4×2.

**Rack expansion — new modules:**
- Row 1: VCO 4 + Noise 2 + Noise 3 (all modules parameterized with `number` prop for unique jack IDs)
- Row 2: LFO 2 (`lfo2-*` jacks, `lfo2Meter`, `updateLfo2Params`) + Reverb 2 (`reverb2-*` jacks, `updateReverb2Params`)
- Row 3: VCA 2 + VCA 3 (`vca2/3-in/cv/out` jacks, `updateVca2/3Params`) + ENV 3 (`env3-*` jacks, `env3Meter`, full gate routing)
- Row 4: Second 960 Sequencer stacked under first (`.seqStack` flex column, `flex: 1` on `.module` fills height); `seq2-*` jacks (`seq2-pitch-out`, `seq2-gate-out`, etc.), `seq2Loop`, `updateSeq2Steps`, `setSeq2StepCallback`

**Bug fix — sequencer jack ID collision:** Both `SequencerModule` instances were registering identical jack IDs (`seq-pitch-out` etc.), causing the second to overwrite the first in `VoxPatchContext.jackRefs`. `SequencerModule` now accepts `number` prop; jack prefix is `seq` or `seq2`.

**VCO CV-in override architecture:** `connect()` now zeroes `vco.frequency.value` when any source is patched to `vco*-cv`, making the source the sole pitch provider (base=0 + source = correct Hz). `updateVcoParams` suppresses the frequency write while CV is connected (via `connectionsRef` scan); `vcoKnobHzRef` stores the last knob Hz for restoration on disconnect. Fixes pitch being wrong for ALL CV paths (sequencer, quantizer, chord seq).

**Chord sequencer as inline chord quantizer (`chordseq-cv-in` → snap → `chordseq-cv-out`):**
- New `chordSeqInputAnalyser: Tone.Analyser('waveform', 256)` tap on `chordseq-cv-in`
- `snapToChordHz(inputHz, rootClass, chordType)` module-level helper: finds nearest chord tone in semitone distance across octaves −3..+4
- `chordSnapTick` rAF reads analyser Hz, snaps to current chord step's tones, writes to `chordSeqPitchOut`; chord loop skips its own pitch write while input is active (single-writer rule)
- Patch `seq-pitch-out → chordseq-cv-in → chordseq-cv-out → vco-cv` for chord-locked melody

**Chord seq → Quantizer full override (`chordseq-cv-out → qnt-transpose-in`):**
- `qntChordOverrideRef` set in `connect()` / cleared in `disconnect()` for that specific cable
- `qntOverrideTick` 60fps rAF continuously holds the quantizer's root+scale to the current chord step (delta-checked — only posts when chord changes). Bulletproof against any other writer (TRP analyser, React effects, manual knob clicks)
- Immediate apply fires in `connect()` so quantizer is correct the moment the cable is drawn
- Chord loop also pushes root+scale on each step advance as belt-and-suspenders

**Independent chord root output (`chordseq-root-out`):**
- New `chordSeqRootOut: Tone.Signal` node, always outputs root Hz of current step × octave offset
- ROOT OCT click-to-cycle selector (−3..+3) in ChordSeqModule UI; `chordSeqRootOctaveRef` + `setChordSeqRootOctave` callback
- Completely independent of the CV-in snapping path — patch to a bass VCO with FREQ at minimum

**Default chords changed:** Am · Am · F · F · C · C · E · E (rootClass `[9,9,5,5,0,0,4,4]`, chordType `[CMIN,CMIN,CMAJ,CMAJ,CMAJ,CMAJ,CMAJ,CMAJ]`) in both `ChordSeqModule` state and `chordSeqStepsRef`.

---

### [2026-06-08] Bug Fix — Oscilloscope Waveform + Viewport Overflow

**Oscilloscope waveform not reaching edge (`Oscilloscope.jsx` + `Oscilloscope.module.css`):**
The `<canvas>` element (200×64 attribute) had `display: block; width: 100%` CSS but no explicit `height`. Replaced elements maintain their intrinsic aspect ratio when only width is constrained — on a ~350px-wide I/O module the canvas rendered at ~112px tall (350 × 64/200) instead of 64px. Added `height: 64px` to `.canvas` to lock it to its intended height regardless of display width. The waveform width was also fixed by syncing `canvas.width = canvas.offsetWidth` each rAF frame so drawing always spans the full CSS display width.

**Rack rendering outside viewport (two-pass fix, `VoxShell.jsx`):**
- **Root cause 1** (oscilloscope): the oversized canvas nearly doubled the I/O module height, making total rack height ~1490px+ and forcing an extreme scale factor.
- **Root cause 2** (fit() loop instability): the `fitting` boolean + `setTimeout(0)` reset had a race condition — `setTimeout` could fire before the ResizeObserver callback on some browsers, allowing re-entrant fit() calls with stale state.
- **Root cause 3** (display:none to block): `fit()` was not re-running when the Moog page was navigated back to (Root.js sets inactive pages to `display:none`).

**Final fit() implementation:** `scheduleFit = () => { clearTimeout(fitTimer); fitTimer = setTimeout(fit, 0) }` — rapid ResizeObserver callbacks (from fit()'s own DOM writes) collapse into a single deferred call, self-terminating the loop. Width guard `if (el.style.width !== newW) el.style.width = newW` prevents unnecessary ResizeObserver triggers on stable iterations. ResizeObserver on cabinet catches `display:none → display:block` transitions. `fit()` called immediately on mount + via `document.fonts.ready.then(scheduleFit)` + `window.resize`.

---

### [2026-06-08] Phases 27–29 — UI Scaling & Readability Overhaul

**Phase 27 — Responsive Rack UI Refactor:**
- Removed `max-width: 1420px` from `.cabinet` — cabinet now fills `width: 100%` of the shell on all display sizes, eliminating blank side margins on wide monitors.
- Rack gap: 2px → 3px. Plate padding: 10px → 11px. Plate/body gaps, row gaps slightly increased.
- Typography: `plateTitle` 12px → 13px, `plateSub` 5.5px → 6px, `knobLabel` 6px → 7px, `jackLabel` 5.5px → 6.5px, `selectorValue` 9px → 10px.
- Knobs (body/wrap): xl 44/76 → 48/83, lg 34/62 → 37/67, md 26/48 → 28/52, sm 20/38 → 22/41.
- Jacks: 18px → 21px, border 2.5px → 3px, hole 7px → 8px.

**Phase 28 — Fluid Rack Scaling & Viewport Maximization:**
- fit() width compensation: when height-based scale < 1, sets `el.style.width = ceil(availW / scale)` so the visual width after `transform: scale()` equals `availW` exactly — no blank side margins from the scale shrinking the visual width.

**Phase 29 — Typography & Readability Scalability:**
- Knobs (body/wrap): xl 48/83 → 54/94, lg 37/67 → 42/76, md 28/52 → 32/58, sm 22/41 → 25/46. Indicator cap widths increased proportionally.
- `knobLabel` 7px → 9px, `plateTitle` 13px → 16px, `plateSub` 6px → 7.5px, `selectorValue` 10px → 12px, `selectorLabel/toggleLabel` 6px → 7.5px, `jackLabel` 6.5px → 8.5px, `gateBtnLabel` 6px → 7.5px.
- Jacks: 21px → 24px, hole 8px → 10px.
- `.seqCtrl min-width` updated to 86px to match new lg knob wrap.
- Row gaps: knobRow 12→14px, jackRow 8→10px, selectorRow 9→10px, switchRow 10→12px, gateBtnRow 8→10px.

**MULT module removal:** `MultiplesModule` component, `<MultiplesModule />` from Row 3, 8 mult jacks from jackMap, `.tierRow3` 4th column, and `.multiplesGrid/.multBank/.multBankLabel` CSS all removed. Row 3 now: VCA + ENV 1 + ENV 2.

---

### [2026-06-07] Moog Phase 26 — Chord Step-Editor Implementation

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js`:
  1. **SCALE_DEFS extended** with 7 chord type interval arrays: `CMAJ [0,4,7]`, `CMIN [0,3,7]`, `CDOM [0,4,7,10]`, `CMAJ7 [0,4,7,11]`, `CMIN7 [0,3,7,10]`, `CSUS4 [0,5,7]`, `CDIM [0,3,6]`. The quantizer worklet already accepts arbitrary interval arrays — no worklet changes needed.
  2. **`CHORD_BASE_HZ = 130.81`** (C3) — root Hz base. `rootClass 0-11 → C3…B3` (130–247 Hz). All values > 10 Hz so qnt-transpose-in analyser threshold correctly detects them.
  3. **`chordSeqStepsRef`** now stores `{ rootClass: 0-11, chordType: string }` per step. Default: I-IV-V-I (C, C, F, F, G, G, C, C).
  4. **`chordSeqChordCbRef`** + **`setChordSeqChordCallback`** — fires `fn(rootClass, chordType)` on each chord step advance.
  5. **Chord loop** updated: Hz from `CHORD_BASE_HZ * 2^(rootClass/12)`; fires both step LED callback and chord callback.

- `src/components/VoxModular/VoxShell.jsx`:
  1. **`CHORD_TYPES` / `CHORD_TYPE_LABELS`** — module-level constants; used in ChordSeqModule AND VoxShell's chord callback (separate data planes: UI display vs postMessage).
  2. **`ChordSeqModule` rewritten**: steps have `{ rootClass, chordType }`; 8-column `.chordSeqGrid`; each step column: LED + `.chordSeqRoot` button (cycles 12 notes on click) + `.chordSeqType` button (cycles 7 chord types on click). Clock div selector and ROOT CV jack preserved.
  3. **VoxShell** adds `chordMapRef` (useRef) and a `useEffect` registering the chord callback: calls `updateQuantizerParams({ root, scale: chordType })` AND writes chord type label to `chordMapRef.current.textContent`. Both are DOM mutations — no React re-render.
  4. **`QuantizerModule`** accepts `chordMapRef` prop; attaches it to a new `.qntExtChordType` span in the EXT row. Root note span (rAF) and chord type span (chord callback) are separate DOM elements — no write conflicts.

- `src/components/VoxModular/VoxShell.module.css`: `.chordSeqGrid`, `.chordSeqRoot`, `.chordSeqType`, `.qntExtChordType`.

**Data flow:**
```
ChordSeqModule step click → setSteps (React state) → onStepsChange → chordSeqStepsRef
Tone.Loop tick → rootClass → CHORD_BASE_HZ * 2^(rc/12) → chordSeqPitchOut (Hz, audio domain)
             → chordSeqChordCbRef → VoxShell callback:
                 → updateQuantizerParams({ root, scale: chordType }) → worklet postMessage
                 → chordMapRef.current.textContent = "maj7" (DOM mutation)
```

**Chord-aware quantization:** When chord seq advances to "G CMIN7", the quantizer's scale becomes `[0,3,7,10]` with root=7 → snaps melody to G, Bb, D, F only.

**Gemini plan corrections:**
- `ChordSeqModule.jsx` — rejected. Co-located in VoxShell.jsx.
- `{ root, type, notes }` — `notes[]` redundant (derived). Correct: `{ rootClass, chordType }`.
- "CHORD CV = Chord Program" — audio signals carry one float; chord type travels via postMessage, not CV.
- Quantizer worklet changes — not needed; SCALE_DEFS extension + existing postMessage protocol suffices.

---

### [2026-06-07] Moog Phase 25 — Intelligent Patch-Sensing Transposition

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js`:
  1. **`qntTransposeAnalyser`** — `new Tone.Analyser('waveform', 256)` in node creation. `Tone.Analyser` with waveform type calls `getFloatTimeDomainData`, which returns actual float values. A patched `chordSeqPitchOut` (ConstantSourceNode, offset = Hz) returns ~Hz in every sample; no cable returns zeros.
  2. **`'qnt-transpose-in'`** jack added to `buildJackMap` pointing to `n.qntTransposeAnalyser`.
  3. **`getQntTransposeData()`** — `useCallback`, returns `n.qntTransposeAnalyser.getValue()` (Float32Array of 256 samples).

- `src/components/VoxModular/VoxShell.jsx` — `QuantizerModule` extended:
  1. `getTransposeData` prop added.
  2. `transposeActiveRef`, `rootRef`, `lastExtNoteClassRef`, `extLedRef`, `extRootRef`, `extRowRef` refs.
  3. `useEffect([root])` keeps `rootRef` current for rAF closure reads.
  4. Param `useEffect` checks `transposeActiveRef.current`: if EXT active, skips `root` so the rAF loop owns it; otherwise sends full params including knob root.
  5. rAF `useEffect`: computes `avgHz = avg(|samples|)`; threshold 10 Hz distinguishes "cable present" (>10) from "no cable" (~0). On transition: shows/hides EXT row, lights/dims EXT LED, restores knob root on disconnect. While active: Hz → MIDI → note class (delta-checked to avoid spamming worklet), calls `onParamUpdate({ root: noteClass })`, updates `extRootRef` text.
  6. EXT status row (hidden by CSS `display: none`; shown via `extRowRef.current.style.display = 'flex'` in rAF). EXT LED + "EXT ROOT" label + current root note text — all DOM-mutated, zero React state.
  7. `qnt-transpose-in` (TRP) jack added alongside CV IN and OUT.

- `src/components/VoxModular/VoxShell.module.css`: `.qntExtRow`, `.qntExtLed`, `.qntExtLabel`, `.qntExtDisplay`.

**Why no worklet changes:** Root overrides happen at chord-change rate (~1–2 Hz at 120 BPM / 1 bar). Sending `port.postMessage` at 60 fps → delta check reduces actual messages to ≤ chord-change rate. No audio-rate accuracy needed; worklet already handles dynamic root updates.

**Gemini plan corrections:**
- `QuantizerModule.jsx` — rejected. Co-located in `VoxShell.jsx`.
- `rawCV * 12 + baseRoot` — wrong. CV is Hz (32–1046 Hz), not 0–1. Correct: `midi = 69 + 12 * log2(hz / 440)`, then `noteClass = round(midi) % 12`.
- "null check or patch-cable state tracker" — the analyser's zero-output with no input IS the cable detector. No separate tracking needed.
- "Modify quantizer AudioWorklet" — not needed. Root updates via `port.postMessage` are adequate for musical tempo.

---

### [2026-06-07] Moog Phase 24 — Chord & Note Transposition Sequencer

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js`:
  1. **`chordSeqPitchOut`** — `new Tone.Signal(SEQ_HZ_MIN)` in node creation; exposes `chordseq-cv-out` jack (same type as `seq-pitch-out`).
  2. **`chordSeqLoop`** — `new Tone.Loop` at configurable interval (default `'1m'`); advances 8 steps, sets Hz via `setValueAtTime`, fires LED callback.
  3. **`chordSeqLoopRef` / `chordSeqStepsRef` / `chordSeqCurrentStepRef` / `chordSeqStepCbRef` / `chordSeqDivisionRef`** — parallel to the 960 sequencer refs.
  4. **`powerOn` / `powerOff`** — chord loop started/stopped alongside the main seq loop; LEDs cleared on powerOff.
  5. **`updateChordSeqSteps`** / **`setChordSeqStepCallback`** / **`setChordSeqDivision`** — matching the existing sequencer export pattern. `setChordSeqDivision` writes `chordSeqLoopRef.current.interval` for immediate effect.

- `src/components/VoxModular/VoxShell.jsx`:
  - `CHORD_DIVS` / `CHORD_LABELS` module-level constants.
  - `ChordSeqModule` co-located function component: 8-step `chordSeqStep` columns (LED + sm knob), clock division selector (½ BAR / 1 BAR / 2 BAR / 4 BAR), `chordseq-cv-out` jack. LED animation via DOM `classList` — same pattern as `SequencerModule`.
  - Row 4 grid: `3.5fr 0.9fr 1fr` → `2.5fr 1fr 0.9fr 1fr` (960 Seq | Chord Seq | Quantizer | I/O).

- `src/components/VoxModular/VoxShell.module.css`:
  - `.chordSeqStep` — identical to `.seqStep` without the gate button space.
  - `.tierRow4` updated to 4 columns.

**Killer patch:** `chordseq-cv-out → qnt-cv-in` → `qnt-cv-out → vco1-cv` with `seq-pitch-out → vco1-fm`. Chord seq sets root every bar; quantizer snaps it to scale; 960 seq plays melodic variation on top via FM modulation.

**Gemini plan corrections:**
- `ChordSeqModule.jsx` — rejected. Co-located in VoxShell.jsx.
- "patches into Base Frequency or Transposition input" — no special input needed; `vco-cv` is additive by design.
- "Clock Division knob" — selector is correct for discrete musical values; a continuous knob can't map to `'2n'`/`'1m'`/`'2m'`/`'4m'` meaningfully.

---

### [2026-06-07] Moog Phase 23 — Multi-Channel Master Mixer

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Three additions:
  1. **`ioCh1`–`ioCh4`** — `new Tone.Gain(0.8)` in node creation block. Each connects to `n.master` (summing) and to a dedicated `Tone.Meter` tap (post-gain, so LEDs reflect actual contribution).
  2. **`ioCh1Meter`–`ioCh4Meter`** — `new Tone.Meter({ normalRange: true, smoothing: 0.2 })`. Dead-end side taps after each channel gain. `getMeterValue('ioCh1')` etc. already works via the existing `n[${id}Meter]` lookup convention.
  3. **`'io-in1'`–`'io-in4'` jacks** added to `buildJackMap` pointing to `n.ioCh1`–`n.ioCh4` as destinations. Legacy `'io-in'` → `n.master` preserved for patch compatibility.
  4. **`updateIoChannelVol(channelIndex, value)`** — single writer for ioCh1–ioCh4 gain params; uses `safeRamp` consistently with all other param writers.

- `src/components/VoxModular/VoxShell.jsx` — Three additions:
  1. **`ZERO_GETTER`** — module-level `() => 0` constant; used as stable fallback for `Led.getValue` to prevent rAF restarts on render if `getChLevels` is ever undefined.
  2. **`getIoCh1Level`–`getIoCh4Level`** — four stable `useCallback` getters in `VoxShell` (same pattern as `getLfoLevel`, `getEnv1Level` etc.).
  3. **`IoModule`** — extended with `getChLevels` (array of 4) and `onChannelVolChange` props. New `chVols` state (`[0.8,0.8,0.8,0.8]`); `useEffect([chVols])` fires `onChannelVolChange(i+1, v)` for each channel. Four `.ioChRow` divs replace the single jack row: each row is `[activity LED] [CH n VOL sm-knob] [IN n jack]`. Legacy `io-in` kept at bottom below a divider (labeled "IN ✦" to distinguish it from the channel inputs).

- `src/components/VoxModular/VoxShell.module.css` — Added `.ioChRow` (flex row, align-items center, gap 6px).

**Architecture notes:**
- Single-writer rule preserved: `ioCh1–4.gain` owned exclusively by `updateIoChannelVol`; `master.volume` owned by `updateIoParams`; no overlap.
- Disposal: all new Gain/Meter nodes are in the `n` object and disposed automatically by the existing `Object.values(n).forEach(node => node.dispose())` cleanup.
- Backward compat: `io-in` → `n.master` stays in jackMap and UI; existing patches using it continue to work.

**Gemini plan corrections:**
- `masterIn`/`masterOut` naming — invented, doesn't exist. Real node is `n.master` (Tone.Volume).
- `MasterMixerModule.jsx` — rejected (recurring error since Phase 3). All modules co-located in `VoxShell.jsx`.
- Meter tap location: Gemini unspecified; tapped post-gain (from ioCh output) so LEDs show channel contribution, not raw input.
- Stable `ZERO_GETTER` for `Led` fallback — inline `() => 0` would restart rAF on every render.

---

### [2026-06-07] Quantizer + AudioWorklet Bug Fixes

Multiple bugs discovered and fixed through systematic code tracing:

**1. SAC Compatibility — root cause of "no sound from quantizer":**
Tone.js uses `standardized-audio-context` (SAC) internally. `Tone.context.rawContext` is a SAC `stdAudioContext`, not a native `AudioContext`. All Tone.js nodes (including `Tone.Gain._gainNode`) are SAC-wrapped. SAC's `connect()` explicitly throws `InvalidAccessError` when connecting TO any native (non-SAC) AudioNode. Our `new AudioWorkletNode(rawCtx, name)` created native nodes, so every patch cable connection to `qnt-cv-in` silently threw inside the `try/catch` → cable drawn on screen, no audio. Fix: `Tone.context.createAudioWorkletNode(name)` creates SAC-wrapped AudioWorkletNodes accepted by the rest of the graph. Applied to both quantizer and hard sync worklets.

**2. React StrictMode race condition:**
StrictMode double-invokes `useEffect`. Cleanup sets `nodesRef.current = null`, then second mount sets `n2`. First mount's worklet `.then()` fired with `nodesRef.current = n2` (not null) — old guard `if (!nodesRef.current)` passed but `n` in closure was disposed first-mount nodes. If it fired after second mount's `.then()`, it overwrote `jackMapRef.current` with dead node references → all patches no-op. Fix: `if (nodesRef.current !== n) return` ensures only the current mount's closure proceeds.

**3. MIDI note delta check (octave changes missed):**
Worklet compared `noteClass` (0–11) for change detection. C3 → C4 (both = class 0) sent no port message → display/LEDs froze. Also broke OCT SHIFT feedback. Fix: compare full `midiOut` integer (includes octave) so any pitch change fires the update.

**4. Phase 19 hard sync routing clarification:**
`hardSyncNode.connect(n.vco2syncOut.input)` — with SAC nodes (fix #1), `n.vco2syncOut.input` is a SAC GainNode, making `sacWorkletNode.connect(sacGainNode)` fully compatible.

---

### [2026-06-07] Moog Phase 22 — Quantizer Improvements + VCO UI Cleanup

**VCO modules (`VoxShell.jsx`):** Removed `cvMode` state, `cycleCvMode`, `handleTune`, `onTune` prop, and CV MODE/TUNE selectorRow. Reverted to original minimalist design (WAVE, RANGE, HARD SYNC for VCO2, jacks only).

**Quantizer additions (`useVoxAudio.js` + `public/quantizer-worklet.js` + `VoxShell.jsx` + `.module.css`):**
- **BYPASS toggle** — when ON, worklet copies `inputCh[i]` directly to `outputCh[i]` without quantizing. Orange accent when active. Useful to confirm cable patching without quantization.
- **IN LED** — worklet detects `hasSignal` (cable connected/disconnected) and posts `{ hasSignal }` on transitions only. DOM-mutated round LED in the Quantizer panel lights when a source is connected to `qnt-cv-in`.
- **OCT SHIFT** — click-to-cycle selector (−3..+3 octaves). Applied in worklet as `bestMidi + octShift * 12` before Hz conversion. Solves additive VCO pitch alignment without touching VCO FREQ knob extensively.
- **Note display** — DOM-ref `<div>` shows `G3  196.0 Hz` (computed from `midiNote` sent in port message). Updated only on note change — zero React state.
- `quantizerParamsRef` gains `bypass` and `octShift` fields, flushed on worklet load.
- LED callback extended to `(noteClass, midiNote, hasSignal)` — `noteClass === null` → signal-state-only message, skip LED/display.

**Usage note:** VCO `cv-in` is additive (Moog standard). Set VCO FREQ to minimum + use OCT SHIFT on the Quantizer to place output in the right octave range.

---

### [2026-06-07] Moog Phase 20 — Musical CV Quantizer

**Files created:**
- `public/quantizer-worklet.js` — `QuantizerProcessor` AudioWorkletProcessor. Per-sample Hz→nearest-scale-note→Hz mapping. Algorithm: convert input Hz to fractional MIDI, iterate scale degrees, find nearest `12k + root + degree` to input MIDI, convert winner back to Hz. Delta-checked `port.postMessage({ noteClass })` fires only when the quantized note class changes — limits main-thread LED update traffic to ≤1 message per 128-sample block. Default scale: MAJ / C on construction; scale+root received via `port.onmessage`.

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Six additions:
  1. **`SCALE_DEFS`** — module-level constant (CHR/MAJ/MIN/PMAJ/PMIN arrays).
  2. **`quantizerStepCbRef`** — UI LED callback ref (same pattern as `seqStepCbRef`).
  3. **`quantizerParamsRef`** — buffers latest `{scale, root}` so config changes made before worklet loads are flushed correctly on load.
  4. **`n.quantizerOut`** — `new Tone.Gain(1)` created synchronously. Tone.Gain wrapper so downstream Tone.js nodes (`vco.frequency`) can receive the quantized Hz via `Tone.js.connect()`. Connected via `quantizerNode.connect(n.quantizerOut.input)` (native AudioNode → native GainNode — same `.input` pattern from Phase 19 fix).
  5. **`'qnt-cv-in'` / `'qnt-cv-out'` jacks** — added to `buildJackMap`. `qnt-cv-in.dest = n.quantizerNode ?? null` (deferred until worklet loads; jackMap rebuilt after). `qnt-cv-out.node = n.quantizerOut` (always live).
  6. **`updateQuantizerParams({scale, root})`** and **`setQuantizerCallback(fn)`** — matching the existing sequencer callback pattern. `updateQuantizerParams` buffers in `quantizerParamsRef` first, then posts to worklet (no-op if worklet not yet loaded).

- `src/components/VoxModular/VoxShell.jsx` — `QuantizerModule` component co-located. State: `scale` ('MAJ'), `root` (0). `selectorRow` with SCALE and ROOT click-to-cycle selectors. 12-LED chromatic note display: DOM refs array + LED callback from `onSetCallback` — active LED `background/#5DCAA5 box-shadow` set directly (no React state). Two jacks: `qnt-cv-in`, `qnt-cv-out`. Mounted in Row 4 between Sequencer and I/O.

- `src/components/VoxModular/VoxShell.module.css` — `tierRow4` updated `3.5fr 1fr → 3.5fr 0.9fr 1fr`. Added `.qntLeds`, `.qntLedGroup`, `.qntLed`, `.qntLedBlack`, `.qntLedLabel` LED display styles.

**Classic patch:**
`seq-pitch-out → qnt-cv-in` → `qnt-cv-out → vco1-cv`. Sequencer steps are forced to the scale; notes outside the scale (step voltage knobs in between) snap to nearest scale degree. Set VCO1 FREQ to minimum for pure sequencer pitch control.

**Gemini plan corrections:**
- `Tone.Signal` bridge for real-time processing — impossible; `Tone.Signal` is a constant-value source, not a processor. AudioWorklet is the correct tool.
- `Tone.Analyser` / `setInterval` for audio-rate processing — `Tone.Analyser` is read-only FFT display; `setInterval` runs on main thread at ~60fps with no audio-rate timing. AudioWorklet runs at 44100 Hz in the audio rendering thread.
- `QuantizerModule.jsx` — all modules co-located in `VoxShell.jsx`. Documented since Phase 3.
- `<VoxKnob>` for SCALE — click-to-cycle selector is correct for discrete options (same as WAVE/RANGE in VcoModule).

---

### [2026-06-06] Moog Phase 19 — True Hard Sync via AudioWorklet

**Files created:**
- `public/hard-sync-worklet.js` — `HardSyncProcessor` AudioWorkletProcessor. Phase-accumulator master tracking + slave reset on detected sawtooth discontinuities (`prev > 0 && m < prev - 0.5` threshold — robust for sawtooth and square master waveforms, immune to smooth waveforms). AudioParams: `slaveFreq` (k-rate, Hz), `slaveDetune` (k-rate, cents). Always outputs slave sawtooth; phase-resets to 0 on each master cycle boundary. Runs entirely in the audio rendering thread — zero main-thread overhead.

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Five additions:
  1. **`n.vco2syncOut`** — `new Tone.Gain(0)` created synchronously with other nodes. Acts as the gain-gate wrapper: gain=0 when HARD SYNC is off, ramps to 1 when on.
  2. **Async worklet load** — `rawCtx.audioWorklet.addModule('/hard-sync-worklet.js').then()` runs after node creation. On load: creates `AudioWorkletNode('hard-sync-processor')`, assigns to `n.hardSyncNode`; connects `n.vco2fm → hardSyncNode.parameters.get('slaveFreq')` (additive — FM/envelope modulation on vco2-fm now drives both VCO2.frequency AND the worklet slave, no extra cables needed); connects `hardSyncNode → n.vco2syncOut`; rebuilds jackMap. Race condition guard: `nodesRef.current = null` is set first in cleanup, so any in-flight `.then()` aborts on `if (!nodesRef.current) return`.
  3. **`vco2-sync-in` / `vco2-sync-out` jacks** — added to `buildJackMap`. `vco2-sync-in: { type:'in', dest: n.hardSyncNode ?? null }` (deferred to null before worklet loads; jackMap rebuilt after load). `vco2-sync-out: { type:'out', node: n.vco2syncOut }` (always live; outputs silence until toggle enables gain and worklet connects).
  4. **`updateVcoParams` dual-write** — when `vcoId === 'vco2'` and `n.hardSyncNode` exists, also calls `setTargetAtTime` on `slaveFreq` / `slaveDetune` AudioParams to keep the worklet's base frequency in sync with the FREQ/FINE knobs.
  5. **`setVco2SyncEnabled(enabled)`** — `safeRamp(n.vco2syncOut.gain, enabled ? 1 : 0, 0.01)`. 10ms click-free ramp. Returned from hook.

- `src/components/VoxModular/VoxShell.jsx` — Two additions:
  1. **`VcoModule`** gains `onSyncChange` prop and `syncOn` state. When provided, renders a HARD SYNC selectorGroup (click to toggle, value green when ON) and a second `jackRow` with SYNC↓ (sync-in) and SYNC↑ (sync-out) jacks.
  2. **VCO2 call site** — `onSyncChange={audio.setVco2SyncEnabled}` wired.

**Houdini patch (the "Houdini" sound):**
1. Power ON
2. VCO1: FREQ ≈ 0.3 (E2 range), WAVE = SAW
3. VCO2: FREQ ≈ 0.35, WAVE = SAW, HARD SYNC toggle ON
4. Patch `vco1-saw → vco2-sync-in` (VCO1 is master, VCO2 is slave)
5. Patch `env1-out → vco2-fm` (envelope sweeps slave pitch 0→500Hz above base)
6. Patch `vco2-sync-out → cp3-in1` (synced slave is the audio output)
7. Patch `cp3-out → vcf-in → vca-in → io-in`
8. Patch `seq-gate-out → env1-gate` (sequencer triggers envelope per step)
9. Each note: envelope attack sweeps VCO2 upward while phase-locked to VCO1 → tearing hard sync timbre.

**Gemini plan corrections:**
- `Tone.Signal` / `Tone.Waveform` for sync — architecturally incorrect. Web Audio OscillatorNode has no phase-reset input. AudioWorkletProcessor is the only correct implementation.
- `setTargetAtTime` "for sync modulation performance" — confused the concept; the correct use is the standard `setTargetAtTime` already in `updateVcoParams` for click-free parameter changes.
- Both oscillators in worklet (Gemini's implicit suggestion) — rejected. Slave-only worklet is simpler, keeps VCO2's controls and FM/CV patch infrastructure intact, and doesn't duplicate the master oscillator.
- "SYNC IN overrides internal master routing" — the jack-based system IS the routing; no internal routing needed. Patching VCO1 to SYNC IN IS enabling the sync.

---

### [2026-06-06] Moog Phase 18 — Transcription Engine: Audio-to-Editable-Notes

**Files created:**
- `src/components/Workstation/transcribeAudio.js` — Monophonic pitch detection using `pitchfinder.YIN` (already in the project via `useAutotune.js`). Two-pass algorithm: (1) per-hop-frame (2048-sample window, 512-sample hop) — run YIN with RMS gate (0.01) to skip silence, convert Hz → note name via standard MIDI formula `69 + 12*log2(hz/440)`; (2) merge consecutive same-pitch frames into note events with `startBeat` (relative to region start), `durationBeats`, `velocity` (from peak RMS). Notes shorter than 80 ms are discarded as transients. Pure function, no Tone.js dependency.

**Files modified:**
- `src/components/Workstation/WorkstationShell.jsx` — Imports `transcribeAudio`. In `handleVoxRecord` stop branch: after the audio is decoded to a native `AudioBuffer`, calls `transcribeAudio(nativeBuf, Tone.Transport.bpm.value)`. Transcribed notes replace existing notes for that region via `setNotes(prev => [...prev.filter(n => n.regionId !== regionId), ...newNotes])` — re-recording overwrites the previous transcription. Note objects match the existing Workstation schema: `{ id, regionId, trackId, note, startBeat, durationBeats, velocity }`. Toast message reports detected count with hint to open piano roll.

**What Gemini thought needed building but already existed:**
- NoteEditor component → `RegionEditor.jsx` already provides a full piano roll with note drag/resize
- Data model update → `notes` state `[{ id, regionId, note, startBeat, durationBeats }]` already exists
- MIDI playback → `useWorkstationAudio` already plays notes through the track's synth via `Tone.Part`
- Dual-mode playback → both `Tone.Player` (audio) and `Tone.Part` (notes) run simultaneously on `Tone.Transport`

**"MIDI via Moog engine" mode rejected** — would require tight cross-page audio coupling between the Workstation and Moog. The track's own synth (set in the track instrument selector) plays the transcribed notes, which is the correct Workstation architecture.

**Transcription accuracy notes:** Works best with single-note sequencer patterns (monophonic). Chords, heavy reverb, or multi-VCO detuning produce approximate results. The piano roll allows manual correction.

---

### [2026-06-06] Moog Phase 17 — VoxDAW Workstation Recording Integration

**Scope implemented:** simultaneous page mounting + live Moog→Workstation audio bus + Workstation recorder button. Timeline clip integration is Phase 18+.

**Files modified:**
- `src/Root.js` — Full rewrite. Replaced single-page conditional render with a **visited-based lazy mount** strategy: pages mount on first visit and stay alive in the React tree (audio engines persist). CSS `display: none` hides inactive pages. Uses `useCallback` for stable `navigate` and `getVoxBusNode` references. `voxBusGetterRef` (ref, not state) stores the Moog's bus-node getter without causing Root re-renders.

- `src/components/VoxModular/useVoxAudio.js` — Two additions:
  1. **`n.voxBus = new Tone.Gain(1)`** in node creation block; hardwired `n.seqMasterGate.connect(n.voxBus)` as a dead-end side tap. Not connected to Destination — solely for the Workstation's `Tone.Recorder`.
  2. **`getVoxBusNode()`** (`useCallback`, `[]` deps) — returns `nodesRef.current?.voxBus ?? null`. Available immediately after VoxShell mounts (the node exists from creation, not from `powerOn`).

- `src/components/VoxModular/VoxShell.jsx` — Accepts `onBusReady(getter)` prop. A `useEffect([onBusReady, audio.getVoxBusNode])` registers `() => audio.getVoxBusNode()` with Root.js once on mount.

- `src/components/Workstation/Workstation.jsx` — Accepts and passes `getVoxBusNode` prop through to `WorkstationShell`.

- `src/components/Workstation/WorkstationShell.jsx` — Four additions:
  1. Accepts `getVoxBusNode` prop.
  2. `voxRecording` / `voxRecordSec` state + `voxRecorderRef` / `voxBusNodeRef` / `voxTimerRef` / `voxRecordingRef` refs.
  3. **`handleVoxRecord`** (`useCallback`, `[getVoxBusNode]` dep) — toggle start/stop: calls `getVoxBusNode()`, connects a `Tone.Recorder` to the bus, starts recording + 1-second interval counter. Stop: `recorder.stop()` → Blob → triggers download as `.webm`. Uses `voxRecordingRef` (not `voxRecording` state) inside the callback to avoid stale closures. `setToastMessage` for error states.
  4. Replaces the no-op `●` button with a live `● MOOG` / `■ Ns` toggle button.

**How to use:**
1. Visit Moog Modular, set up a patch, power on. Audio flows through `seqMasterGate → voxBus`.
2. Navigate to Workstation (Moog stays alive, audio continues).
3. Click **● MOOG** in the bottom transport bar. Recording starts (button shows elapsed seconds in red).
4. Click **■ Ns** to stop. A `.webm` audio file downloads automatically.

**Gemini plan corrections:**
- `export const voxGlobalBus = new Tone.Gain(1)` at module level rejected — creates Tone.js nodes before AudioContext initialization. Used `useEffect` node creation instead.
- "Always mount all pages unconditionally" rejected — VoxTool's getUserMedia, Workstation's audio engine, and Moog's Tone.js nodes would all initialize on app load before the user visits those pages. Visited-based lazy mount is correct.
- "VoxPatchContext expose" rejected (7th time).

---

### [2026-06-05] Moog Phase 16 — Studio Reverb Module

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Three additions:
  1. **`n.reverb`** — `new Tone.Freeverb({ roomSize: 0.7, dampening: 3000, wet: 0.0 })` in the `useEffect` node creation block. Uses `Tone.Freeverb` (not Gemini's `Tone.JCReverb`) because `Tone.Freeverb` is already proven in this codebase (VoxTool `arpReverbRef`). `wet: 0.0` on init so patching the reverb in is transparent until the user raises MIX.
  2. **`'reverb-in'` / `'reverb-out'` jacks** — added to `buildJackMap(n)` after VCA jacks. `reverb-in: { type: 'in', dest: n.reverb }`, `reverb-out: { type: 'out', node: n.reverb }`. Same dual-reference pattern as `vcf-in`/`vcf-out`.
  3. **`updateReverbParams({ roomSize, wet })`** — `useCallback`, empty deps, uses `safeRamp` on `n.reverb.roomSize` and `n.reverb.wet`. Returned from hook.

- `src/components/VoxModular/VoxShell.jsx` — Added `ReverbModule` function component co-located in VoxShell.jsx (same pattern as all other modules). State: `roomSize=0.7`, `wet=0.0`. `useEffect([roomSize, wet])` → `onParamUpdate(...)`. Two `VoxKnob` elements (ROOM md, MIX md) + `Jack` pair (`reverb-in`, `reverb-out`). Mounted in Row 2 after `LfoModule`: `<ReverbModule onParamUpdate={audio.updateReverbParams} />`.

- `src/components/VoxModular/VoxShell.module.css` — `.tierRow2` updated from `1.7fr 1.5fr 1fr` to `1.7fr 1.5fr 1fr 0.75fr` to accommodate the fourth module in Row 2.

**Patch path for reverb insert:**
`vca-out → reverb-in` → `reverb-out → io-in` (reverb replaces the direct vca→io connection)

**Gemini plan corrections:**
- `Tone.JCReverb` → `Tone.Freeverb` (proven in this codebase; same parameters, no API risk).
- `useRef(new Tone.Freeverb(...))` at hook call site rejected — moved to `useEffect` node creation block.
- "Expose via VoxPatchContext" rejected — prop-drilled from VoxShell.
- "ReverbModule.jsx" rejected — all modules co-located in VoxShell.jsx.

---

### [2026-06-05] Moog Phase 15 — Reactive LED Feedback

**Files created:**
- `src/components/VoxModular/Led.jsx` — Zero-re-render analog level LED. Props: `getValue` (fn → 0–1), `color` (`'green'`|`'yellow'`|`'red'`), `label` (optional string). `useEffect` starts a `requestAnimationFrame` loop that writes `el.style.opacity = 0.12 + val * 0.88` directly to the DOM ref — zero React state. `will-change: opacity` on the LED element keeps the animation on the GPU compositing layer (no layout/paint cost per frame). Cleanup: `cancelAnimationFrame` on unmount.
- `src/components/VoxModular/Led.module.css` — Single-element LED design. Full glow state (radial gradient + two-layer box-shadow) always in CSS; `opacity` fades between `0.12` (authentic off-state dim dot) and `1.0` (fully lit with ambient glow). Green (ENV activity), yellow (LFO rate), red (master level indicator).

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Three additions:
  1. **4 `Tone.Meter` nodes** added to the `useEffect` node creation block (`lfoMeter`, `env1Meter`, `env2Meter`, `masterMeter`). Each has `normalRange: true` (returns 0–1, not dB) and tuned `smoothing` values: LFO `0.7` (averaged oscillating signal), ENV `0.25` (fast enough to track ADSR shape), master `0.2` (responsive to transients).
  2. **Meter connections** — all dead-end side taps. `n.lfo → n.lfoMeter`; `n.env1 → n.env1Meter`; `n.env2 → n.env2Meter`; `n.vca → n.masterMeter`. Master meter taps from `n.vca` (pre-master Volume) not `n.master` — after the -14 dB master attenuation, levels are too low (~0.07) to produce visible LED activity at default settings; tapping from VCA gives useful signal-present feedback.
  3. **`getMeterValue(id)`** (`useCallback`, empty deps) — looks up `n[${id}Meter]`, calls `.getValue()`, clamps to [0,1] with `isFinite` guard.

- `src/components/VoxModular/VoxShell.jsx` — Four additions:
  1. `useCallback` added to React imports; `Led` imported.
  2. Four stable getter closures created in `VoxShell` via `useCallback(() => audio.getMeterValue(id), [audio.getMeterValue])` — pre-bound so `Led`'s `useEffect` dep array never changes, preventing unnecessary rAF restarts on module re-renders.
  3. `LfoModule`, `EnvelopeModule`, `IoModule` signatures updated to accept `getLedValue` prop. `LfoModule`: LED in knobRow (yellow, before RATE). `EnvelopeModule`: LED in gateBtnRow (green, before GATE label). `IoModule`: LED in knobRow (red, after MASTER, labeled "PEAK").
  4. Stable getters wired at call sites: `getLedValue={getLfoLevel}`, `getLedValue={getEnv1Level}`, `getLedValue={getEnv2Level}`, `getLedValue={getMasterLevel}`.

**Gemini plan corrections:**
- `useRef(new Tone.Meter(...))` at hook call site — same bug documented in phases 3, 8, 9, 11, 13. Moved to `useEffect` node creation block.
- "Open `LfoModule.jsx`" — no such file. All modules co-located in `VoxShell.jsx` (documented since phase 8).
- "Expose via VoxPatchContext" — wrong abstraction rejected every phase. Prop-drilled from VoxShell.
- "`lfo.current.connect(lfoMeter.current)`" — wrong. Nodes at `n.lfo`, not `lfo.current`.
- Master meter tap moved from `n.master` to `n.vca` — at -14 dB master attenuation, `n.master` output is too attenuated for useful LED feedback at default settings.
- Inline arrow prop `() => getMeterValue(id)` rejected — new function reference every render causes LED's `useEffect` to restart. Replaced with stable `useCallback` closures in VoxShell.

---

### [2026-06-05] Moog Phase 14 — Vintage Studio Polish Pass

**Files modified:**
- `src/components/VoxModular/VoxShell.module.css` — Four additions:
  1. **Cabinet vignette + noise grain**: Two new background layers prepended to `.cabinet`'s existing 3-layer gradient. A `radial-gradient` vignette darkens corner/edges to simulate decades of oxidation. A tight 73° `repeating-linear-gradient` noise grain breaks up the smooth digital wood texture. No SVG data URIs or pseudo-elements — gradient layers are zero-overhead and avoid z-index collisions with patch cables (z-index: 50) and `will-change: transform` knobs.
  2. **Faceplate wear overlay**: Added `position: relative` to `.plate` and a `::after` pseudo-element — a subtle `radial-gradient` centered at 50% 42% (where main knobs sit) at ~2.5% white opacity. Simulates oil from thousands of finger turns wearing down the powder coat. `pointer-events: none` keeps all interactions intact.
  3. **`@keyframes flicker`**: 7-keyframe opacity oscillation (0.85–1.0 range) over a 5.3s loop. Keyframe positions are irregular to avoid a mechanical rhythm.
  4. **`.powerLamp` / `.powerLampOn`**: 10px jewel indicator light (dark red when off; bright red radial-gradient with 3-layer red glow when on). `.powerLampOn` applies `flicker` animation. Glow uses three stacked `box-shadow` layers at 6/16/30px blur to simulate lamp light bleeding onto the surrounding faceplate.

- `src/components/VoxModular/VoxShell.jsx` — Added `<div className={styles.powerLamp} …/>` sibling to `<PowerSwitch>` inside `IoModule`'s `.switchRow`. Class list toggles `powerLampOn` based on `isPowered` prop (already available in scope).

- `src/components/VoxModular/Oscilloscope.module.css` — Three additions:
  1. `position: relative` on `.screen` — anchors the `::after` scanline overlay.
  2. Curved screen vignette via `radial-gradient` prepended to `.screen`'s background stack — sits behind the canvas but shows through cleared transparent pixels, darkening the corners to simulate CRT tube curvature.
  3. `.screen::after` — `repeating-linear-gradient` scanlines (1px dark / 2px transparent, 14% opacity, `pointer-events: none`). Paints above the canvas as a final CRT layer without affecting waveform interaction.
  4. Phosphor ambient glow added to `box-shadow` — `0 0 14px rgba(80, 180, 120, 0.30)` simulates green phosphor light bleeding onto the surrounding dark metal faceplate.

**Gemini plan corrections:**
- SVG data-URI noise texture rejected — gradient-layer approach achieves equivalent grain with zero encoding overhead and cleaner CSS.
- Pseudo-element vignette on `.cabinet` rejected — avoids z-index collisions with `PatchCableOverlay` (z:50) and `will-change: transform` stacking contexts on knobs. Background gradient is the correct containment boundary.
- Two oscilloscope pseudo-elements reduced to one — the curved-screen vignette belongs in the background stack (shows through transparent canvas), not a `::before`.

---

### [2026-06-05] Moog Phase 13 — 953 Keyboard Controller

**Files created:**
- `src/components/VoxModular/KeyboardModule.jsx` — playable 3-octave keyboard (C3–B5, 21 white + 15 black keys). Registers `kbd-pitch-out` and `kbd-gate-out` jacks via `VoxPatchContext` so patch cables connect them to the rest of the rack. Pointer events (single shared handler using `data-note-name`/`data-note-hz` attributes to avoid per-key closures) + window-level `pointerup` for reliable note-off on mouse-leave. Computer keyboard support: A W S E D F T G Y H U J K plays C4–C5. Note labels at each C key; computer shortcut hint on the key faces.
- `src/components/VoxModular/KeyboardModule.module.css` — hardware-literal CSS. Walnut control strip matching the cabinet aesthetic; ivory white keys with `border-box` layout (28px each, shared left borders, bottom rounding); ebony black keys (`position:absolute`, 17px wide, z-index 2); pressed state via `transform: translateY(2px)` and darkened gradient; `drop-shadow` filter on the key bed for depth.

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Four changes:
  1. **`kbdPitchOut`** Tone.Signal (init=SEQ_HZ_MIN) added to node creation; `kbd-pitch-out` jack added to jackMap; `kbd-gate-out` added as `{ isGate: true }` output.
  2. **`gateActionsRef` refactor** — rekeyed from `toJackId` to the full cable key (`"fromId→toId"`). Fixes a collision: if both `seq-gate-out` and `kbd-gate-out` connect to the same env jack, the second `set()` now uses a different key and neither overwrites the other. The sequencer loop now filters by `fromId === 'seq-gate-out'`; `updateKeyboard` filters by `'kbd-gate-out'`.
  3. **`connect()` / `disconnect()`** updated for the new gate key format.
  4. **`updateKeyboard(hz, isGateDown)`** — `kbdPitchOut.setValueAtTime(hz, Tone.now())` + iterate gate map (kbd-only) and `triggerAttack`/`triggerRelease`.
- `src/components/VoxModular/VoxShell.jsx` — imported `KeyboardModule`; rendered below `.rack` inside `.cabinet` (inside the `VoxPatchProvider` so jacks can register, and inside the `PatchCableOverlay` z-index so cables reach keyboard jacks).

**Gemini corrections:**
- `useRef(new Tone.Signal(0))` at hook call site — nodes must be inside `useEffect`. Same bug as Phases 3, 8, 11, and the scaler phase.
- "New `vco?-pitch-in` jacks" — unnecessary. `vco?-cv` already goes direct-to-frequency (previous CV scaling fix intentionally kept it as a bypass path for Hz-range sources). Keyboard patches there.
- "Expose via VoxPatchContext" — rejected in every prior phase. Gate routing via `gateActionsRef` + `connect()`/`disconnect()`.

---

### [2026-06-04] Moog Phase 9 — 960 Sequential Controller

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Five changes:
  1. **`Tone.Signal seqPitchOut`** added to node creation block; exposed via `seq-pitch-out` jack (type `out`). Patch to any VCO `cv-in` for pitch control — outputs Hz in the C1–C6 range (same scale as the VCO FREQ knob; set VCO FREQ to minimum for pure sequencer pitch control).
  2. **`Tone.Loop`** created at node-init time (not in `powerOn`) for correct Tone.js lifecycle. Fires every `'8n'` on `Tone.Transport`. Loop callback: advances `seqCurrentStepRef` (0–7), calls `n.seqPitchOut.setValueAtTime(hz, time)` for sample-accurate pitch, triggers/releases connected envelopes at 80% gate width, and calls `seqStepCbRef.current(idx)` for DOM-direct LED animation.
  3. **Gate routing** — `env1-gate` / `env2-gate` jacks upgraded from deferred `dest:null` to `{ isGate:true, envId }`. `seq-gate-out` is `{ type:'out', isGate:true }`. `connect()` detects the `isGate` pair and registers the env in `gateActionsRef` (Map). `disconnect()` removes from the map. Programmatic `triggerAttack/Release` — `Tone.Envelope` has no CV-driveable AudioParam for gating.
  4. **Transport lifecycle** — `powerOn` calls `Tone.Transport.start()` + `seqLoop.start(0)`, resets `seqCurrentStepRef=-1` so first tick lands on step 0. `powerOff` calls `seqLoop.stop()`, `Tone.Transport.stop()`, fires `seqStepCbRef(-1)` to clear LEDs.
  5. **New exports**: `setTempo(bpm)` (ramps `Transport.bpm`), `updateSequencerSteps(steps[])` (writes `seqStepsRef` — zero React state), `setSeqStepCallback(fn|null)` (registers LED callback).

- `src/components/VoxModular/VoxShell.jsx` — Added `SequencerModule` component (replaces `SequencerReservedPanel`). State: `steps[]` (8×`{voltage,gate}`), `tempo` (20–300 BPM). Tempo knob → `setTempoState` → `onTempoChange(bpm)` via `useEffect`. Steps → `onStepsChange(steps)` via `useEffect`. Step callback registered via `useEffect([onSetCallback])` — writes a DOM-mutation closure into `seqStepCbRef`; uses `ledRefs` array and `classList.add/remove` for zero re-render LED animation. Gate toggles are React state (click → `setSteps`) since they're discrete user actions, not audio-hot-path. Row 4 now uses `<SequencerModule>` + `<IoModule>`.

- `src/components/VoxModular/VoxShell.module.css` — Updated `tierRow4` to `3.5fr 1fr` (sequencer takes most of the row). Added `.seqLayout`, `.seqCtrl`, `.seqBpmDisplay`, `.seqSteps`, `.seqStep`, `.seqLed`, `.seqLedActive`, `.seqGateBtn`, `.seqGateOn`.

**Gemini corrections:**
- "Look up connected jacks in VoxPatchContext" — the audio hook has no context access. Gate routing uses `gateActionsRef` populated by the existing `connect()/disconnect()` pair.
- "Instantiate `Tone.Signal` at hook call site" — creates node during render, outside lifecycle. Moved to the `useEffect` node creation block alongside all other nodes.
- "`Tone.Transport.start()` inside powerOn" — correct for the Moog page (separate route, only one page mounted at a time). Confirmed safe per ARCHITECTURE.md Tone.Transport coordination note.
- Gemini proposed `useRef(new Tone.Loop(...))` at hook call site — same lifecycle issue as the Signal. Moved inside `useEffect`.

---

### [2026-06-04] Layout & Visual Fixes — Viewport Fit, Wood Removal, Screw Positioning

**Files modified:**
- `src/components/VoxModular/VoxShell.module.css` — Three rounds of layout fixes:
  1. **Wood between rows removed**: `.tier` stripped of all walnut `background`, `border-radius`, `padding`, and `box-shadow` rings — now a plain transparent grid. `.rack` gets `background: #0a0908` (dark metal) and `gap: 2px`; the 2px gap shows as a thin rack rail between rows. Walnut now visible only at the outer `.cabinet` padding edges (reduced to `8px 10px 10px`). All internal spacing condensed: `.plate` padding `10px 13px 9px → 10px`, gap `7px → 5px`; `.plateBody` gap `6px → 4px`; `.knobRow/switchRow/selectorRow/jackRow/gateBtnRow` gaps and paddings reduced 2–4px each.
  2. **Screw overlap fixed**: Screws reduced to `7px × 7px`, positioned at `top/bottom: 2px, left/right: 2px` — corner of each screw reaches 9px from edge. Plate `padding: 10px` (all sides) ensures content starts at 10px — 1px clearance. Phillips cross arms reduced to 4px width/height.
  3. **`flex-shrink: 0` on `.cabinet`**: Prevents flexbox from shrinking the cabinet before `fit()` measures it, which was causing `el.offsetHeight` to return the shell height (not the cabinet's true content height), resulting in `scale = 1` and unscaled overflow.

- `src/components/VoxModular/VoxShell.jsx` — `fit()` function overhauled:
  - Resets both `transform` and `marginBottom` before measuring so natural dimensions are always accurate.
  - Applies `marginBottom: Math.round(natH * (scale - 1))` (negative) after scaling — collapses the layout footprint left by `transform: scale()` (which is visual-only) so the flex container never exceeds `100vh`.
  - Added `ResizeObserver` on the cabinet alongside the `window.resize` listener — re-fires `fit()` if cabinet height settles after mount (font load, CSS cascade, etc.).

---

### [2026-06-04] Moog Phase 11 — Retro Oscilloscope Visualization

**Files created:**
- `src/components/VoxModular/Oscilloscope.jsx` — Zero-re-render canvas component. Receives `getData` prop (the `getOscilloscopeData` callback from `useVoxAudio`). `useEffect` starts a `requestAnimationFrame` loop that clears the canvas, calls `getData()`, then draws the waveform. Y-mapping: `(1 - sample) / 2 * H` maps +1→top, -1→bottom, 0→centre. Draws a flat centre line when `getData` returns null (pre-powerOn). Trace: `strokeStyle='#5DCAA5'` (VoxDAW accent mint), `lineWidth=1.5`, `shadowBlur=6` for phosphor glow. Shadow reset after each stroke to prevent bleed. `cancelAnimationFrame` on cleanup. Canvas fixed at 200×64 px.
- `src/components/VoxModular/Oscilloscope.module.css` — CRT screen aesthetic: dark `#060e08` background, two-layer `repeating-linear-gradient` grid (8px horizontal divisions, 20px vertical divisions in dim green `rgba(80,180,120,0.10)`). Layered `box-shadow` for bezel recess and outer dark border.

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Added `n.analyser = new Tone.Analyser('waveform', 512)` to the node creation block; connected via `n.master.connect(n.analyser)` (dead-end side tap — does not affect master→Destination path). `analyser` disposed in cleanup via the existing `Object.values(n).forEach(node => node.dispose())`. Added `getOscilloscopeData()` (`useCallback`, empty deps) that returns `n.analyser.getValue()` (Float32Array of 512 samples in [-1, 1]) or null.
- `src/components/VoxModular/VoxShell.jsx` — Imported `Oscilloscope`. Added `getOscData` prop to `IoModule`; rendered `<Oscilloscope getData={getOscData} />` at top of `.plateBody`. Wired at call site: `getOscData={audio.getOscilloscopeData}`.

**Gemini corrections:**
- `useRef(new Tone.Analyser(...))` at the hook call site creates the node during render, outside any lifecycle. Moved to the `useEffect` node creation block alongside all other nodes — correct lifecycle management.
- No `VoxPatchContext` — same correction as every previous phase. Prop-drill: `VoxShell → IoModule → Oscilloscope`.

---

### [2026-06-04] Moog Phase 10 — Master I/O & True Modular Routing

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Four changes:
  1. **CP3 internal wiring moved to `useEffect` (node creation)**: `cp3ch1-4 → cp3bus` now connects synchronously at node creation time. These are CP3's internal fixed architecture (channels always sum to bus), not "training wheels" — moved out of `powerOn` where they had a redundant `hardwiredRef` guard. `hardwiredRef` ref deleted.
  2. **VCA → Master hardwire removed from `powerOn`**: Audio no longer reaches the destination automatically. The user must patch `vca-out → io-in` (or any source → `io-in`) for sound to exit. True modular routing.
  3. **`io-in` jack added to `buildJackMap`**: `{ type: 'in', dest: n.master }` — replaces the former `io-spkr-out: { type: 'in', dest: null }`. Patching any source to `io-in` connects it to the `Tone.Volume` master node → Destination.
  4. **`updateIoParams({ volume })`** added (useCallback, empty deps): maps `volume` (0–1) linearly to -60 dB to +6 dB (`-60 + volume * 66`); uses `safeRamp` on `n.master.volume`. At default `volume=0.75`: ≈ -10.5 dB. Master `Tone.Volume` init changed from -12 → -14 dB (matches 0.7 knob default more closely).
- `src/components/VoxModular/VoxShell.jsx` — `IoModule`: added `onParamUpdate` prop; `useEffect([masterVol])` → `onParamUpdate({ volume: masterVol })`; jack renamed `io-spkr-out` → `io-in` with label "IN". Wired at call site with `onParamUpdate={audio.updateIoParams}`.

**Gemini corrections:**
- CP3 internal wires are NOT training wheels — they're the mixer's fixed internal architecture. They were correctly kept, just moved to the right location (node creation, not `powerOn`).
- VCA→Master WAS a training wheel and is correctly removed.
- No `VoxPatchContext` — same correction as every previous phase.
- `safeRamp` used for master volume — consistent with the [0, 0] RangeError fix.

---

### [2026-06-04] Bug Fix — Tone.js rampTo RangeError [0, 0] (`useVoxAudio.js`)

**Root cause:** `Param.rampTo()` calls Tone.js's `assertRange(value, param.minValue, param.maxValue)`. When the AudioContext is **suspended** (before `powerOn()`), AudioParams report `minValue = maxValue = 0`, so any call to `rampTo` throws `RangeError: Value must be within [0, 0], got: 1e-7`. All module `useEffect` hooks fire on mount before POWER is clicked, which was calling `updateVcoParams`, `updateVcfParams`, etc. into a suspended context. Secondary issue: `resonance=0.0 → Q=0`, which Tone.js substitutes as `1e-7` for exponential ramps, hitting the same validation.

**Fix (`useVoxAudio.js` only):** Added module-level `safeRamp(param, value, rampTime)` — uses `.rampTo()` when `Tone.context.state === 'running'`, direct `.value =` assignment otherwise. `.value` is always valid regardless of context state and pre-initialises the params so they are correct the moment `powerOn()` resumes the AudioContext. Replaced all 7 `.rampTo()` calls in `updateVcoParams`, `updateVcfParams`, `updateVcaParams`, and `updateLfoParams` with `safeRamp()`. Added `Math.max(0.001, resonance * 20)` floor on VCF Q — Q=0 fails exponential ramp validation even in a running context.

**Gemini plan corrections:** Jack IDs were already in sync (no audit needed). The `VoxPatchContext connect()` null guards already existed. The jack map multi-waveform routing was already correct. Only the `rampTo` crash was real.

---

### [2026-06-03] Moog Phase 8 — LFO Audio Wiring

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Added `updateLfoParams({ rate, depth, type })` (useCallback, empty deps). Maps `rate` (0–1) exponentially to 0.1–30 Hz via `0.1 * Math.pow(300, rate)` and calls `n.lfo.frequency.rampTo(hz, 0.05)`. Maps `depth` (0–1) directly to `n.lfo.amplitude.rampTo(depth, 0.05)` — the LFO amplitude scales the ±1 output swing. Sets `n.lfo.type = type` for UI-driven waveform default (cable connections still override waveform at connect-time via `from.waveform` in `connect()`). Returned from hook.
- `src/components/VoxModular/VoxShell.jsx` — Rewrote `LfoModule` in-place (same file, same pattern as all other modules). State: `rate=0.3`, `depth=0.5`, `waveType='sine'`. `useEffect` on all three calls `onParamUpdate({ rate, depth, type: waveType })`. Added click-to-cycle WAVE selector using existing `.selectorRow`/`.selectorGroup` CSS (consistent with VCO Phase 4). Renamed "LEVEL" knob → "DEPTH" (correct terminology for LFO modulation amount). SYNC toggle remains visual-only (audio SYNC is future work). Wired at call site: `<LfoModule onParamUpdate={audio.updateLfoParams} />`.

**Gemini corrections:**
- `Tone.LFO` was already instantiated in Phase 3 (`n.lfo`) and already started in `powerOn` — Gemini's "instantiate and start immediately" would have created a duplicate.
- Jack map already has 4 waveform output jacks (`lfo-sin/tri/sqr/saw`) — Gemini's proposed single `"lfo-out"` jack would be worse; the 4-jack design is authentic to the Moog hardware and cable-connects already set waveform.
- No separate `LfoModule.jsx` file — all modules are co-located in `VoxShell.jsx`, and that pattern is correct.
- No `VoxPatchContext` — same correction as all previous phases.
- Wave selector uses existing CSS (`.selectorRow`/`.selectorGroup`) from Phase 4 — zero new CSS needed.

---

### [2026-06-03] Moog Phase 6 — Envelope & VCA Wiring

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Added three new functions, all `useCallback` with `[]` deps:
  - `updateEnvParams(envId, { attack, decay, sustain, release })` — looks up `nodesRef.current[envId]` (env1/env2, both `Tone.Envelope`); maps A/D/R exponentially `0.01 * Math.pow(1000, v)` (0.01s–10s) and sustain linearly (0–1); writes directly to `env.attack/decay/sustain/release` properties (no rampTo on time params — Tone.Envelope properties are not AudioParams).
  - `triggerGate(envId, isDown)` — calls `env.triggerAttack()` or `env.triggerRelease()` on the named envelope. Works with `Tone.Envelope` (CV source) — when patched via cable `env1-out → vca-cv`, the Web Audio additive connection gates the VCA gain. The VCA GAIN knob sets the bias (initial gain); set GAIN=0 for full envelope gating.
  - `updateVcaParams({ gain })` — ramps `n.vca.gain.rampTo(gain, 0.05)` (linear 0–1); VCA is `Tone.Gain`, gain is an AudioParam.
  - Returned all five new functions alongside existing ones.
- `src/components/VoxModular/VoxShell.jsx` — `VcaModule`: added `onParamUpdate` prop, `useEffect([gain])` → `onParamUpdate({ gain })`; ENV AMT visual-only. `EnvelopeModule`: added `onParamUpdate` and `onGate` props; `useEffect([attack,decay,sustain,release])` → `onParamUpdate(envId, {...})`; added GATE pushbutton (`onMouseDown/Up/Leave` → `onGate(envId, bool)`, mouse-leave prevents stuck notes). All three wired in `VoxShell`.
- `src/components/VoxModular/VoxShell.module.css` — Added `.gateBtnRow`, `.gateBtnLabel`, `.gateBtn` — round (22px) deep-red vintage pushbutton with radial-gradient face, embossed ring shadow, press animation (`translateY(2px) scale(0.94)`), hover glow.

**Gemini corrections:**
- `Tone.Envelope` ≠ `Tone.AmplitudeEnvelope` — Gemini assumed the latter, but Phase 3 instantiated `Tone.Envelope` (CV source). `triggerAttack/Release` still works on `Tone.Envelope`; it outputs a 0–1 signal that adds to `vca.gain` when patched. VCA GAIN knob documented as "initial gain / bias" — this is authentic Moog hardware behavior (the original 902 VCA had an INITIAL GAIN control).
- ADSR time params are Envelope properties, not AudioParams — no `.rampTo()`, direct property assignment.
- No `VoxPatchContext` changes — same wrong abstraction as Phases 4 and 5. Prop-drilled from `VoxShell`.
- VCA gain kept linear 0–1 (not dB conversion) — `Tone.Gain.gain` is a linear AudioParam; direct mapping is correct and avoids unnecessary complexity.

---

### [2026-06-03] Moog Phase 5 — VCF Panel Wiring

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Added `updateVcfParams({ cutoff, resonance })` (useCallback, empty deps). Maps `cutoff` (0–1) exponentially to 20 Hz–20 kHz via `20 * Math.pow(1000, cutoff)` and calls `n.vcf.frequency.rampTo(hz, 0.05)`. Maps `resonance` (0–1) to Q 0–20 and calls `n.vcf.Q.rampTo(q, 0.05)`. Also corrected VCF init frequency from 2000 Hz → 20000 Hz to match the knob's fully-open default of `cutoffBase=1.0` — prevents UI/audio desync on first load. Returned from the hook.
- `src/components/VoxModular/VoxShell.jsx` — Added `onParamUpdate` prop to `VcfModule`. Fixed defaults: `cutoff=1.0` (fully open, matching 20 kHz init), `res=0.0`, `kbd=0.0`. Added `useEffect([cutoff, res, onParamUpdate])` that calls `onParamUpdate({ cutoff, resonance: res })`. ENV AMT and KBD knobs remain visual-only state (Phase 6 will wire them). Wired `<VcfModule onParamUpdate={audio.updateVcfParams} />` in VoxShell.

**Gemini corrections:**
- Rejected exposing `updateVcfParams` through `VoxPatchContext` — same wrong abstraction as Phase 4. Prop-drilling from `VoxShell` is correct.
- `vcf.current` in Gemini's description was wrong — node lives at `nodesRef.current.vcf`.
- No `KnobPlaceholder` replacements needed — Phase 2 had already installed `VoxKnob` on all VCF controls.
- Fixed VCF node init frequency to 20000 Hz to match the UI default — Gemini's plan left an implicit init/UI mismatch.

---

### [2026-06-03] Moog Phase 4 — VCO Panel Wiring

**Files modified:**
- `src/components/VoxModular/useVoxAudio.js` — Added `updateVcoParams(vcoId, { hz, detune, type })` (useCallback, empty deps). Looks up `nodesRef.current[vcoId]` (vco1/vco2/vco3); calls `vco.frequency.rampTo(hz, 0.05)`, `vco.detune.rampTo(detune, 0.05)`, and `vco.type = type` for each provided field. Returned from the hook.
- `src/components/VoxModular/VoxShell.jsx` — Rewrote `VcoModule`. Replaced the continuous `wave` knob (wrong for a discrete waveform selection) and the static `ToggleSwitch` pairs with click-to-cycle selectors. State: `freqBase` (0–1, default 0.5), `fineTune` (0–1, VCO2=0.52/VCO3=0.48 for built-in analog detuning), `waveType` (string, default 'sawtooth'), `rangeOctave` (int -2..+2, default 0). `useEffect` on all four: exponential Hz map (C1=32.703 Hz → C6=1046.502 Hz), `rangeOctave` octave multiplier, `fineTune` → ±100 cents, calls `onParamUpdate`. `VcoModule` receives `onParamUpdate` prop (prop-drilled from VoxShell, not via VoxPatchContext which owns cable state only). All three VcoModules wired: `onParamUpdate={audio.updateVcoParams}`.
- `src/components/VoxModular/VoxShell.module.css` — Added `.selectorRow`, `.selectorGroup`, `.selectorLabel`, `.selectorValue` styles: inset dark display pill, hover/active accent, hardware-literal palette. Removed duplicate Phase 3 entry from Future Phases.

**Gemini corrections:**
- Rejected exposing `updateVcoParams` through `VoxPatchContext` — that context owns cable routing, not audio control. Prop-drilling from `VoxShell` is the correct and simpler path.
- `vco.current` in Gemini's description was wrong — nodes live at `nodesRef.current[vcoId]`.
- Replaced the continuous WAVE knob with a click-to-cycle selector — a 0–1 knob cannot map meaningfully to discrete waveform types.

---

### [2026-06-02] Moog Phase 3 — Audio Architecture & Patch Bridge

**Files created:**
- `src/components/VoxModular/useVoxAudio.js` — Tone.js audio hook. 15 nodes created in `useEffect([], [])`, disposed on unmount: `vco1/2/3` (Tone.Oscillator), `noiseW/P` (Tone.Noise), `cp3ch1–ch4` (Tone.Gain 0.8), `cp3bus` (Tone.Gain 0.7), `vcf` (Tone.Filter lowpass rolloff -24), `vca` (Tone.Gain 1.0), `env1/2` (Tone.Envelope), `lfo` (Tone.LFO), `master` (Tone.Volume -12 dB → Destination). `buildJackMap(n)` maps all 52 jack IDs to `{type:'out', node, waveform?}` or `{type:'in', dest}` port descriptors; deferred jacks have `dest: null` (silently no-op on connect). `powerOn()`: `await Tone.start()`, starts VCOs/noise/LFO, hardwires cp3ch1–4→cp3bus and vca→master (once only via `hardwiredRef`). `powerOff()`: stops sources. `connect(fromId, toId)`: sets VCO/LFO waveform if `from.waveform`, calls `from.node.connect(to.dest)`. `disconnect`: tracks connections in a Map, calls `node.disconnect(dest)`.

**Files modified:**
- `src/components/VoxModular/VoxPatchContext.jsx` — Added `onCableAdded`/`onCableRemoved` callback props to `VoxPatchProvider` (stored in refs — never in useCallback deps). Added `cableSetRef` (Set of `"fromId→toId"` strings) for synchronous O(1) duplicate detection. Added `cablesRef` (mirror of cables state) for synchronous cable lookup in `removeCable`. Added `setCables` wrapper that keeps `cablesRef` in sync. Audio bridge callbacks called OUTSIDE setState updaters to avoid React purity violations.
- `src/components/VoxModular/VoxShell.jsx` — Added `import useVoxAudio`. Added `PowerSwitch` component (reuses `.toggle`/`.toggleLever` CSS, lever turns green on `isPowered`). Added `IoModule` component (plate header "I/O", POWER toggle, MASTER VOL knob, SPKR jack). `VoxShell` now calls `const audio = useVoxAudio()` and passes `onCableAdded={audio.connect}` / `onCableRemoved={audio.disconnect}` to `<VoxPatchProvider>`. Row 4 second panel replaced with `<IoModule isPowered={audio.isPowered} onPower={audio.powerOn} />`.

**How to hear audio (Phase 3 workflow):**
1. Click POWER (I/O module, Row 4) — `Tone.start()` resumes AudioContext; VCOs drone at 220 Hz
2. Draw cable `vco1-saw` → `cp3-in1` → VCO1 waveform set to sawtooth, connects to CP3 ch1
3. Draw cable `cp3-out` → `vcf-in` → CP3 bus to VCF
4. Draw cable `vcf-out` → `vca-in` → VCF to VCA (hardwired VCA→Master→Destination on powerOn)
5. Hear filtered sawtooth wave through speakers

---

### [2026-06-02] Moog Phase 7 — Visual Patch Cable Simulation

**Files created:**
- `src/components/VoxModular/VoxPatchContext.jsx` — React Context. `cables` state (`[{id,fromJackId,toJackId,color}]`); `jackRefs` mutable Map (id→HTMLElement, no re-renders on registration); `dragRef` (`{active,fromJackId,color}`). Functions: `registerJack/unregisterJack`, `startDrag` (pre-assigns cable color from 6-color vintage palette), `completeDrag` (deduplicates, advances color index), `cancelDrag`, `removeCable`. All callbacks have empty deps (only touch refs + stable `setCables`).
- `src/components/VoxModular/PatchCableOverlay.jsx` — SVG `position:absolute; inset:0; overflow:visible; z-index:50`. `getSvgCoords` divides `getBoundingClientRect` screen-space deltas by `svgRect.width / svgEl.offsetWidth` to correctly handle `transform:scale()` on the cabinet parent. `cablePath` computes cubic bezier drooping downward (`drop = max(50, min(|dy|×0.4+65, 180))`). Committed cables rendered as `<path>` with `pointerEvents="stroke"` + drop-shadow filter; click removes cable. Active drag path updated imperatively via `setAttribute('d',...)` — zero React re-renders during drag. Window `mousemove`/`mouseup` always attached (early-exit when `dragRef.current.active === false`). Drop detection: `document.elementFromPoint` → ancestor walk for `data-jack-id`. `justEndedRef` prevents accidental cable removal on drag release. `useReducer` forceUpdate on `window.resize` repositions committed cables.
- `src/components/VoxModular/PatchCableOverlay.module.css` — minimal overlay positioning.

**Files modified:**
- `src/components/VoxModular/VoxShell.jsx` — `Jack` upgraded: `useRef`+`useEffect` for DOM registration, `data-jack-id` attribute, `cursor:crosshair`, `onMouseDown` → `startDrag`. All 52 jacks given unique IDs (VCO1-3: `vco{n}-{cv/fm/sin/tri/saw/sqr}`; Noise: `noise-{wht/pnk}`; CP3: `cp3-{in1-4/out}`; VCF: `vcf-{in/cv1/cv2/env/out}`; LFO: `lfo-{sync/sin/tri/sqr/saw}`; VCA: `vca-{in/cv/out}`; ENV1/2: `env{1|2}-{gate/trig/out}`; Mult: `mult-{a|b}{1-4}`). `VcoModule` derives prefix from `number` prop; `EnvelopeModule` derives from `label` via `.toLowerCase().replace(/\s+/g,'')`. Wrapped in `<VoxPatchProvider>` + `<PatchCableOverlay />` added as first child of `.cabinet`.
- `src/components/VoxModular/VoxShell.module.css` — `position: relative` added to `.cabinet` to anchor the overlay.

**Audio wiring deferred** to "Moog Phase 7 (audio wiring)" future phase, which requires Phase 3 first.

---

### [2026-06-02] Moog Phase 1.6 — Photorealistic UI Overhaul

**Files modified:**
- `src/components/VoxModular/VoxShell.module.css` — four targeted visual improvements: **(1) Multi-cabinet layout**: `.rack` is now a gap-only spacer (`gap: 14px`, no background); each `.tier` carries its own walnut `repeating-linear-gradient` background, `border-radius: 6px`, `padding: 6px 10px 8px`, and cabinet `box-shadow` with `inset 0 2px 10px rgba(0,0,0,0.80)` to simulate modules recessed into wood. The outer `.cabinet` is intentionally darker/more muted so each tier reads as its own cabinet unit. **(2) Faceplates**: base color darkened to `#141312`, added `border-right: 1px solid #1c1a18` for clean module edge definition. **(3) Typography**: `plateTitle` bumped to `#cec5a2` (more ivory/cream, matches vintage silkscreen) and `multBankLabel` updated to match. **(4) Jacks**: size 16→18px, ring warmed to `#888078`, thicker `border: 2.5px`, added `inset 0 1px 0 rgba(168,162,150,0.32)` top-edge ring highlight. Screws: slightly brighter face highlight.
- `src/components/VoxModular/VoxShell.jsx` — removed 3 × `<TierSep />` (spacing now handled by `gap: 14px` on `.rack`).

**Gemini directives rejected:**
- Layout restructuring (Row 1–4 signal-flow order is correct; Phase 1.5 work preserved)
- 960 Sequencer 3×8 placeholder (Phase 9; building throw-away UI now is scope creep)
- "Fixed Filter Bank" placeholder (not in VOX_ARCHITECTURE.md, no signal-flow definition)
- Complete knob redesign ("black fluted skirts" — Phase 1c silver aesthetic is correct and verified)

---

### [2026-06-02] Moog Phase 2 — Tactile Knob Component

**Files created:**
- `src/components/VoxModular/VoxKnob.jsx` — fully controlled knob component. Props: `value` (0–1), `onChange`, `label`, `size` (xl/lg/md/sm), `defaultValue`. CSS rotation maps value → −135° to +135° (270° travel). Drag: `mousedown` captures `startY` + `startValue` via closure; `mousemove` on `window` computes `startValue + (startY − currentY) / range` where range is 100px normal / 400px with Shift held (4× fine mode). `mouseup` cleans up listeners + restores cursor. `dblclick` fires `onChange(defaultValue)`. `will-change: transform` on knob body for GPU compositing.
- `src/components/VoxModular/VoxKnob.module.css` — complete knob CSS: silver radial-gradient face, dark indicator line (`.knobCap`), fixed scale tick marks (`.knobScale`/`.tickArm`/`.tickLine`/`.tickMajor`/`.tickNum`). `cursor: ns-resize`, `user-select: none`, `touch-action: none` on knob body.

**Files modified:**
- `src/components/VoxModular/VoxShell.jsx` — removed `KnobPlaceholder`, `KnobScale`, `TICK_COUNT/MIN_ANGLE/MAX_ANGLE` (all moved to `VoxKnob.jsx`). Added `import { useState }` + `import VoxKnob`. Each module component now owns local `useState` for its knob values (`VcoModule` freq/fine/wave; `Cp3MixerModule` ch1–ch4/master; `VcfModule` cutoff/res/envAmt/kbd; `LfoModule` rate/level; `VcaModule` gain/envAmt; `EnvelopeModule` attack/decay/sustain/release; `NoiseModule` level). **Phase 3 must lift this local state up to `VoxShell` and convert to refs for audio wiring.**

---

### [2026-06-02] Moog Phase 1.5 — Massive Visual Expansion (4-Tier Rack)

**Files modified:**
- `src/components/VoxModular/VoxShell.jsx` — added 5 new module components: `NoiseModule` (LEVEL knob + WHITE/PINK jacks), `Cp3MixerModule` (4× CH sm knobs + MASTER lg + 5 jacks), `LfoModule` (RATE/LEVEL knobs + SYNC toggle + 5 output jacks), `MultiplesModule` (2× bank-of-4 vertical jack columns, no knobs), `SequencerReservedPanel` (blank + 960 SEQUENCER label). Reorganized from 3-tier to 4-tier rack: Row 1 (VCO×3 + Noise), Row 2 (CP3 + VCF + LFO), Row 3 (VCA + ENV×2 + Multiples), Row 4 (two Sequencer reserved blanks).
- `src/components/VoxModular/VoxShell.module.css` — thickened walnut cabinet (padding 12→16px vertical, 20→28px horizontal; triple-ring box-shadow 3/6/8px vs old 2/4px); added diagonal micro-texture to `.plate` via two `repeating-linear-gradient` overlays at 118° and 208° (simulates stamped metal); strengthened directional knob drop shadow (6px/18px + 10px/28px ambient vs old 5px/14px); strengthened jack drop shadow (3px/8px); replaced `.tierVco/.tierFilt/.tierEnv` with `.tierRow1–4` grid classes; added `.multiplesGrid`/`.multBank`/`.multBankLabel` for Multiples layout; added `.blankSub` for SequencerReservedPanel.
- `src/components/VoxModular/VOX_ARCHITECTURE.md` — added §7 CP3 Mixer, §8 Noise Generator, §9 Multiples specs. Former §7 I/O renumbered to §10. Updated implementation roadmap to include Phase 1.5 ✅ and Phases 8a/8b.
- `src/components/VoxModular/VOX_PLAN.md` — this log entry; updated Phase 8 note to reflect visual is done; added Phase 8a (CP3 wiring) and Phase 8b (Noise wiring).

---

### [2026-05-28] Moog Phase 1c — Knob Silver Redesign + Scale Marks

**Files modified:**
- `src/components/VoxModular/VoxShell.jsx` — added `KnobScale` component (11 tick marks, 270° arc, −135° to +135°). `KnobPlaceholder` now wraps knob in `.knobWrap` alongside `<KnobScale>`. Numbers (0 / 5 / 10) shown on `xl` + `lg` sizes only; counter-rotated inline so they stay upright at all arc positions.
- `src/components/VoxModular/VoxShell.module.css` — complete knob and jack visual overhaul.

**Knob changes:**
- Top face: three-layer radial gradient — sharp specular highlight ellipse (top-left, simulating studio lamp) + warm secondary bounce + `#d8d5ce → #464640` silver-to-pewter base. Indicator line inverted to dark `#1a1a18` for contrast against silver.
- Skirt ring: `box-shadow` layers `0 0 0 2px #141414 / 0 0 0 4px #888880 / 0 0 0 5px #1a1a18` — dark gap → brushed silver ring → outer edge.
- `.knobWrap` sizing: 76/62/48/38px for xl/lg/md/sm — contains both the knob and the scale ring.

**Scale marks:**
- 11 `tickArm` divs rotating around `transform-origin: 50% 100%` (circle center).
- Minor ticks: 4px, `rgba(180,168,138,0.52)`.
- Major ticks (i=0,5,10): 7px, `rgba(210,198,162,0.82)`.
- `tickNum` labels sit at `top: -7px` (just outside the arc), counter-rotated per-tick via inline `rotate()`.

**Jack changes:**
- Ring color changed from brass `#c09850` → silver `#909088` to match knob skirt language.
- Added outer `0 0 0 1px rgba(200,196,186,0.25)` glow to simulate polished ring catching light.

---

### [2026-05-28] Moog Phase 1b — Layout Compaction + Wood-Border Fix

**Files modified:**
- `src/components/VoxModular/VoxShell.jsx` — removed all space-wasting elements: `tierLabel` (×3), `tierRail` (×2), `cabinetFloor`, `footerStamp`. Replaced `tierRail` with slim `<TierSep />` (4px machined-metal strip).
- `src/components/VoxModular/VoxShell.module.css` — full layout compaction.

**Layout changes:**
- `.shell`: `height: 100vh; justify-content: center; padding: 18px 16px` — whole cabinet fits in one viewport, no scrolling required.
- `.rack`: `background: #0e0c0a` covers entire interior — wood shows ONLY at cabinet padding edges (12/20/14px). No wood between tiers.
- `.tier`: `padding: 0; gap: 2px` — modules are flush; 2px inter-module gap is the rack's dark metal, not wood.
- `.module`: removed `min-height: 280px` hard constraint — content determines height naturally.
- All internal spacing (plate padding, gap, font sizes) reduced for compact fit.

---

### [2026-05-27] Moog Phase 1 — Visual Shell + Routing

**Files created:**
- `src/components/VoxModular/VoxShell.jsx` — main container with 3-tier rack: VCO bank (×3), VCF + VCA, Envelope (×2) + blank panel. Sub-components: `Screw`, `KnobPlaceholder`, `Jack`, `ToggleSwitch`, `VcoModule`, `VcfModule`, `VcaModule`, `EnvelopeModule`, `BlankPanel`. No audio, no state — pure visual scaffold.
- `src/components/VoxModular/VoxShell.module.css` — CSS-only 1960s hardware aesthetic: walnut wood cabinet (multi-layer `repeating-linear-gradient`), matte charcoal module faceplates, cream/ivory labels, Bakelite knob radial gradients, brass jack sockets, metallic corner screws.
- `src/components/VoxModular/VOX_PLAN.md` — this file; project roadmap and phase log.
- `src/components/VoxModular/VOX_ARCHITECTURE.md` — module signal-flow spec and Tone.js implementation blueprint.

**Files modified (one-time routing exception):**
- `src/Root.js` — added `voxmodular` page branch, imported `VoxShell`
- `src/components/HomePage/HomePage.jsx` — added third nav button `[ Moog Modular ]`
- `src/components/HomePage/HomePage.module.css` — added `.voxBtn` with walnut/brass border color scheme

**Design decisions:**
- Walnut grain via three layered `repeating-linear-gradient`s (no images, pure CSS)
- Screw heads use `radial-gradient` + `::before/::after` Phillips cross, `position: absolute` in module corners
- CSS Grid for tier layouts: `repeat(3,1fr)` / `2.1fr 1fr` / `1fr 1fr 1.2fr`
- Home button `position: fixed` so it's always reachable
