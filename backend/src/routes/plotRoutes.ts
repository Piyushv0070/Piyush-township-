import { Router } from 'express';
import { PlotController } from '../controllers/plotController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.post('/sites/:siteId/plots/bulk', authenticate, requireRole('DEVELOPER_ADMIN'), PlotController.bulkUpsertPlots);
router.patch('/plots/:plotId/status', authenticate, requireRole('DEVELOPER_ADMIN', 'SALES_AGENT'), PlotController.updateStatus);
router.get('/sites/:siteId/plots', authenticate, PlotController.getPlotsBySite);

export default router;
