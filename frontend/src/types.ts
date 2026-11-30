export type PlotStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD';
export type PlotFacing = 'EAST' | 'WEST' | 'NORTH' | 'SOUTH' | 'NORTH_EAST' | 'NORTH_WEST';
export type LeadStatus = 'NEW' | 'CONTACTED' | 'SITE_VISITED' | 'BOOKED' | 'LOST';
export type WhatsAppStatus = 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
export type Role = 'DEVELOPER_ADMIN' | 'SALES_AGENT';

export interface Point2D {
  x: number;
  y: number;
}

export interface RoomLayoutItem {
  name: string;
  dimensions: string;
  areaSqFt: number;
  x: number;
  y: number;
  w: number;
  d: number;
  color: string;
}

export interface HousePlanTemplate {
  id: string;
  name: string;
  minWidthFt: number;
  minDepthFt: number;
  floors: number;
  builtUpAreaSqFt: number;
  roomLayoutJson: {
    groundFloor: RoomLayoutItem[];
    firstFloor?: RoomLayoutItem[];
    features?: string[];
  };
}

export interface Plot {
  id: string;
  siteId?: string;
  plotNumber: string;
  blockName: string;
  polygonCoords: Point2D[];
  centerCoords: Point2D;
  widthFt: number;
  depthFt: number;
  areaSqFt: number;
  areaSqYd: number;
  facing: PlotFacing;
  isCorner: boolean;
  ratePerSqFt: number;
  totalPriceInr: number;
  totalPriceFormatted: string;
  totalPriceExact?: string;
  status: PlotStatus;
  housePlanTemplate?: HousePlanTemplate | null;
  updatedAt: string;
}

export interface Site {
  id: string;
  slug: string;
  name: string;
  location: string;
  reraId: string;
  googleMapsPinUrl?: string;
  brochurePdfUrl?: string;
  mapImageUrl: string;
  mapWidthPx: number;
  mapHeightPx: number;
  scaleFtPerPx: number;
  baseRatePerSqFt: number;
  isPublished?: boolean;
  stats?: {
    totalPlots: number;
    availableCount: number;
    reservedCount: number;
    soldCount: number;
  };
}

export interface Lead {
  id: string;
  siteId: string;
  plotId?: string | null;
  buyerName: string;
  buyerPhone: string;
  budgetRange?: string;
  preferredVisitDate?: string;
  preferredTimeSlot?: string;
  source: 'PLOT_PANEL' | 'AI_CONCIERGE' | 'WHATSAPP_INBOUND';
  status: LeadStatus;
  whatsappMessageId?: string;
  whatsappStatus: WhatsAppStatus;
  notes?: string;
  createdAt: string;
  site?: { id: string; name: string; slug: string };
  plot?: { id: string; plotNumber: string; blockName: string; totalPriceInr: number; areaSqFt: number };
}

export interface AIAdvisorResponse {
  query?: string;
  answer: string;
  matchedPlotIds: string[];
  plotsSummary?: Array<{
    id: string;
    plotNumber: string;
    blockName: string;
    facing: string;
    isCorner: boolean;
    areaSqFt: number;
    areaSqYd: number;
    totalPriceInr: number;
    priceFormatted: string;
    status: string;
    villaTemplateName?: string;
  }>;
  parsedFilters?: any;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  organization?: {
    id: string;
    name: string;
  };
}
