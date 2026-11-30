import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/prisma.js';
import { bulkPlotsSchema, updatePlotStatusSchema } from '../validators/index.js';
import { calculateCentroid, calculateDimensionsFromCoords } from '../utils/geo.js';
import { emitPlotStatusUpdate } from '../services/socketService.js';
import { PlotFacing, PlotStatus } from '@prisma/client';

export class PlotController {
  /**
   * Bulk calibrate & save/update plot polygons for a site
   */
  static async bulkUpsertPlots(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { siteId } = req.params;
      const { plots } = bulkPlotsSchema.parse(req.body);

      const site = await prisma.site.findUnique({
        where: { id: siteId }
      });

      if (!site) {
        res.status(404).json({ success: false, message: 'Site not found' });
        return;
      }

      // Fetch all templates to auto-match best house template if not specified
      const templates = await prisma.housePlanTemplate.findMany();

      const processedPlots = [];

      for (const plotInput of plots) {
        // Calculate center if missing
        const center = plotInput.centerCoords || calculateCentroid(plotInput.polygonCoords);

        // Derive dimensions if not provided
        const dims = (plotInput.widthFt && plotInput.depthFt)
          ? { widthFt: plotInput.widthFt, depthFt: plotInput.depthFt }
          : calculateDimensionsFromCoords(plotInput.polygonCoords, site.scaleFtPerPx);

        const widthFt = plotInput.widthFt || dims.widthFt;
        const depthFt = plotInput.depthFt || dims.depthFt;
        const areaSqFt = Math.round(widthFt * depthFt);
        const areaSqYd = Math.round((areaSqFt / 9) * 100) / 100;

        const ratePerSqFt = plotInput.ratePerSqFt ? Number(plotInput.ratePerSqFt) : Number(site.baseRatePerSqFt);
        const totalPriceInr = Math.round(areaSqFt * ratePerSqFt);

        // Auto-match HousePlanTemplate based on plot dimensions
        let matchedTemplateId = plotInput.housePlanTemplateId;
        if (!matchedTemplateId && templates.length > 0) {
          const matched = templates.find(t => widthFt >= t.minWidthFt && depthFt >= t.minDepthFt);
          matchedTemplateId = matched ? matched.id : templates[0].id;
        }

        // Upsert plot by siteId + plotNumber
        const plot = await prisma.plot.upsert({
          where: {
            siteId_plotNumber: {
              siteId,
              plotNumber: plotInput.plotNumber
            }
          },
          update: {
            blockName: plotInput.blockName,
            polygonCoords: plotInput.polygonCoords as any,
            centerCoords: center as any,
            widthFt,
            depthFt,
            areaSqFt,
            areaSqYd,
            facing: (plotInput.facing as PlotFacing) || PlotFacing.EAST,
            isCorner: plotInput.isCorner ?? false,
            ratePerSqFt,
            totalPriceInr,
            status: (plotInput.status as PlotStatus) || PlotStatus.AVAILABLE,
            housePlanTemplateId: matchedTemplateId
          },
          create: {
            siteId,
            plotNumber: plotInput.plotNumber,
            blockName: plotInput.blockName,
            polygonCoords: plotInput.polygonCoords as any,
            centerCoords: center as any,
            widthFt,
            depthFt,
            areaSqFt,
            areaSqYd,
            facing: (plotInput.facing as PlotFacing) || PlotFacing.EAST,
            isCorner: plotInput.isCorner ?? false,
            ratePerSqFt,
            totalPriceInr,
            status: (plotInput.status as PlotStatus) || PlotStatus.AVAILABLE,
            housePlanTemplateId: matchedTemplateId
          }
        });

        processedPlots.push(plot);
      }

      res.status(200).json({
        success: true,
        message: `Successfully calibrated and saved ${processedPlots.length} plots`,
        data: processedPlots
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update Plot status (AVAILABLE / RESERVED / SOLD) and broadcast live via Socket.io
   */
  static async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { plotId } = req.params;
      const { status } = updatePlotStatusSchema.parse(req.body);

      const existingPlot = await prisma.plot.findUnique({
        where: { id: plotId },
        include: { site: true }
      });

      if (!existingPlot) {
        res.status(404).json({ success: false, message: 'Plot not found' });
        return;
      }

      const updatedPlot = await prisma.plot.update({
        where: { id: plotId },
        data: {
          status: status as PlotStatus
        }
      });

      // Emit real-time Socket.io update to all connected viewers of this site
      emitPlotStatusUpdate(existingPlot.siteId, {
        plotId: updatedPlot.id,
        plotNumber: updatedPlot.plotNumber,
        status: updatedPlot.status,
        updatedAt: updatedPlot.updatedAt,
        updatedBy: req.user?.email
      });

      res.status(200).json({
        success: true,
        message: `Plot ${updatedPlot.plotNumber} status updated to ${updatedPlot.status}`,
        data: updatedPlot
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get all plots for a site
   */
  static async getPlotsBySite(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { siteId } = req.params;

      const plots = await prisma.plot.findMany({
        where: { siteId },
        include: {
          housePlanTemplate: true
        },
        orderBy: { plotNumber: 'asc' }
      });

      res.status(200).json({ success: true, data: plots });
    } catch (err) {
      next(err);
    }
  }
}
