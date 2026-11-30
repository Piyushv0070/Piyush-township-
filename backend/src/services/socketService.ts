import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { config } from '../config/index.js';

let io: SocketIOServer | null = null;

export function initSocketService(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PATCH']
    }
  });

  io.on('connection', (socket: Socket) => {
    console.log(`⚡ [Socket.io] New client connected: ${socket.id}`);

    // Join a specific township site room
    socket.on('joinSite', (data: { siteId: string }) => {
      if (data?.siteId) {
        socket.join(`site:${data.siteId}`);
        console.log(`👥 Client ${socket.id} joined room: site:${data.siteId}`);
        socket.emit('joinedSite', { siteId: data.siteId, timestamp: new Date().toISOString() });
      }
    });

    // Leave township site room
    socket.on('leaveSite', (data: { siteId: string }) => {
      if (data?.siteId) {
        socket.leave(`site:${data.siteId}`);
        console.log(`👋 Client ${socket.id} left room: site:${data.siteId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`❌ [Socket.io] Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

export function getIO(): SocketIOServer {
  if (!io) {
    throw new Error('Socket.io has not been initialized yet.');
  }
  return io;
}

/**
 * Emits live plot status change to all clients currently viewing that site
 */
export function emitPlotStatusUpdate(siteId: string, plotData: {
  plotId: string;
  plotNumber: string;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  updatedAt: string | Date;
  updatedBy?: string;
}) {
  if (!io) return;
  console.log(`📢 Broadcasting plot:statusUpdated for site ${siteId}, plot ${plotData.plotNumber} -> ${plotData.status}`);
  io.to(`site:${siteId}`).emit('plot:statusUpdated', {
    siteId,
    ...plotData,
    updatedAt: new Date(plotData.updatedAt).toISOString()
  });
}

/**
 * Emits notification when a new buyer books a site visit
 */
export function emitNewLeadAlert(siteId: string, leadData: {
  leadId: string;
  plotNumber?: string;
  buyerName: string;
  preferredVisitDate: string;
  preferredTimeSlot: string;
}) {
  if (!io) return;
  io.to(`site:${siteId}`).emit('lead:newVisitBooked', {
    siteId,
    ...leadData,
    timestamp: new Date().toISOString()
  });
}
