import React from 'react';
import { Plot } from '../types';
import { getHousePlanForPlot } from '../services/api';
import { X, Calendar, Home, ArrowRight, Compass } from 'lucide-react';

interface Props {
  plot: Plot | null;
  onClose: () => void;
  onOpenVillaCutaway: (plot: Plot) => void;
  onOpenBookingModal: (plot: Plot) => void;
}

export const PlotDetailModal: React.FC<Props> = ({
  plot,
  onClose,
  onOpenVillaCutaway,
  onOpenBookingModal
}) => {
  if (!plot) return null;

  const plan = plot.housePlanTemplate || getHousePlanForPlot(plot);
  const isAvailable = plot.status === 'AVAILABLE';
  const isReserved = plot.status === 'RESERVED';

  const statusBadge = isAvailable ? (
    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
      <span className="w-2 h-2 rounded-full bg-emerald-500" />
      Available
    </span>
  ) : isReserved ? (
    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200">
      <span className="w-2 h-2 rounded-full bg-amber-500" />
      Reserved
    </span>
  ) : (
    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200">
      <span className="w-2 h-2 rounded-full bg-rose-500" />
      Sold
    </span>
  );

  return (
    <div className="fixed top-20 right-6 z-20 w-96 max-w-[calc(100vw-3rem)] bg-white/98 backdrop-blur-2xl rounded-3xl shadow-2xl border border-slate-200/90 p-5.5 animate-slide-left font-sans text-slate-800">
      {/* Header */}
      <div className="flex items-start justify-between pb-3 border-b border-slate-100">
        <div>
          <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
            {plot.blockName.toUpperCase()}
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
            Plot {plot.plotNumber}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {statusBadge}
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Total Price Card */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white my-3.5 shadow-lg border border-slate-800">
        <div className="text-[10px] text-amber-400 font-bold tracking-wider uppercase">Exclusive Total Price</div>
        <div className="text-2xl font-black text-white mt-0.5 tracking-tight">
          {plot.totalPriceFormatted}
        </div>
        <div className="text-xs text-slate-400 mt-1 font-mono">
          ₹{plot.totalPriceInr.toLocaleString('en-IN')} &nbsp;·&nbsp; ₹{plot.ratePerSqFt.toLocaleString('en-IN')} / sq ft
        </div>
      </div>

      {/* 2x2 Specs Grid */}
      <div className="grid grid-cols-2 gap-2.5 my-3.5 text-xs">
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
          <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Plot area</div>
          <div className="text-slate-900 font-extrabold text-sm mt-0.5">{plot.areaSqFt.toLocaleString('en-IN')} sq ft</div>
          <div className="text-[11px] text-emerald-700 font-semibold">{plot.areaSqYd} sq yd (Gaj)</div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
          <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Frontage × depth</div>
          <div className="text-slate-900 font-extrabold text-sm mt-0.5">{plot.widthFt}' × {plot.depthFt}'</div>
          <div className="text-[11px] text-slate-500 font-medium">{plot.isCorner ? 'Corner plot' : 'Standard plot'}</div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
          <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Facing</div>
          <div className="text-slate-900 font-extrabold text-sm mt-0.5">{plot.facing}</div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
          <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Fits</div>
          <div className="text-slate-900 font-extrabold text-sm mt-0.5 truncate" title={plan.name}>
            {plan.name}
          </div>
          <div className="text-[11px] text-emerald-700 font-bold">
            {plan.builtUpAreaSqFt.toLocaleString('en-IN')} sq ft built-up
          </div>
        </div>
      </div>

      {/* View 3D House Plan Card */}
      <div
        onClick={() => onOpenVillaCutaway(plot)}
        className="p-3.5 rounded-2xl border border-slate-200 hover:border-emerald-500 bg-slate-50/80 hover:bg-emerald-50/40 cursor-pointer transition flex items-center justify-between group my-3 shadow-xs"
      >
        <div>
          <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition">
            View 3D House Plan
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Luxury interior cutaway tailored to {plot.widthFt}' × {plot.depthFt}' ({plot.areaSqFt} sq ft)
          </div>
        </div>
        <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-emerald-600 shadow-sm group-hover:scale-110 transition">
          <Home className="w-4 h-4" />
        </div>
      </div>

      {/* CTA Button */}
      <div className="mt-3.5 pt-1">
        {isAvailable ? (
          <button
            onClick={() => onOpenBookingModal(plot)}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2 transform active:scale-98"
          >
            <Calendar className="w-4 h-4" />
            <span>Schedule VIP Site Visit</span>
          </button>
        ) : isReserved ? (
          <button
            onClick={() => onOpenBookingModal(plot)}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-md transition flex items-center justify-center gap-2"
          >
            <Calendar className="w-4 h-4" />
            <span>Plot Reserved · Join Priority Waitlist</span>
          </button>
        ) : (
          <div className="w-full py-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-slate-400 font-extrabold text-xs text-center flex items-center justify-center gap-2 cursor-not-allowed">
            <span>● Plot Sold Out · Registry Completed</span>
          </div>
        )}
      </div>
    </div>
  );
};
