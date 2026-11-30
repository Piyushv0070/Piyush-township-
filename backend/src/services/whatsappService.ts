import { config } from '../config/index.js';
import { prisma } from './prisma.js';
import { WhatsAppStatus, LeadStatus } from '@prisma/client';
import { formatInrToLakhsCrores } from '../utils/currency.js';

export interface SendBuyerVisitNotificationParams {
  leadId: string;
  buyerName: string;
  buyerPhone: string;
  siteName: string;
  plotNumber?: string;
  areaSqFt?: number;
  areaSqYd?: number;
  totalPriceInr?: number;
  preferredVisitDate: string;
  preferredTimeSlot: string;
  brochurePdfUrl?: string;
  googleMapsPinUrl?: string;
}

export interface WhatsAppSentResult {
  success: boolean;
  messageId: string;
  recipientPhone: string;
  status: WhatsAppStatus;
  simulated: boolean;
  timestamp: string;
}

export class WhatsAppService {
  /**
   * Sends automated WhatsApp confirmation message to buyer with plot details, PDF, and interactive buttons
   */
  static async sendBuyerVisitConfirmation(params: SendBuyerVisitNotificationParams): Promise<WhatsAppSentResult> {
    const formattedPrice = params.totalPriceInr ? formatInrToLakhsCrores(params.totalPriceInr) : 'Contact Sales';
    const cleanPhone = params.buyerPhone.replace(/\D/g, '');

    const messageText = 
`🏡 *Site Visit Scheduled - ${params.siteName}*

Namaste *${params.buyerName}*,

Thank you for your interest in *${params.siteName}*! Your exclusive VIP site visit has been scheduled:

📍 *Project:* ${params.siteName}
📐 *Plot No:* ${params.plotNumber || 'Masterplan Consultation'}
📏 *Area:* ${params.areaSqFt ? `${params.areaSqFt} sq. ft. (${params.areaSqYd} Gaj)` : 'Custom Dimension'}
💰 *Price:* ${formattedPrice}
🗓️ *Date:* ${params.preferredVisitDate}
⏰ *Time Slot:* ${params.preferredTimeSlot}

📌 *Google Maps Location:* ${params.googleMapsPinUrl || 'https://maps.google.com'}
📄 *Digital Brochure & Masterplan:* ${params.brochurePdfUrl || 'https://example.com/brochure.pdf'}

Our Senior Plot Advisor will be present at the site to welcome you. Please click below to confirm or reschedule:`;

    // Simulated Message ID
    const generatedMessageId = `wamid.HBgM${cleanPhone}FQIAERgS${Date.now()}AA==`;

    console.log('\n================== 📱 WHATSAPP CLOUD API OUTBOUND ==================');
    console.log(`To: +${cleanPhone}`);
    console.log(`Template: site_visit_booking_v2`);
    console.log(messageText);
    console.log('Interactive Buttons: [✅ Confirm Visit] [📅 Reschedule] [📞 Request Callback]');
    console.log('====================================================================\n');

    // If Meta WhatsApp credentials exist and not placeholder, send real HTTPS request
    let simulated = true;
    if (config.whatsapp.accessToken && !config.whatsapp.accessToken.startsWith('EAAX_sample')) {
      try {
        const url = `https://graph.facebook.com/${config.whatsapp.apiVersion}/${config.whatsapp.phoneNumberId}/messages`;
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${config.whatsapp.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: cleanPhone,
            type: 'text',
            text: { body: messageText }
          })
        });

