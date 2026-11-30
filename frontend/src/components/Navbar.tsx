import React from 'react';
import { Site, Role } from '../types';
import {
  Layers, ShieldCheck, Map, Calendar, Sparkles, Home,
  Building2, ChevronDown, User, LogOut, CheckCircle2, Split
} from 'lucide-react';

interface Props {
  currentSite: Site | null;
  allSites: Site[];
  onSelectSite: (slug: string) => void;
  viewMode: 'home' | 'viewer' | 'studio' | 'admin' | 'login' | 'logout';
  onNavigate: (mode: 'home' | 'viewer' | 'studio' | 'admin' | 'login' | 'logout') => void;
  onOpenBookingModal: () => void;
  onOpenOwnerLogin: () => void;
  onLogoutOwner: () => void;
  currentUser: { name: string; email: string; role: Role } | null;
  isSocketConnected: boolean;
}

export const Navbar: React.FC<Props> = ({
  currentSite,
  allSites,
  onSelectSite,
  viewMode,
  onNavigate,
  onOpenBookingModal,
  onOpenOwnerLogin,
  onLogoutOwner,
  currentUser,
  isSocketConnected
}) => {
  return (
    <header className="h-16 w-full bg-white/95 backdrop-blur-xl px-6 flex items-center justify-between border-b border-slate-200/90 z-30 shrink-0 text-slate-800 shadow-xs">
      {/* 1. Brand Logo */}
      <div className="flex items-center gap-6">
        <div
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-black shadow-md group-hover:scale-105 transition">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight text-slate-950">Piyush Township Models</span>
            <span className="text-[10px] text-emerald-700 font-bold ml-1.5 uppercase tracking-wider hidden sm:inline">
              3D Masterplans
            </span>
          </div>
        </div>

        {/* Project Selector (Visible in 3D Viewer Mode or Studio) */}
        {currentSite && (viewMode === 'viewer' || viewMode === 'studio') && (
          <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={currentSite.slug}
              onChange={(e) => onSelectSite(e.target.value)}
              className="bg-transparent font-extrabold text-slate-900 outline-none cursor-pointer"
            >
              {allSites.map(s => (
                <option key={s.slug} value={s.slug} className="bg-white text-slate-900">
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 2. Center Navigation Tabs */}
      <nav className="flex items-center bg-slate-100/80 border border-slate-200/80 rounded-2xl p-1 text-xs font-bold shadow-xs">
        <button
          onClick={() => onNavigate('home')}
          className={`px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
            viewMode === 'home'
              ? 'bg-white text-slate-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          <Home className="w-3.5 h-3.5" />
          <span>Home</span>
        </button>

        <button
          onClick={() => onNavigate('viewer')}
          className={`px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
            viewMode === 'viewer'
              ? 'bg-white text-slate-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          <Map className="w-3.5 h-3.5" />
          <span>3D Masterplans</span>
        </button>

        <button
          onClick={() => onNavigate('studio')}
          className={`px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
            viewMode === 'studio'
              ? 'bg-white text-teal-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          <Split className="w-3.5 h-3.5 text-teal-600" />
          <span>2D ➔ 3D Studio</span>
        </button>

        {currentUser ? (
          <button
            onClick={() => onNavigate('admin')}
            className={`px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
              viewMode === 'admin'
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-teal-700 hover:text-teal-950'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Owner Console</span>
          </button>
        ) : (
          <button
            onClick={() => onNavigate('login')}
            className={`px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
              viewMode === 'login'
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Developer / Owner Portal</span>
          </button>
        )}
      </nav>

      {/* 3. Right Controls: Real-time Indicator & VIP Action */}
      <div className="flex items-center gap-3">
        {/* Socket live dot */}
        <div className="hidden lg:flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-full">
          <span className={`w-2 h-2 rounded-full ${isSocketConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
          <span>{isSocketConnected ? 'Live Real-Time Sync' : 'Connecting...'}</span>
        </div>

        {/* User state if logged in */}
        {currentUser ? (
          <div className="flex items-center gap-2">
            <div className="hidden sm:block text-right text-xs">
              <div className="font-extrabold text-slate-900 leading-tight">{currentUser.name}</div>
              <div className="text-[10px] text-teal-600 font-bold uppercase tracking-wider">
                {currentUser.role === 'DEVELOPER_ADMIN' ? 'Developer' : 'Agent'}
              </div>
            </div>
            <button
              onClick={onLogoutOwner}
              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
              title="Sign Out Owner"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => onNavigate('login')}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-950 border border-slate-200 hover:bg-slate-50 transition"
          >
            <User className="w-3.5 h-3.5 text-teal-600" />
            <span>Sign In</span>
          </button>
        )}

        {/* Book Visit Button */}
        <button
          onClick={onOpenBookingModal}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5"
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Book VIP Visit</span>
        </button>
      </div>
    </header>
  );
};