
import mongoose, { Types } from 'mongoose';
import { Notification, type NotificationType } from '../models/Notification.js';
import { AppError } from '../utils/app-error.js';

interface CreateNotificationInput {
  organizationId: Types.ObjectId;
  recipientId: Types.ObjectId;
  ticketId: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
}

interface NotificationRequester {
  id: string;
  organizationId: string;
}

export async function createNotification(
  input: CreateNotificationInput,
  session?: mongoose.ClientSession,
) {
  const [notification] = await Notification.create(
    [input],
    session ? { session } : {},
  );

  return notification;
}

export async function listNotifications(
  requester: NotificationRequester,
  page = 1,
  limit = 20,
) {
  if (!Types.ObjectId.isValid(requester.id) ||
      !Types.ObjectId.isValid(requester.organizationId)) {
    throw new AppError(400, 'INVALID_REQUESTER', 'Invalid requester identity');
  }

  const skip = (page - 1) * limit;

  const filter = {
    organizationId: new Types.ObjectId(requester.organizationId),
    recipientId: new Types.ObjectId(requester.id),
  };

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);

  return {
    notifications,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    unreadCount,
  };
}

export async function getUnreadNotificationCount(
  requester: NotificationRequester,
) {
  if (!Types.ObjectId.isValid(requester.id) ||
      !Types.ObjectId.isValid(requester.organizationId)) {
    throw new AppError(400, 'INVALID_REQUESTER', 'Invalid requester identity');
  }

  return Notification.countDocuments({
    organizationId: new Types.ObjectId(requester.organizationId),
    recipientId: new Types.ObjectId(requester.id),
    isRead: false,
  });
}

export async function markNotificationAsRead(
  notificationId: string,
  requester: NotificationRequester,
) {
  if (
    !Types.ObjectId.isValid(notificationId) ||
    !Types.ObjectId.isValid(requester.id) ||
    !Types.ObjectId.isValid(requester.organizationId)
  ) {
    throw new AppError(400, 'INVALID_ID', 'Invalid notification ID');
  }

  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      organizationId: requester.organizationId,
      recipientId: requester.id,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
    { new: true },
  ).lean();

  if (!notification) {
    throw new AppError(
      404,
      'NOTIFICATION_NOT_FOUND',
      'Notification not found',
    );
  }

  return notification;
}
