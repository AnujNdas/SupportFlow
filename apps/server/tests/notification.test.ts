import {
  beforeAll, afterAll, beforeEach, describe, expect, it,
} from 'vitest';
import mongoose from 'mongoose';
import {
  connectDatabase, disconnectDatabase,
} from '../src/config/database.js';
import { Notification } from '../src/models/Notification.js';
import {
  createNotification,
  listNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
} from '../src/services/notification.service.js';

describe('Notification Service', () => {
  beforeAll(async () => {
    await connectDatabase();

    if (mongoose.connection.name !== 'supportflow_test') {
      throw new Error('Tests must use supportflow_test');
    }

    await Notification.init();
  });

  beforeEach(async () => {
    await Notification.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  const organizationId = new mongoose.Types.ObjectId();
  const recipientId = new mongoose.Types.ObjectId();
  const ticketId = new mongoose.Types.ObjectId();

  const requester = {
    id: recipientId.toString(),
    organizationId: organizationId.toString(),
  };
    it('creates a notification as unread', async () => {
    const notification = await createNotification({
      organizationId,
      recipientId,
      ticketId,
      type: 'ticket_assigned',
      title: 'Ticket assigned',
      message: 'SF-000001: Laptop issue',
    });

    expect(notification.isRead).toBe(false);
    expect(notification.recipientId.toString()).toBe(recipientId.toString());
  });

  it('lists only notifications belonging to the requester', async () => {
    await createNotification({
      organizationId,
      recipientId,
      ticketId,
      type: 'ticket_assigned',
      title: 'Assigned',
      message: 'Ticket assigned',
    });

    await createNotification({
      organizationId,
      recipientId: new mongoose.Types.ObjectId(),
      ticketId,
      type: 'ticket_assigned',
      title: 'Other user',
      message: 'Private notification',
    });

    const result = await listNotifications(requester);

    expect(result.pagination.total).toBe(1);
    expect(result.notifications).toHaveLength(1);
  });

  it('returns the unread notification count', async () => {
    await createNotification({
      organizationId,
      recipientId,
      ticketId,
      type: 'ticket_assigned',
      title: 'Unread',
      message: 'Unread notification',
    });

    expect(await getUnreadNotificationCount(requester)).toBe(1);
  });

  it('marks a notification as read', async () => {
    const notification = await createNotification({
      organizationId,
      recipientId,
      ticketId,
      type: 'ticket_assigned',
      title: 'Assigned',
      message: 'Ticket assigned',
    });

    const updated = await markNotificationAsRead(
      notification._id.toString(),
      requester,
    );

    expect(updated.isRead).toBe(true);
    expect(updated.readAt).toBeInstanceOf(Date);
  });

  it('rejects access to another user notification', async () => {
    const notification = await createNotification({
      organizationId,
      recipientId: new mongoose.Types.ObjectId(),
      ticketId,
      type: 'ticket_assigned',
      title: 'Private',
      message: 'Another user notification',
    });

    await expect(
      markNotificationAsRead(notification._id.toString(), requester),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
    it('paginates notification results', async () => {
    for (let i = 0; i < 3; i++) {
      await createNotification({
        organizationId,
        recipientId,
        ticketId,
        type: 'ticket_assigned',
        title: `Ticket ${i}`,
        message: `Notification ${i}`,
      });
    }

    const result = await listNotifications(requester, 1, 2);

    expect(result.notifications).toHaveLength(2);
    expect(result.pagination.total).toBe(3);
    expect(result.pagination.totalPages).toBe(2);
  });

  it('does not expose notifications from another organization', async () => {
    await createNotification({
      organizationId: new mongoose.Types.ObjectId(),
      recipientId,
      ticketId,
      type: 'ticket_assigned',
      title: 'Other organization',
      message: 'Private notification',
    });

    const result = await listNotifications(requester);

    expect(result.pagination.total).toBe(0);
    expect(result.notifications).toHaveLength(0);
  });

  it('rejects an invalid requester identity', async () => {
    await expect(
      listNotifications({ id: 'invalid', organizationId: organizationId.toString() }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
  // Tests go here.
});