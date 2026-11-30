import { Router } from 'express';
import { WebhookController } from '../controllers/webhookController.js';

const router = Router();

router.get('/whatsapp', WebhookController.verify);
router.post('/whatsapp', WebhookController.handleWebhook);

export default router;
