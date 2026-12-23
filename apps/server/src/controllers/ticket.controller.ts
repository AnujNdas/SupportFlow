
import type { RequestHandler } from 'express';
import { z } from 'zod';
import {
  createTicketComment,
  listTicketComments,
} from '../services/ticket-comment.service.js';
import {
  createTicket,
  listTickets,
  getTicketById,
  assignTicket,
  updateTicketStatus,
} from '../services/ticket.service.js';
import { getTicketActivity } from '../services/ticket-activity.service.js';
import { AppError } from '../utils/app-error.js';
const createTicketSchema = z
  .object({
    title: z.string().trim().min(5).max(150),
    description: z.string().trim().min(10).max(5000),
    category: z.enum([
      'hardware',
      'software',
      'network',
      'access',
      'email',
      'other',
    ]),
    priority: z
      .enum(['low', 'medium', 'high', 'urgent'])
      .optional(),
  })
  .strict();
const listTicketsSchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    status: z
      .enum([
        'open',
        'in_progress',
        'waiting_for_requester',
        'resolved',
        'closed',
      ])
      .optional(),
    priority: z
      .enum(['low', 'medium', 'high', 'urgent'])
      .optional(),
    category: z
      .enum([
        'hardware',
        'software',
        'network',
        'access',
        'email',
        'other',
      ])
      .optional(),
    search: z.string().trim().max(100).optional(),
  })
  .strict();

const assignTicketSchema = z
  .object({
    assignedTo: z.string().trim().min(1).nullable(),
  })
  .strict();

const updateTicketStatusSchema = z
  .object({
    status: z.enum([
      'open',
      'in_progress',
      'waiting_for_requester',
      'resolved',
      'closed',
    ]),
  })
  .strict();

  const createTicketCommentSchema = z
  .object({
    body: z.string().trim().min(1).max(5000),
  })
  .strict();

export const createTicketHandler: RequestHandler = async (
  req,
  res,
) => {
  if (!req.user) {
    throw new AppError(
      401,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required',
    );
  }

  const parsed = createTicketSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid ticket details',
    );
  }

  const result = await createTicket(parsed.data, {
    id: req.user.id,
    organizationId: req.user.organizationId,
    role: req.user.role,
    isActive: req.user.isActive,
  });

  res.status(201).json({
    success: true,
    message: 'Ticket created successfully',
    data: {
      ticket: result,
    },
  });
};


export const listTicketsHandler: RequestHandler = async (
  req,
  res,
) => {
  if (!req.user) {
    throw new AppError(
      401,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required',
    );
  }

  const parsed = listTicketsSchema.safeParse(req.query);

  if (!parsed.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid ticket filters',
    );
  }

  const result = await listTickets(parsed.data, {
    id: req.user.id,
    organizationId: req.user.organizationId,
    role: req.user.role,
  });

  res.status(200).json({
    success: true,
    message: 'Tickets retrieved successfully',
    data: result,
  });
};

export const getTicketByIdHandler: RequestHandler = async (
  req,
  res,
) => {
  if (!req.user) {
    throw new AppError(
      401,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required',
    );
  }

const ticketId = req.params.ticketId;

if (typeof ticketId !== 'string') {
  throw new AppError(
    400,
    'INVALID_TICKET_ID',
    'Invalid ticket ID',
  );
}

const result = await getTicketById(ticketId, {
    id: req.user.id,
    organizationId: req.user.organizationId,
    role: req.user.role,
  });

  res.status(200).json({
    success: true,
    message: 'Ticket retrieved successfully',
    data: {
      ticket: result,
    },
  });
};


export const assignTicketHandler: RequestHandler = async (
  req,
  res,
) => {
  if (!req.user) {
    throw new AppError(
      401,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required',
    );
  }

  const ticketId = req.params.ticketId;

  if (typeof ticketId !== 'string') {
    throw new AppError(
      400,
      'INVALID_TICKET_ID',
      'Invalid ticket ID',
    );
  }

  const parsed = assignTicketSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid assignment details',
    );
  }

  const result = await assignTicket(ticketId, parsed.data, {
    id: req.user.id,
    organizationId: req.user.organizationId,
    role: req.user.role,
  });

  res.status(200).json({
    success: true,
    message: 'Ticket assignment updated successfully',
    data: {
      ticket: result,
    },
  });
};



export const updateTicketStatusHandler: RequestHandler = async (
  req,
  res,
) => {
  if (!req.user) {
    throw new AppError(
      401,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required',
    );
  }

  const ticketId = req.params.ticketId;

  if (typeof ticketId !== 'string') {
    throw new AppError(
      400,
      'INVALID_TICKET_ID',
      'Invalid ticket ID',
    );
  }

  const parsed = updateTicketStatusSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid status details',
    );
  }

  const result = await updateTicketStatus(ticketId, parsed.data, {
    id: req.user.id,
    organizationId: req.user.organizationId,
    role: req.user.role,
  });

  res.status(200).json({
    success: true,
    message: 'Ticket status updated successfully',
    data: {
      ticket: result,
    },
  });
};


export const createTicketCommentHandler: RequestHandler = async (
  req,
  res,
) => {
  if (!req.user) {
    throw new AppError(
      401,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required',
    );
  }

  const ticketId = req.params.ticketId;

  if (typeof ticketId !== 'string') {
    throw new AppError(
      400,
      'INVALID_TICKET_ID',
      'Invalid ticket ID',
    );
  }

  const parsed = createTicketCommentSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid comment',
    );
  }

  const result = await createTicketComment(ticketId, parsed.data, {
    id: req.user.id,
    organizationId: req.user.organizationId,
    role: req.user.role,
  });

  res.status(201).json({
    success: true,
    message: 'Comment added successfully',
    data: {
      comment: result,
    },
  });
};

export const listTicketCommentsHandler: RequestHandler = async (
  req,
  res,
) => {
  if (!req.user) {
    throw new AppError(
      401,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required',
    );
  }

  const ticketId = req.params.ticketId;

  if (typeof ticketId !== 'string') {
    throw new AppError(
      400,
      'INVALID_TICKET_ID',
      'Invalid ticket ID',
    );
  }

  const result = await listTicketComments(ticketId, {
    id: req.user.id,
    organizationId: req.user.organizationId,
    role: req.user.role,
  });

  res.status(200).json({
    success: true,
    message: 'Comments retrieved successfully',
    data: {
      comments: result,
    },
  });
};

export const getTicketActivityHandler: RequestHandler = async (
  req,
  res,
) => {
  if (!req.user) {
    throw new AppError(
      401,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required',
    );
  }

  const ticketId = req.params.ticketId;

  if (typeof ticketId !== 'string') {
    throw new AppError(
      400,
      'INVALID_TICKET_ID',
      'Invalid ticket ID',
    );
  }

  const result = await getTicketActivity(ticketId, {
    id: req.user.id,
    organizationId: req.user.organizationId,
    role: req.user.role,
  });

  res.status(200).json({
    success: true,
    message: 'Ticket activity retrieved successfully',
    data: {
      activities: result,
    },
  });
};