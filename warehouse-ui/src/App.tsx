import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { WarehouseMap } from './components/WarehouseMap';
import { ShuttleStatusCard } from './components/ShuttleStatusCard';
import { AuditorDashboard } from './components/AuditorDashboard';
import { UserManagement } from './components/UserManagement';
import { LocationSlot } from './types';
import { api } from './api';
import { 
  ArrowRight, 
  Lock, 
  User as UserIcon, 
  ShieldCheck, 
  AlertCircle,
  Layers,
  ArrowUpDown,
  Zap
} from 'lucide-react';

const UnauthenticatedLanding: React.FC<{ locations: LocationSlot[] }> = ({ locations }) => {
  const { login } = useAuth();
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // Fallback sample locations for preview if not yet loaded
  const displayLocations: LocationSlot[] = locations.length > 0 ? locations : (() => {
    const defaultSlots: LocationSlot[] = [];
    const cols = ['A', 'B', 'C', 'D', 'E'];
    for (let c of cols) {
      for (let r = 1; r <= 5; r++) {
        const code = `${c}${r}`;
        const isTransfer = code === 'A1';
        const isSampleOcc = ['B2', 'C3', 'D4', 'E5', 'A3'].includes(code);
        defaultSlots.push({
          id: defaultSlots.length + 1,
          code,
          col: c,
          row: r,
          is_transfer_point: isTransfer,
          is_occupied: isSampleOcc,
          pallet: isSampleOcc ? {
            id: 1,
            pallet_number: `PAL-${code}`,
            barcode: `BC-${code}`,
            product_name: 'Stored Inventory',
            quantity: 50,
            status: 'STORED',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          } : null
        });
      }
    }
    return defaultSlots;
  })();

  const totalStorage = 24;
  const occupiedCount = displayLocations.filter(l => !l.is_transfer_point && l.is_occupied).length;
  const freeCount = totalStorage - occupiedCount;

  const rows = [1, 2, 3, 4, 5];
  const cols = ['A', 'B', 'C', 'D', 'E'];

  const getSlot = (col: string, row: number) => {
    return displayLocations.find(l => l.col === col && l.row === row);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await login(username.trim(), password);
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
      setIsLoading(false);
    }
  };

  const fillDemoAccount = (role: 'admin' | 'auditor' | 'technician') => {
    setError('');
    if (role === 'admin') {
      setUsername('demo_admin');
      setPassword('AdminDemo@Pass2026!');
    } else if (role === 'auditor') {
      setUsername('demo_auditor');
      setPassword('AuditorDemo@Pass2026!');
    } else {
      setUsername('demo_technician');
      setPassword('TechnicianDemo@Pass2026!');
    }
  };

  return (
    <div className="space-y-16 py-6 sm:py-10 max-w-7xl mx-auto">
      {/* 2-Column Hero & Sign In Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        
        {/* Left: Editorial Hero Content */}
        <div className="lg:col-span-7 space-y-6 pt-2">
          <div className="inline-flex items-center space-x-2 text-xs font-mono text-[#888888] uppercase tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
            <span>Warehouse Operating System</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08]">
            Precision Warehouse Coordination.
          </h1>

          <p className="text-sm sm:text-base text-[#888888] leading-relaxed max-w-xl">
            Automated 5×5 floor grid orchestration, transit dock management via Transfer Point A1, and autonomous stock dispatch with granular role governance.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-6 text-xs font-mono text-[#666666]">
            <div>
              <span className="text-white font-bold text-sm block">24 Slots</span>
              <span>Storage Matrix</span>
            </div>
            <div className="border-l border-[#222222] pl-6">
              <span className="text-white font-bold text-sm block">Point A1</span>
              <span>Transit Dock</span>
            </div>
            <div className="border-l border-[#222222] pl-6">
              <span className="text-white font-bold text-sm block">&lt; 3.0s</span>
              <span>Auto Sync</span>
            </div>
          </div>
        </div>

        {/* Right: Minimal Architectural Sign-In Card */}
        <div className="lg:col-span-5 bg-[#111111] border border-[#222222] rounded-xl p-6 sm:p-7 shadow-2xl space-y-5">
          <div className="border-b border-[#1F1F1F] pb-3">
            <h2 className="text-base font-bold text-white tracking-tight flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-white" />
              <span>Workspace Console</span>
            </h2>
            <p className="text-xs text-[#777777] mt-0.5">Authenticate to manage warehouse stock</p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#201012] border border-[#40181C] text-[#F87171] text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs text-[#A1A1A1] flex items-center space-x-1.5 font-medium">
                <UserIcon className="w-3.5 h-3.5 text-[#666666]" />
                <span>Username</span>
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="e.g. demo_technician"
                className="sirnik-input text-xs font-mono"
                data-testid="input-username"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A1A1A1] flex items-center space-x-1.5 font-medium">
                <Lock className="w-3.5 h-3.5 text-[#666666]" />
                <span>Password</span>
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="sirnik-input text-xs font-mono"
                data-testid="input-password"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary py-2.5 text-xs font-semibold flex items-center justify-center space-x-2"
              data-testid="btn-login-submit"
            >
              <span>{isLoading ? 'Authenticating...' : 'Sign In to Workspace'}</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="pt-3 border-t border-[#1F1F1F] space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#666666] font-mono">
              <span className="flex items-center space-x-1">
                <Zap className="w-3 h-3 text-[#AAAAAA]" />
                <span>Quick Demo Autofill:</span>
              </span>
              <span>Shortcuts</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('technician')}
                className="py-1.5 px-2 rounded-md bg-[#161616] hover:bg-[#222222] border border-[#262626] text-[#CCCCCC] text-[11px] font-mono transition-colors text-center"
                data-testid="btn-fill-technician"
              >
                Technician
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('auditor')}
                className="py-1.5 px-2 rounded-md bg-[#161616] hover:bg-[#222222] border border-[#262626] text-[#CCCCCC] text-[11px] font-mono transition-colors text-center"
                data-testid="btn-fill-auditor"
              >
                Auditor
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('admin')}
                className="py-1.5 px-2 rounded-md bg-[#161616] hover:bg-[#222222] border border-[#262626] text-[#CCCCCC] text-[11px] font-mono transition-colors text-center"
                data-testid="btn-fill-admin"
              >
                Admin
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Column Specifications Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-[#1C1C1C]">
        <div className="space-y-2">
          <span className="text-xs font-mono text-[#555555]">01 / ARCHITECTURE</span>
          <h3 className="text-sm font-semibold text-white">5×5 Storage Plane</h3>
          <p className="text-xs text-[#777777] leading-relaxed">
            Columns A–E and rows 1–5 providing 24 dedicated storage slots and one central transfer dock.
          </p>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-mono text-[#555555]">02 / TRANSIT DOCK</span>
          <h3 className="text-sm font-semibold text-white">Transfer Point A1</h3>
          <p className="text-xs text-[#777777] leading-relaxed">
            Inbound pallets arrive via A1 for palletization; outbound cargo clears from A1 without lingering storage.
          </p>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-mono text-[#555555]">03 / RBAC GOVERNANCE</span>
          <h3 className="text-sm font-semibold text-white">Access Separation</h3>
          <p className="text-xs text-[#777777] leading-relaxed">
            Backend API boundaries protecting stock mutations, auditor metrics, and administrator rights.
          </p>
        </div>
      </div>

      {/* Live Warehouse Floor Grid Preview */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#1A1A1A]">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Live Grid Floor Preview</h2>
            <p className="text-xs text-[#777777]">Interactive floor visualization running in real-time</p>
          </div>

          <div className="flex items-center space-x-4 text-xs font-mono text-[#888888]">
            <span>Occupied: <strong className="text-white">{occupiedCount}</strong>/{totalStorage}</span>
            <span>Free: <strong className="text-white">{freeCount}</strong>/{totalStorage}</span>
          </div>
        </div>

        <div className="bg-[#0E0E0E] p-5 sm:p-7 rounded-xl border border-[#1F1F1F]">
          <div className="grid grid-cols-6 gap-2 mb-2 text-center text-xs font-mono text-[#555555]">
            <div></div>
            {cols.map(c => <div key={c} className="font-semibold text-[#888888]">Column {c}</div>)}
          </div>

          <div className="space-y-2">
            {rows.map(row => (
              <div key={row} className="grid grid-cols-6 gap-2 items-center">
                <div className="text-center font-mono text-xs font-semibold text-[#555555]">
                  Row {row}
                </div>
                {cols.map(col => {
                  const slot = getSlot(col, row);
                  if (!slot) return null;
                  const isTransfer = slot.is_transfer_point;
                  const isOcc = slot.is_occupied;

                  return (
                    <div
                      key={slot.code}
                      className={`grid-cell ${
                        isTransfer ? 'cell-transfer' : isOcc ? 'cell-occupied' : 'cell-free'
                      }`}
                    >
                      <div className="w-full flex items-center justify-between text-[11px] font-mono mb-1">
                        <span className="font-semibold text-white">{slot.code}</span>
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

                      <div className="flex-1 flex flex-col items-center justify-center text-center w-full">
                        {isTransfer ? (
                          <span className="text-[10px] font-mono text-[#93C5FD]">TRANSFER DOCK</span>
                        ) : isOcc ? (
                          <>
                            <span className="text-[11px] font-mono font-bold text-white truncate max-w-full">
                              {slot.pallet?.pallet_number}
                            </span>
                            <span className="text-[9px] text-[#888888] truncate max-w-full">
                              {slot.pallet?.product_name}
                            </span>
                          </>
                        ) : (
                          <span className="text-[10px] font-mono text-[#555555]">Available</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const MainApp: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'map' | 'shuttle' | 'dashboard' | 'users'>('map');
  const [locations, setLocations] = useState<LocationSlot[]>([]);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [notification, setNotification] = useState<string>('');

  const fetchLocations = useCallback(async () => {
    try {
      const data = await api.getLocations();
      setLocations(data);
    } catch (err) {
      // Unauthenticated users can still view demo locations if token not yet set
    }
  }, []);

  useEffect(() => {
    fetchLocations();
    const interval = setInterval(() => {
      fetchLocations();
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchLocations]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await fetchLocations();
    setIsRefreshing(false);
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification('');
    }, 4000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] text-[#888888] font-mono text-xs">
        Loading system...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F8FAFC] flex flex-col">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {notification && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#161616] border border-[#333333] text-white px-4 py-3 rounded-lg shadow-2xl text-xs font-mono flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
          <span>{notification}</span>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8">
        {!user ? (
          <UnauthenticatedLanding locations={locations} />
        ) : (
          <>
            {activeTab === 'map' && (
              <WarehouseMap
                locations={locations}
                onRefresh={handleManualRefresh}
                isRefreshing={isRefreshing}
                onPalletLoaded={() => {
                  fetchLocations();
                  showNotification('Pallet loaded into storage racks via Transfer Point A1.');
                }}
                onPalletUnloaded={() => {
                  fetchLocations();
                  showNotification('Pallet returned to A1 and removed from warehouse stock.');
                }}
              />
            )}

            {activeTab === 'shuttle' && <ShuttleStatusCard />}

            {activeTab === 'dashboard' && <AuditorDashboard />}

            {activeTab === 'users' && <UserManagement />}
          </>
        )}
      </main>

      <footer className="border-t border-[#1C1C1C] py-5 text-center text-xs text-[#555555] font-mono">
        AERO Warehouse Management System &bull; Minimal Grid Architecture
      </footer>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
};

export default App;
