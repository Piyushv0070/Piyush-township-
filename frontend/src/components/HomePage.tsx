import React, { useState } from 'react';
import { Site, Plot } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2, MapPin, ShieldCheck, CheckCircle2, ArrowRight,
  Compass, Sparkles, FileText, Phone, Mail, Award, Clock,
  Calendar, Layers, Star, Users, ExternalLink, HelpCircle,
  TrendingUp, Radio, Split, Sliders, Box, ArrowUpRight
} from 'lucide-react';

interface Props {
  allSites: Site[];
  onSelectSiteAndExplore: (slug: string) => void;
  onOpenBookingModal: (site?: Site) => void;
  onOpenOwnerLogin: () => void;
  onOpenStudio?: () => void;
  currentPlots?: Plot[];
  currentSite?: Site | null;
}

export const HomePage: React.FC<Props> = ({
  allSites,
  onSelectSiteAndExplore,
  onOpenBookingModal,
  onOpenOwnerLogin,
  onOpenStudio,
  currentPlots = [],
  currentSite
}) => {
  // Hero interactive 2D vs 3D preview toggle
  const [heroViewMode, setHeroViewMode] = useState<'2d' | '3d'>('3d');

  // Helper to compute live dynamic stats for any site
  const getLiveStats = (site: Site) => {
    if (currentSite && currentSite.id === site.id && currentPlots.length > 0) {
      const total = currentPlots.length;
      const available = currentPlots.filter(p => p.status === 'AVAILABLE').length;
      const reserved = currentPlots.filter(p => p.status === 'RESERVED').length;
      const sold = currentPlots.filter(p => p.status === 'SOLD').length;
      const minPricePlot = currentPlots
        .filter(p => p.status === 'AVAILABLE')
        .sort((a, b) => (a.totalPriceInr || 0) - (b.totalPriceInr || 0))[0] || currentPlots[0];

      return {
        total,
        available,
        reserved,
        sold,
        startingPrice: minPricePlot ? minPricePlot.totalPriceFormatted : '₹27.82 Lakh',
        baseRate: currentSite.baseRatePerSqFt || site.baseRatePerSqFt || 3200
      };
    }

    const total = site.slug === 'singhpur-kanpur-nagar' ? 31 : 24;
    const available = site.slug === 'singhpur-kanpur-nagar' ? 22 : site.slug === 'sunrise-meadows' ? 14 : 15;
    const reserved = site.slug === 'singhpur-kanpur-nagar' ? 4 : 4;
    const sold = total - available - reserved;
    const starting = site.slug === 'singhpur-kanpur-nagar' ? '₹27.82 Lakh' : site.slug === 'sunrise-meadows' ? '₹1.17 Cr' : '₹59.35 Lakh';

    return {
      total,
      available,
      reserved,
      sold,
      startingPrice: starting,
      baseRate: site.baseRatePerSqFt || 3200
    };
  };

  const featuredSite = allSites[0] || {
    slug: 'singhpur-kanpur-nagar',
    name: 'Singhpur Kanpur Nagar (Survey Plan)'
  };
  const featuredStats = getLiveStats(featuredSite as Site);

  return (
    <div className="w-full min-h-screen bg-[#f8fafc] text-slate-800 font-sans selection:bg-emerald-200">
      {/* 1. HERO SECTION WITH RICH MOTION ANIMATIONS */}
      <section className="relative overflow-hidden pt-12 pb-20 px-6 sm:px-12 bg-gradient-to-b from-white via-slate-50 to-[#f1f5f9] border-b border-slate-200/80">
        {/* Background Decorative Ambient Glows */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
        <div className="absolute top-1/3 right-10 w-80 h-80 bg-teal-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          {/* Top Trust Pill with Live Real-Time Badge */}
          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-wrap items-center gap-2 mb-6"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/40 text-emerald-950 text-xs font-bold shadow-xs">
              <Sparkles className="w-4 h-4 text-emerald-600 fill-emerald-500" />
              <span>Piyush Township Models · India's Benchmark 3D Plotted Township Platform</span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Inventory Sync Active</span>
            </div>

            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-extrabold">
              <Split className="w-3.5 h-3.5 text-teal-600" />
              <span>2D Blueprint ➔ 3D Extrusion Engine</span>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Animated Headlines & Action CTAs */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-7 space-y-6"
            >
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-950 tracking-tight leading-[1.12]">
                Explore India’s Prime Townships in{' '}
                <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-600 bg-clip-text text-transparent">
                  Interactive 3D
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-medium max-w-2xl">
                Say goodbye to static 2D paper blueprints. Upload any official CAD survey layout and watch it extrude into millimeter-accurate 3D with live plot pricing, tailored luxury villa cutaways, and instant WhatsApp VIP entry passes.
              </p>

              {/* CTAs with Motion Lift */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onSelectSiteAndExplore(featuredSite.slug)}
                  className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-sm shadow-xl shadow-emerald-600/25 transition flex items-center gap-2.5 cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  <span>Launch 3D Masterplan Viewer</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>

                {onOpenStudio && (
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={onOpenStudio}
                    className="px-5 py-3.5 rounded-2xl bg-teal-50 hover:bg-teal-100 border border-teal-300/80 text-teal-900 font-extrabold text-sm shadow-xs transition flex items-center gap-2 cursor-pointer"
                  >
                    <Split className="w-4 h-4 text-teal-700" />
                    <span>2D ➔ 3D Site Map Studio</span>
                  </motion.button>
                )}

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    const el = document.getElementById('townships-showcase');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold text-sm shadow-xs transition cursor-pointer"
                >
                  Browse {allSites.length} Townships
                </motion.button>

                <button
                  onClick={onOpenOwnerLogin}
                  className="px-4 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                  <span>Developer Sign In</span>
                </button>
              </div>

              {/* Animated Live Metric Tickers */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/80 max-w-lg">
                <motion.div whileHover={{ y: -3 }}>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900">{featuredStats.available}</div>
                  <div className="text-xs text-emerald-700 font-bold mt-0.5">Live Available Plots</div>
                </motion.div>
                <motion.div whileHover={{ y: -3 }}>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900">{featuredStats.total}</div>
                  <div className="text-xs text-slate-500 font-semibold mt-0.5">CAD Calibrated Units</div>
                </motion.div>
                <motion.div whileHover={{ y: -3 }}>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900">XXXXX</div>
                  <div className="text-xs text-amber-700 font-bold mt-0.5">RERA Registered</div>
                </motion.div>
              </div>
            </motion.div>

            {/* Right Column: Hero 2D vs 3D Motion Showcase Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="lg:col-span-5"
            >
              <div className="relative rounded-3xl bg-white border border-slate-200/90 shadow-2xl p-2.5 overflow-hidden">
                {/* 2D vs 3D Mode Toggle inside Hero Card */}
                <div className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-2xl border border-slate-200/80 mb-2.5">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Interactive Preview</span>
                  </span>

                  <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 text-xs font-extrabold shadow-2xs">
                    <button
                      onClick={() => setHeroViewMode('2d')}
                      className={`px-3 py-1 rounded-lg transition ${
                        heroViewMode === '2d'
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      2D Blueprint
                    </button>
                    <button
                      onClick={() => setHeroViewMode('3d')}
                      className={`px-3 py-1 rounded-lg transition ${
                        heroViewMode === '3d'
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      3D Extrusion
                    </button>
                  </div>
                </div>

                {/* Animated Visual Canvas */}
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-950">
                  <AnimatePresence mode="wait">
                    {heroViewMode === '2d' ? (
                      <motion.div
                        key="2d-blueprint"
                        initial={{ opacity: 0, scale: 1.05 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.4 }}
                        className="w-full h-full relative flex items-center justify-center bg-white"
                      >
                        <img
                          src="/singhpur-map.jpg"
                          alt="2D CAD Blueprint"
                          className="w-full h-full object-contain p-2"
                        />
                        {/* Animated Laser Scanning Beam */}
                        <motion.div
                          animate={{ y: ['-100%', '300%'] }}
                          transition={{ repeat: Infinity, duration: 2.8, ease: 'linear' }}
                          className="absolute inset-x-0 h-1.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-80 pointer-events-none shadow-[0_0_15px_#06b6d4]"
                        />
                        <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-blue-600/90 text-white text-[10px] font-black shadow-md flex items-center gap-1.5 backdrop-blur-sm">
                          <FileText className="w-3 h-3" />
                          <span>Original Cadastral CAD Survey</span>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="3d-extrusion"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.05 }}
                        transition={{ duration: 0.4 }}
                        className="w-full h-full relative"
                      >
                        <img
                          src="/singhpur-map.jpg"
                          alt="3D Extruded Masterplan"
                          className="w-full h-full object-cover opacity-85"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />

                        {/* Floating Animated Badges */}
                        <motion.div
                          animate={{ y: [0, -6, 0] }}
                          transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
                          className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-black text-slate-900 shadow-md flex items-center gap-1.5 border border-emerald-300"
                        >
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          <span>3D Extruded Masterplan</span>
                        </motion.div>

                        <motion.div
                          animate={{ y: [0, 6, 0] }}
                          transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
                          className="absolute top-3 right-3 px-3 py-1 rounded-full bg-emerald-500 text-white text-[11px] font-black shadow-md"
                        >
                          {featuredStats.available} Available Now
                        </motion.div>

                        {/* Bottom Overlay Info */}
                        <div className="absolute bottom-4 left-4 right-4 text-white">
                          <div className="text-[11px] font-extrabold text-amber-400 uppercase tracking-wider">
                            Featured CAD Township
                          </div>
                          <div className="text-xl font-black">Singhpur Kanpur Nagar</div>
                          <div className="text-xs text-slate-300 mt-0.5">
                            {featuredStats.total} Extruded Plots · 4,440 Sq Yds Plotted Area · 9.00 Mt Roads
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Card Action Row */}
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500 font-medium">Starting from</div>
                    <div className="text-xl font-black text-slate-900">
                      {featuredStats.startingPrice}{' '}
                      <span className="text-xs text-slate-400 font-normal">onwards</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {onOpenStudio && (
                      <button
                        onClick={onOpenStudio}
                        className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs transition border border-teal-200"
                        title="Open 2D to 3D Split Studio"
                      >
                        <Split className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      onClick={() => onSelectSiteAndExplore('singhpur-kanpur-nagar')}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5"
                    >
                      <span>Explore 3D</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. TOWNSHIPS SHOWCASE SECTION (WITH VIEWPORT ANIMATIONS) */}
      <section id="townships-showcase" className="py-20 px-6 sm:px-12 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold mb-3 border border-emerald-200">
            <span>AVAILABLE SITES & TOWNSHIPS</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
            Curated Gated Townships with Live Inventory
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-3 font-medium">
            Every plot status and price is synchronized in real-time between developer inventory and customer masterplans.
          </p>
        </div>

        {/* Townships Grid with Motion Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {allSites.map((site, idx) => {
            const stats = getLiveStats(site);
            const isKanpur = site.slug === 'singhpur-kanpur-nagar';

            return (
              <motion.div
                key={site.id || site.slug}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.15 }}
                whileHover={{ y: -6 }}
                className="rounded-3xl bg-white border border-slate-200/90 shadow-xl overflow-hidden hover:shadow-2xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={site.mapImageUrl || (isKanpur ? '/singhpur-map.jpg' : 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80')}
                      alt={site.name}
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                    <div className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-xs font-bold text-slate-900 border border-slate-200 shadow-sm">
                      {isKanpur ? 'CAD Survey Plan' : '3D Extruded Masterplan'}
                    </div>
                    <div className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-black shadow-sm flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      <span>{stats.available} Available</span>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="truncate">{site.location}</span>
                    </div>
                    <h3 className="text-xl font-black text-slate-900 tracking-tight">
                      {site.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono mt-1">
                      RERA: XXXXX
                    </p>

                    {/* Live Dynamic Specs */}
                    <div className="grid grid-cols-2 gap-2.5 my-4 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase">Base Rate</span>
                        <strong className="text-slate-900 text-sm">₹{stats.baseRate.toLocaleString('en-IN')} / sq ft</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase">Live Availability</span>
                        <strong className="text-emerald-700 text-sm">{stats.available} of {stats.total} Plots</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase">Reserved / Sold</span>
                        <strong className="text-amber-700 text-sm">{stats.reserved} Res · {stats.sold} Sold</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase">Starting From</span>
                        <strong className="text-slate-900 text-sm">{stats.startingPrice}</strong>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {isKanpur
                        ? "Official CAD survey plan featuring curved 9.00M asphalt avenues, concrete kerbs, and plots from 96.61 to 234.20 sq yds."
                        : `Gated township with lush landscaping, underground cabling, wide boulevards, and tailored luxury villa house plans.`}
                    </p>
                  </div>
                </div>

                <div className="p-6 pt-0 space-y-2">
                  <button
                    onClick={() => onSelectSiteAndExplore(site.slug)}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-md transition flex items-center justify-center gap-2"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Explore 3D Masterplan</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href={`https://wa.me/919000000101?text=Hi,%20please%20send%20me%20the%20brochure%20and%20plot%20availability%20for%20${encodeURIComponent(site.name)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs transition border border-slate-200 flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-600" />
                    <span>WhatsApp Brochure & Price Sheet</span>
                  </a>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 3. DEVELOPER PROFILE & REGIONAL CONNECTIVITY */}
      <section className="py-20 px-6 sm:px-12 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Developer Details */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/40 text-amber-900 text-xs font-bold">
                <Award className="w-4 h-4 text-amber-600" />
                <span>ABOUT PIYUSH TOWNSHIP MODELS & PROMOTERS</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
                Two Decades of Transparent, Certified Plotted Communities
              </h2>

              <p className="text-slate-600 leading-relaxed font-medium text-sm">
                Piyush Township Models is North India’s benchmark plotted township developer. Every township is built with clear registry, 100% boundary demarcations, wide blacktop roads, underground storm drainage, and landscaped civic green belts.
              </p>

              {/* Developer Trust Badges */}
              <div className="grid grid-cols-2 gap-4 pt-2 text-xs">
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <div className="font-extrabold text-slate-900">100% Clear Land Title</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Direct registry & mutation guarantee with bank loan approvals.</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
                  <div>
                    <div className="font-extrabold text-slate-900">Immediate Possession</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Physical plot boundary pillars and electric transformer installed.</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <Users className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <div className="font-extrabold text-slate-900">4,200+ Happy Families</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Over 2.4 Million sq ft of residential layouts delivered.</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <Award className="w-5 h-5 text-indigo-600 shrink-0" />
                  <div>
                    <div className="font-extrabold text-slate-900">RERA Approved: XXXXX</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">All masterplans approved by development authorities.</div>
                  </div>
                </div>
              </div>

              {/* Managing Leadership Quote */}
              <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-600 to-yellow-500 flex items-center justify-center text-white font-black text-lg shrink-0 shadow-md">
                  PT
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-sm">Piyush</div>
                  <div className="text-xs text-slate-500">Founder & Managing Director · Piyush Township Models</div>
                  <p className="text-[11px] text-slate-600 italic mt-0.5">"We combine physical civil engineering precision with modern 3D digital transparency."</p>
                </div>
              </div>
            </motion.div>

            {/* Regional Connectivity Map Card */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 shadow-2xl relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div>
                    <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">STRATEGIC CORRIDOR</span>
                    <h3 className="text-xl font-black text-white mt-0.5">Singhpur & Kanpur Nagar Connectivity</h3>
                  </div>
                  <a
                    href="https://maps.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition flex items-center gap-1.5 text-xs font-bold"
                  >
                    <span>Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Transit Nodes */}
                <div className="space-y-4 my-6 text-xs">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">10m</div>
                      <div>
                        <div className="font-bold text-white">Ganga Barrage & VIP Road</div>
                        <div className="text-slate-400 text-[11px]">Direct 4-lane arterial expressway</div>
                      </div>
                    </div>
                    <span className="text-emerald-400 font-bold">4.2 Km</span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold">12m</div>
                      <div>
                        <div className="font-bold text-white">Kalyanpur Metro Station</div>
                        <div className="text-slate-400 text-[11px]">Kanpur Metro Orange Line Corridor</div>
                      </div>
                    </div>
                    <span className="text-teal-400 font-bold">5.8 Km</span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">15m</div>
                      <div>
                        <div className="font-bold text-white">IIT Kanpur Institutional Zone</div>
                        <div className="text-slate-400 text-[11px]">Premier education & research hub</div>
                      </div>
                    </div>
                    <span className="text-amber-400 font-bold">7.1 Km</span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">22m</div>
                      <div>
                        <div className="font-bold text-white">Kanpur Central Railway Station</div>
                        <div className="text-slate-400 text-[11px]">Superfast Vande Bharat / Rajdhani transit</div>
                      </div>
                    </div>
                    <span className="text-indigo-400 font-bold">11.4 Km</span>
                  </div>
                </div>

                {/* VIP Visit Booking Trigger */}
                <button
                  onClick={() => onOpenBookingModal()}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Book Free Chauffeured Site Inspection</span>
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. FOOTER */}
      <footer className="py-12 px-6 sm:px-12 bg-slate-950 text-slate-400 text-xs border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-black">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="font-black text-white text-sm">Piyush Township Models</div>
              <div className="text-[11px] text-slate-500">2D-CAD-to-3D Real Estate Plot Visualization Platform</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[11px]">
            <button onClick={() => onSelectSiteAndExplore('singhpur-kanpur-nagar')} className="hover:text-white transition cursor-pointer">
              Singhpur Masterplan
            </button>
            <button onClick={() => onSelectSiteAndExplore('green-valley-enclave')} className="hover:text-white transition cursor-pointer">
              Green Valley Masterplan
            </button>
            <button onClick={() => onSelectSiteAndExplore('sunrise-meadows')} className="hover:text-white transition cursor-pointer">
              Sunrise Meadows
            </button>
            {onOpenStudio && (
              <button onClick={onOpenStudio} className="text-emerald-400 font-bold hover:underline cursor-pointer">
                2D ➔ 3D Site Map Studio
              </button>
            )}
            <button onClick={onOpenOwnerLogin} className="text-teal-400 font-bold hover:underline cursor-pointer">
              Owner Console Login
            </button>
          </div>

          <div className="text-[11px] text-slate-500 text-center md:text-right">
            © 2026 Piyush Township Models Ltd. RERA Registration: XXXXX. All cadastral drawings are subject to official approvals.
          </div>
        </div>
      </footer>
    </div>
  );
};
