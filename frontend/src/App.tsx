import React, { useState, useEffect } from 'react';
import { Site, Plot, PlotStatus, Role } from './types';
import { ApiService, template3BHKDuplexVilla } from './services/api';
import { getSocket, joinSiteRoom, leaveSiteRoom } from './services/socket';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { Masterplan3DViewer } from './components/Masterplan3DViewer';
import { VillaCutaway3DViewer } from './components/VillaCutaway3DViewer';
import { PlotDetailModal } from './components/PlotDetailModal';
import { AIAdvisorDrawer } from './components/AIAdvisorDrawer';
import { SiteVisitBookingModal } from './components/SiteVisitBookingModal';
import { AdminPortal } from './components/AdminPortal';
import { OwnerLoginModal } from './components/OwnerLoginModal';
import { DeveloperLoginPage } from './components/DeveloperLoginPage';
import { LogoutPage } from './components/LogoutPage';
import { SiteMap2Dto3DStudio } from './components/SiteMap2Dto3DStudio';
import { Sparkles, Radio } from 'lucide-react';

export const App: React.FC = () => {
  const [allSites, setAllSites] = useState<Site[]>([]);
  const [currentSite, setCurrentSite] = useState<Site | null>(null);
  const [plots, setPlots] = useState<Plot[]>([]);
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(null);
  const [highlightedPlotIds, setHighlightedPlotIds] = useState<string[]>([]);

  // Navigation: 'home' | 'viewer' | 'studio' | 'admin' | 'login' | 'logout'
  const [viewMode, setViewMode] = useState<'home' | 'viewer' | 'studio' | 'admin' | 'login' | 'logout'>('home');
  const [isAdvisorOpen, setIsAdvisorOpen] = useState(false);
  const [isVillaCutawayOpen, setIsVillaCutawayOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isOwnerLoginOpen, setIsOwnerLoginOpen] = useState(false);

  // Authenticated Owner state
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; role: Role } | null>(null);

  // Real-time socket status
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [realtimeToast, setRealtimeToast] = useState<string | null>(null);

  // 1. Initial Site Load & Check Saved Owner Session
  useEffect(() => {
    loadSites();

    const savedUser = localStorage.getItem('owner_user');
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (e) {
        console.warn('Could not parse saved owner user:', e);
      }
    }
  }, []);

  const loadSites = async () => {
    try {
      const sites = await ApiService.getPublishedSites();
      setAllSites(sites);
      if (sites.length > 0) {
        loadSiteDetails(sites[0].slug);
      }
    } catch (e) {
      console.error('Error loading sites:', e);
    }
  };

  const loadSiteDetails = async (slug: string) => {
    try {
      const data = await ApiService.getPublicSite(slug);
      let loadedPlots = data.plots;

      // Check if developer/owner previously made local real-time changes to this site
      const savedUpdates = localStorage.getItem('plotview_plots_' + slug);
      if (savedUpdates) {
        try {
          const parsedUpdates: Plot[] = JSON.parse(savedUpdates);
          const updateMap = new Map(parsedUpdates.map(p => [p.id, p]));
          loadedPlots = loadedPlots.map(p => updateMap.get(p.id) || p);
        } catch (e) {
          console.warn('Error reading stored plot updates:', e);
        }
      }

      setCurrentSite(data.site);
      setPlots(loadedPlots);
      setSelectedPlot(null);
      setHighlightedPlotIds([]);
      setIsVillaCutawayOpen(false);

      // Join Socket.io room for live status synchronization
      joinSiteRoom(data.site.id);
    } catch (e) {
      console.error('Error loading site details:', e);
    }
  };

  // 2. Setup Socket.io Listeners for Live Status Synchronization
  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => setIsSocketConnected(true);
    const handleDisconnect = () => setIsSocketConnected(false);

    const handlePlotStatusUpdated = (data: {
      siteId: string;
      plotId: string;
      plotNumber: string;
      status: PlotStatus;
    }) => {
      console.log('⚡ [Live Socket.io Event Received] plot:statusUpdated:', data);

      // Update plot in local state
      setPlots(prev => prev.map(p => {
        if (p.id === data.plotId || p.plotNumber === data.plotNumber) {
          return {
            ...p,
            status: data.status
          };
        }
        return p;
      }));

      // Update selectedPlot if matching
      setSelectedPlot(curr => {
        if (curr && (curr.id === data.plotId || curr.plotNumber === data.plotNumber)) {
          return { ...curr, status: data.status };
        }
        return curr;
      });

      // Show real-time notification toast
      setRealtimeToast(`⚡ Real-Time Update: Plot ${data.plotNumber} is now marked ${data.status}`);
      setTimeout(() => setRealtimeToast(null), 4500);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('plot:statusUpdated', handlePlotStatusUpdated);

    if (socket.connected) setIsSocketConnected(true);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('plot:statusUpdated', handlePlotStatusUpdated);
    };
  }, []);

  // Handle Admin plot status toggle
  const handleAdminPlotStatusChange = async (plotId: string, status: PlotStatus) => {
    try {
      await ApiService.updatePlotStatus(plotId, status);
      const updatedPlots = plots.map(p => p.id === plotId ? { ...p, status } : p);
      setPlots(updatedPlots);

      const targetPlot = plots.find(p => p.id === plotId);
      const plotNumber = targetPlot?.plotNumber || plotId;

      if (currentSite) {
        localStorage.setItem('plotview_plots_' + currentSite.slug, JSON.stringify(updatedPlots));
      }

      if (selectedPlot?.id === plotId) {
        setSelectedPlot(prev => prev ? { ...prev, status } : null);
      }

      // Live notification toast across the whole website
      setRealtimeToast(`⚡ Real-Time Sync: Plot ${plotNumber} marked ${status}. Customer 3D view and availability counters updated.`);
      setTimeout(() => setRealtimeToast(null), 5000);

      // Broadcast through Socket.io to all connected customers
      const socket = getSocket();
      if (socket.connected && currentSite) {
        socket.emit('plot:statusUpdated', {
          siteId: currentSite.id,
          plotId,
          plotNumber,
          status
        });
      }
    } catch (e: any) {
      alert('Status update failed: ' + e.message);
    }
  };

  // Handle Admin plot rate update
  const handleAdminPlotRateChange = (plotId: string, newRate: number) => {
    const updatedPlots = plots.map(p => {
      if (p.id === plotId) {
        const totalPriceInr = Math.round(p.areaSqFt * newRate);
        const totalPriceFormatted = totalPriceInr >= 10000000 
          ? `₹${(totalPriceInr / 10000000).toFixed(2)} Cr`
          : `₹${(totalPriceInr / 100000).toFixed(2)} Lakh`;
        return {
          ...p,
          ratePerSqFt: newRate,
          totalPriceInr,
          totalPriceFormatted
        };
      }
      return p;
    });

    setPlots(updatedPlots);
    if (currentSite) {
      localStorage.setItem('plotview_plots_' + currentSite.slug, JSON.stringify(updatedPlots));
    }

    const targetPlot = plots.find(p => p.id === plotId);
    setRealtimeToast(`⚡ Live Pricing Sync: Plot ${targetPlot?.plotNumber || ''} rate updated to ₹${newRate.toLocaleString('en-IN')}/sq ft.`);
    setTimeout(() => setRealtimeToast(null), 5000);
  };

  // Handle new site registration from uploaded 2D layout map
  const handleAddNewSite = (newSite: Site, newPlots: Plot[]) => {
    setAllSites(prev => [newSite, ...prev]);
    setCurrentSite(newSite);
    setPlots(newPlots);
    setSelectedPlot(null);
    joinSiteRoom(newSite.id);
  };

  const handleSelectPlotById = (plotId: string) => {
    const found = plots.find(p => p.id === plotId || p.plotNumber === plotId);
    if (found) {
      setSelectedPlot(found);
    }
  };

  const handleLogoutOwner = async () => {
    await ApiService.logout();
    setCurrentUser(null);
    setViewMode('logout');
  };

  if (!currentSite) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-[#f8fafc] text-slate-900 gap-3">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-300/60 flex items-center justify-center shadow-lg animate-pulse">
          <Sparkles className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold tracking-wide text-slate-700">Loading PlotView 3D Platform...</p>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-[#f8fafc] font-sans text-slate-800">
      {/* Universal Top Navigation Header */}
      <Navbar
        currentSite={currentSite}
        allSites={allSites}
        onSelectSite={(slug) => loadSiteDetails(slug)}
        viewMode={viewMode}
        onNavigate={(mode) => {
          if (mode === 'admin' && !currentUser) {
            setViewMode('login');
          } else {
            setViewMode(mode);
          }
        }}
        onOpenBookingModal={() => setIsBookingModalOpen(true)}
        onOpenOwnerLogin={() => setViewMode('login')}
        onLogoutOwner={handleLogoutOwner}
        currentUser={currentUser}
        isSocketConnected={isSocketConnected}
      />

      {/* Real-time Socket.io Notification Toast */}
      {realtimeToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-white/95 border border-emerald-500/50 text-xs font-bold text-emerald-700 shadow-2xl backdrop-blur-md flex items-center gap-2 animate-bounce-subtle">
          <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
          <span>{realtimeToast}</span>
        </div>
      )}

      {/* Main View Router */}
      <div className="flex-1 relative overflow-hidden">
        {viewMode === 'home' ? (
          /* 1. PUBLIC LUXURY HOME PAGE WITH SITES, COMPANY PROFILE & MAP */
          <div className="w-full h-full overflow-y-auto">
            <HomePage
              allSites={allSites}
              currentPlots={plots}
              currentSite={currentSite}
              onSelectSiteAndExplore={(slug) => {
                loadSiteDetails(slug);
                setViewMode('viewer');
              }}
              onOpenBookingModal={() => setIsBookingModalOpen(true)}
              onOpenOwnerLogin={() => setViewMode('login')}
              onOpenStudio={() => setViewMode('studio')}
            />
          </div>
        ) : viewMode === 'studio' ? (
          /* 2. DEDICATED 2D-TO-3D SITE MAP STUDIO & CONVERTER */
          <SiteMap2Dto3DStudio
            site={currentSite}
            plots={plots}
            allSites={allSites}
            onSelectSite={(slug) => loadSiteDetails(slug)}
            onPlotStatusChange={handleAdminPlotStatusChange}
            onAddNewSite={handleAddNewSite}
            onBackToHome={() => setViewMode('home')}
            onOpenBookingModal={() => setIsBookingModalOpen(true)}
          />
        ) : viewMode === 'viewer' ? (
          /* 3. INTERACTIVE 3D TOWNSHIP MASTERPLAN VIEWER */
          <div className="relative w-full h-full overflow-hidden">
            <Masterplan3DViewer
              site={currentSite}
              plots={plots}
              selectedPlot={selectedPlot}
              onSelectPlot={(p) => setSelectedPlot(p)}
              highlightedPlotIds={highlightedPlotIds}
              onOpenAdvisor={() => setIsAdvisorOpen(true)}
              onOpenBookingModal={() => setIsBookingModalOpen(true)}
              onToggleConsole={() => {
                if (currentUser) {
                  setViewMode('admin');
                } else {
                  setViewMode('login');
                }
              }}
              allSites={allSites}
              onSelectSite={(slug) => loadSiteDetails(slug)}
              onBackToHome={() => setViewMode('home')}
            />

            {/* Selected Plot Detail Card */}
            <PlotDetailModal
              plot={selectedPlot}
              onClose={() => setSelectedPlot(null)}
              onOpenVillaCutaway={() => setIsVillaCutawayOpen(true)}
              onOpenBookingModal={() => setIsBookingModalOpen(true)}
            />

            {/* AI Plot Advisor Drawer */}
            <AIAdvisorDrawer
              siteSlug={currentSite.slug}
              isOpen={isAdvisorOpen}
              onClose={() => setIsAdvisorOpen(false)}
              onHighlightPlots={(ids) => setHighlightedPlotIds(ids)}
              onSelectPlotById={handleSelectPlotById}
              plots={plots}
              highlightedPlotIds={highlightedPlotIds}
            />

            {/* 3D Luxury Villa Cutaway Modal */}
            {isVillaCutawayOpen && selectedPlot && (
              <VillaCutaway3DViewer
                plot={selectedPlot}
                template={selectedPlot.housePlanTemplate || template3BHKDuplexVilla}
                onClose={() => setIsVillaCutawayOpen(false)}
                onBookVisit={() => {
                  setIsVillaCutawayOpen(false);
                  setIsBookingModalOpen(true);
                }}
              />
            )}
          </div>
        ) : viewMode === 'login' ? (
          /* 3. DEDICATED REAL LOGIN PAGE WITH PASSWORD VERIFICATION */
          <DeveloperLoginPage
            onLoginSuccess={(user) => {
              setCurrentUser(user);
              setViewMode('admin');
            }}
            onBackToClient={() => setViewMode('home')}
          />
        ) : viewMode === 'logout' ? (
          /* 4. DEDICATED REAL LOGOUT CONFIRMATION PAGE */
          <LogoutPage
            onSignInAgain={() => setViewMode('login')}
            onGoToMasterplan={() => setViewMode('viewer')}
            onGoToHome={() => setViewMode('home')}
          />
        ) : (
          /* 5. OWNER / DEVELOPER CONSOLE */
          currentUser ? (
            <AdminPortal
              currentSite={currentSite}
              allSites={allSites}
              plots={plots}
              onSiteChange={(slug) => loadSiteDetails(slug)}
              onPlotStatusChange={handleAdminPlotStatusChange}
              onPlotRateChange={handleAdminPlotRateChange}
              onAddNewSite={handleAddNewSite}
              onClose={() => setViewMode('viewer')}
              currentUser={currentUser}
            />
          ) : (
            <DeveloperLoginPage
              onLoginSuccess={(user) => {
                setCurrentUser(user);
                setViewMode('admin');
              }}
              onBackToClient={() => setViewMode('home')}
            />
          )
        )}
      </div>

      {/* Owner Login Modal */}
      <OwnerLoginModal
        isOpen={isOwnerLoginOpen}
        onClose={() => setIsOwnerLoginOpen(false)}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setViewMode('admin');
        }}
      />

      {/* VIP Site Visit Booking & WhatsApp Automation Modal */}
      {isBookingModalOpen && (
        <SiteVisitBookingModal
          site={currentSite}
          plot={selectedPlot}
          onClose={() => setIsBookingModalOpen(false)}
        />
      )}
    </div>
  );
};