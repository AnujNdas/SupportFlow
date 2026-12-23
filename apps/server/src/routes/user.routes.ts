import { Router } from 'express';
import { getOrganizationAgentsHandler } from '../controllers/user.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

router.get('/agents', getOrganizationAgentsHandler);

export default router;