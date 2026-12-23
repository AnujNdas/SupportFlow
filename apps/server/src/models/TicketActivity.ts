import { Schema, model, Types } from 'mongoose';

export const TICKET_ACTIVITY_TYPES = [
  'created',
  'assigned',
  'reassigned',
  'unassigned',
  'status_changed',
] as const;

export type TicketActivityType =
  (typeof TICKET_ACTIVITY_TYPES)[number];

export interface ITicketActivity {
  ticketId: Types.ObjectId;
  organizationId: Types.ObjectId;
  actorId: Types.ObjectId;
  type: TicketActivityType;
  previousValue: string | null;
  newValue: string | null;
  createdAt?: Date;
}

const ticketActivitySchema = new Schema<ITicketActivity>(
  {
    ticketId: {
      type: Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: TICKET_ACTIVITY_TYPES,
      required: true,
    },
    previousValue: {
      type: String,
      default: null,
    },
    newValue: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

ticketActivitySchema.index({
  organizationId: 1,
  ticketId: 1,
  createdAt: 1,
  _id: 1,
});

export const TicketActivity = model<ITicketActivity>(
  'TicketActivity',
  ticketActivitySchema,
);