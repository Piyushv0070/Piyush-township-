import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/prisma.js';
import { updateLeadStatusSchema } from '../validators/index.js';
import { WhatsAppService } from '../services/whatsappService.js';
import { LeadStatus } from '@prisma/client';

export class LeadController {
  /**
   * List all leads with filters & pagination
   */
  static async getLeads(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { siteId, status, search } = req.query;
      const organizationId = req.user!.organizationId;

      const whereClause: any = {
        site: { organizationId }
      };

      if (siteId && typeof siteId === 'string') {
        whereClause.siteId = siteId;
      }

      if (status && typeof status === 'string' && status !== 'ALL') {
        whereClause.status = status as LeadStatus;
      }

      if (search && typeof search === 'string') {
        whereClause.OR = [
          { buyerName: { contains: search, mode: 'insensitive' } },
          { buyerPhone: { contains: search, mode: 'insensitive' } }
        ];
      }

      const leads = await prisma.lead.findMany({
        where: whereClause,
        include: {
          site: { select: { id: true, name: true, slug: true } },
          plot: { select: { id: true, plotNumber: true, blockName: true, totalPriceInr: true, areaSqFt: true } }
        },
        orderBy: { createdAt: 'desc' }
      });

      res.status(200).json({ success: true, count: leads.length, data: leads });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update lead status (e.g. CONTACTED, SITE_VISITED, BOOKED)
   */
  static async updateLeadStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { leadId } = req.params;
      const { status, notes } = updateLeadStatusSchema.parse(req.body);

      const existingLead = await prisma.lead.findUnique({
        where: { id: leadId }
      });

      if (!existingLead) {
        res.status(404).json({ success: false, message: 'Lead not found' });
        return;
      }

      const updatedLead = await prisma.lead.update({
        where: { id: leadId },
        data: {
          status: status as LeadStatus,
          notes: notes !== undefined ? notes : existingLead.notes
        },
        include: {
          site: true,
          plot: true
        }
      });

      res.status(200).json({ success: true, message: 'Lead updated successfully', data: updatedLead });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Trigger WhatsApp confirmation / brochure resend for a lead
   */
  static async triggerWhatsApp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { leadId } = req.params;

      const lead = await prisma.lead.findUnique({
        where: { id: leadId },
        include: { site: true, plot: true }
      });

      if (!lead) {
        res.status(404).json({ success: false, message: 'Lead not found' });
        return;
      }

      const result = await WhatsAppService.sendBuyerVisitConfirmation({
        leadId: lead.id,
        buyerName: lead.buyerName,
        buyerPhone: lead.buyerPhone,
        siteName: lead.site.name,
        plotNumber: lead.plot?.plotNumber,
        areaSqFt: lead.plot?.areaSqFt,
        areaSqYd: lead.plot?.areaSqYd,
        totalPriceInr: lead.plot ? Number(lead.plot.totalPriceInr) : undefined,
        preferredVisitDate: lead.preferredVisitDate || 'Upcoming Weekend',
        preferredTimeSlot: lead.preferredTimeSlot || '11:00 AM',
        brochurePdfUrl: lead.site.brochurePdfUrl || undefined,
        googleMapsPinUrl: lead.site.googleMapsPinUrl || undefined
      });

      res.status(200).json({ success: true, message: 'WhatsApp message triggered', data: result });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Export leads to CSV
   */
  static async exportLeadsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { siteId } = req.query;
      const organizationId = req.user!.organizationId;

      const whereClause: any = { site: { organizationId } };
      if (siteId && typeof siteId === 'string') {
        whereClause.siteId = siteId;
      }

      const leads = await prisma.lead.findMany({
        where: whereClause,
        include: { site: true, plot: true },
        orderBy: { createdAt: 'desc' }
      });

      // Generate CSV
      const headers = ['Lead ID', 'Buyer Name', 'Phone', 'Project Site', 'Plot Number', 'Visit Date', 'Time Slot', 'Source', 'Status', 'WhatsApp Status', 'Created At'];
      const rows = leads.map(l => [
        l.id,
        `"${l.buyerName.replace(/"/g, '""')}"`,
        l.buyerPhone,
        `"${l.site.name.replace(/"/g, '""')}"`,
        l.plot ? l.plot.plotNumber : 'General',
        l.preferredVisitDate || 'N/A',
        l.preferredTimeSlot || 'N/A',
        l.source,
        l.status,
        l.whatsappStatus,
        l.createdAt.toISOString()
      ]);

      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="leads_export_${Date.now()}.csv"`);
      res.status(200).send(csvContent);
    } catch (err) {
      next(err);
    }
  }
}
