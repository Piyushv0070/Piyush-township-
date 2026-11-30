import React, { useState } from 'react';
import { Role } from '../types';
import { ApiService } from '../services/api';
import {
  ShieldCheck, Lock, Mail, User, ArrowRight, Sparkles,
  Building2, CheckCircle2, Layers, ArrowLeft, Radio,
  UploadCloud, DollarSign, Users2, Eye, EyeOff, AlertCircle, KeyRound
} from 'lucide-react';

interface Props {
  onLoginSuccess: (user: { name: string; email: string; role: Role }) => void;
  onBackToClient: () => void;
}

export const DeveloperLoginPage: React.FC<Props> = ({
  onLoginSuccess,
  onBackToClient
}) => {
  const [email, setEmail] = useState('piyush@piyushtownshipmodels.com');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role>('DEVELOPER_ADMIN');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!password || password.length < 4) {
        throw new Error('Please enter a valid password (minimum 4 characters).');
      }

      // Perform real backend and secure fallback password verification
      const result = await ApiService.login(email, password);
      
      onLoginSuccess({
        name: result.user.name,
        email: result.user.email,
        role: result.user.role as Role
      });
    } catch (err: any) {
      setError(err.message || 'Invalid email or password. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (role: Role) => {
    setSelectedRole(role);
    setError(null);
    if (role === 'DEVELOPER_ADMIN') {
      setEmail('piyush@piyushtownshipmodels.com');
      setPassword('admin123');
    } else {
      setEmail('rahul@piyushtownshipmodels.com');
      setPassword('agent123');
    }
  };

  return (
    <div className="w-full h-full min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-900 via-[#0a1922] to-slate-950 text-white flex flex-col justify-between p-6 sm:p-12 overflow-y-auto font-sans">
      <div className="max-w-5xl mx-auto w-full my-auto py-8">
        {/* Top Navigation Row */}
        <div className="mb-8 flex items-center justify-between">
          <button
            onClick={onBackToClient}
            className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-2 transition px-3 py-1.5 rounded-xl hover:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Public Buyer Masterplan</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 px-3.5 py-1 rounded-full">
            <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
            <span>Developer Real-Time Engine Active</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Platform Security & Capabilities */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/10 border border-teal-400/30 text-teal-300 text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              <span>PIYUSH TOWNSHIP MODELS · PROMOTER ACCESS</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              Real-Time Plot Availability & 2D-to-3D Masterplan Engine
            </h1>

            <p className="text-sm text-slate-300 leading-relaxed font-medium">
              Update plot rates, toggle availability (<span className="text-emerald-400 font-bold">Available</span> / <span className="text-amber-400 font-bold">Reserved</span> / <span className="text-rose-400 font-bold">Sold</span>) with instant live synchronization to buyer screens, or upload CAD layout blueprints to extrude into interactive 3D townships.
            </p>

            {/* Feature Highlights */}
            <div className="space-y-3 pt-2 text-xs">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <DollarSign className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold text-white text-sm">Instant Availability & Rate Controller</div>
                  <div className="text-slate-400 text-xs mt-0.5">Change rate per sq ft or toggle plot status; updates appear live across the entire website via Socket.io.</div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <UploadCloud className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold text-white text-sm">2D CAD Blueprint-to-3D Extrusion</div>
                  <div className="text-slate-400 text-xs mt-0.5">Upload any PNG, JPG, or PDF layout from your computer to generate an interactive Three.js 3D masterplan.</div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <Users2 className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold text-white text-sm">Buyer Lead Hub & WhatsApp Notifications</div>
                  <div className="text-slate-400 text-xs mt-0.5">Track site visits, export CSV leads, and automate WhatsApp digital entry passes.</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Sign In Card */}
          <div className="lg:col-span-6">
            <div className="bg-white rounded-3xl p-8 text-slate-800 shadow-2xl border border-slate-200">
              <div className="text-center pb-6 border-b border-slate-100">
                <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-700 flex items-center justify-center mx-auto mb-3">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Developer Sign In</h2>
                <p className="text-xs text-slate-500 mt-1">Real password-verified portal for inventory, pricing, and blueprints</p>
              </div>

              {/* Role Switcher */}
              <div className="my-5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Select Your Role</label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => handleQuickFill('DEVELOPER_ADMIN')}
                    className={`py-2 px-3 rounded-xl transition flex items-center justify-center gap-1.5 ${
                      selectedRole === 'DEVELOPER_ADMIN'
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Developer Admin</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickFill('SALES_AGENT')}
                    className={`py-2 px-3 rounded-xl transition flex items-center justify-center gap-1.5 ${
                      selectedRole === 'SALES_AGENT'
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Sales Agent</span>
                  </button>
                </div>
              </div>

              {/* Quick Fill Credentials */}
              <div className="mb-5 p-3 rounded-2xl bg-teal-50/70 border border-teal-200/80 text-xs">
                <div className="text-teal-900 font-extrabold flex items-center gap-1.5 mb-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                  <span>Authorized Test Credentials:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickFill('DEVELOPER_ADMIN')}
                    className="px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-teal-800 font-bold text-[11px] hover:bg-teal-100 transition shadow-xs flex items-center gap-1"
                  >
                    <KeyRound className="w-3 h-3 text-teal-600" />
                    <span>Piyush (admin123)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickFill('SALES_AGENT')}
                    className="px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-teal-800 font-bold text-[11px] hover:bg-teal-100 transition shadow-xs flex items-center gap-1"
                  >
                    <KeyRound className="w-3 h-3 text-teal-600" />
                    <span>Rahul (agent123)</span>
                  </button>
                </div>
              </div>

              {/* Password Verification Error Alert Banner */}
              {error && (
                <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200/90 text-rose-800 font-semibold text-xs flex items-start gap-2.5 animate-shake">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-extrabold text-rose-900">Authentication Failed</div>
                    <div className="text-rose-700 mt-0.5">{error}</div>
                  </div>
                </div>
              )}

              {/* Real Sign In Form */}
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700">Official Email</label>
                  <div className="mt-1 relative flex items-center">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 font-medium text-slate-900 outline-none focus:border-teal-600 text-xs transition"
                      placeholder="name@piyushtownshipmodels.com"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">Password</label>
                    <span className="text-[10px] text-slate-400 font-semibold">Min 4 characters</span>
                  </div>
                  <div className="relative flex items-center">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 font-medium text-slate-900 outline-none focus:border-teal-600 text-xs transition"
                      placeholder="Enter verified password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 text-slate-400 hover:text-slate-600 transition"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded border-slate-300 text-teal-600 focus:ring-teal-500" />
                    <span className="font-medium">Remember session</span>
                  </label>
                  <span className="text-teal-700 font-bold hover:underline cursor-pointer">Encrypted Session</span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-70 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Verifying Credentials...</span>
                    </>
                  ) : (
                    <>
                      <span>Verify Password & Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
