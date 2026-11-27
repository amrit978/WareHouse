import React, { useState, useEffect } from 'react';
import { LocationSlot } from '../types';
import { api } from '../api';
import { 
  X, 
  PackagePlus, 
  AlertCircle, 
  Check, 
  ArrowRight,
  Info
} from 'lucide-react';

interface LoadPalletModalProps {
  locations: LocationSlot[];
  prefilledDestination?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const LoadPalletModal: React.FC<LoadPalletModalProps> = ({
  locations,
  prefilledDestination = '',
  onClose,
  onSuccess,
}) => {
  const freeLocations = locations.filter(l => !l.is_transfer_point && !l.is_occupied);

  const [palletNumber, setPalletNumber] = useState<string>('');
  const [barcode, setBarcode] = useState<string>('');
  const [productName, setProductName] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(50);
  const [destination, setDestination] = useState<string>(prefilledDestination || (freeLocations[0]?.code || ''));
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  useEffect(() => {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    setPalletNumber(`PAL-${randomSuffix}`);
    setBarcode(`BC-${randomSuffix}`);
    if (prefilledDestination) {
      setDestination(prefilledDestination);
    } else if (freeLocations.length > 0 && !destination) {
      setDestination(freeLocations[0].code);
    }
  }, [prefilledDestination]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!palletNumber.trim()) {
      setError('Pallet number is required.');
      return;
    }
    if (!barcode.trim()) {
      setError('Barcode is required.');
      return;
    }
    if (!productName.trim()) {
      setError('Item/Product name is required.');
      return;
    }
    if (quantity <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }
    if (!destination) {
      setError('Please select an available destination storage location.');
      return;
    }
    if (destination === 'A1') {
      setError('Location A1 is the Transfer Point and cannot be used for storage.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.loadPallet({
        pallet_number: palletNumber.trim(),
        barcode: barcode.trim(),
        product_name: productName.trim(),
        quantity: Number(quantity),
        destination,
      });

      setSuccessMsg(res.message || `Pallet ${palletNumber} successfully loaded at ${destination}.`);
      setTimeout(() => {
        onSuccess();
      }, 700);
    } catch (err: any) {
      setError(err.message || 'Failed to load pallet.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div 
        className="w-full max-w-lg bg-[#111111] border border-[#222222] rounded-xl shadow-2xl overflow-hidden"
        data-testid="load-pallet-modal"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#1F1F1F] flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-md bg-[#161616] border border-[#262626] text-white">
              <PackagePlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white font-mono">Pallet Intake & Storage</h3>
              <p className="text-[11px] text-[#777777]">
                Pallet arrival at Transfer Dock A1 &rarr; Shuttle transfer to rack
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-[#777777] hover:text-white hover:bg-[#1A1A1A] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#201012] border border-[#40181C] text-[#F87171] text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-[#0E1F14] border border-[#1A3D26] text-[#4ADE80] text-xs flex items-center space-x-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#A1A1A1]">Pallet Number</label>
              <input
                type="text"
                value={palletNumber}
                onChange={e => setPalletNumber(e.target.value)}
                placeholder="e.g. PAL-1001"
                className="sirnik-input font-mono text-xs"
                data-testid="input-pallet-number"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A1A1A1]">Barcode</label>
              <input
                type="text"
                value={barcode}
                onChange={e => setBarcode(e.target.value)}
                placeholder="e.g. BC-1001"
                className="sirnik-input font-mono text-xs"
                data-testid="input-barcode"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A1A1A1]">Item / Product Name</label>
            <input
              type="text"
              value={productName}
              onChange={e => setProductName(e.target.value)}
              placeholder="e.g. High-Density Microprocessors"
              className="sirnik-input text-xs"
              data-testid="input-product-name"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#A1A1A1]">Quantity</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={e => setQuantity(Number(e.target.value))}
                className="sirnik-input font-mono text-xs"
                data-testid="input-quantity"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A1A1A1]">Destination Rack</label>
              <select
                value={destination}
                onChange={e => setDestination(e.target.value)}
                className="sirnik-input font-mono text-xs"
                data-testid="select-destination"
                required
              >
                {freeLocations.length === 0 ? (
                  <option value="" disabled>All storage locations occupied</option>
                ) : (
                  freeLocations.map(loc => (
                    <option key={loc.code} value={loc.code}>
                      Location {loc.code} (Free)
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="p-3 bg-[#161616] border border-[#242424] rounded-lg flex items-start space-x-2 text-[11px] text-[#888888]">
            <Info className="w-3.5 h-3.5 text-[#AAAAAA] shrink-0 mt-0.5" />
            <p>
              Pallet enters via <strong>Transfer Point A1</strong>. The automated shuttle transports the cargo to destination rack <strong>{destination || '...'}</strong>.
            </p>
          </div>

          <div className="pt-2 flex items-center space-x-3">
            <button
              type="submit"
              disabled={isSubmitting || freeLocations.length === 0}
              className="flex-1 btn-primary py-2 text-xs"
              data-testid="btn-submit-load"
            >
              <span>{isSubmitting ? 'Transferring...' : 'Confirm Intake'}</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="btn-secondary py-2 text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
