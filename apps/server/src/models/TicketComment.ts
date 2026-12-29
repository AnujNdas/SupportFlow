import { Schema, model, Types } from 'mongoose';

export interface ITicketComment {
  ticketId: Types.ObjectId;
  organizationId: Types.ObjectId;
  authorId: Types.ObjectId;
  body: string;
  createdAt?: Date;
}

const ticketCommentSchema = new Schema<ITicketComment>(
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
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 5000,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

ticketCommentSchema.index({
  organizationId: 1,
  ticketId: 1,
  createdAt: 1,
  _id: 1,
});

export const TicketComment = model<ITicketComment>(
  'TicketComment',
  ticketCommentSchema,
);
