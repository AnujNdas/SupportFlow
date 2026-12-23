
import { Router } from 'express';
import { getDashboardSummaryHandler } from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

router.get('/summary', getDashboardSummaryHandler);

export default router;
