
import mongoose from 'mongoose';

import { Ticket } from '../models/Ticket.js';
import { emitNotification } from './realtime.service.js';
import { createNotification } from './notification.service.js';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketStatus,
  type TicketCategory,
  type TicketPriority,
} from '../models/Ticket.js';


import { User, type UserRole } from '../models/User.js';

import { generateTicketNumber } from './ticket-number.service.js';
import { recordTicketActivity } from './ticket-activity.service.js';
import { AppError } from '../utils/app-error.js';

interface CreateTicketInput {
  title: string;
  description: string;
  category: TicketCategory;
  priority?: TicketPriority;
}

interface AuthenticatedUser {
  id: string;
  organizationId: string;
  role: UserRole;
  isActive: boolean;
}

interface ListTicketsInput {
  page?: number;
  limit?: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  search?: string;
}

interface TicketListUser {
  id: string;
  organizationId: string;
  role: UserRole;
}

interface TicketDetailUser {
  id: string;
  organizationId: string;
  role: UserRole;
}

interface AssignTicketInput {
  assignedTo: string | null;
}

interface TicketAssignmentUser {
  id: string;
  organizationId: string;
  role: UserRole;
}

interface UpdateTicketStatusInput {
  status: TicketStatus;
}

interface TicketStatusUser {
  id: string;
  organizationId: string;
  role: UserRole;
}
export async function createTicket(
  input: CreateTicketInput,
  requester: AuthenticatedUser,
) {
  if (
    !mongoose.isValidObjectId(requester.id) ||
    !mongoose.isValidObjectId(requester.organizationId)
  ) {
    throw new AppError(
      400,
      'INVALID_USER_CONTEXT',
      'Invalid authenticated user context',
    );
  }

  if (!requester.isActive) {
    throw new AppError(
      403,
      'USER_INACTIVE',
      'Inactive users cannot create tickets',
    );
  }

  if (!['employee', 'agent', 'admin'].includes(requester.role)) {
    throw new AppError(
      403,
      'TICKET_CREATION_FORBIDDEN',
      'You are not allowed to create tickets',
    );
  }

  const title = input.title?.trim();
  const description = input.description?.trim();

  if (
    !title ||
    title.length < 5 ||
    title.length > 150
  ) {
    throw new AppError(
      400,
      'INVALID_TICKET_TITLE',
      'Title must contain between 5 and 150 characters',
    );
  }

  if (
    !description ||
    description.length < 10 ||
    description.length > 5000
  ) {
    throw new AppError(
      400,
      'INVALID_TICKET_DESCRIPTION',
      'Description must contain between 10 and 5000 characters',
    );
  }

  if (!TICKET_CATEGORIES.includes(input.category)) {
    throw new AppError(
      400,
      'INVALID_TICKET_CATEGORY',
      'Invalid ticket category',
    );
  }

  const priority = input.priority ?? 'medium';

  if (!TICKET_PRIORITIES.includes(priority)) {
    throw new AppError(
      400,
      'INVALID_TICKET_PRIORITY',
      'Invalid ticket priority',
    );
  }

  const creator = await User.findOne({
    _id: requester.id,
    organizationId: requester.organizationId,
    role: requester.role,
    isActive: true,
  });

  if (!creator) {
    throw new AppError(
      403,
      'TICKET_CREATION_FORBIDDEN',
      'Your account is unavailable or no longer authorized',
    );
  }

  const ticketNumber = await generateTicketNumber(
    new mongoose.Types.ObjectId(requester.organizationId),
  );

  const assignedTo =
    requester.role === 'agent'
      ? creator._id
      : null;

const session = await mongoose.startSession();

let ticket;

try {
  ticket = await session.withTransaction(async () => {
    const [createdTicket] = await Ticket.create(
      [
        {
          ticketNumber,
          organizationId: creator.organizationId,
          title,
          description,
          category: input.category,
          priority,
          status: 'open',
          createdBy: creator._id,
          assignedTo,
          resolvedAt: null,
          closedAt: null,
        },
      ],
      { session },
    );

await recordTicketActivity(
  {
    ticketId: createdTicket._id,
    organizationId: new mongoose.Types.ObjectId(
  creator.organizationId.toString(),
),
    actorId: creator._id,
    type: 'created',
    newValue: ticketNumber,
  },
  session,
);

    return createdTicket;
  });
} finally {
  await session.endSession();
}

if (!ticket) {
  throw new AppError(
    500,
    'TICKET_CREATION_FAILED',
    'Unable to create ticket',
  );
}
  return {
    id: ticket._id.toString(),
    ticketNumber: ticket.ticketNumber,
    title: ticket.title,
    description: ticket.description,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    createdBy: ticket.createdBy.toString(),
    assignedTo: ticket.assignedTo?.toString() ?? null,
    resolvedAt: ticket.resolvedAt,
    closedAt: ticket.closedAt,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}

export async function listTickets(
  input: ListTicketsInput,
  requester: TicketListUser,
) {
  if (
    !mongoose.isValidObjectId(requester.id) ||
    !mongoose.isValidObjectId(requester.organizationId)
  ) {
    throw new AppError(
      400,
      'INVALID_USER_CONTEXT',
      'Invalid authenticated user context',
    );
  }

  if (!['employee', 'agent', 'admin'].includes(requester.role)) {
    throw new AppError(
      403,
      'TICKET_ACCESS_FORBIDDEN',
      'You are not allowed to view tickets',
    );
  }

  const page = input.page ?? 1;
  const limit = input.limit ?? 10;

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new AppError(
      400,
      'INVALID_PAGINATION',
      'Page must be positive and limit must be between 1 and 100',
    );
  }

  if (input.status && !TICKET_STATUSES.includes(input.status)) {
    throw new AppError(
      400,
      'INVALID_TICKET_STATUS',
      'Invalid ticket status',
    );
  }

  if (
    input.priority &&
    !TICKET_PRIORITIES.includes(input.priority)
  ) {
    throw new AppError(
      400,
      'INVALID_TICKET_PRIORITY',
      'Invalid ticket priority',
    );
  }

  if (
    input.category &&
    !TICKET_CATEGORIES.includes(input.category)
  ) {
    throw new AppError(
      400,
      'INVALID_TICKET_CATEGORY',
      'Invalid ticket category',
    );
  }

  const filter: mongoose.FilterQuery<unknown> = {
    organizationId: requester.organizationId,
  };

  if (requester.role === 'employee') {
    filter.createdBy = requester.id;
  } else if (requester.role === 'agent') {
    filter.assignedTo = requester.id;
  }

  if (input.status) {
    filter.status = input.status;
  }

  if (input.priority) {
    filter.priority = input.priority;
  }

  if (input.category) {
    filter.category = input.category;
  }

  const search = input.search?.trim();

  if (search) {
    const escapedSearch = search.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&',
    );

    filter.$or = [
      { ticketNumber: { $regex: escapedSearch, $options: 'i' } },
      { title: { $regex: escapedSearch, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;

  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Ticket.countDocuments(filter),
  ]);

  return {
    tickets: tickets.map((ticket) => ({
      id: ticket._id.toString(),
      ticketNumber: ticket.ticketNumber,
      title: ticket.title,
      description: ticket.description,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status,
      createdBy: ticket.createdBy.toString(),
      assignedTo: ticket.assignedTo?.toString() ?? null,
      resolvedAt: ticket.resolvedAt,
      closedAt: ticket.closedAt,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getTicketById(
  ticketId: string,
  requester: TicketDetailUser,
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
      'You are not allowed to view this ticket',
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

  return {
    id: ticket._id.toString(),
    ticketNumber: ticket.ticketNumber,
    title: ticket.title,
    description: ticket.description,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    createdBy: ticket.createdBy.toString(),
    assignedTo: ticket.assignedTo?.toString() ?? null,
    resolvedAt: ticket.resolvedAt,
    closedAt: ticket.closedAt,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}


export async function assignTicket(
  ticketId: string,
  input: AssignTicketInput,
  requester: TicketAssignmentUser,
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

  if (requester.role !== 'admin') {
    throw new AppError(
      403,
      'TICKET_ASSIGNMENT_FORBIDDEN',
      'Only Admins can assign or unassign tickets',
    );
  }

  // Confirm that the ticket belongs to the Admin's organization.
  const existingTicket = await Ticket.findOne({
    _id: ticketId,
    organizationId: requester.organizationId,
  });

  if (!existingTicket) {
    throw new AppError(
      404,
      'TICKET_NOT_FOUND',
      'Ticket not found',
    );
  }

  // Validate the assignment target when assigning.
  if (input.assignedTo !== null) {
    if (!mongoose.isValidObjectId(input.assignedTo)) {
      throw new AppError(
        400,
        'INVALID_ASSIGNEE_ID',
        'Invalid Agent ID',
      );
    }

    const agent = await User.findOne({
      _id: input.assignedTo,
      organizationId: requester.organizationId,
      role: 'agent',
      isActive: true,
    });

    if (!agent) {
      throw new AppError(
        400,
        'INVALID_ASSIGNMENT_TARGET',
        'Only active Agents in your organization can be assigned',
      );
    }
  }

  const previousAssignee =
    existingTicket.assignedTo?.toString() ?? null;

  // Avoid creating duplicate activity for an unchanged assignment.
  if (previousAssignee === input.assignedTo) {
    return {
      id: existingTicket._id.toString(),
      ticketNumber: existingTicket.ticketNumber,
      title: existingTicket.title,
      description: existingTicket.description,
      category: existingTicket.category,
      priority: existingTicket.priority,
      status: existingTicket.status,
      createdBy: existingTicket.createdBy.toString(),
      assignedTo: previousAssignee,
      resolvedAt: existingTicket.resolvedAt,
      closedAt: existingTicket.closedAt,
      createdAt: existingTicket.createdAt,
      updatedAt: existingTicket.updatedAt,
    };
  }

  const activityType:
    | 'assigned'
    | 'reassigned'
    | 'unassigned' =
    input.assignedTo === null
      ? 'unassigned'
      : previousAssignee === null
        ? 'assigned'
        : 'reassigned';

  const session = await mongoose.startSession();
  let assignmentNotification: Awaited<ReturnType<typeof createNotification>> | null = null;

  try {
    const updatedTicket = await session.withTransaction(async () => {
      const result = await Ticket.findOneAndUpdate(
        {
          _id: ticketId,
          organizationId: requester.organizationId,
          assignedTo: existingTicket.assignedTo,
        },
        {
          $set: {
            assignedTo: input.assignedTo,
          },
        },
        {
          new: true,
          runValidators: true,
          session,
        },
      ).lean();

      if (!result) {
        throw new AppError(
          409,
          'TICKET_ASSIGNMENT_CONFLICT',
          'Ticket assignment changed. Please refresh and try again.',
        );
      }

      await recordTicketActivity(
        {
          ticketId: result._id,
          organizationId: new mongoose.Types.ObjectId(
            requester.organizationId,
          ),
          actorId: new mongoose.Types.ObjectId(requester.id),
          type: activityType,
          previousValue: previousAssignee,
          newValue: input.assignedTo,
        },
        session,
      );
      if (input.assignedTo !== null) {
assignmentNotification = await createNotification(
  {
    organizationId: result.organizationId,
    recipientId: new mongoose.Types.ObjectId(input.assignedTo),
    ticketId: result._id,
    type:
      activityType === 'assigned'
        ? 'ticket_assigned'
        : 'ticket_reassigned',
    title: `Ticket ${activityType}`,
    message: `${result.ticketNumber}: ${result.title}`,
  },
  session,
);
}


      return result;
    });

    if (!updatedTicket) {
      throw new AppError(
        500,
        'TICKET_ASSIGNMENT_FAILED',
        'Unable to update ticket assignment',
      );
    }
    if (assignmentNotification) {
  emitNotification(assignmentNotification);
}

    return {
      id: updatedTicket._id.toString(),
      ticketNumber: updatedTicket.ticketNumber,
      title: updatedTicket.title,
      description: updatedTicket.description,
      category: updatedTicket.category,
      priority: updatedTicket.priority,
      status: updatedTicket.status,
      createdBy: updatedTicket.createdBy.toString(),
      assignedTo: updatedTicket.assignedTo?.toString() ?? null,
      resolvedAt: updatedTicket.resolvedAt,
      closedAt: updatedTicket.closedAt,
      createdAt: updatedTicket.createdAt,
      updatedAt: updatedTicket.updatedAt,
    };
  } finally {
    await session.endSession();
  }
}


export async function updateTicketStatus(
  ticketId: string,
  input: UpdateTicketStatusInput,
  requester: TicketStatusUser,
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

  if (!['admin', 'agent'].includes(requester.role)) {
    throw new AppError(
      403,
      'TICKET_STATUS_UPDATE_FORBIDDEN',
      'You are not allowed to update ticket status',
    );
  }

  if (!TICKET_STATUSES.includes(input.status)) {
    throw new AppError(
      400,
      'INVALID_TICKET_STATUS',
      'Invalid ticket status',
    );
  }

  const filter: mongoose.FilterQuery<unknown> = {
    _id: ticketId,
    organizationId: requester.organizationId,
  };

  if (requester.role === 'agent') {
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

  const allowedTransitions: Record<TicketStatus, TicketStatus[]> = {
    open: ['in_progress'],
    in_progress: ['waiting_for_requester', 'resolved'],
    waiting_for_requester: ['in_progress', 'resolved'],
    resolved: ['closed', 'in_progress'],
    closed: [],
  };

  if (!allowedTransitions[ticket.status].includes(input.status)) {
    throw new AppError(
      400,
      'INVALID_STATUS_TRANSITION',
      `Cannot change ticket status from ${ticket.status} to ${input.status}`,
    );
  }

  const update: {
    status: TicketStatus;
    resolvedAt?: Date | null;
    closedAt?: Date | null;
  } = {
    status: input.status,
  };

  if (input.status === 'resolved') {
    update.resolvedAt = new Date();
  }

  if (input.status === 'in_progress' && ticket.status === 'resolved') {
    update.resolvedAt = null;
  }

  if (input.status === 'closed') {
    update.closedAt = new Date();
  }
  let statusNotification: Awaited<ReturnType<typeof createNotification>> | null = null;
  const session = await mongoose.startSession();

  let updatedTicket;

  try {
    updatedTicket = await session.withTransaction(async () => {
      const result = await Ticket.findOneAndUpdate(
        {
          ...filter,
          status: ticket.status,
        },
        {
          $set: update,
        },
        {
          new: true,
          runValidators: true,
          session,
        },
      ).lean();

      if (!result) {
        throw new AppError(
          409,
          'TICKET_STATUS_CONFLICT',
          'Ticket status changed concurrently. Please refresh and try again.',
        );
      }

      await recordTicketActivity(
        {
          ticketId: result._id,
          organizationId: new mongoose.Types.ObjectId(
            requester.organizationId,
          ),
          actorId: new mongoose.Types.ObjectId(requester.id),
          type: 'status_changed',
          previousValue: ticket.status,
          newValue: input.status,
        },
        session,
      );
      if (result.createdBy.toString() !== requester.id) {
statusNotification = await createNotification(
  {
    organizationId: result.organizationId,
    recipientId: result.createdBy,
    ticketId: result._id,
    type: 'ticket_status_changed',
    title: 'Ticket status updated',
    message: `${result.ticketNumber}: ${ticket.status} -> ${input.status}`,
  },
  session,
);
}

      return result;
    });

    if (!updatedTicket) {
      throw new AppError(
        500,
        'TICKET_STATUS_UPDATE_FAILED',
        'Unable to update ticket status',
      );
    }
    if (statusNotification) {
  emitNotification(statusNotification);
}
  } finally {
    await session.endSession();
  }

  return {
    id: updatedTicket._id.toString(),
    ticketNumber: updatedTicket.ticketNumber,
    title: updatedTicket.title,
    description: updatedTicket.description,
    category: updatedTicket.category,
    priority: updatedTicket.priority,
    status: updatedTicket.status,
    createdBy: updatedTicket.createdBy.toString(),
    assignedTo: updatedTicket.assignedTo?.toString() ?? null,
    resolvedAt: updatedTicket.resolvedAt,
    closedAt: updatedTicket.closedAt,
    createdAt: updatedTicket.createdAt,
    updatedAt: updatedTicket.updatedAt,
  };
}

