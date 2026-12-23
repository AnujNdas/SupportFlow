
import { Schema, model, Types } from 'mongoose';

export type InvitationRole = 'employee' | 'agent';

export type InvitationStatus = 'pending' | 'accepted' | 'revoked';

export interface IInvitation {
  organizationId: Types.ObjectId;
  email: string;
  role: InvitationRole;
  tokenHash: string;
  invitedBy: Types.ObjectId;
  status: InvitationStatus;
  expiresAt: Date;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const invitationSchema = new Schema<IInvitation>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    role: {
      type: String,
      enum: ['employee', 'agent'],
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'revoked'],
      default: 'pending',
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Only one pending invitation per email in each organization.
invitationSchema.index(
  { organizationId: 1, email: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: 'pending',
    },
  },
);

// Support organization invitation listing and filtering.
invitationSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

export const Invitation = model<IInvitation>(
  'Invitation',
  invitationSchema,
);
