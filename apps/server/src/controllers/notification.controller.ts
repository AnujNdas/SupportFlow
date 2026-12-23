
import type { RequestHandler } from 'express';
import { z } from 'zod';
import {
  listNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
} from '../services/notification.service.js';
import { AppError } from '../utils/app-error.js';

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

export const listNotificationsHandler: RequestHandler = async (
  req, res, next,
) => {
  try {
    if (!req.user) {
      throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Authentication required');
    }

    const query = paginationSchema.safeParse(req.query);

    if (!query.success) {
      throw new AppError(400, 'INVALID_QUERY', 'Invalid pagination parameters');
    }

    const result = await listNotifications(req.user, query.data.page, query.data.limit);

    res.status(200).json({
      success: true,
      message: 'Notifications retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const unreadNotificationCountHandler: RequestHandler = async (
  req, res, next,
) => {
  try {
    if (!req.user) {
      throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Authentication required');
    }

    const count = await getUnreadNotificationCount(req.user);

    res.status(200).json({
      success: true,
      message: 'Unread notification count retrieved successfully',
      data: { unreadCount: count },
    });
  } catch (error) {
    next(error);
  }
};

export const markNotificationAsReadHandler: RequestHandler = async (
  req, res, next,
) => {
  try {
    if (!req.user) {
      throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Authentication required');
    }

    const notification = await markNotificationAsRead(
      String(req.params.notificationId),
      req.user,
    );

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: { notification },
    });
  } catch (error) {
    next(error);
  }
};
