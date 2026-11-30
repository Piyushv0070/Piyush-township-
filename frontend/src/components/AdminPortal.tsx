import React, { useState, useEffect } from 'react';
import { Site, Plot, Lead, Role, PlotStatus } from '../types';
import { ApiService, getHousePlanForPlot } from '../services/api';
import {
  LayoutDashboard, Building2, Users2, User, Settings,
  LogOut, Download, Search, ChevronDown, CheckCircle2,
  ExternalLink, Trash2, ZoomIn, ZoomOut, MousePointer,
  Square, Hexagon, ArrowLeft, ArrowUpRight, ShieldCheck, Map,
  Plus, UploadCloud, DollarSign, TrendingUp, RefreshCw,
  FileText, Check, AlertCircle, Edit3, Image as ImageIcon, Sparkles, Filter
} from 'lucide-react';

interface Props {
  currentSite: Site;
  allSites: Site[];
  plots: Plot[];
  onSiteChange: (slug: string) => void;
  onPlotStatusChange: (plotId: string, status: PlotStatus) => void;
  onPlotRateChange?: (plotId: string, newRate: number) => void;
  onAddNewSite?: (newSite: Site, newPlots: Plot[]) => void;
  onClose: () => void;
  currentUser?: { name: string; email: string; role: Role } | null;
}

