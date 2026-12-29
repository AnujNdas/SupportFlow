
import mongoose from 'mongoose';

import { Ticket } from '../models/Ticket.js';
import { TicketComment } from '../models/TicketComment.js';
import { createNotification } from './notification.service.js';
import type { UserRole } from '../models/User.js';
import { AppError } from '../utils/app-error.js';
import { emitNotification } from './realtime.service.js';
interface TicketCommentUser {
  id: string;
  organizationId: string;
  role: UserRole;
}

interface CreateTicketCommentInput {
  body: string;
}

async function verifyTicketAccess(
  ticketId: string,
  requester: TicketCommentUser,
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

  return ticket;
}


export async function createTicketComment(
  ticketId: string,
  input: CreateTicketCommentInput,
  requester: TicketCommentUser,
) {
  const ticket = await verifyTicketAccess(ticketId, requester);
  const body = input.body.trim();

  if (body.length < 1 || body.length > 5000) {
    throw new AppError(
      400,
      'INVALID_COMMENT',
      'Comment must contain between 1 and 5000 characters',
    );
  }
  let commentNotification: Awaited<ReturnType<typeof createNotification>> | null = null;
  const session = await mongoose.startSession();

  try {
    const comment = await session.withTransaction(async () => {
      const [createdComment] = await TicketComment.create(
        [{
          ticketId: new mongoose.Types.ObjectId(ticketId),
          organizationId: new mongoose.Types.ObjectId(
            requester.organizationId,
          ),
          authorId: new mongoose.Types.ObjectId(requester.id),
          body,
        }],
        { session },
      );

      if (ticket.createdBy.toString() !== requester.id) {
commentNotification = await createNotification(
  {
    organizationId: ticket.organizationId,
    recipientId: ticket.createdBy,
    ticketId: ticket._id,
    type: 'ticket_commented',
    title: 'New ticket comment',
    message: `${ticket.ticketNumber}: ${ticket.title}`,
  },
  session,
);
      }

      return createdComment;
    });

    if (!comment) {
      throw new AppError(
        500,
        'COMMENT_CREATION_FAILED',
        'Unable to create ticket comment',
      );
    }
    if (commentNotification) {
  emitNotification(commentNotification);
}

    return {
      id: comment._id.toString(),
      ticketId: comment.ticketId.toString(),
      authorId: comment.authorId.toString(),
      body: comment.body,
      createdAt: comment.createdAt,
    };
  } finally {
    await session.endSession();
  }
}



export async function listTicketComments(
  ticketId: string,
  requester: TicketCommentUser,
) {
  await verifyTicketAccess(ticketId, requester);

  const comments = await TicketComment.find({
    ticketId,
    organizationId: requester.organizationId,
  })
    .populate<{
      authorId: {
        _id: mongoose.Types.ObjectId;
        name: string;
      } | null;
    }>({
      path: 'authorId',
      select: 'name',
    })
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  return comments.map((comment) => ({
    id: comment._id.toString(),
    ticketId: comment.ticketId.toString(),
    authorId: comment.authorId?._id.toString() ?? null,
    author: comment.authorId
      ? {
          id: comment.authorId._id.toString(),
          name: comment.authorId.name,
        }
      : null,
    body: comment.body,
    createdAt: comment.createdAt,
  }));
}
