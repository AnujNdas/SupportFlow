import type { ClientSession, Types } from 'mongoose';

import {
  TicketActivity,
  type TicketActivityType,
} from '../models/TicketActivity.js';
import mongoose from 'mongoose';

import { Ticket } from '../models/Ticket.js';
import type { UserRole } from '../models/User.js';
import { AppError } from '../utils/app-error.js';
interface RecordTicketActivityInput {
  ticketId: Types.ObjectId;
  organizationId: Types.ObjectId;
  actorId: Types.ObjectId;
  type: TicketActivityType;
  previousValue?: string | null;
  newValue?: string | null;
}
interface GetTicketActivityUser {
  id: string;
  organizationId: string;
  role: UserRole;
}
export async function recordTicketActivity(
  input: RecordTicketActivityInput,
  session: ClientSession,
) {
  const [activity] = await TicketActivity.create(
    [
      {
        ticketId: input.ticketId,
        organizationId: input.organizationId,
        actorId: input.actorId,
        type: input.type,
        previousValue: input.previousValue ?? null,
        newValue: input.newValue ?? null,
      },
    ],
    { session },
  );

  return activity;
}


export async function getTicketActivity(
  ticketId: string,
  requester: GetTicketActivityUser,
) {
  if (
    !mongoose.isValidObjectId(ticketId) ||
    !mongoose.isValidObjectId(requester.id) ||
    !mongoose.isValidObjectId(requester.organizationId)
  ) {
    throw new AppError(
      400,
      'INVALID_TICKET_ID',
      'Invalid ticket or user context',
    );
  }

  if (!['employee', 'agent', 'admin'].includes(requester.role)) {
    throw new AppError(
      403,
      'TICKET_ACCESS_FORBIDDEN',
      'You are not allowed to access this ticket',
    );
  }

  const filter: mongoose.FilterQuery<unknown> = {
    _id: ticketId,
    organizationId: requester.organizationId,
  };

  if (requester.role === 'employee') {
    filter.createdBy = requester.id;
  } else if (requester.role === 'agent') {
    filter.assignedTo = requester.id;
  }

  const ticket = await Ticket.findOne(filter).lean();

  if (!ticket) {
    throw new AppError(
      404,
      'TICKET_NOT_FOUND',
      'Ticket not found',
    );
  }

  const activities = await TicketActivity.find({
    ticketId,
    organizationId: requester.organizationId,
  })
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  return activities.map((activity) => ({
    id: activity._id.toString(),
    ticketId: activity.ticketId.toString(),
    actorId: activity.actorId.toString(),
    type: activity.type,
    previousValue: activity.previousValue,
    newValue: activity.newValue,
    createdAt: activity.createdAt,
  }));
}