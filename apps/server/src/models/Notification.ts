
import { Schema, model, Types } from 'mongoose';

export const NOTIFICATION_TYPES = [
  'ticket_assigned',
  'ticket_reassigned',
  'ticket_status_changed',
  'ticket_commented',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface INotification {
  organizationId: Types.ObjectId;
  recipientId: Types.ObjectId;
  ticketId: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  readAt?: Date | null;
  createdAt?: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    recipientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ticketId: {
      type: Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

notificationSchema.index({
  organizationId: 1,
  recipientId: 1,
  createdAt: -1,
});

notificationSchema.index({
  organizationId: 1,
  recipientId: 1,
  isRead: 1,
});

export const Notification = model<INotification>(
  'Notification',
  notificationSchema,
);
