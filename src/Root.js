import { useState, useRef, useCallback, useEffect } from 'react';
import { THEME_ORDER, nextTheme } from './utils/theme';
import HomePage from './components/HomePage/HomePage';
import App from './App';
import WorkstationShell from './components/Workstation/WorkstationShell';
import VoxModular from './components/VoxModular/VoxShell';
import AIInstrumentGenerator from './components/AIGen/AIInstrumentGenerator';
import VoxRecIndicator from './components/Workstation/VoxRecIndicator';

const THEME_KEY = 'voxdaw.theme';

export default function Root() {
  // A page may request to be re-landed after a full reload (the Vox Modular's
  // reset/load-setup uses window.location.reload() to rebuild from its store —
  // this returns the user to the Vox Modular instead of the default home page).
  const [page,       setPage]       = useState(() => {
    try {
      const ret = sessionStorage.getItem('voxdaw-return-page');
      if (ret) {
        sessionStorage.removeItem('voxdaw-return-page');
        // Pre-Vox-Phase-110 page id — a reload requested by an older tab.
        return ret === 'moogmodular' ? 'voxmodular' : ret;
      }
    } catch (_) {}
    return 'home';
  });
  // Three-way theme ('dark' | 'slate' | 'light'), persisted across reloads.
  // Lazy initializer is a pure read (StrictMode double-invokes it — safe).
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (THEME_ORDER.includes(saved)) return saved;
    } catch (_) {}
    return 'dark';
  });
  // Persist post-commit, never inside the setState updater (updater purity).
  useEffect(() => {
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
  }, [theme]);

  // Pages mount on first visit and stay alive for audio continuity.
  // Inactive pages are hidden via display:none so their audio engines keep running.
  const [visited, setVisited] = useState(() => new Set(['home', page]));
  const visitedRef = useRef(visited); visitedRef.current = visited;

  // The Vox Modular registers a small control surface here ({ getBusNode,
  // resetSequencers, isPowered }); the Workstation reads from it. The
  // recording-active ref flows the other way — the Workstation flips it true
  // while recording so the Vox Modular's KeyboardModule lets QWERTY through (Phase 66).
  const voxApiRef = useRef(null);
  const voxRecordingActiveRef = useRef(false);

  // Open-a-project request for the Workstation. The shell stays mounted across
  // navigations, so a mount-time prop can't deliver later opens — instead each
  // request carries a fresh monotonic requestId and the shell applies it in an
  // effect. data = deserializeProject output, or null for a blank New Project.
  const [pendingProject, setPendingProject] = useState(null);
  const projectRequestIdRef = useRef(0);

  const navigate = useCallback((nextPage) => {
    setPage(nextPage);
    setVisited(prev => {
      if (prev.has(nextPage)) return prev;
      const next = new Set(prev);
      next.add(nextPage);
      return next;
    });
  }, []);

  const openProject = useCallback(({ projectId, data }) => {
    // A live workstation session gets replaced — confirm before clobbering it.
    if (visitedRef.current.has('workstation') &&
        !window.confirm('Replace the current workstation session? Unsaved changes will be lost.')) {
      return;
    }
    projectRequestIdRef.current += 1;
    setPendingProject({ requestId: projectRequestIdRef.current, projectId: projectId ?? null, data: data ?? null });
    navigate('workstation');
  }, [navigate]);

  const onThemeToggle = useCallback(() => setTheme(prev => nextTheme(prev)), []);

  // Stable handlers handed to the Workstation — call through to whatever the Vox Modular
  // registered. useCallback [] means their references never change across renders.
  const getVoxBusNode      = useCallback(() => voxApiRef.current?.getBusNode?.() ?? null, []);
  const resetVoxSequencers = useCallback(() => voxApiRef.current?.resetSequencers?.(), []);
  const isVoxPowered       = useCallback(() => voxApiRef.current?.isPowered?.() ?? false, []);
  const setVoxRecordingActive = useCallback((v) => { voxRecordingActiveRef.current = !!v; }, []);
  // Vox Phase 130: the whole registered surface (keyboard take tap, note on/off for the
  // photographer, rack fingerprint) — null until the Vox Modular page has mounted.
  const getVoxApi = useCallback(() => voxApiRef.current ?? null, []);
  // Phase 135: a Vox take can start before the Vox Modular page was ever opened.
  // Mount it (hidden, like every visited page) and resolve once it has registered.
  const voxWaitersRef = useRef([]);
  const onVoxBusReady = useCallback((api) => {
    voxApiRef.current = api;
    const waiters = voxWaitersRef.current;
    voxWaitersRef.current = [];
    waiters.forEach(resolve => resolve(api));
  }, []);
  const ensureVoxApi = useCallback(() => {
    if (voxApiRef.current) return Promise.resolve(voxApiRef.current);
    setVisited(prev => {
      if (prev.has('voxmodular')) return prev;
      const next = new Set(prev);
      next.add('voxmodular');
      return next;
    });
    return new Promise(resolve => voxWaitersRef.current.push(resolve));
  }, []);

  // Returns display:none style for any page that isn't active; undefined (no style) otherwise.
  const hide = (p) => page !== p ? { display: 'none' } : undefined;

  return (
    <div
      data-theme={theme === 'dark' ? undefined : theme}
      style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative' }}
    >
      {/* Home — always mounted, no audio engine, cheap to keep alive */}
      <div style={hide('home')}>
        <HomePage
          onNavigate={navigate}
          onOpenProject={openProject}
          theme={theme}
          onThemeToggle={onThemeToggle}
          onThemeSelect={setTheme}
          active={page === 'home'}
        />
      </div>

      {/* VoxTool — mounted on first visit, kept alive so its audio engine persists */}
      {visited.has('voxtool') && (
        <div style={hide('voxtool')}>
          <App
            onNavigateHome={() => navigate('home')}
            theme={theme}
            onThemeToggle={onThemeToggle}
          />
        </div>
      )}

      {/* Workstation — mounted on first visit; receives Vox Modular bus getter for recording */}
      {visited.has('workstation') && (
        <div style={hide('workstation')}>
          <WorkstationShell
            onNavigateHome={() => navigate('home')}
            theme={theme}
            onThemeToggle={onThemeToggle}
            getVoxBusNode={getVoxBusNode}
            resetVoxSequencers={resetVoxSequencers}
            isVoxPowered={isVoxPowered}
            setVoxRecordingActive={setVoxRecordingActive}
            getVoxApi={getVoxApi}
            ensureVoxApi={ensureVoxApi}
            onOpenVox={() => navigate('voxmodular')}
            pendingProject={pendingProject}
            active={page === 'workstation'}
          />
        </div>
      )}

      {/* Vox Modular — mounted on first visit; registers its audio bus on mount */}
      {visited.has('voxmodular') && (
        <div style={hide('voxmodular')}>
          <VoxModular
            onNavigateHome={() => navigate('home')}
            onBusReady={onVoxBusReady}
            recordingActiveRef={voxRecordingActiveRef}
          />
        </div>
      )}

      {/* A Vox take keeps recording on every page (Vox Phase 134) — this pill shows it
          and stops it anywhere but the Workstation, which has its own button. */}
      {visited.has('workstation') && page !== 'workstation' && (
        <VoxRecIndicator onGoToWorkstation={() => navigate('workstation')} />
      )}

      {/* AI Instrument Generator — mounted on first visit, kept alive like the rest */}
      {visited.has('aigen') && (
        <div style={hide('aigen')}>
          <AIInstrumentGenerator
            onNavigateHome={() => navigate('home')}
            theme={theme}
            onThemeToggle={onThemeToggle}
          />
        </div>
      )}
    </div>
  );
}
