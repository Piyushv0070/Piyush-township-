import { Router } from 'express';
import { SiteController } from '../controllers/siteController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

// Protect all site management routes
router.use(authenticate);

router.post('/upload-map', requireRole('DEVELOPER_ADMIN'), upload.single('mapImage'), SiteController.uploadMap);
router.post('/', requireRole('DEVELOPER_ADMIN'), SiteController.createSite);
router.get('/', SiteController.getSites);
router.get('/:id', SiteController.getSiteById);
router.patch('/:id', requireRole('DEVELOPER_ADMIN'), SiteController.updateSite);

export default router;
