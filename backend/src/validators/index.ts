import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['DEVELOPER_ADMIN', 'SALES_AGENT']).default('SALES_AGENT'),
  organizationName: z.string().min(2).optional(),
  contactPhone: z.string().optional()
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required')
});

export const point2DSchema = z.object({
  x: z.number(),
  y: z.number()
});

export const createSiteSchema = z.object({
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/, 'Slug must only contain lowercase alphanumeric characters and hyphens'),
  name: z.string().min(2, 'Site name is required'),
  location: z.string().min(2, 'Location is required'),
  reraId: z.string().min(3, 'Valid RERA ID is required'),
  googleMapsPinUrl: z.string().url().optional(),
  brochurePdfUrl: z.string().url().optional(),
  mapImageUrl: z.string().url('Map image URL must be a valid URL'),
  mapWidthPx: z.number().positive(),
  mapHeightPx: z.number().positive(),
  scaleFtPerPx: z.number().positive().default(0.25),
  baseRatePerSqFt: z.number().positive(),
  isPublished: z.boolean().default(true)
});

export const updateSiteSchema = createSiteSchema.partial();

export const calibratePlotSchema = z.object({
  id: z.string().optional(),
  plotNumber: z.string().min(1, 'Plot number is required'),
  blockName: z.string().default('Block A'),
  polygonCoords: z.array(point2DSchema).min(3, 'Polygon must have at least 3 vertices'),
  centerCoords: point2DSchema.optional(),
  widthFt: z.number().positive().optional(),
  depthFt: z.number().positive().optional(),
  facing: z.enum(['EAST', 'WEST', 'NORTH', 'SOUTH', 'NORTH_EAST', 'NORTH_WEST']).default('EAST'),
  isCorner: z.boolean().default(false),
  ratePerSqFt: z.number().positive().optional(),
  status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD']).default('AVAILABLE'),
  housePlanTemplateId: z.string().optional().nullable()
});

export const bulkPlotsSchema = z.object({
  plots: z.array(calibratePlotSchema)
});

export const updatePlotStatusSchema = z.object({
  status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD'])
});

// Indian phone number regex: +91 followed by 10 digits starting with 6-9, or 10 digits
const indianPhoneRegex = /^(?:\+91|91)?[6-9]\d{9}$/;

export const bookVisitSchema = z.object({
  siteId: z.string().min(1, 'Site ID is required'),
  plotId: z.string().optional().nullable(),
  buyerName: z.string().min(2, 'Buyer name is required'),
  buyerPhone: z.string().regex(indianPhoneRegex, 'Please enter a valid 10-digit Indian mobile number (+91)'),
  budgetRange: z.string().optional(),
  preferredVisitDate: z.string().min(4, 'Preferred visit date is required'),
  preferredTimeSlot: z.string().min(2, 'Preferred time slot is required'),
  source: z.enum(['PLOT_PANEL', 'AI_CONCIERGE', 'WHATSAPP_INBOUND']).default('PLOT_PANEL'),
  notes: z.string().optional()
});

export const aiAdvisorQuerySchema = z.object({
  query: z.string().min(1, 'Query string is required')
});

export const updateLeadStatusSchema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'SITE_VISITED', 'BOOKED', 'LOST']),
  notes: z.string().optional()
});
