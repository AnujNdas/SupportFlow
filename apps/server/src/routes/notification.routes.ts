import { Router } from 'express';
import {
  listNotificationsHandler,
  unreadNotificationCountHandler,
  markNotificationAsReadHandler,
} from '../controllers/notification.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

router.get('/', listNotificationsHandler);
router.get('/unread-count', unreadNotificationCountHandler);
router.patch('/:notificationId/read', markNotificationAsReadHandler);

export default router;