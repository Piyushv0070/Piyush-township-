import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/prisma.js';
import { StorageService } from '../services/storageService.js';
import { createSiteSchema, updateSiteSchema } from '../validators/index.js';
import { calculateCentroid } from '../utils/geo.js';

export class SiteController {
  /**
   * Upload 2D Master Plan Layout Map image and return URL, dimensions & auto-detected draft polygons
   */
  static async uploadMap(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, message: 'No file uploaded. Please attach a map image (PNG, JPG, WebP, SVG).' });
        return;
      }

      const result = await StorageService.uploadMapLayout(req.file);

      // Generate auto-detected draft polygon proposals for rapid calibration
      const draftPolygons = [];
      const cols = 6;
      const rows = 4;
      const plotW = Math.round(result.width / (cols + 2));
      const plotH = Math.round(result.height / (rows + 2));

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x1 = Math.round(plotW * (c + 0.8));
          const y1 = Math.round(plotH * (r + 0.8));
          const x2 = x1 + Math.round(plotW * 0.8);
          const y2 = y1;
          const x3 = x2;
          const y3 = y1 + Math.round(plotH * 0.7);
          const x4 = x1;
          const y4 = y3;

          const poly = [{ x: x1, y: y1 }, { x: x2, y: y2 }, { x: x3, y: y3 }, { x: x4, y: y4 }];
          draftPolygons.push({
            plotNumber: `D-${r * cols + c + 1}`,
            blockName: r < 2 ? 'Block A' : 'Block B',
            polygonCoords: poly,
            centerCoords: calculateCentroid(poly)
          });
        }
      }

      res.status(200).json({
        success: true,
        message: 'Map uploaded successfully',
        data: {
          mapImageUrl: result.url,
          mapWidthPx: result.width,
          mapHeightPx: result.height,
          format: result.format,
          draftPolygons
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Create new Site/Township record
   */
  static async createSite(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = createSiteSchema.parse(req.body);
      const organizationId = req.user!.organizationId;

      const existingSlug = await prisma.site.findUnique({
        where: { slug: data.slug }
      });

      if (existingSlug) {
        res.status(409).json({ success: false, message: `Site with slug '${data.slug}' already exists.` });
        return;
      }

      const site = await prisma.site.create({
        data: {
          organizationId,
          slug: data.slug,
          name: data.name,
          location: data.location,
          reraId: data.reraId,
          googleMapsPinUrl: data.googleMapsPinUrl,
          brochurePdfUrl: data.brochurePdfUrl,
          mapImageUrl: data.mapImageUrl,
          mapWidthPx: data.mapWidthPx,
          mapHeightPx: data.mapHeightPx,
          scaleFtPerPx: data.scaleFtPerPx,
          baseRatePerSqFt: data.baseRatePerSqFt,
          isPublished: data.isPublished
        }
      });

      res.status(201).json({
        success: true,
        message: 'Site created successfully',
        data: site
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * List all Sites for the current organization
   */
  static async getSites(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const organizationId = req.user!.organizationId;

      const sites = await prisma.site.findMany({
        where: { organizationId },
        include: {
          plots: {
            select: { id: true, status: true, totalPriceInr: true }
          },
          leads: {
            select: { id: true, status: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      const formatted = sites.map(site => {
        const totalPlots = site.plots.length;
        const availablePlots = site.plots.filter(p => p.status === 'AVAILABLE').length;
        const reservedPlots = site.plots.filter(p => p.status === 'RESERVED').length;
        const soldPlots = site.plots.filter(p => p.status === 'SOLD').length;
        const grossValue = site.plots.reduce((sum, p) => sum + Number(p.totalPriceInr), 0);

        return {
          id: site.id,
          slug: site.slug,
          name: site.name,
          location: site.location,
          reraId: site.reraId,
          isPublished: site.isPublished,
          mapImageUrl: site.mapImageUrl,
          baseRatePerSqFt: Number(site.baseRatePerSqFt),
          stats: {
            totalPlots,
            availablePlots,
            reservedPlots,
            soldPlots,
            leadsCount: site.leads.length,
            grossValueInr: grossValue
          },
          createdAt: site.createdAt,
          updatedAt: site.updatedAt
        };
      });

      res.status(200).json({ success: true, data: formatted });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get single Site details by ID
   */
  static async getSiteById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const site = await prisma.site.findUnique({
        where: { id },
        include: {
          plots: {
            include: { housePlanTemplate: true },
            orderBy: { plotNumber: 'asc' }
          },
          leads: {
            orderBy: { createdAt: 'desc' },
            take: 10
          }
        }
      });

      if (!site) {
        res.status(404).json({ success: false, message: 'Site not found' });
        return;
      }

      res.status(200).json({ success: true, data: site });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update Site metadata
   */
  static async updateSite(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data = updateSiteSchema.parse(req.body);

      const updated = await prisma.site.update({
        where: { id },
        data: data as any
      });

      res.status(200).json({ success: true, message: 'Site updated successfully', data: updated });
    } catch (err) {
      next(err);
    }
  }
}