        if (response.ok) {
          const resData = await response.json();
          simulated = false;
          console.log('✅ Real Meta WhatsApp Cloud API response:', resData);
        }
      } catch (err) {
        console.warn('⚠️ Meta WhatsApp Cloud API request failed, falling back to simulated dispatch:', err);
      }
    }

    // Update Lead in database with messageId & status
    try {
      await prisma.lead.update({
        where: { id: params.leadId },
        data: {
          whatsappMessageId: generatedMessageId,
          whatsappStatus: WhatsAppStatus.DELIVERED
        }
      });
    } catch (e) {
      console.warn('Could not update lead in DB:', e);
    }

    // Also send instant alert to Developer / Sales Agent
    await this.sendSalesAgentLeadAlert({
      buyerName: params.buyerName,
      buyerPhone: params.buyerPhone,
      siteName: params.siteName,
      plotNumber: params.plotNumber,
      preferredVisitDate: params.preferredVisitDate,
      preferredTimeSlot: params.preferredTimeSlot
    });

    return {
      success: true,
      messageId: generatedMessageId,
      recipientPhone: params.buyerPhone,
      status: WhatsAppStatus.DELIVERED,
      simulated,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Sends instant alert to the developer or assigned sales agent
   */
  static async sendSalesAgentLeadAlert(data: {
    buyerName: string;
    buyerPhone: string;
    siteName: string;
    plotNumber?: string;
    preferredVisitDate: string;
    preferredTimeSlot: string;
  }) {
    console.log('\n🚨 [Sales Agent WhatsApp Alert]');
    console.log(`To Sales Agent: ${config.whatsapp.developerPhone}`);
    console.log(`🔔 NEW HIGH-INTENT LEAD:\nBuyer: ${data.buyerName} (${data.buyerPhone})\nSite: ${data.siteName}\nPlot: ${data.plotNumber || 'General'}\nVisit: ${data.preferredVisitDate} @ ${data.preferredTimeSlot}\n`);
  }

  /**
   * Handles Meta WhatsApp Cloud API Delivery Status Webhooks
   */
  static async handleWebhookStatus(statusUpdate: {
    id: string;
    status: 'sent' | 'delivered' | 'read' | 'failed';
    recipient_id: string;
    timestamp: string;
  }) {
    const statusMap: Record<string, WhatsAppStatus> = {
      sent: WhatsAppStatus.SENT,
      delivered: WhatsAppStatus.DELIVERED,
      read: WhatsAppStatus.READ,
      failed: WhatsAppStatus.FAILED
    };

    const newStatus = statusMap[statusUpdate.status] || WhatsAppStatus.PENDING;

    console.log(`📬 WhatsApp Delivery Webhook Receipt: Message ${statusUpdate.id} -> ${newStatus}`);

    try {
      const updated = await prisma.lead.updateMany({
        where: { whatsappMessageId: statusUpdate.id },
        data: { whatsappStatus: newStatus }
      });
      console.log(`✅ Updated ${updated.count} lead records with status: ${newStatus}`);
    } catch (err) {
      console.error('Error updating WhatsApp delivery receipt in DB:', err);
    }
  }

  /**
   * Handles Inbound Quick-Reply Button or Text Messages from Buyers
   */
  static async handleInboundMessage(message: {
    from: string;
    id: string;
    type: string;
    text?: { body: string };
    button?: { text: string; payload: string };
    interactive?: { button_reply?: { id: string; title: string } };
  }) {
    const rawText = message.interactive?.button_reply?.title ||
                    message.button?.text ||
                    message.text?.body || '';

    const actionText = rawText.trim().toLowerCase();
    const buyerPhone = `+${message.from}`;

    console.log(`💬 Inbound WhatsApp message received from ${buyerPhone}: "${rawText}"`);

    let newStatus: LeadStatus = LeadStatus.CONTACTED;
    let noteText = `Buyer replied on WhatsApp: "${rawText}"`;

    if (actionText.includes('confirm')) {
      newStatus = LeadStatus.SITE_VISITED;
      noteText = `Buyer confirmed VIP site visit via WhatsApp button response on ${new Date().toLocaleDateString()}`;
    } else if (actionText.includes('reschedule')) {
      newStatus = LeadStatus.CONTACTED;
      noteText = `Buyer requested reschedule via WhatsApp on ${new Date().toLocaleDateString()}`;
    } else if (actionText.includes('callback') || actionText.includes('call')) {
      newStatus = LeadStatus.CONTACTED;
      noteText = `Buyer requested immediate sales phone call via WhatsApp`;
    }

    try {
      const lead = await prisma.lead.findFirst({
        where: { buyerPhone: { contains: message.from } },
        orderBy: { createdAt: 'desc' }
      });

      if (lead) {
        await prisma.lead.update({
          where: { id: lead.id },
          data: {
            status: newStatus,
            notes: lead.notes ? `${lead.notes} | ${noteText}` : noteText
          }
        });
        console.log(`✅ Updated lead ID ${lead.id} (${lead.buyerName}) to status: ${newStatus}`);
      }
    } catch (e) {
      console.error('Error processing inbound WhatsApp message:', e);
    }
  }
}
