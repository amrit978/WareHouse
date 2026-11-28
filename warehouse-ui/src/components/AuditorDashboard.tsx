import React, { useState, useEffect } from 'react';
import { DashboardData } from '../types';
import { api } from '../api';
import { 
  BarChart3, 
  TrendingUp, 
  Package, 
  Check, 
  RefreshCw, 
  Layers, 
  FileText, 
  Info,
  Calendar
} from 'lucide-react';

export const AuditorDashboard: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const fetchDashboard = async () => {
    try {
      const result = await api.getDashboardData();
      setData(result);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 4000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return <div className="p-12 text-center text-xs text-[#888888] font-mono">Loading analytics...</div>;
  }

  if (!data) {
    return (
      <div className="p-8 text-center text-[#F87171] text-xs bg-[#1C1113] rounded-xl border border-[#3A1E24]">
        Unable to load auditor statistics. Check permissions or network connection.
      </div>
    );
  }

  const { current_statistics, history_7_days, recent_audit_logs } = data;

  return (
    <div className="space-y-6" data-testid="auditor-dashboard-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1C1C1C]">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <span>Auditor Analytics & Compliance</span>
          </h2>
          <p className="text-xs text-[#888888] mt-0.5">
            Real-time inspection of storage capacity, 7-day occupancy trends, and audit event ledger
          </p>
        </div>

        <button
          onClick={() => {
            setIsRefreshing(true);
            fetchDashboard();
          }}
          disabled={isRefreshing}
          className="btn-secondary text-xs px-3 py-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0E0E0E] p-5 rounded-xl border border-[#1F1F1F]">
          <div className="text-xs text-[#777777] font-mono mb-1">
            <span className="text-[#888888]">Storage Capacity</span>
          </div>
          <div className="text-2xl font-bold text-white font-mono">{current_statistics.total_storage_locations}</div>
          <p className="text-[11px] text-[#555555] mt-1">Excludes Transfer Dock A1</p>
        </div>

        <div className="bg-[#0E0E0E] p-5 rounded-xl border border-[#1F1F1F]">
          <div className="text-xs text-[#777777] font-mono mb-1">
            <span className="text-[#888888]">Occupied Slots</span>
          </div>
          <div className="text-2xl font-bold text-[#F87171] font-mono">{current_statistics.occupied_locations}</div>
          <p className="text-[11px] text-[#555555] mt-1">Active pallets stored</p>
        </div>

        <div className="bg-[#0E0E0E] p-5 rounded-xl border border-[#1F1F1F]">
          <div className="text-xs text-[#777777] font-mono mb-1">
            <span className="text-[#888888]">Available Slots</span>
          </div>
          <div className="text-2xl font-bold text-[#4ADE80] font-mono">{current_statistics.free_locations}</div>
          <p className="text-[11px] text-[#555555] mt-1">Free for intake</p>
        </div>

        <div className="bg-[#0E0E0E] p-5 rounded-xl border border-[#1F1F1F]">
          <div className="text-xs text-[#777777] font-mono mb-1">
            <span className="text-[#888888]">Utilization Rate</span>
          </div>
          <div className="text-2xl font-bold text-white font-mono">{current_statistics.occupancy_percentage}%</div>
          <p className="text-[11px] text-[#555555] mt-1">Of 24 rack locations</p>
        </div>
      </div>

      {/* 7-Day Occupancy Chart */}
      <div className="bg-[#0E0E0E] p-6 rounded-xl border border-[#1F1F1F] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1A1A1A]">
          <div>
            <h3 className="text-sm font-bold text-white font-mono">
              7-Day Warehouse Occupancy vs. Free Capacity
            </h3>
            <p className="text-xs text-[#777777] mt-0.5">
              Daily storage utilization trajectory
            </p>
          </div>

          <div className="flex items-center space-x-4 text-xs font-mono">
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
              <span className="text-[#888888]">Occupied Slots</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
              <span className="text-[#888888]">Free Slots</span>
            </div>
          </div>
        </div>

        {/* Dual Bar Column Chart */}
        <div className="w-full pt-4 pb-2" data-testid="occupancy-chart">
          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-64 border-b border-l border-[#222222] px-2 sm:px-4 pb-2">
            {history_7_days.map((day, idx) => {
              const total = day.total_locations || 24;
              const occHeight = (day.occupied_count / total) * 100;
              const freeHeight = (day.free_count / total) * 100;
              const isToday = idx === history_7_days.length - 1;

              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center h-full justify-end group relative cursor-pointer"
                  onMouseEnter={() => setHoveredDay(idx)}
                  onMouseLeave={() => setHoveredDay(null)}
                >
                  {/* Tooltip */}
                  {hoveredDay === idx && (
                    <div className="absolute -top-24 z-30 bg-[#161616] border border-[#333333] p-2.5 rounded-lg shadow-xl text-[11px] font-mono min-w-[140px] pointer-events-none">
                      <div className="font-bold text-white border-b border-[#222222] pb-1 mb-1">
                        {isToday ? 'Today (Live)' : day.date}
                      </div>
                      <div className="text-[#F87171]">Occupied: {day.occupied_count}</div>
                      <div className="text-[#4ADE80]">Free: {day.free_count}</div>
                      <div className="text-white font-bold mt-1">Rate: {day.occupancy_percentage}%</div>
                    </div>
                  )}

                  {/* Dual Bar Column */}
                  <div className="w-full max-w-[40px] flex items-end justify-center space-x-1 h-full">
                    {/* Occupied Bar */}
                    <div
                      className="w-1/2 rounded-t bg-[#DC2626] group-hover:bg-[#EF4444] transition-all relative"
                      style={{ height: `${Math.max(occHeight, 6)}%` }}
                    >
                      <span className="text-[10px] font-mono font-bold text-white absolute -top-4 left-1/2 -translate-x-1/2 hidden sm:block">
                        {day.occupied_count}
                      </span>
                    </div>

                    {/* Free Bar */}
                    <div
                      className="w-1/2 rounded-t bg-[#16A34A] group-hover:bg-[#22C55E] transition-all relative"
                      style={{ height: `${Math.max(freeHeight, 6)}%` }}
                    >
                      <span className="text-[10px] font-mono font-bold text-white absolute -top-4 left-1/2 -translate-x-1/2 hidden sm:block">
                        {day.free_count}
                      </span>
                    </div>
                  </div>

                  {/* Date label */}
                  <div className="mt-3 text-center">
                    <span className={`block text-[11px] font-mono ${isToday ? 'text-white font-bold' : 'text-[#777777]'}`}>
                      {isToday ? 'Today' : `D-${history_7_days.length - 1 - idx}`}
                    </span>
                    <span className="text-[9px] text-[#555555] block truncate max-w-[50px]">
                      {day.date.slice(5)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Narrative Methodology */}
        <div className="p-3.5 rounded-lg bg-[#141414] border border-[#222222] flex items-start space-x-3 text-xs leading-relaxed text-[#888888]">
          <Info className="w-4 h-4 text-[#AAAAAA] shrink-0 mt-0.5" />
          <p>
            <strong>Definition</strong>: Daily values represent end-of-day snapshots of storage allocations recorded at 23:59 UTC. Transfer Point A1 is excluded because it functions strictly as a transient transfer dock. Day 7 connects directly with the live database state, reflecting all additions and removals performed by technicians in real-time.
          </p>
        </div>
      </div>

      {/* Audit Event Ledger */}
      <div className="bg-[#0E0E0E] p-6 rounded-xl border border-[#1F1F1F] space-y-4">
        <h3 className="text-sm font-bold text-white font-mono">
          Warehouse Audit Event Ledger
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#CCCCCC]">
            <thead>
              <tr className="border-b border-[#1F1F1F] text-[#777777] font-mono text-[11px]">
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Pallet / Target</th>
                <th className="py-2.5 px-3">Location</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {recent_audit_logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#555555]">
                    No audit records registered.
                  </td>
                </tr>
              ) : (
                recent_audit_logs.map(log => (
                  <tr key={log.id} className="hover:bg-[#141414] transition-colors">
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#777777]">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                        log.action === 'LOAD' 
                          ? 'bg-[#102416] text-[#4ADE80]'
                          : log.action === 'UNLOAD'
                          ? 'bg-[#2D1519] text-[#F87171]'
                          : 'bg-[#222222] text-[#E0E0E0]'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-white">{log.pallet_number || '—'}</td>
                    <td className="py-2.5 px-3 font-mono text-[#93C5FD]">{log.location_code || '—'}</td>
                    <td className="py-2.5 px-3 text-[#A1A1A1]">{log.performed_by_username}</td>
                    <td className="py-2.5 px-3 text-[#777777] text-[11px]">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
