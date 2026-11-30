import { io, Socket } from 'socket.io-client';
import { PlotStatus } from '../types';

let socket: Socket | null = null;

export interface PlotStatusUpdateEvent {
  siteId: string;
  plotId: string;
  plotNumber: string;
  status: PlotStatus;
  updatedAt: string;
  updatedBy?: string;
}

export interface NewLeadAlertEvent {
  siteId: string;
  leadId: string;
  plotNumber?: string;
  buyerName: string;
  preferredVisitDate: string;
  preferredTimeSlot: string;
  timestamp: string;
}

export function getSocket(): Socket {
  if (!socket) {
    socket = io({
      autoConnect: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });

    socket.on('connect', () => {
      console.log('⚡ [Socket Client] Connected to real-time server:', socket?.id);
    });

    socket.on('disconnect', () => {
      console.log('❌ [Socket Client] Disconnected from server');
    });
  }
  return socket;
}

export function joinSiteRoom(siteId: string) {
  const s = getSocket();
  if (s.connected) {
    s.emit('joinSite', { siteId });
  } else {
    s.once('connect', () => {
      s.emit('joinSite', { siteId });
    });
  }
}

export function leaveSiteRoom(siteId: string) {
  const s = getSocket();
  s.emit('leaveSite', { siteId });
}
