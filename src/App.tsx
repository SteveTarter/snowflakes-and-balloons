import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Snowflake as SnowflakeIcon,
  Wind,
  Activity,
  Play,
  Square,
  Clock,
  Sliders,
  Sparkles,
  RefreshCw,
  Trash2,
  Download,
  Flame,
  Palette,
  FileText,
  Info,
  Gauge,
  ListFilter,
  Check,
  RotateCcw,
} from 'lucide-react';
import { EffectsCanvas, EffectType, VolumeType, BalloonPaletteType } from './components/EffectsCanvas';
import { TarterwareLogo } from './components/TarterwareLogo';

export interface LogEntry {
  id: string;
  timestamp: string;
  routine: 'snowflakes' | 'balloons';
  duration: number;
  volume: VolumeType;
  status: 'Completed' | 'Aborted' | 'Active';
  speed: number;
  wobble: number;
  palette: BalloonPaletteType;
}

interface Preset {
  name: string;
  description: string;
  speed: number;
  wobble: number;
}

const PRESETS: Preset[] = [
  {
    name: 'Standard Conditions',
    description: 'Calibrated baseline parameters',
    speed: 1.0,
    wobble: 1.0,
  },
  {
    name: 'Hyper Speed',
    description: 'High velocity simulator',
    speed: 1.8,
    wobble: 9.5,
  },
  {
    name: 'Dreamscape Drifter',
    description: 'Slow motion ambient suspension',
    speed: 0.5,
    wobble: 0.7,
  },
  {
    name: 'Meh',
    description: 'A bit speedy/a bit wobbly',
    speed: 1.3,
    wobble: 1.3,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'atmospherics' | 'configurations' | 'logs'>('atmospherics');
  const [activeEffect, setActiveEffect] = useState<EffectType>(null);
  const [durationSec, setDurationSec] = useState<number>(5);
  const [volume, setVolume] = useState<VolumeType>('medium');
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [effectKey, setEffectKey] = useState<number>(1);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const [speedMultiplier, setSpeedMultiplier] = useState<number>(() => {
    const saved = localStorage.getItem('vss_speed_multiplier');
    return saved ? Number(saved) : 1.0;
  });
  const [wobbleIntensity, setWobbleIntensity] = useState<number>(() => {
    const saved = localStorage.getItem('vss_wobble_intensity');
    return saved ? Number(saved) : 1.0;
  });
  const [balloonPalette, setBalloonPalette] = useState<BalloonPaletteType>(() => {
    const saved = localStorage.getItem('vss_balloon_palette');
    return (saved as BalloonPaletteType) || 'classic';
  });

  const [logs, setLogs] = useState<LogEntry[]>(() => {
    const saved = localStorage.getItem('vss_logs');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [
      {
        id: 'seed-1',
        timestamp: new Date(Date.now() - 43200 * 1000).toLocaleString('en-US', { hour12: false }),
        routine: 'snowflakes',
        duration: 5,
        volume: 'medium',
        status: 'Completed',
        speed: 1.0,
        wobble: 1.0,
        palette: 'classic'
      },
      {
        id: 'seed-2',
        timestamp: new Date(Date.now() - 21600 * 1000).toLocaleString('en-US', { hour12: false }),
        routine: 'balloons',
        duration: 10,
        volume: 'high',
        status: 'Completed',
        speed: 1.3,
        wobble: 1.3,
        palette: 'neon'
      }
    ];
  });

  // Sync state with storage
  useEffect(() => {
    localStorage.setItem('vss_speed_multiplier', speedMultiplier.toString());
  }, [speedMultiplier]);

  useEffect(() => {
    localStorage.setItem('vss_wobble_intensity', wobbleIntensity.toString());
  }, [wobbleIntensity]);

  useEffect(() => {
    localStorage.setItem('vss_balloon_palette', balloonPalette);
  }, [balloonPalette]);

  useEffect(() => {
    localStorage.setItem('vss_logs', JSON.stringify(logs));
  }, [logs]);

  // Dynamic total duration based on interactive parameter selection
  const EFFECT_DURATION = durationSec * 1000;

  const handleEffectComplete = useCallback(() => {
    setActiveEffect(null);
    setLogs((prev) =>
      prev.map((l) => (l.status === 'Active' ? { ...l, status: 'Completed' as const } : l))
    );
  }, []);

  // Clear timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const triggerEffect = (type: EffectType) => {
    // If the same or another effect is requested, reset active timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Generate a new key to force re-render/re-mount of effect canvas and transitions
    setEffectKey((prev) => prev + 1);
    setActiveEffect(type);
    
    if (type === null) {
      setTimeLeft(0);
      setLogs((prev) =>
        prev.map((l) => (l.status === 'Active' ? { ...l, status: 'Aborted' as const } : l))
      );
      return;
    }

    // Log the initiation of the run
    const newLog: LogEntry = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }) + ' ' + new Date().toLocaleDateString('en-US'),
      routine: type as 'snowflakes' | 'balloons',
      duration: durationSec,
      volume: volume,
      status: 'Active',
      speed: speedMultiplier,
      wobble: wobbleIntensity,
      palette: balloonPalette,
    };

    setLogs((prev) => {
      const cleared = prev.map(l => l.status === 'Active' ? { ...l, status: 'Aborted' as const } : l);
      return [newLog, ...cleared];
    });

    setTimeLeft(EFFECT_DURATION);

    const intervalTime = 100; // Track time every 100ms for high precision
    let elapsed = 0;

    timerRef.current = setInterval(() => {
      elapsed += intervalTime;
      const remaining = EFFECT_DURATION - elapsed;

      if (remaining <= 0) {
        setTimeLeft(0);
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        handleEffectComplete();
      } else {
        setTimeLeft(remaining);
      }
    }, intervalTime);
  };

  // Convert time left to elegant progress percentage
  const progressPercentage = (timeLeft / EFFECT_DURATION) * 100;

  return (
    <div className="w-screen h-screen bg-slate-50 flex flex-col font-sans overflow-hidden text-slate-900 selection:bg-slate-900 selection:text-white">
      
      {/* Global Header */}
      <header className="h-16 border-b border-gray-200 bg-white flex items-center justify-between px-8 shrink-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <TarterwareLogo className="h-10 w-auto" />
        </div>
        
        <div className="flex items-center gap-6 text-sm font-medium text-slate-500">
          <button
            onClick={() => setActiveTab('atmospherics')}
            className={`py-5 transition-all outline-hidden border-b-2 font-medium cursor-pointer ${
              activeTab === 'atmospherics'
                ? 'text-slate-900 border-slate-900 font-semibold'
                : 'text-slate-400 border-transparent hover:text-slate-700'
            }`}
          >
            Atmospherics
          </button>
          <button
            onClick={() => setActiveTab('configurations')}
            className={`py-5 transition-all outline-hidden border-b-2 font-medium cursor-pointer ${
              activeTab === 'configurations'
                ? 'text-slate-900 border-slate-900 font-semibold'
                : 'text-slate-400 border-transparent hover:text-slate-700'
            }`}
          >
            Configurations
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`py-5 transition-all outline-hidden border-b-2 font-medium cursor-pointer ${
              activeTab === 'logs'
                ? 'text-slate-900 border-slate-900 font-semibold'
                : 'text-slate-400 border-transparent hover:text-slate-700'
            }`}
          >
            Logs
          </button>
          <div className="h-4 w-[1px] bg-gray-200 hidden sm:block"></div>
          <span className="bg-slate-100 px-3 py-1 rounded text-xs font-semibold text-slate-700 font-mono tracking-wider">
            v2.4.0-Stable
          </span>
        </div>
      </header>

      {/* Main Container Workspace */}
      <main className="flex-1 flex overflow-hidden relative z-20">
        
        {/* LOGS VIEW (FULL SCREEN BLUEPRINT) */}
        {activeTab === 'logs' ? (
          <div className="flex-1 p-8 flex flex-col gap-6 overflow-y-auto bg-slate-50">
            {/* Header / Stats row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-slate-900 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-slate-700" />
                  System Audit Logs
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Persistent history record of atmospheric injections and particle routine executions.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  id="btn-export-csv"
                  onClick={() => {
                    const headers = 'Timestamp,Routine,Duration,Density,Speed,Wobble,Palette,Status\n';
                    const rows = logs.map(l => 
                      `"${l.timestamp}","${l.routine}","${l.duration}s","${l.volume}","${l.speed}x","${l.wobble}x","${l.palette}","${l.status}"`
                    ).join('\n');
                    const blob = new Blob([headers + rows], { type: 'text/csv' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `tarterware_audit_logs_${Date.now()}.csv`;
                    link.click();
                  }}
                  className="px-3.5 py-1.5 bg-white border border-gray-200 hover:border-slate-400 font-medium text-xs text-slate-600 hover:text-slate-950 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
                <button
                  id="btn-clear-logs"
                  onClick={() => {
                    setLogs([]);
                  }}
                  className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-medium text-xs rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Logs
                </button>
              </div>
            </div>

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-xs">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Total Runs
                </div>
                <div className="text-2xl font-light text-slate-900 mt-1">
                  {logs.length} <span className="text-xs text-slate-400 font-mono">sessions</span>
                </div>
              </div>
              <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-xs">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Successful Cycles
                </div>
                <div className="text-2xl font-light text-emerald-600 mt-1">
                  {logs.filter(l => l.status === 'Completed').length} <span className="text-xs text-slate-400 font-mono font-medium">runs</span>
                </div>
              </div>
              <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-xs">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Average Run Duration
                </div>
                <div className="text-2xl font-light text-slate-900 mt-1 font-sans">
                  {logs.length > 0 
                    ? (logs.reduce((acc, current) => acc + current.duration, 0) / logs.length).toFixed(1)
                    : '0.0'
                  } <span className="text-xs text-slate-400 font-mono">seconds</span>
                </div>
              </div>
              <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-xs">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Diagnostics Exit Status
                </div>
                <div className="text-2xl font-light text-indigo-600 mt-1 font-sans">
                  {logs.some(l => l.status === 'Active') ? 'Active Run' : 'Standby Mode'}
                </div>
              </div>
            </div>

            {/* Main Logs Table Grid Card */}
            <div className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden flex-1 flex flex-col justify-between min-h-[300px]">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                      <th className="py-3 px-6 font-mono font-bold">Timestamp</th>
                      <th className="py-3 px-6 font-bold">Routine</th>
                      <th className="py-3 px-6 font-mono font-bold">Timer Config</th>
                      <th className="py-3 px-6 font-bold">Density</th>
                      <th className="py-3 px-6 font-mono font-bold">Speed / Wobble</th>
                      <th className="py-3 px-6 font-bold">Palette</th>
                      <th className="py-3 px-6 text-right font-bold font-sans">Exit Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs text-slate-600">
                    {logs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-16 text-center text-slate-400 italic">
                          <FileText className="h-8 w-8 mx-auto text-slate-200 mb-2" />
                          No operational simulation logs recorded. Trigger a routine to see local database update.
                        </td>
                      </tr>
                    ) : (
                      logs.map((log) => (
                        <tr key={log.id} className="hover:bg-gray-50/60 transition-colors">
                          <td className="py-4 px-6 font-mono text-slate-500 whitespace-nowrap">
                            {log.timestamp}
                          </td>
                          <td className="py-4 px-6 font-medium text-slate-900 whitespace-nowrap capitalize flex items-center gap-1.5">
                            {log.routine === 'snowflakes' ? (
                              <SnowflakeIcon className="h-3.5 w-3.5 text-sky-500" />
                            ) : (
                              <Wind className="h-3.5 w-3.5 text-rose-500" />
                            )}
                            {log.routine}
                          </td>
                          <td className="py-4 px-6 font-mono">
                            {log.duration.toFixed(3)}s
                          </td>
                          <td className="py-4 px-6 capitalize">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
                              log.volume === 'high' ? 'bg-rose-50 text-rose-650 font-medium' : log.volume === 'medium' ? 'bg-indigo-50 text-indigo-650 font-medium' : 'bg-amber-50 text-amber-650 font-medium'
                            }`}>
                              {log.volume} Density
                            </span>
                          </td>
                          <td className="py-4 px-6 font-mono text-slate-500 whitespace-nowrap">
                            {log.speed.toFixed(1)}x / {log.wobble.toFixed(1)}x
                          </td>
                          <td className="py-4 px-6 font-mono text-slate-400 capitalize">
                            {log.palette}
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            <span className={`inline-block px-2 text-[10px] font-semibold font-mono tracking-wide ${
                              log.status === 'Completed' 
                                ? 'text-emerald-600 bg-emerald-50 rounded-md py-0.5' 
                                : log.status === 'Aborted'
                                ? 'text-amber-600 bg-amber-50 rounded-md py-0.5'
                                : 'text-indigo-600 bg-indigo-50 rounded-md py-0.5 animate-pulse'
                            }`}>
                              {log.status === 'Completed' ? '[OK: SUCCESS]' : log.status === 'Aborted' ? '[SIGINT: ABORT]' : '[ACTIVE: RUN]'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="p-4 bg-gray-50 border-t border-gray-150 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>SYSTEM REGISTRY: LOCALDB_STABLE</span>
                <span>TOTAL LOGS RECORDED: {logs.length}</span>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Sidebar Controls Panel */}
            <aside className="w-80 border-r border-gray-200 bg-white p-8 flex flex-col justify-between shrink-0 h-full overflow-y-auto">
              
              <div className="space-y-8 animate-fade-in">
                {activeTab === 'atmospherics' ? (
                  <>
                    {/* Sector 1: Simulation configuration metadata */}
                    <div>
                      <div className="flex items-center gap-2 mb-4">
                        <Sliders className="h-4 w-4 text-slate-400" />
                        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                          Simulation Parameters
                        </h2>
                      </div>
                      <div className="space-y-3">
                        {/* Target Duration Selector */}
                        <div className="p-4 rounded-xl border border-gray-150 bg-gray-50/50 flex flex-col gap-2">
                          <div className="flex justify-between items-center">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Target Duration
                            </label>
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                          </div>
                          <select
                            value={durationSec}
                            onChange={(e) => setDurationSec(Number(e.target.value))}
                            disabled={activeEffect !== null}
                            className="w-full bg-white border border-gray-200 text-sm font-sans font-medium text-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-900 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed select-none"
                          >
                            <option value="3">3.000 seconds</option>
                            <option value="5">5.000 seconds</option>
                            <option value="8">8.000 seconds</option>
                            <option value="10">10.000 seconds</option>
                            <option value="15">15.000 seconds</option>
                          </select>
                        </div>
                        
                        {/* Particle Volume / Density Selector */}
                        <div className="p-4 rounded-xl border border-gray-150 bg-gray-50/50 flex flex-col gap-2">
                          <div className="flex justify-between items-center">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Particle Volume
                            </label>
                            <div className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${
                              volume === 'low' ? 'bg-amber-400' : volume === 'medium' ? 'bg-indigo-500' : 'bg-rose-500'
                            }`} />
                          </div>
                          <select
                            value={volume}
                            onChange={(e) => setVolume(e.target.value as VolumeType)}
                            disabled={activeEffect !== null}
                            className="w-full bg-white border border-gray-200 text-sm font-sans font-medium text-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-900 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed select-none"
                          >
                            <option value="low font-medium">Low Density</option>
                            <option value="medium font-medium">Medium Density</option>
                            <option value="high font-medium">High Density</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Sector 2: Primary execution triggers */}
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">
                        Execute Routine
                      </h2>
                      <div className="grid grid-cols-1 gap-3">
                        
                        {/* Snowflakes trigger button */}
                        <button
                          id="btn-snowflakes"
                          onClick={() => triggerEffect('snowflakes')}
                          className={`w-full py-4 px-6 rounded-xl font-medium tracking-wide transition-all duration-300 flex items-center justify-between group active:scale-[0.98] ${
                            activeEffect === 'snowflakes'
                              ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20 border border-transparent animate-pulse'
                              : 'bg-slate-950 text-white hover:bg-slate-800 shadow-md border border-slate-900'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <SnowflakeIcon className={`h-4 w-4 ${activeEffect === 'snowflakes' ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
                            Snowflakes
                          </span>
                          <span className={`text-base transition-opacity ${activeEffect === 'snowflakes' ? 'opacity-100' : 'opacity-40 group-hover:opacity-100'}`}>
                            ❄
                          </span>
                        </button>

                        {/* Balloons trigger button */}
                        <button
                          id="btn-balloons"
                          onClick={() => triggerEffect('balloons')}
                          className={`w-full py-4 px-6 rounded-xl font-medium tracking-wide transition-all duration-300 flex items-center justify-between group active:scale-[0.98] ${
                            activeEffect === 'balloons'
                              ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20 border border-transparent'
                              : 'bg-white border-2 border-slate-950 text-slate-950 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Wind className={`h-4 w-4 ${activeEffect === 'balloons' ? 'animate-bounce' : ''}`} />
                            Balloons
                          </span>
                          <span className={`text-base transition-opacity ${activeEffect === 'balloons' ? 'opacity-100' : 'opacity-40 group-hover:opacity-100'}`}>
                            🎈
                          </span>
                        </button>

                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* CONFIGURATIONS FORM PANEL */}
                    <div className="space-y-6">
                      <div className="flex items-center gap-2">
                        <Palette className="h-4 w-4 text-slate-400" />
                        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                          System Calibration
                        </h2>
                      </div>

                      {/* Presets List */}
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                          Calibration Presets
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {PRESETS.map((p) => {
                            const isActive = 
                              speedMultiplier === p.speed && 
                              wobbleIntensity === p.wobble;
                            return (
                              <button
                                key={p.name}
                                onClick={() => {
                                  setSpeedMultiplier(p.speed);
                                  setWobbleIntensity(p.wobble);
                                }}
                                className={`p-2 rounded-lg border text-left transition-all duration-250 cursor-pointer ${
                                  isActive 
                                    ? 'bg-slate-950 text-white border-slate-950' 
                                    : 'bg-slate-50 hover:bg-gray-100 text-slate-700 border-gray-200'
                                }`}
                              >
                                <div className="text-[10px] font-semibold tracking-tight truncate">
                                  {p.name}
                                </div>
                                <div className={`text-[8px] mt-0.5 leading-tight line-clamp-1 truncate ${
                                  isActive ? 'text-slate-300' : 'text-slate-400'
                                }`}>
                                  {p.description}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Speed Multiplier Slider */}
                      <div className="p-4 rounded-xl border border-gray-150 bg-gray-50/50 flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Flow velocity multiplier
                          </label>
                          <span className="text-xs font-mono font-bold text-slate-800">
                            {speedMultiplier.toFixed(1)}x
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0.4"
                          max="2.5"
                          step="0.1"
                          value={speedMultiplier}
                          onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
                          className="w-full h-1 bg-slate-200 rounded-lg cursor-pointer accent-slate-900 disabled:opacity-50"
                        />
                        <div className="flex justify-between text-[8px] text-slate-400 font-mono">
                          <span>Slow (0.4x)</span>
                          <span>Normal (1.0x)</span>
                          <span>High (2.5x)</span>
                        </div>
                      </div>

                      {/* Wobble Multiplier Slider */}
                      <div className="p-4 rounded-xl border border-gray-150 bg-gray-50/50 flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Wobble / Wind range
                          </label>
                          <span className="text-xs font-mono font-bold text-slate-800">
                            {wobbleIntensity.toFixed(1)}x
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0.1"
                          max="10.0"
                          step="0.1"
                          value={wobbleIntensity}
                          onChange={(e) => setWobbleIntensity(Number(e.target.value))}
                          className="w-full h-1 bg-slate-200 rounded-lg cursor-pointer accent-slate-900 disabled:opacity-50"
                        />
                        <div className="flex justify-between text-[8px] text-slate-400 font-mono">
                          <span>Static (0.1x)</span>
                          <span>Regular (1.0x)</span>
                          <span>Erratic (10.0x)</span>
                        </div>
                      </div>

                      {/* Color Palette Grid */}
                      {activeEffect !== 'snowflakes' && (
                      <div className="p-4 rounded-xl border border-gray-150 bg-gray-50/50 flex flex-col gap-3">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Balloons Palette Theme
                        </label>
                        <div className="grid grid-cols-2 gap-2 mt-1">
                          {(['classic', 'pastel', 'monochrome', 'neon'] as BalloonPaletteType[]).map((theme) => (
                            <button
                              key={theme}
                              onClick={() => setBalloonPalette(theme)}
                              className={`py-1.5 px-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors flex items-center justify-between capitalize ${
                                balloonPalette === theme
                                  ? 'bg-slate-950 text-white border-slate-950 shadow-sm'
                                  : 'bg-white hover:bg-gray-100 text-slate-700 border-gray-200'
                              }`}
                            >
                              <span>{theme}</span>
                              <div className="flex gap-0.5">
                                <span className={`h-1.5 w-1.5 rounded-full ${
                                  theme === 'classic' ? 'bg-indigo-500' : theme === 'pastel' ? 'bg-fca5a5' : theme === 'monochrome' ? 'bg-slate-400' : 'bg-rose-500'
                                }`} />
                                <span className={`h-1.5 w-1.5 rounded-full ${
                                  theme === 'classic' ? 'bg-emerald-500' : theme === 'pastel' ? 'bg-93c5fd' : theme === 'monochrome' ? 'bg-slate-650' : 'bg-emerald-400'
                                }`} />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                      )}
                    </div>
                  </>
                )}

                {/* Sector 3: Active countdown tracker widget */}
                <AnimatePresence>
                  {activeEffect && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, y: -10 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 shadow-xs">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                            Time Remaining:
                          </span>
                          <span className="text-xs font-bold text-slate-800 font-mono">
                            {(timeLeft / 1000).toFixed(1)}s
                          </span>
                        </div>
                        
                        {/* Tiny Progress Tracker */}
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mb-3">
                          <motion.div
                            initial={{ width: '100%' }}
                            animate={{ width: `${progressPercentage}%` }}
                            transition={{ duration: 0.1, ease: 'linear' }}
                            className={`h-full rounded-full ${
                              activeEffect === 'snowflakes' ? 'bg-sky-500' : 'bg-rose-500'
                            }`}
                          />
                        </div>

                        <button
                          id="btn-standby"
                          onClick={() => triggerEffect(null)}
                          className="w-full py-2 bg-slate-100/80 hover:bg-slate-200/80 text-[10px] font-bold tracking-wider text-slate-500 hover:text-slate-800 uppercase rounded-lg border border-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Square className="h-2.5 w-2.5 fill-slate-500/10" />
                          Abort Execution
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

              </div>

              {/* Sidebar System Readiness status card */}
              <div className="mt-8 border-t border-gray-150 pt-5">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                    System Ready
                  </span>
                </div>
                {activeTab === 'atmospherics' ? (
                  <p className="text-xs text-slate-400 leading-relaxed italic animate-fade-in">
                    Select a particle routine to initiate the {durationSec}-second atmospheric sequence within the primary containment chamber.
                  </p>
                ) : (
                  <div className="text-[10px] text-slate-400 font-mono leading-relaxed space-y-0.5 animate-fade-in">
                    <div>SPEED CALIBRATION: {speedMultiplier.toFixed(1)}x</div>
                    <div>WOBBLE DISPERSION: {wobbleIntensity.toFixed(1)}x</div>
                    {activeEffect !== 'snowflakes' && (
                      <div>PALETTE THEME: {balloonPalette.toUpperCase()}</div>
                    )}
                  </div>
                )}
              </div>

            </aside>

            {/* Primary Simulation Chamber (Dark Tech Field for visibility) */}
            <section className="flex-1 relative bg-slate-950 overflow-hidden flex flex-col justify-between p-8">
              
              {/* Subtle Radial grid overlay representing high tech containment container */}
              <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#334155 1px, transparent 1px)', backgroundSize: '40px 40px', opacity: 0.8 }} />

              {/* Top Info overlay */}
              <div className="relative z-20 flex justify-between items-start pointer-events-none">
                <div className="flex flex-col gap-1.5">
                  <AnimatePresence mode="wait">
                    {activeEffect ? (
                      <motion.div
                        key={activeEffect}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="flex items-center gap-2"
                      >
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-xs font-medium text-slate-200 uppercase font-mono">
                          Running sequence: {activeEffect}
                        </span>
                      </motion.div>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.5 }}
                        className="flex items-center gap-2"
                      >
                        <span className="h-2 w-2 rounded-full bg-slate-500" />
                        <span className="text-xs font-medium text-slate-400 uppercase font-mono">
                          Standby
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Performance status counters matching mockup design */}
                <div className="flex flex-col items-end gap-1 text-right">
                  <span className="text-[10px] font-mono text-slate-400 tracking-wider">LATENCY: {activeEffect ? '11ms' : '0ms'}</span>
                  <span className="text-[10px] font-mono text-slate-400 tracking-wider">FPS: 60.0</span>
                </div>
              </div>

              {/* Simulation chamber core visualization container */}
              <div className="relative w-full flex-1 flex items-center justify-center pointer-events-none">
                
                {/* Concentric high-tech container rings representing containment field vacuum */}
                <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none">
                  <div className="border border-dashed border-slate-700 p-24 rounded-full">
                    <div className="border border-dashed border-slate-600 p-24 rounded-full">
                      <div className="w-32 h-32 border border-slate-500 rounded-full"></div>
                    </div>
                  </div>
                </div>

                {/* Particle active notification overlay */}
                <AnimatePresence>
                  {activeEffect === null && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 0.8 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="z-20 text-center max-w-sm px-6 animate-fade-in"
                    >
                      <p className="text-xs text-slate-500 leading-relaxed font-sans">
                        {activeTab === 'configurations' 
                          ? 'Trigger a particle test routine via Atmospherics to preview calibration settings.'
                          : 'Execute a parameter routine from the left panel to inject transient atmospheric particles.'
                        }
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Embedded Effects Canvas inside Simulation Area */}
                <div className="absolute inset-0 w-full h-full">
                  <EffectsCanvas
                    key={`${activeEffect}-${effectKey}`}
                    effect={activeEffect}
                    durationMs={EFFECT_DURATION}
                    volume={volume}
                    speedMultiplier={speedMultiplier}
                    wobbleIntensity={wobbleIntensity}
                    balloonPalette={balloonPalette}
                    onComplete={handleEffectComplete}
                  />
                </div>
              </div>

            </section>
          </>
        )}

      </main>

    </div>
  );
}
