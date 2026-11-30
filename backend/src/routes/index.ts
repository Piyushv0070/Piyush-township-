import { Router } from 'express';
import authRoutes from './authRoutes.js';
import siteRoutes from './siteRoutes.js';
import plotRoutes from './plotRoutes.js';
import leadRoutes from './leadRoutes.js';
import publicRoutes from './publicRoutes.js';
import webhookRoutes from './webhookRoutes.js';

const apiRouter = Router();

apiRouter.use('/public', publicRoutes);
apiRouter.use('/webhooks', webhookRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/sites', siteRoutes);
apiRouter.use('/leads', leadRoutes);
apiRouter.use('/', plotRoutes);

export default apiRouter;
