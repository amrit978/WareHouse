import React, { useState } from 'react';
import { LocationSlot } from '../types';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { 
  X, 
  Package, 
  Trash2, 
  Calendar, 
  User, 
  Hash, 
  Barcode, 
  Layers, 
  AlertTriangle
} from 'lucide-react';

interface PalletDetailModalProps {
  slot: LocationSlot;
  onClose: () => void;
  onUnloadSuccess: () => void;
}

export const PalletDetailModal: React.FC<PalletDetailModalProps> = ({
  slot,
  onClose,
  onUnloadSuccess,
}) => {
  const { canOperateStock } = useAuth();
  const [isUnloading, setIsUnloading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [confirmUnload, setConfirmUnload] = useState<boolean>(false);

  const pallet = slot.pallet;
  const isTransfer = slot.is_transfer_point;

  const handleUnload = async () => {
    setIsUnloading(true);
    setError('');
    try {
      await api.unloadPallet(slot.code);
      onUnloadSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to unload pallet.');
      setIsUnloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div 
        className="w-full max-w-md bg-[#111111] border border-[#222222] rounded-xl shadow-2xl overflow-hidden"
        data-testid="pallet-detail-modal"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#1F1F1F] flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className={`p-1.5 rounded-md ${isTransfer ? 'bg-[#1E293B] text-[#93C5FD]' : 'bg-[#2D1519] text-[#F87171]'}`}>
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white font-mono">
                {isTransfer ? 'Transfer Point A1' : `Location ${slot.code}`}
              </h3>
              <p className="text-[11px] text-[#777777]">
                {isTransfer ? 'Transit Intake & Discharge Dock' : 'Active storage allocation'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-[#777777] hover:text-white hover:bg-[#1A1A1A] transition-colors"
            data-testid="btn-close-modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#201012] border border-[#40181C] text-[#F87171] text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isTransfer ? (
            <div className="p-3.5 rounded-lg bg-[#14171E] border border-[#26334D] text-[#CCCCCC] text-xs space-y-2 leading-relaxed">
              <p className="font-semibold text-white">Transit Handling Zone</p>
              <p>
                Transfer Point A1 serves as the entrance dock and departure transit station for the warehouse.
                New pallets enter through A1 before automated shuttle dispatch, and unloaded pallets transit through A1 before departing stock.
              </p>
              <p className="text-[#888888] italic">No static pallets are stored in A1.</p>
            </div>
          ) : pallet ? (
            <div className="space-y-4">
              {/* Product and Pallet Spec */}
              <div className="p-3.5 rounded-lg bg-[#161616] border border-[#242424] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-[#4ADE80] font-bold">{pallet.pallet_number}</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#2D1519] text-[#F87171]">
                    STORED
                  </span>
                </div>
                <h4 className="text-base font-bold text-white tracking-tight">{pallet.product_name}</h4>
                <div className="flex items-center space-x-1.5 text-xs text-[#777777] font-mono">
                  <Barcode className="w-3.5 h-3.5 text-[#555555]" />
                  <span>Barcode: {pallet.barcode}</span>
                </div>
              </div>

              {/* Barcode Visualization */}
              <div className="p-2.5 bg-[#0A0A0A] rounded-lg border border-[#1C1C1C] flex flex-col items-center justify-center">
                <div className="font-mono tracking-widest text-[#555555] text-xs mb-1 select-none">
                  ||||||| | |||| | |||||| || | |||| ||| ||||
                </div>
                <span className="font-mono text-[10px] text-[#777777]">{pallet.barcode}</span>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-[#141414] border border-[#1E1E1E]">
                  <span className="text-[11px] text-[#666666] block mb-0.5">Quantity</span>
                  <span className="text-sm font-bold text-white font-mono">{pallet.quantity} units</span>
                </div>

                <div className="p-2.5 rounded-lg bg-[#141414] border border-[#1E1E1E]">
                  <span className="text-[11px] text-[#666666] block mb-0.5">Location</span>
                  <span className="text-sm font-bold text-white font-mono">{slot.code}</span>
                </div>

                <div className="p-2.5 rounded-lg bg-[#141414] border border-[#1E1E1E]">
                  <span className="text-[11px] text-[#666666] block mb-0.5">Loaded By</span>
                  <span className="text-xs font-medium text-[#CCCCCC]">{pallet.loaded_by_username || 'Technician'}</span>
                </div>

                <div className="p-2.5 rounded-lg bg-[#141414] border border-[#1E1E1E]">
                  <span className="text-[11px] text-[#666666] block mb-0.5">Timestamp</span>
                  <span className="text-[10px] text-[#888888] font-mono">
                    {new Date(pallet.created_at).toLocaleTimeString()}
                  </span>
                </div>
              </div>

              {/* Unload Action */}
              {canOperateStock && (
                <div className="pt-2">
                  {!confirmUnload ? (
                    <button
                      onClick={() => setConfirmUnload(true)}
                      className="w-full btn-secondary py-2 text-xs text-[#F87171] hover:text-white hover:bg-[#201012] hover:border-[#40181C]"
                      data-testid="btn-trigger-unload"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1.5 text-[#F87171]" />
                      <span>Unload Pallet from {slot.code}</span>
                    </button>
                  ) : (
                    <div className="p-3.5 rounded-lg bg-[#1C1113] border border-[#3A1E24] space-y-2.5">
                      <p className="text-xs text-[#CCCCCC] leading-relaxed">
                        Confirm unload of pallet <strong>{pallet.pallet_number}</strong> back to Transfer Dock A1?
                      </p>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={handleUnload}
                          disabled={isUnloading}
                          className="flex-1 py-1.5 px-3 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-xs"
                          data-testid="btn-confirm-unload"
                        >
                          {isUnloading ? 'Processing...' : 'Confirm Unload'}
                        </button>
                        <button
                          onClick={() => setConfirmUnload(false)}
                          disabled={isUnloading}
                          className="py-1.5 px-3 rounded-md bg-[#222222] text-[#888888] hover:text-white text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#777777] text-center py-4">No pallet stored in this location.</p>
          )}
        </div>
      </div>
    </div>
  );
};
