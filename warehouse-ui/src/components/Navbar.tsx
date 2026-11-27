import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Box, 
  Activity, 
  BarChart3, 
  Users, 
  LogOut, 
  Clock,
  Menu,
  X,
  LogIn
} from 'lucide-react';

interface NavbarProps {
  activeTab: 'map' | 'shuttle' | 'dashboard' | 'users';
  setActiveTab: (tab: 'map' | 'shuttle' | 'dashboard' | 'users') => void;
  onOpenLogin?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, onOpenLogin }) => {
  const { user, logout, isAdmin, canViewAuditorDashboard } = useAuth();
  const [time, setTime] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' UTC');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <nav className="sirnik-nav sticky top-0 z-40 w-full px-4 sm:px-8 py-3.5 border-b border-[#1A1A1A]">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand / Minimal Logo */}
        <div 
          className="flex items-center space-x-3 cursor-pointer" 
          onClick={() => setActiveTab('map')}
        >
          <div className="w-8 h-8 rounded-lg bg-[#141414] border border-[#262626] flex items-center justify-center text-white">
            <Box className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="font-bold text-sm tracking-tight text-white font-mono">AERO</span>
            <span className="text-xs text-[#666666] font-mono">WMS v2.4</span>
          </div>
        </div>

        {/* Navigation Tabs (When logged in) */}
        {user ? (
          <div className="hidden md:flex items-center space-x-1 bg-[#121212] p-1 rounded-lg border border-[#222222]">
            <button
              onClick={() => setActiveTab('map')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'map'
                  ? 'bg-[#222222] text-white'
                  : 'text-[#888888] hover:text-white hover:bg-[#1A1A1A]'
              }`}
              data-testid="nav-map"
            >
              <Box className="w-3.5 h-3.5" />
              <span>Floor Grid</span>
            </button>

            <button
              onClick={() => setActiveTab('shuttle')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'shuttle'
                  ? 'bg-[#222222] text-white'
                  : 'text-[#888888] hover:text-white hover:bg-[#1A1A1A]'
              }`}
              data-testid="nav-shuttle"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Shuttle Telemetry</span>
            </button>

            {canViewAuditorDashboard && (
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === 'dashboard'
                    ? 'bg-[#222222] text-white'
                    : 'text-[#888888] hover:text-white hover:bg-[#1A1A1A]'
                }`}
                data-testid="nav-dashboard"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Auditor Analytics</span>
              </button>
            )}

            {isAdmin && (
              <button
                onClick={() => setActiveTab('users')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === 'users'
                    ? 'bg-[#222222] text-white'
                    : 'text-[#888888] hover:text-white hover:bg-[#1A1A1A]'
                }`}
                data-testid="nav-users"
              >
                <Users className="w-3.5 h-3.5" />
                <span>User Admin</span>
              </button>
            )}
          </div>
        ) : (
          <div className="hidden md:flex items-center space-x-6 text-xs text-[#888888]">
            <span>5×5 Storage Architecture</span>
            <span>&bull;</span>
            <span>Transfer Dock A1</span>
            <span>&bull;</span>
            <span>Autonomous Dispatch</span>
          </div>
        )}

        {/* User Badge or Sign In Trigger */}
        <div className="hidden md:flex items-center space-x-4">
          <div className="flex items-center space-x-1.5 text-xs text-[#777777] font-mono px-2 py-1 rounded border border-[#1E1E1E]">
            <Clock className="w-3 h-3 text-[#555555]" />
            <span>{time}</span>
          </div>

          {user ? (
            <div className="flex items-center space-x-3 pl-3 border-l border-[#222222]">
              <div className="text-right">
                <span className="text-xs font-semibold text-white block">{user.username}</span>
                <span className="text-[10px] text-[#888888] font-mono uppercase tracking-wider">{user.role}</span>
              </div>

              <button
                onClick={logout}
                title="Sign Out"
                className="p-1.5 rounded-md text-[#888888] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                data-testid="btn-logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="btn-primary text-xs"
              data-testid="btn-open-login"
            >
              <LogIn className="w-3.5 h-3.5 mr-1.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>

        {/* Mobile menu toggle */}
        <div className="flex md:hidden items-center space-x-2">
          {user ? (
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 rounded bg-[#161616] border border-[#262626] text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          ) : (
            <button
              onClick={onOpenLogin}
              className="btn-primary text-xs py-1.5 px-3"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && user && (
        <div className="md:hidden mt-3 pt-3 border-t border-[#222222] flex flex-col space-y-2">
          <button
            onClick={() => { setActiveTab('map'); setMobileMenuOpen(false); }}
            className={`flex items-center space-x-2 px-3 py-2 rounded-md text-xs ${activeTab === 'map' ? 'bg-[#222222] text-white' : 'text-[#888888]'}`}
          >
            <Box className="w-4 h-4" />
            <span>Floor Grid</span>
          </button>

          <button
            onClick={() => { setActiveTab('shuttle'); setMobileMenuOpen(false); }}
            className={`flex items-center space-x-2 px-3 py-2 rounded-md text-xs ${activeTab === 'shuttle' ? 'bg-[#222222] text-white' : 'text-[#888888]'}`}
          >
            <Activity className="w-4 h-4" />
            <span>Shuttle Telemetry</span>
          </button>

          {canViewAuditorDashboard && (
            <button
              onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-xs ${activeTab === 'dashboard' ? 'bg-[#222222] text-white' : 'text-[#888888]'}`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Auditor Analytics</span>
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => { setActiveTab('users'); setMobileMenuOpen(false); }}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-xs ${activeTab === 'users' ? 'bg-[#222222] text-white' : 'text-[#888888]'}`}
            >
              <Users className="w-4 h-4" />
              <span>User Admin</span>
            </button>
          )}

          <div className="pt-2 border-t border-[#222222] flex items-center justify-between">
            <span className="text-xs text-[#888888]">{user.username} ({user.role})</span>
            <button
              onClick={logout}
              className="text-xs text-[#EF4444] hover:underline"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};
