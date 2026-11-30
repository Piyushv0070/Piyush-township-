import React, { useState } from 'react';
import { ApiService } from '../services/api';
import { Role } from '../types';
import {
  ShieldCheck, Lock, Mail, User, X, Sparkles, CheckCircle2,
  AlertCircle, ArrowRight, Building2, Key
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: { name: string; email: string; role: Role }) => void;
}

export const OwnerLoginModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onLoginSuccess
}) => {
  const [email, setEmail] = useState('piyush@piyushtownshipmodels.com');
  const [password, setPassword] = useState('admin123');
  const [selectedRole, setSelectedRole] = useState<Role>('DEVELOPER_ADMIN');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Authenticate with real password verification
      const result = await ApiService.login(email, password);
      onLoginSuccess({
        name: result.user.name,
        email: result.user.email,
        role: result.user.role as Role
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Login failed. Incorrect email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (role: Role) => {
    setSelectedRole(role);
    if (role === 'DEVELOPER_ADMIN') {
      setEmail('piyush@piyushtownshipmodels.com');
      setPassword('admin123');
    } else {
      setEmail('rahul@piyushtownshipmodels.com');
      setPassword('agent123');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in font-sans">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden text-slate-800">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="p-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-300 flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 tracking-tight">Owner & Developer Portal</h3>
              <p className="text-xs text-slate-500 font-medium">Manage rates, availability & 2D-to-3D maps</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Role selector tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 border border-slate-200/80 text-xs font-bold">
            <button
              type="button"
              onClick={() => handleQuickFill('DEVELOPER_ADMIN')}
              className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
                selectedRole === 'DEVELOPER_ADMIN'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Developer Admin</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('SALES_AGENT')}
              className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
                selectedRole === 'SALES_AGENT'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5 text-emerald-600" />
              <span>Sales Agent</span>
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Registered Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl pl-9 pr-3 py-2.5 text-slate-900 font-medium outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Access Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl pl-9 pr-3 py-2.5 text-slate-900 font-medium outline-none transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-lg shadow-slate-900/20 transition flex items-center justify-center gap-2 mt-2"
            >
              <Key className="w-3.5 h-3.5 text-amber-400" />
              <span>{loading ? 'Authenticating...' : 'Sign In to Owner Console'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Quick Demo Helper */}
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-300/60 text-[11px] text-amber-900">
            <span className="font-bold">Developer Access Note:</span> Use prefilled credentials to access the <strong>2D-to-3D Map Uploader</strong>, calibrate polygons, adjust per-sq-ft rates, and toggle live plot availability with instant Socket.io broadcast.
          </div>
        </div>
      </div>
    </div>
  );
};
