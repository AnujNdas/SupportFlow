
import { Schema, model, Types } from 'mongoose';

export interface ITicketCounter {
  organizationId: Types.ObjectId;
  sequence: number;
}

const ticketCounterSchema = new Schema<ITicketCounter>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    sequence: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  {
    versionKey: false,
  },
);

ticketCounterSchema.index(
  { organizationId: 1 },
  { unique: true },
);

export const TicketCounter = model<ITicketCounter>(
  'TicketCounter',
  ticketCounterSchema,
);
