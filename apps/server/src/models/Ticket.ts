
import { Schema, model, Types } from 'mongoose';

export const TICKET_CATEGORIES = [
  'hardware',
  'software',
  'network',
  'access',
  'email',
  'other',
] as const;

export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_PRIORITIES = [
  'low',
  'medium',
  'high',
  'urgent',
] as const;

export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_STATUSES = [
  'open',
  'in_progress',
  'waiting_for_requester',
  'resolved',
  'closed',
] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export interface ITicket {
  ticketNumber: string;
  organizationId: Types.ObjectId;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  createdBy: Types.ObjectId;
  assignedTo: Types.ObjectId | null;
  resolvedAt: Date | null;
    createdAt?: Date;
  updatedAt?: Date;
  closedAt: Date | null;
}

const ticketSchema = new Schema<ITicket>(
  {
    ticketNumber: {
      type: String,
      required: true,
      trim: true,
      match: /^SF-\d{6,}$/,
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: TICKET_CATEGORIES,
      required: true,
    },
    priority: {
      type: String,
      enum: TICKET_PRIORITIES,
      default: 'medium',
      required: true,
    },
    status: {
      type: String,
      enum: TICKET_STATUSES,
      default: 'open',
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

ticketSchema.index(
  { organizationId: 1, ticketNumber: 1 },
  { unique: true },
);

ticketSchema.index({
  organizationId: 1,
  createdBy: 1,
  createdAt: -1,
});

ticketSchema.index({
  organizationId: 1,
  assignedTo: 1,
  status: 1,
  createdAt: -1,
});

ticketSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

export const Ticket = model<ITicket>('Ticket', ticketSchema);
