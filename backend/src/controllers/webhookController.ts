import { Request, Response } from 'express';
import { config } from '../config/index.js';
import { WhatsAppService } from '../services/whatsappService.js';

export class WebhookController {
  /**
   * Meta Webhook Verification (GET /api/webhooks/whatsapp)
   */
  static verify(req: Request, res: Response): void {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    console.log('🔍 [Webhook Verification] Mode:', mode, 'Token:', token);

    if (mode === 'subscribe' && token === config.whatsapp.verifyToken) {
      console.log('✅ WhatsApp Webhook verified successfully by Meta.');
      res.status(200).send(challenge);
      return;
    }

    console.warn('❌ WhatsApp Webhook verification failed. Token mismatch.');
    res.status(403).json({ success: false, message: 'Forbidden: Verify token mismatch' });
  }

  /**
   * Meta Webhook Inbound Event Handler (POST /api/webhooks/whatsapp)
   */
  static async handleWebhook(req: Request, res: Response): Promise<void> {
    try {
      const body = req.body;

      if (body.object === 'whatsapp_business_account' || body.entry) {
        for (const entry of body.entry || []) {
          for (const change of entry.changes || []) {
            const value = change.value;

            // 1. Handle Delivery Status Receipts (SENT, DELIVERED, READ, FAILED)
            if (value.statuses && Array.isArray(value.statuses)) {
              for (const statusObj of value.statuses) {
                await WhatsAppService.handleWebhookStatus({
                  id: statusObj.id,
                  status: statusObj.status,
                  recipient_id: statusObj.recipient_id,
                  timestamp: statusObj.timestamp
                });
              }
            }

            // 2. Handle Inbound Messages / Interactive Quick-Reply Buttons
            if (value.messages && Array.isArray(value.messages)) {
              for (const message of value.messages) {
                await WhatsAppService.handleInboundMessage({
                  from: message.from,
                  id: message.id,
                  type: message.type,
                  text: message.text,
                  button: message.button,
                  interactive: message.interactive
                });
              }
            }
          }
        }
      }

      // Always return 200 OK to Meta
      res.status(200).send('EVENT_RECEIVED');
    } catch (err) {
      console.error('Error handling WhatsApp webhook payload:', err);
      res.status(200).send('EVENT_RECEIVED'); // Still respond 200 to avoid webhook backoff
    }
  }
}
