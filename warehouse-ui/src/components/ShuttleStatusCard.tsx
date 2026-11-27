import React, { useState, useEffect } from 'react';
import { Shuttle } from '../types';
import { api } from '../api';
import { 
  Activity, 
  BatteryCharging, 
  RefreshCw, 
  Cpu, 
  Wifi, 
  MapPin, 
  ShieldCheck
} from 'lucide-react';

export const ShuttleStatusCard: React.FC = () => {
  const [shuttle, setShuttle] = useState<Shuttle | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const fetchShuttle = async () => {
    try {
      const data = await api.getShuttleStatus();
      setShuttle(data);
    } catch (err) {
      console.error('Failed to load shuttle status', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchShuttle();
    const interval = setInterval(fetchShuttle, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6 max-w-4xl" data-testid="shuttle-status-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1C1C1C]">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <span>Autonomous Shuttle Telemetry</span>
          </h2>
          <p className="text-xs text-[#888888] mt-0.5">
            AGV unit managing pallet transfers between Transfer Dock A1 and storage racks
          </p>
        </div>

        <button
          onClick={() => {
            setIsRefreshing(true);
            fetchShuttle();
          }}
          disabled={isRefreshing}
          className="btn-secondary text-xs px-3 py-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-xs text-[#888888] font-mono">Loading telemetry...</div>
      ) : shuttle ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          
          {/* Main Status Card */}
          <div className="md:col-span-2 bg-[#0E0E0E] p-6 rounded-xl border border-[#1F1F1F] space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#1A1A1A]">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg bg-[#141414] border border-[#242424] flex items-center justify-center text-white">
                  <Cpu className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white font-mono">{shuttle.shuttle_id}</h3>
                  <span className="text-xs text-[#777777]">AGV Subsystem Controller</span>
                </div>
              </div>

              <div className="flex items-center space-x-2 px-2.5 py-1 rounded bg-[#102416] text-[#4ADE80] text-xs font-mono font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                <span>{shuttle.status}</span>
              </div>
            </div>

            {/* Battery Indicator Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#888888] flex items-center space-x-1.5">
                  <BatteryCharging className="w-4 h-4 text-white" />
                  <span>Battery Reserve</span>
                </span>
                <span className="font-bold text-white text-sm">{shuttle.battery_percentage}%</span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[#1A1A1A] overflow-hidden">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${shuttle.battery_percentage}%` }}
                />
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="p-3 rounded-lg bg-[#141414] border border-[#1E1E1E]">
                <div className="text-xs text-[#777777] font-mono mb-1">Last Active Position</div>
                <span className="text-base font-bold text-white font-mono">{shuttle.last_position}</span>
              </div>

              <div className="p-3 rounded-lg bg-[#141414] border border-[#1E1E1E]">
                <div className="text-xs text-[#777777] font-mono mb-1">Wireless Link</div>
                <span className="text-xs font-mono text-[#4ADE80]">Active (100% SNR)</span>
              </div>
            </div>
          </div>

          {/* Operational Rules */}
          <div className="bg-[#0E0E0E] p-6 rounded-xl border border-[#1F1F1F] space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#888888] font-mono">
              Dispatch Logic
            </h4>
            <div className="text-xs text-[#777777] space-y-3 leading-relaxed">
              <p>
                The automated shuttle moves pallets between Transfer Point A1 and warehouse racks.
              </p>
              <div className="p-3 rounded-lg bg-[#141414] border border-[#1E1E1E] space-y-1">
                <span className="text-[11px] font-mono text-white font-semibold">Load Cycle:</span>
                <p className="text-[11px] text-[#777777]">Pallet arrives at A1 &rarr; Shuttle transfers to rack &rarr; Returns to IDLE.</p>
              </div>
              <div className="p-3 rounded-lg bg-[#141414] border border-[#1E1E1E] space-y-1">
                <span className="text-[11px] font-mono text-white font-semibold">Unload Cycle:</span>
                <p className="text-[11px] text-[#777777]">Shuttle fetches pallet from rack &rarr; Transports to A1 &rarr; Stock cleared.</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
