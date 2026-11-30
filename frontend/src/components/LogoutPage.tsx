import React, { useEffect } from 'react';
import { ApiService } from '../services/api';
import {
  CheckCircle2, LogIn, Compass, Home, Shield,
  Lock, ArrowRight, Sparkles, Building2
} from 'lucide-react';

interface Props {
  onSignInAgain: () => void;
  onGoToMasterplan: () => void;
  onGoToHome: () => void;
}

export const LogoutPage: React.FC<Props> = ({
  onSignInAgain,
  onGoToMasterplan,
  onGoToHome
}) => {
  // Ensure token and local session are completely wiped on mount
  useEffect(() => {
    ApiService.logout();
  }, []);

  return (
    <div className="w-full h-full min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-900 via-[#0a1922] to-slate-950 text-white flex flex-col justify-between p-6 sm:p-12 overflow-y-auto font-sans">
      <div className="max-w-xl mx-auto w-full my-auto py-8">
        <div className="bg-white rounded-3xl p-8 sm:p-10 text-slate-800 shadow-2xl border border-slate-200 text-center relative overflow-hidden">
          {/* Top Decorative Header Accent */}
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />

          {/* Success Check Icon */}
          <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center mx-auto mb-5 shadow-sm">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-extrabold uppercase tracking-wider mb-3">
            <Shield className="w-3.5 h-3.5 text-emerald-600" />
            <span>Session Safely Terminated</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
            Signed Out Successfully
          </h1>

          <p className="text-xs sm:text-sm text-slate-500 mt-2 leading-relaxed font-medium max-w-md mx-auto">
            You have been safely signed out of the <strong className="text-slate-800 font-bold">Piyush Township Models</strong> Developer & Promoter Console. Your session credentials and access tokens have been purged.
          </p>

          {/* Security Audit Checklist */}
          <div className="my-6 p-4 rounded-2xl bg-slate-50 border border-slate-200/90 text-left space-y-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-700 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>JWT authentication tokens cleared from browser storage</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Real-time administrative socket privileges revoked</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Owner inventory control & price editing locked</span>
            </div>
          </div>

          {/* Navigation Action Buttons */}
          <div className="space-y-3 pt-2">
            <button
              onClick={onSignInAgain}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2 transform active:scale-95"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In to Developer Console Again</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                onClick={onGoToMasterplan}
                className="py-3 px-4 rounded-2xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition flex items-center justify-center gap-2 shadow-xs"
              >
                <Compass className="w-4 h-4 text-teal-600" />
                <span>3D Masterplans</span>
              </button>

              <button
                onClick={onGoToHome}
                className="py-3 px-4 rounded-2xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition flex items-center justify-center gap-2 shadow-xs"
              >
                <Home className="w-4 h-4 text-slate-600" />
                <span>Return to Home</span>
              </button>
            </div>
          </div>
        </div>

        {/* Brand Footer */}
        <div className="mt-8 text-center text-xs text-slate-400 font-medium">
          Piyush Township Models · 2D-CAD-to-3D Real Estate Plot Visualization Platform
        </div>
      </div>
    </div>
  );
};
