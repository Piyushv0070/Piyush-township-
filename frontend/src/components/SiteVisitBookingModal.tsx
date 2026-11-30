import React, { useState } from 'react';
import { Plot, Site } from '../types';
import { ApiService } from '../services/api';
import { X, Calendar, Clock, Phone, User, CheckCircle2, MessageSquare, MapPin, FileText, Send, Sparkles } from 'lucide-react';

interface Props {
  site: Site;
  plot: Plot | null;
  onClose: () => void;
}

export const SiteVisitBookingModal: React.FC<Props> = ({
  site,
  plot,
  onClose
}) => {
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [visitDate, setVisitDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [timeSlot, setTimeSlot] = useState('11:00 AM - 1:00 PM');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [whatsappMock, setWhatsappMock] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate phone
    const cleanPhone = buyerPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit Indian mobile number');
      return;
    }

    setLoading(true);
    try {
      const formattedPhone = cleanPhone.startsWith('91') ? `+${cleanPhone}` : `+91${cleanPhone.slice(-10)}`;
      const res = await ApiService.bookSiteVisit({
        siteId: site.id,
        plotId: plot?.id || undefined,
        buyerName,
        buyerPhone: formattedPhone,
        preferredVisitDate: visitDate,
        preferredTimeSlot: timeSlot,
        notes: notes || `Interested in ${plot ? `Plot ${plot.plotNumber}` : 'township plots'}`
      });

      setWhatsappMock({
        buyerName,
        buyerPhone: formattedPhone,
        siteName: site.name,
        plotNumber: plot?.plotNumber || 'General Masterplan Consultation',
        area: plot ? `${plot.areaSqFt} sq.ft. (${plot.areaSqYd} Gaj)` : 'Custom Dimension',
        price: plot ? plot.totalPriceFormatted : '₹60 Lakhs - ₹1.5 Cr',
        date: visitDate,
        time: timeSlot
      });

      setIsSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to schedule site visit. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-white p-6.5 rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden animate-scale-up text-slate-800 font-sans">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {!isSuccess ? (
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-bold">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 tracking-tight">Schedule VIP Site Visit</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {site.name} {plot ? `• Plot ${plot.plotNumber} (${plot.blockName})` : ''}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 mb-4 flex items-center gap-2.5 text-xs text-emerald-800 font-medium">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Instant automated <strong>WhatsApp VIP Entry Pass</strong> & brochure will be delivered to your phone!
              </span>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs mb-4">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Your Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="e.g. Vikramaditya Sharma"
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl pl-9 pr-3 py-2.5 text-slate-900 placeholder-slate-400 outline-none transition font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">WhatsApp Mobile Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="e.g. +91 98101 23456"
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl pl-9 pr-3 py-2.5 text-slate-900 placeholder-slate-400 outline-none transition font-medium"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">We will send your site location pin and gate pass here.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Preferred Date</label>
                  <input
                    type="date"
                    required
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl px-3 py-2.5 text-slate-900 outline-none transition font-medium"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Time Slot</label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl px-3 py-2.5 text-slate-900 outline-none transition font-medium"
                  >
                    <option>10:00 AM - 12:00 PM</option>
                    <option>11:00 AM - 1:00 PM</option>
                    <option>2:00 PM - 4:00 PM</option>
                    <option>4:00 PM - 6:00 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Special Requirements / Family Members</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Need golf cart site tour, 4 family members"
                  className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl px-3 py-2 text-slate-900 placeholder-slate-400 outline-none transition font-medium"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-extrabold text-sm shadow-xl shadow-emerald-600/25 transition flex items-center justify-center gap-2 mt-4"
              >
                {loading ? 'Confirming Visit...' : 'Confirm VIP Site Visit & Send WhatsApp Pass'}
              </button>
            </form>
          </div>
        ) : (
          /* WhatsApp Confirmation Simulation Mockup */
          <div className="space-y-4 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-xl font-black text-slate-900">VIP Visit Confirmed!</h3>
              <p className="text-xs text-slate-500 mt-1">
                WhatsApp Cloud API automated notification triggered to <strong className="text-slate-900">{whatsappMock.buyerPhone}</strong>
              </p>
            </div>

            {/* WhatsApp Message Preview Bubble */}
            <div className="text-left p-4 rounded-2xl bg-[#0b291e] border border-emerald-600/40 text-xs text-slate-200 space-y-2 shadow-2xl relative overflow-hidden font-sans">
              <div className="flex items-center gap-2 pb-2 border-b border-emerald-800/60">
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="font-bold text-emerald-400 text-[11px] uppercase tracking-wider">
                  WhatsApp Business Cloud API Message
                </span>
                <span className="text-[10px] text-slate-400 ml-auto">Just now</span>
              </div>

              <p className="font-bold text-white">🏡 Site Visit Scheduled - {whatsappMock.siteName}</p>
              <p>Namaste <strong>{whatsappMock.buyerName}</strong>,</p>
              <p>Your VIP Site Visit has been confirmed with our senior township consultant:</p>

              <div className="p-2.5 rounded-xl bg-black/30 border border-emerald-700/30 text-[11px] space-y-1">
                <div>📍 <strong>Project:</strong> {whatsappMock.siteName}</div>
                <div>📐 <strong>Plot No:</strong> {whatsappMock.plotNumber}</div>
                <div>📏 <strong>Area:</strong> {whatsappMock.area}</div>
                <div>💰 <strong>Price:</strong> {whatsappMock.price}</div>
                <div>🗓️ <strong>Date:</strong> {whatsappMock.date} ({whatsappMock.time})</div>
              </div>

              <div className="flex items-center gap-2 pt-1 text-[11px] text-cyan-300">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Google Maps GPS Navigation Pin attached</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-amber-300">
                <FileText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Township Masterplan & RERA Brochure PDF attached</span>
              </div>

              {/* Interactive Quick-Reply Buttons Preview */}
              <div className="pt-2 border-t border-emerald-800/60 flex flex-wrap gap-2 text-[10px] font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-700/50 text-white border border-emerald-500/40">
                  ✅ Confirm Visit
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-900/60 text-slate-300 border border-emerald-800/40">
                  📅 Reschedule
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-900/60 text-slate-300 border border-emerald-800/40">
                  📞 Request Callback
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition shadow-md"
            >
              Done & Return to 3D Masterplan
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
