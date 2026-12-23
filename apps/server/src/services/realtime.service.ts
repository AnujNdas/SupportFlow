
import type { Server } from 'socket.io';
import type { INotification } from '../models/Notification.js';

let io: Server | null = null;

export function initializeRealtime(server: Server): void {
  io = server;
}

export function emitNotification(notification: INotification): void {
  if (!io) return;

  const room =
    `organization:${notification.organizationId}:user:${notification.recipientId}`;

  io.to(room).emit('notification:new', notification);
}
