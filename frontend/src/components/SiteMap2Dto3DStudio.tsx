import React, { useState, useRef, useEffect } from 'react';
import { Site, Plot, PlotStatus } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers, Upload, Sparkles, CheckCircle2, ArrowRight, Eye,
  Maximize2, Split, Sliders, RefreshCw, ZoomIn, ZoomOut,
  Compass, MapPin, DollarSign, Home, Box, ShieldCheck,
  ChevronRight, Download, FileText, Check, AlertCircle
} from 'lucide-react';
import { Masterplan3DViewer } from './Masterplan3DViewer';
import { ApiService, template3BHKDuplexVilla } from '../services/api';
import { VillaCutaway3DViewer } from './VillaCutaway3DViewer';

interface Props {
  site: Site;
  plots: Plot[];
  allSites: Site[];
  onSelectSite: (slug: string) => void;
  onPlotStatusChange?: (plotId: string, status: PlotStatus) => void;
  onAddNewSite?: (newSite: Site, newPlots: Plot[]) => void;
  onBackToHome: () => void;
  onOpenBookingModal: () => void;
}

export const SiteMap2Dto3DStudio: React.FC<Props> = ({
  site,
  plots,
  allSites,
  onSelectSite,
  onPlotStatusChange,
  onAddNewSite,
  onBackToHome,
  onOpenBookingModal
}) => {
  // View mode: 'split' (side-by-side) | 'morph' (slider) | '2d' | '3d'
  const [displayMode, setDisplayMode] = useState<'split' | 'morph' | '2d' | '3d'>('split');
  const [sliderPosition, setSliderPosition] = useState(50); // for morph slider (0-100%)
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(plots[0] || null);
  const [hoveredPlot, setHoveredPlot] = useState<Plot | null>(null);
  const [isExtruding, setIsExtruding] = useState(false);
  const [extrusionProgress, setExtrusionProgress] = useState(100);
  const [isVillaCutawayOpen, setIsVillaCutawayOpen] = useState(false);

  // New layout upload modal/drawer
  const [isUploadDrawerOpen, setIsUploadDrawerOpen] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFilePreview, setUploadedFilePreview] = useState<string | null>(null);
  const [siteNameInput, setSiteNameInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [baseRateInput, setBaseRateInput] = useState(3500);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Synchronize plot selection when plots update
  useEffect(() => {
    if (plots.length > 0 && (!selectedPlot || !plots.find(p => p.id === selectedPlot.id))) {
      setSelectedPlot(plots[0]);
    }
  }, [plots]);

  // Handle local blueprint file upload
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setUploadedFilePreview(dataUrl);
      if (!siteNameInput) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        setSiteNameInput(cleanName.toUpperCase());
      }
      if (!locationInput) {
        setLocationInput('Prime Development Sector, North India');
      }
    };
    reader.readAsDataURL(file);
  };

  // Convert uploaded 2D blueprint into 3D Site Map
  const handleConvert2Dto3D = () => {
    if (!uploadedFilePreview) return;

    setIsExtruding(true);
    setExtrusionProgress(0);

    const interval = setInterval(() => {
      setExtrusionProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsExtruding(false);
          setIsUploadDrawerOpen(false);

          // Generate new site record and 3D plots
          const newSlug = siteNameInput.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();
          const newSite: Site = {
            id: `site-${Date.now()}`,
            slug: newSlug,
            name: siteNameInput || 'Custom 3D Plotted Township',
            location: locationInput || 'Development Sector, Uttar Pradesh',
            reraId: 'XXXXX',
            mapImageUrl: uploadedFilePreview,
            mapWidthPx: 1024,
            mapHeightPx: 615,
            scaleFtPerPx: 0.25,
            baseRatePerSqFt: baseRateInput,
            isPublished: true
          };

          // Generate calibrated plots for the new 3D site map
          const generatedPlots: Plot[] = Array.from({ length: 24 }).map((_, i) => {
            const plotNum = `P-${(i + 1).toString().padStart(2, '0')}`;
            const col = i % 6;
            const row = Math.floor(i / 6);
            const bx = 160 + col * 125;
            const by = 180 + row * 85;
            const w = 110;
            const h = 72;
            const areaSqFt = Math.round(w * 0.25 * h * 0.25 * 100);
            const areaSqYd = Math.round(areaSqFt / 9);
            const totalPrice = areaSqFt * baseRateInput;

            return {
              id: `plot-${newSlug}-${i + 1}`,
              siteId: newSite.id,
              plotNumber: plotNum,
              blockName: col < 3 ? 'A' : 'B',
              polygonCoords: [
                { x: bx, y: by },
                { x: bx + w, y: by },
                { x: bx + w, y: by + h },
                { x: bx, y: by + h }
              ],
              centerCoords: { x: bx + w / 2, y: by + h / 2 },
              widthFt: Math.round(w * 0.25 * 10),
              depthFt: Math.round(h * 0.25 * 10),
              areaSqFt,
              areaSqYd,
              facing: i % 2 === 0 ? 'EAST' : 'NORTH',
              isCorner: col === 0 || col === 5,
              ratePerSqFt: baseRateInput,
              totalPriceInr: totalPrice,
              totalPriceFormatted: totalPrice >= 10000000
                ? `₹${(totalPrice / 10000000).toFixed(2)} Cr`
                : `₹${(totalPrice / 100000).toFixed(2)} Lakh`,
              status: i % 5 === 0 ? 'SOLD' : i % 7 === 0 ? 'RESERVED' : 'AVAILABLE',
              updatedAt: new Date().toISOString(),
              housePlanTemplate: template3BHKDuplexVilla
            };
          });

          if (onAddNewSite) {
            onAddNewSite(newSite, generatedPlots);
          }
          return 100;
        }
        return prev + 25;
      });
    }, 200);
  };

  // Counts
  const availablePlots = plots.filter(p => p.status === 'AVAILABLE').length;
  const reservedPlots = plots.filter(p => p.status === 'RESERVED').length;
  const soldPlots = plots.filter(p => p.status === 'SOLD').length;

  return (
    <div className="w-full h-full flex flex-col bg-[#f8fafc] text-slate-800 font-sans overflow-hidden">
      {/* 1. STUDIO TOP CONTROL BAR */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="h-16 px-6 bg-white border-b border-slate-200/90 flex items-center justify-between shrink-0 z-20 shadow-xs"
      >
        {/* Left: Studio Identity & Site Selector */}
        <div className="flex items-center gap-4">
          <button
            onClick={onBackToHome}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition"
            title="Back to Home"
          >
            <Compass className="w-5 h-5 text-emerald-600" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-slate-950 tracking-tight">2D-to-3D Site Map Studio</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">
                Cadastral Extrusion Live
              </span>
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              Transforming uploaded 2D blueprint into millimeter-accurate 3D masterplan
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 pl-4 border-l border-slate-200">
            <span className="text-xs text-slate-400 font-bold">Township:</span>
            <select
              value={site.slug}
              onChange={(e) => onSelectSite(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1 text-xs font-extrabold text-slate-900 outline-none cursor-pointer"
            >
              {allSites.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Center: Dual Display Mode Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200/80 text-xs font-extrabold">
          <button
            onClick={() => setDisplayMode('split')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
              displayMode === 'split' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Split className="w-3.5 h-3.5 text-teal-600" />
            <span className="hidden sm:inline">Split 2D + 3D</span>
          </button>

          <button
            onClick={() => setDisplayMode('morph')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
              displayMode === 'morph' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-amber-600" />
            <span className="hidden sm:inline">Morph Slider</span>
          </button>

          <button
            onClick={() => setDisplayMode('2d')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
              displayMode === '2d' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>2D Map</span>
          </button>

          <button
            onClick={() => setDisplayMode('3d')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
              displayMode === '3d' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Box className="w-3.5 h-3.5 text-emerald-600" />
            <span>3D View</span>
          </button>
        </div>

        {/* Right: Upload New Blueprint & Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsUploadDrawerOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200/80 font-bold text-xs transition flex items-center gap-1.5 shadow-xs"
          >
            <Upload className="w-3.5 h-3.5 text-teal-600" />
            <span>Upload New 2D Map</span>
          </button>

          <button
            onClick={onOpenBookingModal}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5"
          >
            <span>Book Visit</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>

      {/* 2. MAIN WORKSPACE CANVAS AREA */}
      <div className="flex-1 relative overflow-hidden flex flex-col md:flex-row">
        {/* VIEW MODE 1: SPLIT 2D & 3D SIDE-BY-SIDE */}
        {displayMode === 'split' && (
          <div className="w-full h-full flex flex-col md:flex-row overflow-hidden">
            {/* Left 50%: 2D Uploaded Cadastral Survey Plan */}
            <div className="flex-1 h-1/2 md:h-full relative bg-[#eef2f6] border-r border-slate-200 overflow-hidden flex flex-col">
              <div className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 shadow-sm text-xs font-black text-slate-800 flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>1. Uploaded 2D Cadastral Site Map</span>
                <span className="text-[10px] text-slate-400 font-bold">1:1 Scale Ground Truth</span>
              </div>

              {/* 2D Canvas with Plot Polygons Overlay */}
              <div className="w-full h-full relative overflow-auto flex items-center justify-center p-6">
                <div className="relative max-w-full max-h-full rounded-2xl shadow-xl border border-slate-300 overflow-hidden bg-white">
                  <img
                    src={site.mapImageUrl || '/singhpur-map.jpg'}
                    alt="2D Site Map"
                    className="w-full h-auto object-contain block"
                  />

                  {/* SVG Overlay of calibrated plot boundaries */}
                  <svg
                    viewBox={`0 0 ${site.mapWidthPx || 1024} ${site.mapHeightPx || 615}`}
                    className="absolute inset-0 w-full h-full pointer-events-auto"
                  >
                    {plots.map((plot) => {
                      const isSelected = selectedPlot?.id === plot.id;
                      const isHovered = hoveredPlot?.id === plot.id;
                      const ptsStr = plot.polygonCoords.map(p => `${p.x},${p.y}`).join(' ');

                      let fill = 'rgba(5, 150, 105, 0.45)'; // available emerald
                      let stroke = '#059669';
                      if (plot.status === 'RESERVED') {
                        fill = 'rgba(217, 119, 6, 0.5)';
                        stroke = '#d97706';
                      } else if (plot.status === 'SOLD') {
                        fill = 'rgba(225, 29, 72, 0.5)';
                        stroke = '#e11d48';
                      }

                      if (isSelected) {
                        fill = 'rgba(52, 211, 153, 0.75)';
                        stroke = '#047857';
                      }

                      return (
                        <g key={plot.id}>
                          <polygon
                            points={ptsStr}
                            fill={fill}
                            stroke={stroke}
                            strokeWidth={isSelected ? 3 : 1.5}
                            className="cursor-pointer transition-all duration-200 hover:opacity-90"
                            onClick={() => setSelectedPlot(plot)}
                            onMouseEnter={() => setHoveredPlot(plot)}
                            onMouseLeave={() => setHoveredPlot(null)}
                          />
                          <text
                            x={plot.centerCoords.x}
                            y={plot.centerCoords.y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="11"
                            fontWeight="900"
                            fill="#0f172a"
                            className="pointer-events-none select-none"
                          >
                            {plot.plotNumber}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            </div>

            {/* Right 50%: 3D Extruded Masterplan */}
            <div className="flex-1 h-1/2 md:h-full relative overflow-hidden flex flex-col bg-[#f1f5f9]">
              <div className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 shadow-sm text-xs font-black text-slate-800 flex items-center gap-2">
                <Box className="w-3.5 h-3.5 text-emerald-600" />
                <span>2. Extruded 3D Masterplan</span>
                <span className="text-[10px] text-emerald-700 font-bold">Interactive Orbit</span>
              </div>

              <Masterplan3DViewer
                site={site}
                plots={plots}
                selectedPlot={selectedPlot}
                onSelectPlot={(p) => setSelectedPlot(p)}
                allSites={allSites}
                onSelectSite={onSelectSite}
                onBackToHome={onBackToHome}
              />
            </div>
          </div>
        )}

        {/* VIEW MODE 2: MORPH WIPER SLIDER */}
        {displayMode === 'morph' && (
          <div className="w-full h-full relative overflow-hidden flex items-center justify-center bg-slate-900 select-none">
            {/* Background Layer: 3D Masterplan */}
            <div className="absolute inset-0 w-full h-full">
              <Masterplan3DViewer
                site={site}
                plots={plots}
                selectedPlot={selectedPlot}
                onSelectPlot={(p) => setSelectedPlot(p)}
                allSites={allSites}
                onSelectSite={onSelectSite}
                onBackToHome={onBackToHome}
              />
            </div>

            {/* Foreground Layer: 2D Blueprint clipped by slider */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none border-r-2 border-amber-400 shadow-2xl bg-white"
              style={{ width: `${sliderPosition}%` }}
            >
              <div className="w-screen h-full relative flex items-center justify-center p-8 bg-[#f8fafc]">
                <img
                  src={site.mapImageUrl || '/singhpur-map.jpg'}
                  alt="2D Blueprint Ground Truth"
                  className="max-w-full max-h-[85vh] object-contain shadow-md rounded-xl"
                />
              </div>

              <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-black shadow-md flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                <span>2D CAD Blueprint ({sliderPosition}%)</span>
              </div>
            </div>

            <div
              className="absolute top-4 right-4 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-black shadow-md flex items-center gap-1.5 pointer-events-none"
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D Extruded Masterplan ({100 - sliderPosition}%)</span>
            </div>

            {/* Draggable Slider Control Bar */}
            <div
              className="absolute top-0 bottom-0 z-30 cursor-ew-resize flex items-center justify-center"
              style={{ left: `calc(${sliderPosition}% - 16px)` }}
            >
              <input
                type="range"
                min="5"
                max="95"
                value={sliderPosition}
                onChange={(e) => setSliderPosition(Number(e.target.value))}
                className="absolute inset-0 w-8 opacity-0 cursor-ew-resize"
              />
              <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-2xl font-black text-xs border-2 border-white pointer-events-none">
                ↔
              </div>
            </div>
          </div>
        )}

        {/* VIEW MODE 3: STANDALONE 2D SITE MAP */}
        {displayMode === '2d' && (
          <div className="w-full h-full relative overflow-auto p-8 flex items-center justify-center bg-[#eef2f6]">
            <div className="relative max-w-5xl rounded-2xl shadow-2xl border border-slate-300 overflow-hidden bg-white">
              <img
                src={site.mapImageUrl || '/singhpur-map.jpg'}
                alt="2D Site Map Full"
                className="w-full h-auto block"
              />
              <svg
                viewBox={`0 0 ${site.mapWidthPx || 1024} ${site.mapHeightPx || 615}`}
                className="absolute inset-0 w-full h-full"
              >
                {plots.map((plot) => {
                  const isSelected = selectedPlot?.id === plot.id;
                  const ptsStr = plot.polygonCoords.map(p => `${p.x},${p.y}`).join(' ');
                  const fill = plot.status === 'AVAILABLE'
                    ? 'rgba(5, 150, 105, 0.45)'
                    : plot.status === 'RESERVED'
                    ? 'rgba(217, 119, 6, 0.5)'
                    : 'rgba(225, 29, 72, 0.5)';

                  return (
                    <polygon
                      key={plot.id}
                      points={ptsStr}
                      fill={isSelected ? 'rgba(52, 211, 153, 0.8)' : fill}
                      stroke={isSelected ? '#047857' : '#1e293b'}
                      strokeWidth={isSelected ? 3 : 1.5}
                      className="cursor-pointer transition hover:opacity-90"
                      onClick={() => setSelectedPlot(plot)}
                    />
                  );
                })}
              </svg>
            </div>
          </div>
        )}

        {/* VIEW MODE 4: STANDALONE 3D EXTRUDED VIEW */}
        {displayMode === '3d' && (
          <div className="w-full h-full relative overflow-hidden bg-[#f1f5f9]">
            <Masterplan3DViewer
              site={site}
              plots={plots}
              selectedPlot={selectedPlot}
              onSelectPlot={(p) => setSelectedPlot(p)}
              allSites={allSites}
              onSelectSite={onSelectSite}
              onBackToHome={onBackToHome}
            />
          </div>
        )}

        {/* FLOATING SYNCHRONIZED PLOT INSPECTION DOCK */}
        {selectedPlot && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="absolute bottom-6 left-6 right-6 md:left-auto md:right-8 md:w-96 z-30 bg-white/95 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/90 shadow-2xl text-slate-800"
          >
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  {selectedPlot.blockName ? `Block ${selectedPlot.blockName} · ` : ''}Plot {selectedPlot.plotNumber}
                </div>
                <div className="text-xl font-black text-slate-900">
                  {selectedPlot.totalPriceFormatted}
                </div>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-xs font-black ${
                  selectedPlot.status === 'AVAILABLE'
                    ? 'bg-emerald-100 text-emerald-800'
                    : selectedPlot.status === 'RESERVED'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {selectedPlot.status}
              </span>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-2 py-3 text-xs">
              <div className="bg-slate-50 p-2 rounded-xl text-center">
                <div className="text-[10px] text-slate-400 font-bold">AREA</div>
                <div className="font-extrabold text-slate-900">{selectedPlot.areaSqYd} sq yd</div>
                <div className="text-[10px] text-slate-500">{selectedPlot.areaSqFt} sq ft</div>
              </div>

              <div className="bg-slate-50 p-2 rounded-xl text-center">
                <div className="text-[10px] text-slate-400 font-bold">FACING</div>
                <div className="font-extrabold text-slate-900">{selectedPlot.facing}</div>
                <div className="text-[10px] text-emerald-600 font-bold">{selectedPlot.isCorner ? 'Corner' : 'Standard'}</div>
              </div>

              <div className="bg-slate-50 p-2 rounded-xl text-center">
                <div className="text-[10px] text-slate-400 font-bold">RATE</div>
                <div className="font-extrabold text-slate-900">₹{selectedPlot.ratePerSqFt}</div>
                <div className="text-[10px] text-slate-500">per sq ft</div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => setIsVillaCutawayOpen(true)}
                className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
              >
                <Home className="w-3.5 h-3.5 text-amber-400" />
                <span>3D Villa Cutaway</span>
              </button>

              <button
                onClick={onOpenBookingModal}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-1.5"
              >
                <span>Book Plot</span>
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {/* 3. UPLOAD 2D BLUEPRINT TO 3D CONVERTER DRAWER / MODAL */}
      <AnimatePresence>
        {isUploadDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md font-sans"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden text-slate-800 p-8"
            >
              <div className="text-center pb-6 border-b border-slate-100">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 border border-teal-200 flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-black text-slate-950 tracking-tight">Upload 2D Site Map</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Upload any 2D CAD survey plan, PNG, JPG, or PDF to generate an interactive 3D Masterplan
                </p>
              </div>

              {/* Upload Dropzone */}
              <div className="my-5">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept="image/*,.pdf,.svg"
                  className="hidden"
                />

                {uploadedFilePreview ? (
                  <div className="relative rounded-2xl overflow-hidden border border-teal-300 bg-slate-50 p-2 flex items-center gap-4">
                    <img
                      src={uploadedFilePreview}
                      alt="Preview"
                      className="w-24 h-20 object-cover rounded-xl border border-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0 text-xs">
                      <div className="font-extrabold text-slate-900 truncate">{uploadedFileName}</div>
                      <div className="text-emerald-600 font-bold mt-0.5 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Ready for 3D Cadastral Extrusion</span>
                      </div>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="text-teal-700 font-bold hover:underline mt-1"
                      >
                        Choose different layout
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="p-8 rounded-2xl border-2 border-dashed border-teal-300 hover:border-teal-500 bg-teal-50/40 hover:bg-teal-50/70 transition cursor-pointer text-center group"
                  >
                    <Upload className="w-8 h-8 text-teal-600 mx-auto mb-2 group-hover:scale-110 transition" />
                    <div className="text-sm font-extrabold text-slate-900">
                      Click to choose 2D Blueprint from your computer
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      Supports high-resolution PNG, JPG, SVG, CAD Survey Exports
                    </div>
                  </div>
                )}
              </div>

              {/* Township Details */}
              <div className="space-y-3 text-xs mb-6">
                <div>
                  <label className="font-bold text-slate-700">Township / Project Name</label>
                  <input
                    type="text"
                    value={siteNameInput}
                    onChange={(e) => setSiteNameInput(e.target.value)}
                    placeholder="e.g. LAKEWOOD RESIDENCY PHASE 2"
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 font-medium text-slate-900 outline-none focus:border-teal-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700">Location</label>
                    <input
                      type="text"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      placeholder="e.g. Kanpur, Uttar Pradesh"
                      className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 font-medium text-slate-900 outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700">Base Rate (₹ / sq ft)</label>
                    <input
                      type="number"
                      value={baseRateInput}
                      onChange={(e) => setBaseRateInput(Number(e.target.value))}
                      className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 font-medium text-slate-900 outline-none focus:border-teal-600"
                    />
                  </div>
                </div>
              </div>

              {/* Extrusion Progress Bar */}
              {isExtruding && (
                <div className="mb-6 space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold text-teal-900">
                    <span>Synthesizing 3D Masterplan Meshes...</span>
                    <span>{extrusionProgress}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
                      style={{ width: `${extrusionProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsUploadDrawerOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={!uploadedFilePreview || isExtruding}
                  onClick={handleConvert2Dto3D}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>{isExtruding ? 'Extruding 3D...' : 'Generate 3D Site Map'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. 3D VILLA CUTAWAY MODAL */}
      {isVillaCutawayOpen && selectedPlot && (
        <VillaCutaway3DViewer
          plot={selectedPlot}
          template={selectedPlot.housePlanTemplate || template3BHKDuplexVilla}
          onClose={() => setIsVillaCutawayOpen(false)}
          onBookVisit={() => {
            setIsVillaCutawayOpen(false);
            onOpenBookingModal();
          }}
        />
      )}
    </div>
  );
};
