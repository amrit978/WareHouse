import React, { useState } from 'react';
import { LocationSlot } from '../types';
import { useAuth } from '../context/AuthContext';
import { 
  Plus, 
  RefreshCw, 
  ArrowUpDown, 
  Package, 
  Check, 
  ShieldAlert, 
  Layers 
} from 'lucide-react';
import { PalletDetailModal } from './PalletDetailModal';
import { LoadPalletModal } from './LoadPalletModal';

interface WarehouseMapProps {
  locations: LocationSlot[];
  onRefresh: () => Promise<void>;
  isRefreshing: boolean;
  onPalletLoaded: () => void;
  onPalletUnloaded: () => void;
}

export const WarehouseMap: React.FC<WarehouseMapProps> = ({
  locations,
  onRefresh,
  isRefreshing,
  onPalletLoaded,
  onPalletUnloaded,
}) => {
  const { canOperateStock } = useAuth();
  const [selectedSlot, setSelectedSlot] = useState<LocationSlot | null>(null);
  const [isLoadModalOpen, setIsLoadModalOpen] = useState<boolean>(false);
  const [prefilledDestination, setPrefilledDestination] = useState<string>('');

  const totalStorage = 24;
  const occupiedCount = locations.filter(l => !l.is_transfer_point && l.is_occupied).length;
  const freeCount = totalStorage - occupiedCount;
  const occupancyRate = totalStorage > 0 ? ((occupiedCount / totalStorage) * 100).toFixed(1) : '0';

  const rows = [1, 2, 3, 4, 5];
  const cols = ['A', 'B', 'C', 'D', 'E'];

  const getSlot = (col: string, row: number): LocationSlot | undefined => {
    return locations.find(l => l.col === col && l.row === row);
  };

  const handleSlotClick = (slot: LocationSlot) => {
    if (slot.is_transfer_point) {
      setSelectedSlot(slot);
      return;
    }
    if (slot.is_occupied) {
      setSelectedSlot(slot);
    } else if (canOperateStock) {
      setPrefilledDestination(slot.code);
      setIsLoadModalOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Floor Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1C1C1C]">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Warehouse Floor Grid</h2>
          <p className="text-xs text-[#888888] mt-0.5">
            5×5 coordinate storage matrix with Transfer Dock A1
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-[#141414] border border-[#222222] text-xs font-mono text-[#888888]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>3s Sync Active</span>
          </div>

          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="btn-secondary text-xs px-3 py-1.5"
            data-testid="btn-refresh-map"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {canOperateStock ? (
            <button
              onClick={() => {
                setPrefilledDestination('');
                setIsLoadModalOpen(true);
              }}
              className="btn-primary text-xs px-3.5 py-1.5"
              data-testid="btn-open-load-modal"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              <span>Load Pallet</span>
            </button>
          ) : (
            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#191919] border border-[#2E2E2E] text-[#999999] text-xs">
              <ShieldAlert className="w-3.5 h-3.5 text-[#AAAAAA]" />
              <span>Auditor Mode (Read-Only)</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Floor Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* The 5x5 Warehouse Grid View */}
        <div className="lg:col-span-3 bg-[#0E0E0E] p-4 sm:p-6 rounded-xl border border-[#1F1F1F]">
          
          {/* Column Headers (A, B, C, D, E) */}
          <div className="grid grid-cols-6 gap-2 mb-2">
            <div className="text-center font-mono text-xs font-bold text-[#444444]">R \ C</div>
            {cols.map(col => (
              <div key={col} className="text-center font-mono text-xs font-bold text-[#888888] py-1">
                Column {col}
              </div>
            ))}
          </div>

          {/* Grid Rows 1 to 5 */}
          <div className="space-y-2">
            {rows.map(row => (
              <div key={row} className="grid grid-cols-6 gap-2 items-center">
                <div className="text-center font-mono text-xs font-bold text-[#555555]">
                  Row {row}
                </div>

                {cols.map(col => {
                  const slot = getSlot(col, row);
                  if (!slot) return <div key={col} className="aspect-square bg-[#111111] rounded-lg" />;

                  const isTransfer = slot.is_transfer_point;
                  const isOcc = slot.is_occupied;

                  return (
                    <div
                      key={slot.code}
                      onClick={() => handleSlotClick(slot)}
                      className={`grid-cell ${
                        isTransfer
                          ? 'cell-transfer'
                          : isOcc
                          ? 'cell-occupied'
                          : 'cell-free'
                      }`}
                      data-testid={`slot-${slot.code}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`Location ${slot.code}: ${
                        isTransfer ? 'Transfer Point A1' : isOcc ? `Occupied by ${slot.pallet?.pallet_number}` : 'Free'
                      }`}
                    >
                      {/* Coordinate & Status Badge */}
                      <div className="w-full flex items-center justify-between text-[11px] font-mono mb-1">
                        <span className="font-bold text-white">{slot.code}</span>
                        {isTransfer ? (
                          <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-[#1E293B] text-[#93C5FD]">
                            A1
                          </span>
                        ) : isOcc ? (
                          <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-[#2D1519] text-[#F87171]">
                            OCCUPIED
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-[#102416] text-[#4ADE80]">
                            FREE
                          </span>
                        )}
                      </div>

                      {/* Cell Center Content */}
                      <div className="flex-1 flex flex-col items-center justify-center text-center w-full px-1">
                        {isTransfer ? (
                          <>
                            <ArrowUpDown className="w-5 h-5 text-[#93C5FD] mb-1" />
                            <span className="text-[10px] font-mono font-semibold text-[#E2E8F0]">
                              TRANSFER POINT
                            </span>
                            <span className="text-[9px] text-[#64748B]">Transit Dock</span>
                          </>
                        ) : isOcc ? (
                          <>
                            <span className="text-[11px] font-mono font-bold text-white truncate max-w-full">
                              {slot.pallet?.pallet_number}
                            </span>
                            <span className="text-[9px] text-[#A1A1A1] truncate max-w-full">
                              {slot.pallet?.product_name}
                            </span>
                            <span className="text-[9px] font-mono text-[#F87171] mt-0.5">
                              Qty: {slot.pallet?.quantity}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-[10px] font-mono text-[#4ADE80]">Available</span>
                            {canOperateStock && (
                              <span className="text-[8px] text-[#666666] mt-0.5">Click to Load</span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Color & Accessibility Legend */}
          <div className="mt-6 pt-4 border-t border-[#1C1C1C] flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#777777]">
            <div className="flex flex-wrap items-center gap-5">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                <span className="text-[#A1A1A1]">Free Location (Green + FREE badge)</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
                <span className="text-[#A1A1A1]">Occupied Location (Red + OCCUPIED badge)</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]" />
                <span className="text-[#A1A1A1]">Transfer Point A1 (Blue + Transit badge)</span>
              </div>
            </div>
            <div className="text-[11px] text-[#555555]">
              WCAG 2.1 Compliant Indicators
            </div>
          </div>
        </div>

        {/* Right Architectural Specifications */}
        <div className="space-y-4">
          <div className="bg-[#0E0E0E] p-5 rounded-xl border border-[#1F1F1F] space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#888888] font-mono">
              System Metrics
            </h3>
            <div className="space-y-2 pt-1 font-mono text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-[#1A1A1A]">
                <span className="text-[#666666]">Storage Capacity</span>
                <span className="font-bold text-white">{totalStorage} slots</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#1A1A1A]">
                <span className="text-[#666666]">Occupied Storage</span>
                <span className="font-bold text-[#F87171]">{occupiedCount} slots</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#1A1A1A]">
                <span className="text-[#666666]">Available Storage</span>
                <span className="font-bold text-[#4ADE80]">{freeCount} slots</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#666666]">Capacity Utilization</span>
                <span className="font-bold text-white">{occupancyRate}%</span>
              </div>
            </div>
          </div>

          <div className="bg-[#0E0E0E] p-5 rounded-xl border border-[#1F1F1F] space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#888888] font-mono">
              Operating Protocols
            </h3>
            <div className="text-xs text-[#777777] space-y-2.5 leading-relaxed">
              <p>
                <strong>Intake Protocol</strong>: Pallets arrive at A1 and are routed by shuttle to target coordinates.
              </p>
              <p>
                <strong>Unload Protocol</strong>: Unloading transfers inventory back to A1, clearing warehouse stock immediately.
              </p>
              <p>
                <strong>Concurrency</strong>: Database pessimistic locking guarantees slot safety.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Pallet Detail Modal */}
      {selectedSlot && (
        <PalletDetailModal
          slot={selectedSlot}
          availableLocations={locations}
          onClose={() => setSelectedSlot(null)}
          onUnloadSuccess={() => {
            setSelectedSlot(null);
            onPalletUnloaded();
          }}
          onTransferSuccess={() => {
            setSelectedSlot(null);
            onPalletLoaded();
          }}
        />
      )}

      {/* Load Pallet Modal */}
      {isLoadModalOpen && (
        <LoadPalletModal
          locations={locations}
          prefilledDestination={prefilledDestination}
          onClose={() => setIsLoadModalOpen(false)}
          onSuccess={() => {
            setIsLoadModalOpen(false);
            onPalletLoaded();
          }}
        />
      )}
    </div>
  );
};
