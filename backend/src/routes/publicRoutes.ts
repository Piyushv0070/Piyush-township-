import { Router } from 'express';
import { PublicController } from '../controllers/publicController.js';

const router = Router();

// Unauthenticated public endpoints
router.get('/sites', PublicController.listPublishedSites);
router.get('/sites/:slug', PublicController.getPublicSiteBySlug);
router.post('/sites/:slug/ai-advisor', PublicController.queryAIAdvisor);
router.post('/leads/book-visit', PublicController.bookSiteVisit);

export default router;
