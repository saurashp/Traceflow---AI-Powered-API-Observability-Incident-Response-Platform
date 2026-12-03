'use client';

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function WarRoomPage() {
  const [connected, setConnected] = useState(false);
  const [overview, setOverview] = useState({
    totalRequests: 0,
    avgLatencyMs: 0,
    errorRate: 0,
    openIncidents: 0,
  });
  const [latencySeries, setLatencySeries] = useState([]);
  const [logs, setLogs] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [cacheFlags, setCacheFlags] = useState({});

  const fetchInitialData = async () => {
    try {
      const [ovRes, latRes, logsRes, incRes] = await Promise.all([
        fetch(`${API_URL}/api/v1/analytics/overview`),
        fetch(`${API_URL}/api/v1/analytics/latency`),
        fetch(`${API_URL}/api/v1/analytics/logs`),
        fetch(`${API_URL}/api/v1/incidents`),
      ]);

      if (ovRes.ok) setOverview(await ovRes.json());
      if (latRes.ok) {
        const latData = await latRes.json();
        setLatencySeries(latData.series || []);
      }
      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setLogs(logsData.logs || []);
      }
      if (incRes.ok) {
        const incData = await incRes.json();
        setIncidents(incData.incidents || []);
      }
    } catch (err) {
      console.error('Failed to load initial dashboard data:', err);
    }
  };

  useEffect(() => {
    fetchInitialData();

    const socket = io(API_URL, { transports: ['websocket', 'polling'] });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('new_log', (log) => {
      const timeLabel = new Date(log.timestamp || Date.now()).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      setLogs((prev) => [log, ...prev].slice(0, 25));
      setLatencySeries((prev) =>
        [
          ...prev,
          {
            time: timeLabel,
            latencyMs: log.responseTimeMs,
            statusCode: log.statusCode,
            endpoint: log.endpoint,
          },
        ].slice(-30)
      );

      setOverview((prev) => {
        const nextTotal = prev.totalRequests + 1;
        const nextAvg = Math.round(
          (prev.avgLatencyMs * prev.totalRequests + log.responseTimeMs) / nextTotal
        );
        const prevErrors = Math.round((prev.errorRate / 100) * prev.totalRequests);
        const nextErrors = prevErrors + (log.statusCode >= 500 ? 1 : 0);
        const nextErrorRate = Number(((nextErrors / nextTotal) * 100).toFixed(1));

        return {
          ...prev,
          totalRequests: nextTotal,
          avgLatencyMs: nextAvg,
          errorRate: nextErrorRate,
        };
      });
    });

    socket.on('incident_update', (updated) => {
      setIncidents((prev) => {
        const exists = prev.some((inc) => inc._id === updated._id);
        return exists
          ? prev.map((inc) => (inc._id === updated._id ? updated : inc))
          : [updated, ...prev];
      });
      setOverview((prev) => ({
        ...prev,
        openIncidents: Math.max(prev.openIncidents, 1),
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleAnalyze = async (incidentId) => {
    setAnalyzingId(incidentId);
    try {
      const res = await fetch(`${API_URL}/api/v1/incidents/${incidentId}/analyze`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok && data.analysis) {
        setIncidents((prev) =>
          prev.map((inc) =>
            inc._id === incidentId ? { ...inc, aiAnalysis: data.analysis } : inc
          )
        );
        setCacheFlags((prev) => ({ ...prev, [incidentId]: data.cached }));
      }
    } catch (err) {
      console.error('AI analysis failed:', err);
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      {/* Header */}
      <header className="flex items-baseline justify-between border-b border-zinc-800 pb-4">
        <div className="flex items-baseline gap-4">
          <h1 className="text-lg font-semibold tracking-tight text-zinc-100">TraceFlow</h1>
          <span className="text-xs text-zinc-500">API Observability</span>
        </div>
        <span className="font-mono text-xs text-zinc-400">
          Stream: {connected ? 'Connected' : 'Disconnected'}
        </span>
      </header>

      {/* Flat KPI Strip */}
      <section className="grid grid-cols-2 divide-y divide-zinc-800 border-b border-zinc-800 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <Metric label="Requests" value={overview.totalRequests} />
        <Metric label="Avg Latency" value={`${overview.avgLatencyMs} ms`} />
        <Metric
          label="Error Rate"
          value={`${overview.errorRate}%`}
          tone={overview.errorRate > 0 ? 'text-rose-400' : 'text-zinc-100'}
        />
        <Metric
          label="Open Incidents"
          value={overview.openIncidents}
          tone={overview.openIncidents > 0 ? 'text-amber-400' : 'text-zinc-100'}
        />
      </section>

      {/* Latency Chart */}
      <section className="border-b border-zinc-800 py-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Response Latency (ms)
          </h2>
          <span className="font-mono text-xs text-zinc-500">Last 30 requests</span>
        </div>
        <div className="h-52 w-full">
          {latencySeries.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-zinc-600">
              No telemetry received yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={latencySeries}>
                <defs>
                  <linearGradient id="latencyFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a1a1aa" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#a1a1aa" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="time" stroke="#52525b" fontSize={11} tickLine={false} />
                <YAxis stroke="#52525b" fontSize={11} tickLine={false} unit="ms" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#09090b',
                    borderColor: '#27272a',
                    borderRadius: '4px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="latencyMs"
                  stroke="#e4e4e7"
                  strokeWidth={1.5}
                  fill="url(#latencyFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Incidents */}
      <section className="border-b border-zinc-800 py-8">
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wider text-zinc-400">
          Incidents
        </h2>
        {incidents.length === 0 ? (
          <p className="text-xs text-zinc-600">No 5xx incidents recorded.</p>
        ) : (
          <div className="divide-y divide-zinc-800/80 border-t border-zinc-800/80">
            {incidents.map((inc) => (
              <div key={inc._id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span className="text-rose-400">{inc.statusCode}</span>
                    <span className="text-zinc-200">
                      {inc.method} {inc.endpoint}
                    </span>
                    <span className="text-zinc-500">({inc.occurrenceCount} hits)</span>
                  </div>
                  <button
                    onClick={() => handleAnalyze(inc._id)}
                    disabled={analyzingId === inc._id}
                    className="border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {analyzingId === inc._id
                      ? 'Analyzing...'
                      : inc.aiAnalysis?.explanation
                      ? 'Refresh Analysis'
                      : 'Analyze Root Cause'}
                  </button>
                </div>

                <p className="mt-1.5 font-mono text-xs text-zinc-400">{inc.errorMessage}</p>

                {inc.aiAnalysis?.explanation && (
                  <div className="mt-4 space-y-3 border-l border-zinc-700 pl-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-300">Root Cause</span>
                      {cacheFlags[inc._id] !== undefined && (
                        <span className="font-mono text-[11px] text-zinc-500">
                          {cacheFlags[inc._id] ? 'from cache' : 'generated'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-300">
                      {inc.aiAnalysis.explanation}
                    </p>
                    {inc.aiAnalysis.suggestedFix && (
                      <pre className="overflow-x-auto border border-zinc-800 bg-zinc-900/70 p-3 font-mono text-[11px] text-zinc-200">
                        {inc.aiAnalysis.suggestedFix}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Request Log Table */}
      <section className="py-8">
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wider text-zinc-400">
          Recent Requests
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500">
                <th className="pb-2 font-medium">Method</th>
                <th className="pb-2 font-medium">Endpoint</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Latency</th>
                <th className="pb-2 font-medium text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 font-mono">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center font-sans text-zinc-600">
                    No requests recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log, idx) => (
                  <tr key={log._id || `${log.timestamp}-${idx}`} className="text-zinc-300">
                    <td className="py-2 text-zinc-500">{log.method}</td>
                    <td className="py-2">{log.endpoint}</td>
                    <td
                      className={`py-2 ${
                        log.statusCode >= 500
                          ? 'text-rose-400'
                          : log.statusCode >= 400
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {log.statusCode}
                    </td>
                    <td className="py-2 tabular-nums text-zinc-400">{log.responseTimeMs} ms</td>
                    <td className="py-2 text-right tabular-nums text-zinc-500">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function Metric({ label, value, tone = 'text-zinc-100' }) {
  return (
    <div className="px-4 py-5 first:pl-0">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={`mt-1 text-2xl font-medium tabular-nums tracking-tight ${tone}`}>{value}</p>
    </div>
  );
}