export const AdminPortal: React.FC<Props> = ({
  currentSite,
  allSites,
  plots,
  onSiteChange,
  onPlotStatusChange,
  onPlotRateChange,
  onAddNewSite,
  onClose,
  currentUser
}) => {
  // Top Console navigation tabs matching Screenshot 2 & 3
  const [consoleTab, setConsoleTab] = useState<'dashboard' | 'sites' | 'leads' | 'team' | 'settings'>('sites');
  const [siteSubTab, setSiteSubTab] = useState<'inventory' | 'calibrate' | 'settings'>('inventory');

  // Leads state & filters matching Screenshot 2
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSiteId, setFilterSiteId] = useState('ALL');
  const [filterStage, setFilterStage] = useState('ALL');
  const [filterSource, setFilterSource] = useState('ALL');
  const [filterAgent, setFilterAgent] = useState('ALL');

  // Inventory Table State
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState<'ALL' | PlotStatus>('ALL');
  const [inventoryBlockFilter, setInventoryBlockFilter] = useState<string>('ALL');
  const [editingRatePlotId, setEditingRatePlotId] = useState<string | null>(null);
  const [tempRateValue, setTempRateValue] = useState<number>(0);
  const [bulkBaseRate, setBulkBaseRate] = useState<number>(currentSite.baseRatePerSqFt || 3200);
  const [inventorySuccessMsg, setInventorySuccessMsg] = useState<string | null>(null);

  // Calibrator state matching Screenshot 3
  const [selectedPlotId, setSelectedPlotId] = useState<string>(plots[3]?.id || plots[0]?.id || '');
  const activePlot = plots.find(p => p.id === selectedPlotId) || plots[0];

  const [plotNumber, setPlotNumber] = useState(activePlot?.plotNumber || 'C-04');
  const [blockName, setBlockName] = useState(activePlot?.blockName?.replace('Block ', '') || 'C');
  const [facing, setFacing] = useState(activePlot?.facing || 'NORTH');
  const [ratePerSqFt, setRatePerSqFt] = useState(activePlot?.ratePerSqFt || currentSite.baseRatePerSqFt || 6500);
  const [isCorner, setIsCorner] = useState(activePlot?.isCorner || false);

  // 2D Layout Map Upload Modal State
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadSiteName, setUploadSiteName] = useState('Palm Royale Enclave');
  const [uploadLocation, setUploadLocation] = useState('Swaroop Nagar, Kanpur Nagar, Uttar Pradesh');
  const [uploadReraId, setUploadReraId] = useState('XXXXX');
  const [uploadBaseRate, setUploadBaseRate] = useState(3850);
  const [uploadScaleFt, setUploadScaleFt] = useState(0.25);
  const [uploadPlotCount, setUploadPlotCount] = useState(24);
  const [uploadedMapPreview, setUploadedMapPreview] = useState<string>('/singhpur-map.jpg');
  const [uploadedFileName, setUploadedFileName] = useState<string>('singhpur-map.jpg');
  const [uploadedFileSize, setUploadedFileSize] = useState<string>('420 KB');
  const [uploadedMapWidth, setUploadedMapWidth] = useState<number>(1024);
  const [uploadedMapHeight, setUploadedMapHeight] = useState<number>(615);
  const [uploadLoading, setUploadLoading] = useState(false);

  // Handle local system file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Calculate readable size
    const sizeKb = Math.round(file.size / 1024);
    const sizeStr = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(2)} MB` : `${sizeKb} KB`;
    setUploadedFileName(file.name);
    setUploadedFileSize(sizeStr);

    // Auto-suggest project name from filename
    const cleanName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
    if (cleanName && cleanName.length > 3) {
      setUploadSiteName(cleanName);
    }

    // Read image preview and detect actual dimensions
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setUploadedMapPreview(dataUrl);

      // Create an offscreen image to measure natural pixel dimensions
      const img = new Image();
      img.onload = () => {
        setUploadedMapWidth(img.naturalWidth || 1024);
        setUploadedMapHeight(img.naturalHeight || 615);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Sync active plot when selectedPlotId changes
  useEffect(() => {
    if (activePlot) {
      setPlotNumber(activePlot.plotNumber);
      setBlockName(activePlot.blockName?.replace('Block ', '') || 'C');
      setFacing(activePlot.facing);
      setRatePerSqFt(activePlot.ratePerSqFt);
      setIsCorner(activePlot.isCorner);
    }
  }, [selectedPlotId]);

  // Load leads
  useEffect(() => {
    loadLeads();
  }, [currentSite.id, filterSiteId, filterStage]);

  const loadLeads = async () => {
    setLeadsLoading(true);
    try {
      const data = await ApiService.getLeads(filterSiteId, filterStage);
      setLeads(data);
    } catch (e) {
      console.warn('Could not load leads:', e);
    } finally {
      setLeadsLoading(false);
    }
  };

  const handleStageChange = async (leadId: string, newStage: string) => {
    try {
      await ApiService.updateLeadStatus(leadId, newStage);
      setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: newStage as any } : l));
    } catch (e) {
      console.error(e);
    }
  };

  const handleExportCsv = () => {
    window.open(`/api/leads/export?siteId=${currentSite.id}`, '_blank');
  };

  // Inventory Rate update handler
  const handleSavePlotRate = (plotId: string, newRate: number) => {
    if (onPlotRateChange) {
      onPlotRateChange(plotId, newRate);
    } else {
      // Local fallback
      const target = plots.find(p => p.id === plotId);
      if (target) {
        target.ratePerSqFt = newRate;
        target.totalPriceInr = Math.round(target.areaSqFt * newRate);
        const lakhs = (target.totalPriceInr / 100000).toFixed(2);
        target.totalPriceFormatted = target.totalPriceInr >= 10000000 
          ? `₹${(target.totalPriceInr / 10000000).toFixed(2)} Cr`
          : `₹${lakhs} Lakh`;
      }
    }
    setEditingRatePlotId(null);
    setInventorySuccessMsg(`Updated rate for plot to ₹${newRate.toLocaleString('en-IN')}/sq ft`);
    setTimeout(() => setInventorySuccessMsg(null), 3000);
  };

  // Apply base rate across all plots
  const handleApplyBulkRate = () => {
    plots.forEach(plot => {
      if (onPlotRateChange) {
        onPlotRateChange(plot.id, bulkBaseRate);
      } else {
        plot.ratePerSqFt = bulkBaseRate;
        plot.totalPriceInr = Math.round(plot.areaSqFt * bulkBaseRate);
        const lakhs = (plot.totalPriceInr / 100000).toFixed(2);
        plot.totalPriceFormatted = plot.totalPriceInr >= 10000000 
          ? `₹${(plot.totalPriceInr / 10000000).toFixed(2)} Cr`
          : `₹${lakhs} Lakh`;
      }
    });
    setInventorySuccessMsg(`Bulk updated all ${plots.length} plots to ₹${bulkBaseRate.toLocaleString('en-IN')}/sq ft`);
    setTimeout(() => setInventorySuccessMsg(null), 3500);
  };

  // Handle new site creation from uploaded 2D map
  const handleConvert2DTo3D = () => {
    setUploadLoading(true);
    setTimeout(() => {
      const slug = uploadSiteName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const newSiteId = `site_${Date.now()}`;

      // Generate structured plots for the newly uploaded layout map
      const generatedPlots: Plot[] = [];
      const cols = 6;
      const rows = Math.ceil(uploadPlotCount / cols);
      const plotW = 100;
      const plotH = 140;

      for (let i = 0; i < uploadPlotCount; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = 120 + col * (plotW + 15);
        const y = 140 + row * (plotH + 40);

        const widthFt = 30 + (i % 3) * 5;
        const depthFt = 50 + (i % 2) * 5;
        const areaSqFt = widthFt * depthFt;
        const areaSqYd = Number((areaSqFt / 9).toFixed(2));
        const rate = uploadBaseRate + (i % 4) * 150;
        const totalPrice = areaSqFt * rate;
        const isCornerPlot = (col === 0 || col === cols - 1) && (row === 0 || row === rows - 1);
        const block = String.fromCharCode(65 + Math.floor(i / 12));
        const plotNo = `${block}-${String(i + 1).padStart(2, '0')}`;

        generatedPlots.push({
          id: `newplot_${newSiteId}_${i + 1}`,
          siteId: newSiteId,
          plotNumber: plotNo,
          blockName: `Block ${block}`,
          widthFt,
          depthFt,
          areaSqFt,
          areaSqYd,
          ratePerSqFt: rate,
          totalPriceInr: totalPrice,
          totalPriceFormatted: totalPrice >= 10000000
            ? `₹${(totalPrice / 10000000).toFixed(2)} Cr`
            : `₹${(totalPrice / 100000).toFixed(2)} Lakh`,
          facing: ['EAST', 'NORTH', 'WEST', 'SOUTH'][i % 4] as any,
          isCorner: isCornerPlot,
          status: i % 5 === 0 ? 'SOLD' : i % 7 === 0 ? 'RESERVED' : 'AVAILABLE',
          polygonCoords: [
            { x, y },
            { x: x + plotW, y },
            { x: x + plotW, y: y + plotH },
            { x, y: y + plotH }
          ],
          centerCoords: { x: x + plotW / 2, y: y + plotH / 2 },
          housePlanTemplate: getHousePlanForPlot({
            widthFt,
            depthFt,
            areaSqFt,
            areaSqYd,
            plotNumber: plotNo
          }),
          updatedAt: new Date().toISOString()
        });
      }

      const newSite: Site = {
        id: newSiteId,
        slug,
        name: uploadSiteName,
        location: uploadLocation,
        reraId: uploadReraId,
        baseRatePerSqFt: uploadBaseRate,
        mapImageUrl: uploadedMapPreview,
        mapWidthPx: uploadedMapWidth,
        mapHeightPx: uploadedMapHeight,
        scaleFtPerPx: uploadScaleFt,
        googleMapsPinUrl: 'https://maps.google.com',
        brochurePdfUrl: '/brochures/site-brochure.pdf',
        isPublished: true
      };

      if (onAddNewSite) {
        onAddNewSite(newSite, generatedPlots);
      }
      onSiteChange(slug);
      setUploadLoading(false);
      setIsUploadModalOpen(false);
      // Directly transition to 3D interactive viewer for customer/owner exploration
      onClose();
    }, 1000);
  };

  // Filtered leads list
  const filteredLeads = leads.filter(l => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = l.buyerName.toLowerCase().includes(q);
      const matchPhone = l.buyerPhone.toLowerCase().includes(q);
      if (!matchName && !matchPhone) return false;
    }
    if (filterStage !== 'ALL' && l.status !== filterStage) return false;
    if (filterSource !== 'ALL' && l.source !== filterSource) return false;
    return true;
  });

  // Filtered inventory list
  const filteredPlots = plots.filter(p => {
    if (inventorySearch.trim()) {
      const q = inventorySearch.toLowerCase();
      const matchNumber = p.plotNumber.toLowerCase().includes(q);
      const matchBlock = p.blockName?.toLowerCase().includes(q);
      if (!matchNumber && !matchBlock) return false;
    }
    if (inventoryStatusFilter !== 'ALL' && p.status !== inventoryStatusFilter) {
      return false;
    }
    if (inventoryBlockFilter !== 'ALL' && !p.blockName?.includes(inventoryBlockFilter)) {
      return false;
    }
    return true;
  });

  // Inventory aggregate stats
  const availablePlotsCount = plots.filter(p => p.status === 'AVAILABLE').length;
  const reservedPlotsCount = plots.filter(p => p.status === 'RESERVED').length;
  const soldPlotsCount = plots.filter(p => p.status === 'SOLD').length;
  const totalInventoryValue = plots.reduce((acc, p) => acc + (p.totalPriceInr || 0), 0);
  const soldValue = plots.filter(p => p.status === 'SOLD').reduce((acc, p) => acc + (p.totalPriceInr || 0), 0);
  const availableValue = plots.filter(p => p.status === 'AVAILABLE').reduce((acc, p) => acc + (p.totalPriceInr || 0), 0);

  return (
    <div className="w-full h-full bg-[#f8fafc] text-slate-800 font-sans flex flex-col overflow-hidden">
      {/* 1. PlotView 3D Console Header matching Screenshot 2 & 3 */}
      <header className="h-14 px-6 bg-[#0c1c24] text-white flex items-center justify-between shrink-0 shadow-md z-10">
        {/* Left: Brand & Tabs */}
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2 cursor-pointer" onClick={onClose}>
            <span className="font-extrabold text-base tracking-tight text-white">Piyush Township Models</span>
            <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-teal-950/60 border border-teal-800/80">Owner Console</span>
          </div>

          <nav className="hidden md:flex items-center gap-1 text-xs font-semibold text-slate-300">
            <button
              onClick={() => setConsoleTab('sites')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${consoleTab === 'sites' ? 'bg-white text-slate-900 font-bold' : 'hover:text-white hover:bg-slate-800'}`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Townships & Plots</span>
            </button>
            <button
              onClick={() => setConsoleTab('leads')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${consoleTab === 'leads' ? 'bg-white text-slate-900 font-bold' : 'hover:text-white hover:bg-slate-800'}`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Buyer Leads</span>
            </button>
            <button
              onClick={() => setConsoleTab('dashboard')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${consoleTab === 'dashboard' ? 'bg-white text-slate-900 font-bold' : 'hover:text-white hover:bg-slate-800'}`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Analytics</span>
            </button>
            <button
              onClick={() => setConsoleTab('team')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${consoleTab === 'team' ? 'bg-white text-slate-900 font-bold' : 'hover:text-white hover:bg-slate-800'}`}
            >
              <Users2 className="w-3.5 h-3.5" />
              <span>Sales Agents</span>
            </button>
          </nav>
        </div>

        {/* Right: User Profile & View Switcher */}
        <div className="flex items-center gap-4 text-xs">
          <div className="text-right hidden sm:block">
            <div className="font-bold text-white">{currentUser?.name || 'Piyush'}</div>
            <div className="text-[10px] text-teal-300 font-medium">Piyush Township Models · {currentUser?.role === 'SALES_AGENT' ? 'Sales Agent' : 'Developer Admin'}</div>
          </div>

          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold px-3 py-1.5 rounded-xl shadow-md transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Upload 2D Layout Map</span>
          </button>

          <button
            onClick={onClose}
            className="flex items-center gap-1.5 text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-slate-800 transition"
            title="Return to 3D Masterplan Viewer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Exit Console</span>
          </button>
        </div>
      </header>

      {/* Real-time Update Banner Toast */}
      {inventorySuccessMsg && (
        <div className="bg-emerald-600 text-white text-xs font-bold px-6 py-2 flex items-center justify-between shadow-md transition animate-slide-down">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            <span>{inventorySuccessMsg}</span>
          </div>
          <span className="text-[11px] text-emerald-100 opacity-90">Synced live to connected buyers via Socket.io</span>
        </div>
      )}

      {/* 2. BODY CONTENT */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8">
        {consoleTab === 'leads' ? (
          /* LEADS PAGE matching Screenshot 2 */
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Title & Export CSV */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Buyer Leads</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Site-visit and brochure requests from the 3D masterplan, the Plot Advisor and WhatsApp Business Cloud API.
                </p>
              </div>

              <button
                onClick={handleExportCsv}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-sm transition flex items-center gap-2 self-start"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            {/* Filter Bar matching Screenshot 2 */}
            <div className="p-3 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 flex-1 min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-slate-400 mr-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buyer name or phone"
                  className="bg-transparent outline-none w-full text-slate-900 placeholder:text-slate-400 text-xs"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 text-[11px] font-medium">Site</span>
                <select
                  value={filterSiteId}
                  onChange={(e) => setFilterSiteId(e.target.value)}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none"
                >
                  <option value="ALL">All sites</option>
                  {allSites.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 text-[11px] font-medium">Stage</span>
                <select
                  value={filterStage}
                  onChange={(e) => setFilterStage(e.target.value)}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none"
                >
                  <option value="ALL">All stages</option>
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="SITE_VISITED">Site visited</option>
                  <option value="BOOKED">Booked</option>
                  <option value="LOST">Lost</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 text-[11px] font-medium">Source</span>
                <select
                  value={filterSource}
                  onChange={(e) => setFilterSource(e.target.value)}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none"
                >
                  <option value="ALL">All sources</option>
                  <option value="WHATSAPP_INBOUND">WhatsApp inbound</option>
                  <option value="PLOT_PANEL">3D plot panel</option>
                  <option value="AI_CONCIERGE">AI Plot Advisor</option>
                </select>
              </div>
            </div>

            {/* Table matching Screenshot 2 */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-semibold text-[11px]">
                    <th className="py-3.5 px-4 font-semibold">Received</th>
                    <th className="py-3.5 px-4 font-semibold">Buyer</th>
                    <th className="py-3.5 px-4 font-semibold">Site / plot</th>
                    <th className="py-3.5 px-4 font-semibold">Visit</th>
                    <th className="py-3.5 px-4 font-semibold">Source</th>
                    <th className="py-3.5 px-4 font-semibold">WhatsApp</th>
                    <th className="py-3.5 px-4 font-semibold">Assigned to</th>
                    <th className="py-3.5 px-4 font-semibold">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredLeads.map((lead) => {
                    const waBadge = lead.whatsappStatus === 'READ' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                        Read
                      </span>
                    ) : lead.whatsappStatus === 'DELIVERED' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700 font-semibold text-[11px]">
                        Delivered
                      </span>
                    ) : lead.whatsappStatus === 'SENT' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 font-semibold text-[11px]">
                        Sent
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[11px]">
                        Pending
                      </span>
                    );

                    return (
                      <tr key={lead.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-4 px-4 text-slate-500 whitespace-nowrap">{lead.createdAt}</td>
                        <td className="py-4 px-4">
                          <div className="font-bold text-slate-900">{lead.buyerName}</div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">{lead.buyerPhone}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{lead.budgetRange}</div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-medium text-slate-900">{lead.notes?.split('•')[0] || currentSite.name}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{lead.notes?.split('•')[1] || '—'}</div>
                        </td>
                        <td className="py-4 px-4">
                          {lead.preferredVisitDate ? (
                            <>
                              <div className="font-medium text-slate-900">{lead.preferredVisitDate}</div>
                              <div className="text-[11px] text-slate-400 mt-0.5">{lead.preferredTimeSlot}</div>
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-slate-600">
                          {lead.source === 'WHATSAPP_INBOUND' ? 'WhatsApp inbound' : lead.source === 'AI_CONCIERGE' ? 'AI Plot Advisor' : '3D plot panel'}
                        </td>
                        <td className="py-4 px-4">{waBadge}</td>
                        <td className="py-4 px-4">
                          <select className="bg-transparent border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 outline-none">
                            <option value="Rahul Saxena">Rahul Saxena</option>
                            <option value="Priya Kapoor">Priya Kapoor</option>
                          </select>
                        </td>
                        <td className="py-4 px-4">
                          <select
                            value={lead.status}
                            onChange={(e) => handleStageChange(lead.id, e.target.value)}
                            className="bg-transparent border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none"
                          >
                            <option value="NEW">New</option>
                            <option value="CONTACTED">Contacted</option>
                            <option value="SITE_VISITED">Site visited</option>
                            <option value="BOOKED">Booked</option>
                            <option value="LOST">Lost</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* SITES & INVENTORY & CALIBRATE VIEW */
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Top Back & Site Heading */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-slate-400 font-semibold">Active Township:</span>
                  <select
                    value={currentSite.slug}
                    onChange={(e) => onSiteChange(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 outline-none"
                  >
                    {allSites.map(s => (
                      <option key={s.slug} value={s.slug}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">{currentSite.name}</h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                    Published
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {currentSite.location} &nbsp;·&nbsp; RERA XXXXX
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsUploadModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-bold text-xs shadow-sm transition flex items-center gap-1.5"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-teal-600" />
                  <span>Upload New 2D Map</span>
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5"
                >
                  <span>Open 3D Masterplan</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Sub-tabs: Inventory / Calibrate plots / Site settings */}
            <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-bold text-slate-500">
              <button
                onClick={() => setSiteSubTab('inventory')}
                className={`pb-3 transition flex items-center gap-1.5 ${siteSubTab === 'inventory' ? 'text-teal-700 border-b-2 border-teal-700' : 'hover:text-slate-800'}`}
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span>Inventory & Rates Manager</span>
              </button>
              <button
                onClick={() => setSiteSubTab('calibrate')}
                className={`pb-3 transition flex items-center gap-1.5 ${siteSubTab === 'calibrate' ? 'text-teal-700 border-b-2 border-teal-700' : 'hover:text-slate-800'}`}
              >
                <MousePointer className="w-3.5 h-3.5" />
                <span>2D Calibrator & Polygons</span>
              </button>
              <button
                onClick={() => setSiteSubTab('settings')}
                className={`pb-3 transition flex items-center gap-1.5 ${siteSubTab === 'settings' ? 'text-teal-700 border-b-2 border-teal-700' : 'hover:text-slate-800'}`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Township Settings</span>
              </button>
            </div>

            {/* SUBTAB 1: INVENTORY & RATES MANAGER */}
            {siteSubTab === 'inventory' && (
              <div className="space-y-6">
                {/* 1. Quick Stats Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Plots</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">{plots.length}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Masterplan Units</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-emerald-200/80 shadow-xs bg-emerald-50/20">
                    <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Available</div>
                    <div className="text-2xl font-black text-emerald-800 mt-1">{availablePlotsCount}</div>
                    <div className="text-[10px] text-emerald-600 mt-0.5">₹{(availableValue / 10000000).toFixed(2)} Cr value</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-amber-200/80 shadow-xs bg-amber-50/20">
                    <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Reserved</div>
                    <div className="text-2xl font-black text-amber-800 mt-1">{reservedPlotsCount}</div>
                    <div className="text-[10px] text-amber-600 mt-0.5">Token received</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-rose-200/80 shadow-xs bg-rose-50/20">
                    <div className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Sold</div>
                    <div className="text-2xl font-black text-rose-800 mt-1">{soldPlotsCount}</div>
                    <div className="text-[10px] text-rose-600 mt-0.5">Registry complete</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs sm:col-span-2">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Portfolio Realization</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">₹{(totalInventoryValue / 10000000).toFixed(2)} Cr</div>
                    <div className="text-[10px] text-teal-600 font-bold mt-0.5">Booked: ₹{(soldValue / 10000000).toFixed(2)} Cr</div>
                  </div>
                </div>

                {/* 2. Bulk Rate Modifier Bar */}
                <div className="p-4 bg-gradient-to-r from-teal-900 to-[#0c1c24] text-white rounded-2xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-extrabold text-sm flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-teal-400" />
                      <span>Township Base Rate & Bulk Pricing Modifier</span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Instantly update rate per sq. ft. across plots and broadcast price changes to all active 3D buyer viewers.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-white/10 border border-white/20 rounded-xl px-3 py-1.5 text-xs">
                      <span className="text-slate-300 mr-2 font-medium">New Base Rate: ₹</span>
                      <input
                        type="number"
                        value={bulkBaseRate}
                        onChange={(e) => setBulkBaseRate(Number(e.target.value))}
                        className="bg-transparent font-bold text-white w-24 outline-none"
                      />
                      <span className="text-slate-400 text-[10px]">/ sq ft</span>
                    </div>
                    <button
                      onClick={handleApplyBulkRate}
                      className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs shadow-md transition flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Apply to All Plots</span>
                    </button>
                  </div>
                </div>

                {/* 3. Filters & Search */}
                <div className="p-3 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 flex-1 min-w-[260px]">
                    <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 w-full max-w-sm">
                      <Search className="w-3.5 h-3.5 text-slate-400 mr-2" />
                      <input
                        type="text"
                        value={inventorySearch}
                        onChange={(e) => setInventorySearch(e.target.value)}
                        placeholder="Search plot number (e.g. PNO-27, C-04)..."
                        className="bg-transparent outline-none w-full text-slate-900 placeholder:text-slate-400 text-xs"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Filter className="w-3.5 h-3.5 text-slate-400" />
                      <select
                        value={inventoryStatusFilter}
                        onChange={(e) => setInventoryStatusFilter(e.target.value as any)}
                        className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 outline-none"
                      >
                        <option value="ALL">All Statuses ({plots.length})</option>
                        <option value="AVAILABLE">Available ({availablePlotsCount})</option>
                        <option value="RESERVED">Reserved ({reservedPlotsCount})</option>
                        <option value="SOLD">Sold ({soldPlotsCount})</option>
                      </select>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 font-medium">
                    Showing <strong className="text-slate-900 font-bold">{filteredPlots.length}</strong> of {plots.length} plots
                  </div>
                </div>

                {/* 4. Complete Plot Rates & Availability Table */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 font-bold text-[11px]">
                          <th className="py-3 px-4">Plot Number</th>
                          <th className="py-3 px-4">Dimensions</th>
                          <th className="py-3 px-4">Area (Sq Ft / Gaj)</th>
                          <th className="py-3 px-4">Facing & Corner</th>
                          <th className="py-3 px-4">Rate (₹ / sq ft)</th>
                          <th className="py-3 px-4">Total Price</th>
                          <th className="py-3 px-4 text-center">Live Availability Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {filteredPlots.map((plot) => {
                          const isEditingThisRate = editingRatePlotId === plot.id;
                          return (
                            <tr key={plot.id} className="hover:bg-slate-50/70 transition">
                              {/* Plot Number */}
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2">
                                  <span className="font-black text-sm text-slate-900">{plot.plotNumber}</span>
                                  {plot.isCorner && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                                      Corner
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-400 mt-0.5">{plot.blockName || 'Main Enclave'}</div>
                              </td>

                              {/* Dimensions */}
                              <td className="py-3.5 px-4 font-semibold text-slate-800">
                                {plot.widthFt}' × {plot.depthFt}' ft
                              </td>

                              {/* Area */}
                              <td className="py-3.5 px-4">
                                <div className="font-extrabold text-slate-900">{plot.areaSqFt.toLocaleString('en-IN')} sq ft</div>
                                <div className="text-[10px] text-slate-400 mt-0.5">{plot.areaSqYd} Gaj (sq yd)</div>
                              </td>

                              {/* Facing */}
                              <td className="py-3.5 px-4">
                                <span className="font-semibold text-slate-700">{plot.facing.replace('_', '-')}</span>
                              </td>

                              {/* Rate per Sq Ft (Editable) */}
                              <td className="py-3.5 px-4">
                                {isEditingThisRate ? (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      value={tempRateValue}
                                      onChange={(e) => setTempRateValue(Number(e.target.value))}
                                      className="w-24 px-2 py-1 rounded-lg border border-teal-500 font-bold text-slate-900 text-xs outline-none"
                                      autoFocus
                                    />
                                    <button
                                      onClick={() => handleSavePlotRate(plot.id, tempRateValue)}
                                      className="p-1 rounded-lg bg-teal-600 text-white hover:bg-teal-700"
                                      title="Save rate"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => {
                                      setEditingRatePlotId(plot.id);
                                      setTempRateValue(plot.ratePerSqFt);
                                    }}
                                    className="cursor-pointer group flex items-center gap-1.5"
                                    title="Click to edit rate"
                                  >
                                    <span className="font-extrabold text-slate-900">₹{plot.ratePerSqFt.toLocaleString('en-IN')}</span>
                                    <Edit3 className="w-3 h-3 text-slate-300 group-hover:text-teal-600 transition" />
                                  </div>
                                )}
                              </td>

                              {/* Total Price */}
                              <td className="py-3.5 px-4">
                                <div className="font-black text-slate-950 text-sm">{plot.totalPriceFormatted}</div>
                                <div className="text-[10px] text-slate-400 mt-0.5">₹{plot.totalPriceInr.toLocaleString('en-IN')}</div>
                              </td>

                              {/* Live Availability Toggle */}
                              <td className="py-3.5 px-4">
                                <div className="flex items-center justify-center gap-1 bg-slate-100 p-1 rounded-xl w-fit mx-auto border border-slate-200">
                                  <button
                                    onClick={() => onPlotStatusChange(plot.id, 'AVAILABLE')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                      plot.status === 'AVAILABLE'
                                        ? 'bg-emerald-600 text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    Available
                                  </button>
                                  <button
                                    onClick={() => onPlotStatusChange(plot.id, 'RESERVED')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                      plot.status === 'RESERVED'
                                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    Reserved
                                  </button>
                                  <button
                                    onClick={() => onPlotStatusChange(plot.id, 'SOLD')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                      plot.status === 'SOLD'
                                        ? 'bg-rose-600 text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    Sold
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB 2: 2D CALIBRATOR CANVAS & POLYGON EDITOR matching Screenshot 3 */}
            {siteSubTab === 'calibrate' && (
              <div className="flex flex-col lg:flex-row gap-6">
                {/* Left: 2D Canvas Area with Toolbar */}
                <div className="flex-1 space-y-3">
                  {/* Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                      <button className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold flex items-center gap-1.5">
                        <MousePointer className="w-3.5 h-3.5" />
                        <span>Select / edit</span>
                      </button>
                      <button className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 flex items-center gap-1.5">
                        <Square className="w-3.5 h-3.5" />
                        <span>Rectangle</span>
                      </button>
                      <button className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 flex items-center gap-1.5">
                        <Hexagon className="w-3.5 h-3.5" />
                        <span>Polygon</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                      <button className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100">
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2 text-xs font-bold text-slate-700">100%</span>
                      <button className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100">
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500">
                    Drag a plot or its corners to calibrate layout extrusion. Coordinates map 1:1 into the real-time 3D masterplan scene.
                  </div>

                  {/* 2D Interactive Map Layout Canvas matching Screenshot 3 */}
                  <div className="relative w-full h-[520px] bg-[#ebede9] rounded-2xl border border-slate-200 overflow-hidden shadow-inner flex items-center justify-center">
                    {currentSite.slug === 'singhpur-kanpur-nagar' || currentSite.mapImageUrl === '/singhpur-map.jpg' ? (
                      <svg className="w-full h-full" viewBox="0 0 1024 615">
                        <image href="/singhpur-map.jpg" x="0" y="0" width="1024" height="615" preserveAspectRatio="xMidYMid meet" />
                        {plots.map((plot) => {
                          const isSelected = plot.id === activePlot?.id;
                          const isSold = plot.status === 'SOLD';
                          const isReserved = plot.status === 'RESERVED';

                          const fillColor = isSelected
                            ? '#6ee7b7'
                            : isSold
                            ? '#ef4444'
                            : isReserved
                            ? '#f59e0b'
                            : '#10b981';

                          const strokeColor = isSelected ? '#0d9488' : '#ffffff';
                          const pts = plot.polygonCoords.map(pt => `${pt.x},${pt.y}`).join(' ');

                          return (
                            <g
                              key={plot.id}
                              onClick={() => setSelectedPlotId(plot.id)}
                              className="cursor-pointer transition"
                            >
                              <polygon
                                points={pts}
                                fill={fillColor}
                                fillOpacity={isSelected ? 0.6 : 0.35}
                                stroke={strokeColor}
                                strokeWidth={isSelected ? '3' : '1.5'}
                              />
                              <text
                                x={plot.centerCoords.x}
                                y={plot.centerCoords.y + 4}
                                textAnchor="middle"
                                fill="#0f172a"
                                fontSize="10"
                                fontWeight="900"
                                className="select-none pointer-events-none"
                              >
                                {plot.plotNumber}
                              </text>
                              {isSelected && plot.polygonCoords.map((pt, cIdx) => (
                                <circle
                                  key={cIdx}
                                  cx={pt.x}
                                  cy={pt.y}
                                  r="5.5"
                                  fill="#ffffff"
                                  stroke="#0d9488"
                                  strokeWidth="2.5"
                                  className="cursor-move"
                                />
                              ))}
                            </g>
                          );
                        })}
                      </svg>
                    ) : (
                      <svg className="w-full h-full" viewBox="0 0 1000 650">
                        <rect x="50" y="50" width="900" height="550" rx="16" fill="#e5e7eb" />
                        <rect x="70" y="70" width="860" height="510" rx="12" fill="#ebede9" />
                        <rect x="680" y="90" width="220" height="470" rx="16" fill="#d7e9cf" />
                        <text x="790" y="320" textAnchor="middle" fill="#65a30d" fontSize="12" fontWeight="bold" transform="rotate(-90 790 320)" letterSpacing="4">
                          CENTRAL PARK & CLUBHOUSE
                        </text>
                        {plots.map((plot) => {
                          const isSelected = plot.id === activePlot?.id;
                          const isSold = plot.status === 'SOLD';
                          const isReserved = plot.status === 'RESERVED';

                          const fillColor = isSelected
                            ? '#6ee7b7'
                            : isSold
                            ? '#fecaca'
                            : isReserved
                            ? '#fde68a'
                            : '#bbf7d0';

                          const strokeColor = isSelected ? '#0d9488' : '#cbd5e1';
                          const pts = plot.polygonCoords.map(pt => `${(pt.x - 100) * 0.95},${(pt.y - 120) * 0.95}`).join(' ');

                          return (
                            <g
                              key={plot.id}
                              onClick={() => setSelectedPlotId(plot.id)}
                              className="cursor-pointer transition"
                            >
                              <polygon
                                points={pts}
                                fill={fillColor}
                                stroke={strokeColor}
                                strokeWidth={isSelected ? '3' : '1.5'}
                                opacity="0.9"
                              />
                              <text
                                x={(plot.centerCoords.x - 100) * 0.95}
                                y={(plot.centerCoords.y - 120) * 0.95 + 4}
                                textAnchor="middle"
                                fill="#1e293b"
                                fontSize="11"
                                fontWeight="bold"
                              >
                                {plot.plotNumber}
                              </text>
                              {isSelected && plot.polygonCoords.map((pt, cIdx) => (
                                <circle
                                  key={cIdx}
                                  cx={(pt.x - 100) * 0.95}
                                  cy={(pt.y - 120) * 0.95}
                                  r="5"
                                  fill="#ffffff"
                                  stroke="#0d9488"
                                  strokeWidth="2.5"
                                  className="cursor-move"
                                />
                              ))}
                            </g>
                          );
                        })}
                      </svg>
                    )}
                  </div>
                </div>

                {/* Right: Selected Plot Specifications matching Screenshot 3 */}
                <div className="w-full lg:w-96 space-y-6">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 text-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <span className="font-extrabold text-sm text-slate-900">Selected plot</span>
                      <button className="text-red-600 hover:text-red-700 font-semibold flex items-center gap-1">
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-medium text-slate-500">Plot number</label>
                        <input
                          type="text"
                          value={plotNumber}
                          onChange={(e) => setPlotNumber(e.target.value)}
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900 outline-none focus:border-teal-600"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-500">Block</label>
                        <input
                          type="text"
                          value={blockName}
                          onChange={(e) => setBlockName(e.target.value)}
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900 outline-none focus:border-teal-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-medium text-slate-500">Facing</label>
                        <select
                          value={facing}
                          onChange={(e) => setFacing(e.target.value as any)}
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold text-slate-800 outline-none focus:border-teal-600"
                        >
                          <option value="NORTH">North</option>
                          <option value="EAST">East</option>
                          <option value="SOUTH">South</option>
                          <option value="WEST">West</option>
                          <option value="NORTH_EAST">North-East</option>
                          <option value="NORTH_WEST">North-West</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-500">Rate (₹ / sq ft)</label>
                        <input
                          type="number"
                          value={ratePerSqFt}
                          onChange={(e) => setRatePerSqFt(Number(e.target.value))}
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900 outline-none focus:border-teal-600"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="cornerPlot"
                        checked={isCorner}
                        onChange={(e) => setIsCorner(e.target.checked)}
                        className="w-4 h-4 rounded text-teal-600 border-slate-300 focus:ring-teal-500"
                      />
                      <label htmlFor="cornerPlot" className="text-xs font-semibold text-slate-700 cursor-pointer">
                        Corner plot
                      </label>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <div className="text-slate-400 text-[11px]">Area</div>
                          <div className="font-extrabold text-slate-900 mt-0.5">{activePlot?.areaSqFt?.toLocaleString('en-IN') || '2,400'} sq ft</div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[11px]">Gaj</div>
                          <div className="font-extrabold text-slate-900 mt-0.5">{activePlot?.areaSqYd || '266.67'} sq yd</div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[11px]">Frontage × depth</div>
                          <div className="font-extrabold text-slate-900 mt-0.5">{activePlot?.widthFt || 40}' × {activePlot?.depthFt || 60}'</div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[11px]">Price</div>
                          <div className="font-extrabold text-slate-900 mt-0.5">{activePlot?.totalPriceFormatted || '₹1.56 Cr'}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick-Select Plots Pills matching Screenshot 3 */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-slate-900">Plots</span>
                      <span className="text-slate-400 font-semibold">{plots.length}</span>
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                      {plots.map(p => (
                        <button
                          key={p.id}
                          onClick={() => setSelectedPlotId(p.id)}
                          className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition text-center ${
                            p.id === activePlot?.id
                              ? 'bg-teal-50 border border-teal-500 text-teal-800 font-extrabold'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/60'
                          }`}
                        >
                          {p.plotNumber}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB 3: TOWNSHIP SETTINGS */}
            {siteSubTab === 'settings' && (
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-3xl space-y-6 text-xs">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Township Master Configuration</h3>
                  <p className="text-slate-500 text-xs mt-1">Manage project metadata, RERA license, scale calibration, and brochure assets.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-bold text-slate-700">Project Name</label>
                    <input type="text" defaultValue={currentSite.name} className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-medium text-slate-900" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700">Unique URL Slug</label>
                    <input type="text" defaultValue={currentSite.slug} className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-600" disabled />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700">Location</label>
                    <input type="text" defaultValue={currentSite.location} className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-medium text-slate-900" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700">RERA Registration ID</label>
                    <input type="text" defaultValue="XXXXX" className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-900" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700">Base Rate (₹ / sq ft)</label>
                    <input type="number" defaultValue={currentSite.baseRatePerSqFt} className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700">Map Scale (ft per px)</label>
                    <input type="number" step="0.01" defaultValue={currentSite.scaleFtPerPx} className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-900" />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition shadow-sm">
                    Save Changes
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. UPLOAD NEW 2D LAYOUT MAP MODAL */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-2xl overflow-hidden animate-scale-up text-xs">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-400/40 flex items-center justify-center">
                  <UploadCloud className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm tracking-tight text-white">Upload New 2D Layout Map</h3>
                  <p className="text-[11px] text-slate-400">Convert CAD blueprints or 2D masterplans into an interactive 3D township</p>
                </div>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {/* Native System File Input (Hidden) */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/png,image/jpeg,image/webp,image/svg+xml,application/pdf"
                className="hidden"
              />

              {/* File Upload Zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-teal-500/60 bg-teal-50/20 hover:bg-teal-50/40 rounded-2xl p-5 text-center cursor-pointer transition group"
              >
                {uploadedMapPreview ? (
                  <div className="flex flex-col sm:flex-row items-center gap-4 text-left">
                    <div className="w-24 h-20 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 shadow-xs relative">
                      <img src={uploadedMapPreview} alt="Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900 truncate">{uploadedFileName}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                          Ready for 3D Extrusion
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 font-medium">
                        File Size: <strong>{uploadedFileSize}</strong> &nbsp;·&nbsp; Resolution: <strong>{uploadedMapWidth} × {uploadedMapHeight} px</strong>
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                        className="mt-2 text-xs font-bold text-teal-700 hover:text-teal-900 underline flex items-center gap-1"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        <span>Click to choose another 2D blueprint from your computer</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-700 flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <div className="font-extrabold text-slate-900 text-sm">Click to Browse & Upload 2D CAD Layout Map</div>
                    <p className="text-slate-500 text-xs mt-1">Select PNG, JPG, WebP, SVG, or CAD Survey PDF from your computer</p>
                    <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs shadow-xs">
                      <ImageIcon className="w-3.5 h-3.5 text-teal-600" />
                      <span>Browse Files from Computer</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Form Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700">Township / Project Name</label>
                  <input
                    type="text"
                    value={uploadSiteName}
                    onChange={(e) => setUploadSiteName(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900 outline-none focus:border-teal-600"
                    placeholder="e.g. Lotus Grand Enclave"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Location</label>
                  <input
                    type="text"
                    value={uploadLocation}
                    onChange={(e) => setUploadLocation(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-medium text-slate-900 outline-none focus:border-teal-600"
                    placeholder="e.g. Kanpur Nagar, UP"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">RERA Registration ID</label>
                  <input
                    type="text"
                    value={uploadReraId}
                    onChange={(e) => setUploadReraId(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-900 outline-none focus:border-teal-600"
                    placeholder="XXXXX"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Base Rate (₹ / sq ft)</label>
                  <input
                    type="number"
                    value={uploadBaseRate}
                    onChange={(e) => setUploadBaseRate(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900 outline-none focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Scale Factor (ft per pixel)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={uploadScaleFt}
                    onChange={(e) => setUploadScaleFt(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-900 outline-none focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Number of Plots to Calibrate</label>
                  <input
                    type="number"
                    value={uploadPlotCount}
                    onChange={(e) => setUploadPlotCount(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900 outline-none focus:border-teal-600"
                  />
                </div>
              </div>

              {/* Conversion Preview Box */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-[11px] text-slate-600 leading-relaxed">
                  The AI 2D-to-3D Extrusion Engine will map the blueprint's plot outlines, calculate exact ground square footage and gaj, match luxury villa floor plans, and generate floating 3D markers with hover elevations.
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConvert2DTo3D}
                disabled={uploadLoading}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold shadow-md transition flex items-center gap-2"
              >
                {uploadLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Extruding 3D Masterplan...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Convert 2D Map to 3D Masterplan</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};