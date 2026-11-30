import React, { useState } from 'react';
import { Sparkles, X, ArrowUp, Loader2 } from 'lucide-react';
import { ApiService } from '../services/api';
import { Plot } from '../types';

interface Props {
  siteSlug: string;
  isOpen: boolean;
  onClose: () => void;
  onHighlightPlots: (plotIds: string[]) => void;
  onSelectPlotById: (plotId: string) => void;
  plots: Plot[];
  highlightedPlotIds: string[];
}

export const AIAdvisorDrawer: React.FC<Props> = ({
  siteSlug,
  isOpen,
  onClose,
  onHighlightPlots,
  onSelectPlotById,
  plots,
  highlightedPlotIds
}) => {
  const isKanpur = siteSlug === 'singhpur-kanpur-nagar';

  const defaultGreeting = isKanpur
    ? `I found 3 prime available plots in Singhpur Kanpur Nagar (Survey Plan):\n• Plot PNO-16 — 234.20 sq yd (2,108 sq ft), North-West Corner Villa Plot — ₹67.45 Lakh\n• Plot PNO-1 — 161.36 sq yd (1,452 sq ft), North-facing Corner — ₹50.83 Lakh\n• Plot PNO-9 — 96.61 sq yd (870 sq ft), North-facing Compact Villa Plot — ₹27.82 Lakh\nThey are highlighted on the 3D survey masterplan — click any plot to inspect or schedule a site visit.`
    : `I found 2 available East-facing corner plots under ₹65 Lakh at Green Valley Enclave:\n• Plot A-09 — 1,487.5 sq ft (165.28 sq yd), East-facing, corner — ₹59.35 Lakh\n• Plot A-12 — 1,487.5 sq ft (165.28 sq yd), East-facing, corner — ₹59.35 Lakh\nThey are highlighted on the 3D masterplan — select a plot to view details or book a site visit.`;

  const defaultMatchedPlots = isKanpur
    ? plots.filter(p => p.plotNumber === 'PNO-16' || p.plotNumber === 'PNO-1' || p.plotNumber === 'PNO-9')
    : plots.filter(p => p.plotNumber === 'A-09' || p.plotNumber === 'A-12');

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Array<{
    sender: 'user' | 'ai';
    text: string;
    matchedPlots?: Plot[];
  }>>([
    {
      sender: 'ai',
      text: defaultGreeting,
      matchedPlots: defaultMatchedPlots.length > 0 ? defaultMatchedPlots : undefined
    }
  ]);

  // Update initial message when siteSlug changes
  React.useEffect(() => {
    setMessages([
      {
        sender: 'ai',
        text: defaultGreeting,
        matchedPlots: defaultMatchedPlots.length > 0 ? defaultMatchedPlots : undefined
      }
    ]);
  }, [siteSlug]);

  if (!isOpen) return null;

  const handleSend = async (textToSend?: string) => {
    const q = (textToSend || query).trim();
    if (!q || loading) return;

    setQuery('');
    setMessages(prev => [...prev, { sender: 'user', text: q }]);
    setLoading(true);

    try {
      const res = await ApiService.askAIAdvisor(siteSlug, q);
      const matched = plots.filter(p => res.matchedPlotIds?.includes(p.id) || res.matchedPlotIds?.includes(p.plotNumber));
      const recentlySold = matched.filter(p => p.status === 'SOLD');
      const recentlyReserved = matched.filter(p => p.status === 'RESERVED');

      let liveAnswer = res.answer;
      if (recentlySold.length > 0) {
        liveAnswer += `\n\n⚡ Live Real-Time Notice: Plot ${recentlySold.map(p => p.plotNumber).join(', ')} has been recently booked and marked as SOLD.`;
      }
      if (recentlyReserved.length > 0) {
        liveAnswer += `\n\n⚡ Live Notice: Plot ${recentlyReserved.map(p => p.plotNumber).join(', ')} is currently under token reservation.`;
      }

      setMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: liveAnswer,
          matchedPlots: matched.length > 0 ? matched : undefined
        }
      ]);

      if (res.matchedPlotIds && res.matchedPlotIds.length > 0) {
        onHighlightPlots(res.matchedPlotIds);
      }
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        { sender: 'ai', text: `Sorry, I encountered an issue: ${err.message || 'Please try again.'}` }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHighlights = () => {
    onHighlightPlots([]);
  };

  return (
    <div className="fixed bottom-6 left-6 z-30 w-[380px] max-w-[calc(100vw-3rem)] max-h-[580px] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-slide-up font-sans text-slate-800">
      {/* Header */}
      <div className="p-4 border-b border-slate-200/80 flex items-center justify-between shrink-0 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-400 via-amber-500 to-yellow-500 flex items-center justify-center text-slate-950 shadow-md">
            <Sparkles className="w-4 h-4 fill-slate-950" />
          </div>
          <div>
            <h3 className="text-xs font-black text-slate-900 tracking-tight">AI Plot Advisor</h3>
            <p className="text-[10px] text-emerald-700 font-semibold">Live Inventory Concierge</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs bg-slate-50/50">
        {messages.map((msg, idx) => (
          <div key={idx} className="space-y-2">
            {msg.sender === 'user' ? (
              <div className="flex justify-end">
                <div className="bg-slate-900 text-white px-3.5 py-2 rounded-2xl rounded-br-sm max-w-[85%] font-medium shadow-sm">
                  {msg.text}
                </div>
              </div>
            ) : (
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {msg.text}

                {/* Plot Cards matching Screenshot 4 */}
                {msg.matchedPlots && msg.matchedPlots.length > 0 && (
                  <div className="mt-3 space-y-2 pt-2 border-t border-slate-100">
                    {msg.matchedPlots.map(p => (
                      <div
                        key={p.id}
                        onClick={() => onSelectPlotById(p.id)}
                        className="p-2.5 rounded-xl border border-amber-300 bg-amber-50/60 hover:bg-amber-100/80 cursor-pointer transition flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900">{p.plotNumber}</span>
                          <span className="text-slate-500 text-[11px]">{p.areaSqFt} sq ft</span>
                        </div>
                        <div className="font-extrabold text-slate-900">{p.totalPriceFormatted}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-slate-500 p-2 text-xs">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
            <span>Searching available township inventory...</span>
          </div>
        )}
      </div>

      {/* Highlights Bar matching Screenshot 4 */}
      {highlightedPlotIds.length > 0 && (
        <div className="px-4 py-2 bg-amber-100/70 border-t border-amber-200 flex items-center justify-between text-[11px] text-amber-900 font-semibold shrink-0">
          <span>{highlightedPlotIds.length} plots highlighted on the map</span>
          <button
            onClick={handleClearHighlights}
            className="hover:underline font-bold text-slate-800"
          >
            Clear
          </button>
        </div>
      )}

      {/* Quick Suggestions & Input matching Screenshot 4 */}
      <div className="p-3 bg-white border-t border-slate-100 shrink-0 space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {isKanpur ? (
            <>
              <button
                onClick={() => handleSend('North-facing plots under ₹55 Lakh')}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] transition"
              >
                North-facing under ₹55 Lakh
              </button>
              <button
                onClick={() => handleSend('Corner plots')}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] transition"
              >
                Corner plots
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => handleSend('East-facing plots under ₹80 Lakh')}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] transition"
              >
                East-facing plots under ₹80 Lakh
              </button>
              <button
                onClick={() => handleSend('Corner plots')}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] transition"
              >
                Corner plots
              </button>
            </>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isKanpur ? "e.g. North-facing corner plots under ₹55 Lakh" : "e.g. East-facing corner plots under ₹65 Lakh"}
            className="w-full pl-3.5 pr-10 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-400 focus:bg-white transition"
          />
          <button
            type="submit"
            disabled={!query.trim() || loading}
            className="absolute right-1.5 w-7 h-7 rounded-xl bg-amber-400 disabled:opacity-40 hover:bg-amber-500 text-slate-950 font-bold flex items-center justify-center transition shadow-xs"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
