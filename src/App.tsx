import { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { EvaMeter } from "@/components/evangelion/meter";
import { EvaStatTile } from "@/components/evangelion/sync/stat-tile";
import { EvaShell } from "@/components/evangelion/shell";
import "./App.css";

type Stats = { cpu_usage: number; memory_used: number; memory_total: number; uptime: number; cpu_count: number; disk_total: number | null; disk_available: number | null };
type Sample = { time: string; cpu: number; memory: number };
const formatBytes = (bytes: number) => `${(bytes / 1024 ** 3).toFixed(1)} GB`;
const formatUptime = (seconds: number) => `${Math.floor(seconds / 86400)}d ${Math.floor((seconds % 86400) / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;

function App() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [history, setHistory] = useState<Sample[]>([]);
  const [now, setNow] = useState(new Date());
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        const next = await invoke<Stats>("get_system_stats");
        if (!alive) return;
        setStats(next);
        setError("");
        setHistory((items) => [...items, { time: new Date().toLocaleTimeString("en-US", { hour12: false }), cpu: next.cpu_usage, memory: next.memory_total ? next.memory_used / next.memory_total * 100 : 0 }].slice(-48));
      } catch (cause) {
        if (alive) setError(String(cause));
      }
    };
    refresh();
    const timer = window.setInterval(() => { setNow(new Date()); refresh(); }, 2000);
    return () => { alive = false; window.clearInterval(timer); };
  }, []);

  const memoryPercent = stats && stats.memory_total ? stats.memory_used / stats.memory_total * 100 : 0;
  const diskUsed = stats?.disk_total != null && stats.disk_available != null ? stats.disk_total - stats.disk_available : null;
  const diskPercent = diskUsed != null && stats?.disk_total ? diskUsed / stats.disk_total * 100 : 0;
  const chart = useMemo(() => {
    if (history.length < 2) return "";
    return history.map((point, index) => `${index ? "L" : "M"} ${(index / (history.length - 1)) * 100} ${100 - Math.min(point.cpu, 100)}`).join(" ");
  }, [history]);

  return (
    <EvaShell theme="original" postProcessing={false} className="eva-monitor-shell">
      <main className="app-shell">
        <div className="topbar">
          <div className="wordmark"><span className="mark">NERV</span><span className="divider" />SYSTEMS MONITORING DIVISION</div>
          <div className="topbar-right"><span className="live-dot">{error ? "OFFLINE" : "LIVE CONNECTION"}</span><span>{now.toLocaleTimeString("en-GB", { hour12: false })}</span></div>
        </div>

        <header className="hero">
          <div><div className="kicker">MAGI SUPERCOMPUTER NETWORK // LOCAL NODE 01</div><h1>TACTICAL <span>OVERVIEW</span></h1><p>MACOS SYSTEM TELEMETRY <i>·</i> {now.toLocaleDateString("en-CA")}</p></div>
          <div className="unit-badge"><small>UNIT DESIGNATION</small><strong>MAC-01</strong><span>{stats ? `${stats.cpu_count} CPU CORES DETECTED` : "AWAITING TELEMETRY"}</span></div>
        </header>

        {error && <div className="notice"><b>TELEMETRY LINK UNAVAILABLE</b><span>Launch this dashboard with <code>pnpm tauri dev</code> to connect to the macOS system monitor.</span></div>}

        <section className="readouts">
          <article className="readout"><EvaStatTile label="PROCESSOR LOAD" labelJp="CPU" value={stats ? stats.cpu_usage.toFixed(1) : "--.-"} unit="%" caption="GLOBAL UTILIZATION" tone={stats && stats.cpu_usage > 80 ? "warn" : "ok"} /><EvaMeter className="monitor-meter" value={stats?.cpu_usage ?? 0} min={0} max={100} high={80} optimum={0} size="sm" aria-label="CPU utilization" /><div className="readout-foot"><span>LIVE METRIC</span><b className={stats && stats.cpu_usage > 80 ? "warn" : "good"}>{stats && stats.cpu_usage > 80 ? "ELEVATED" : "NOMINAL"}</b></div></article>
          <article className="readout"><EvaStatTile label="MEMORY PRESSURE" labelJp="RAM" value={stats ? memoryPercent.toFixed(1) : "--.-"} unit="%" caption={stats ? `${formatBytes(stats.memory_used)} / ${formatBytes(stats.memory_total)}` : "AWAITING DATA"} tone={memoryPercent > 80 ? "warn" : "ok"} /><EvaMeter className="monitor-meter" value={memoryPercent} min={0} max={100} high={80} optimum={0} size="sm" aria-label="Memory utilization" /><div className="readout-foot"><span>UNIFIED MEMORY</span><b className="good">{stats ? "NOMINAL" : "—"}</b></div></article>
          <article className="readout"><EvaStatTile label="DISK CAPACITY" labelJp="SSD" value={stats?.disk_available != null ? formatBytes(stats.disk_available) : "—"} unit="FREE" caption={diskUsed != null && stats?.disk_total != null ? `${formatBytes(diskUsed)} USED / ${formatBytes(stats.disk_total)} TOTAL` : "VOLUME DATA UNAVAILABLE"} tone={diskPercent > 90 ? "warn" : "ok"} /><EvaMeter className="monitor-meter" value={diskPercent} min={0} max={100} high={90} optimum={0} size="sm" aria-label="Disk usage" /><div className="readout-foot"><span>MACOS DATA VOLUME</span><b className={diskPercent > 90 ? "warn" : "good"}>{diskUsed != null ? `${diskPercent.toFixed(0)}% USED` : "—"}</b></div></article>
          <article className="readout"><EvaStatTile label="SYSTEM UPTIME" labelJp="HOST" value={stats ? formatUptime(stats.uptime) : "--d --h --m"} caption="SINCE LAST BOOT" tone="default" /><div className="readout-foot standalone"><span>HOST STATUS</span><b className="good">{stats ? "OPERATIONAL" : "CONNECTING"}</b></div></article>
        </section>

        <section className="main-grid">
          <article className="panel chart-panel">
            <div className="panel-heading"><div><div className="section-code">01 // LIVE TELEMETRY</div><h2>CPU LOAD <span>HISTORY</span></h2></div><div className="chart-legend"><i /> CPU UTILIZATION</div></div>
            <div className="chart-wrap"><div className="y-labels"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div><div className="plot"><div className="grid-lines"><i/><i/><i/><i/><i/></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="CPU usage history"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#f47b20" stopOpacity=".25"/><stop offset="100%" stopColor="#f47b20" stopOpacity="0"/></linearGradient></defs>{chart && <><path d={`${chart} L 100 100 L 0 100 Z`} fill="url(#fill)"/><path d={chart} fill="none" stroke="#ff8b32" strokeWidth=".65" vectorEffect="non-scaling-stroke" /></>}</svg>{history.length < 2 && <div className="chart-empty">ESTABLISHING TELEMETRY STREAM<span>PLEASE STAND BY</span></div>}</div></div>
            <div className="chart-times"><span>{history[0]?.time ?? "--:--:--"}</span><span>LIVE · 2 SEC INTERVAL</span><span>{history[history.length - 1]?.time ?? "--:--:--"}</span></div>
          </article>
          <article className="panel breakdown-panel">
            <div className="panel-heading"><div><div className="section-code">02 // RESOURCE STATUS</div><h2>MEMORY <span>ALLOCATION</span></h2></div></div>
            <div className="memory-ring" style={{ "--value": `${memoryPercent * 3.6}deg` } as React.CSSProperties}><div><strong>{stats ? memoryPercent.toFixed(0) : "--"}<small>%</small></strong><span>IN USE</span></div></div>
            <div className="memory-details"><div><span><i className="key-dot used"/>USED MEMORY</span><b>{stats ? formatBytes(stats.memory_used) : "—"}</b></div><div><span><i className="key-dot free"/>AVAILABLE</span><b>{stats ? formatBytes(stats.memory_total - stats.memory_used) : "—"}</b></div><div><span>TOTAL CAPACITY</span><b>{stats ? formatBytes(stats.memory_total) : "—"}</b></div></div>
          </article>
        </section>

        <section className="panel status-panel"><div className="panel-heading"><div><div className="section-code">03 // MONITORING CAPABILITIES</div><h2>SUBSYSTEM <span>STATUS</span></h2></div><span className="sample-rate">POLL RATE <b>2.0 SEC</b></span></div><div className="subsystems"><div><span>CPU TELEMETRY</span><b className={stats ? "good" : "dim"}>{stats ? "ACTIVE" : "INITIALIZING"}</b></div><div><span>MEMORY TELEMETRY</span><b className={stats ? "good" : "dim"}>{stats ? "ACTIVE" : "INITIALIZING"}</b></div><div><span>DISK TELEMETRY</span><b className={stats?.disk_total ? "good" : "dim"}>{stats?.disk_total ? "ACTIVE" : "INITIALIZING"}</b></div><div><span>SYSTEM UPTIME</span><b className={stats ? "good" : "dim"}>{stats ? "ACTIVE" : "INITIALIZING"}</b></div></div></section>
        <footer><span>EVANGELION TACTICAL SYSTEMS <b>·</b> LOCAL MONITORING NODE</span><span>DATA REMAINS ON THIS DEVICE <i>◆</i></span></footer>
      </main>
    </EvaShell>
  );
}

export default App;
