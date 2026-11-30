import { Router } from 'express';
import { LeadController } from '../controllers/leadController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', LeadController.getLeads);
router.get('/export', LeadController.exportLeadsCsv);
router.patch('/:leadId/status', requireRole('DEVELOPER_ADMIN', 'SALES_AGENT'), LeadController.updateLeadStatus);
router.post('/:leadId/send-whatsapp', requireRole('DEVELOPER_ADMIN', 'SALES_AGENT'), LeadController.triggerWhatsApp);

export default router;
