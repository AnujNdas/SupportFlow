import { Schema, model, Types } from 'mongoose';

export type OrganizationStatus = 'active' | 'suspended';

export interface IOrganization {
  name: string;
  slug: string;
  ownerId: Types.ObjectId;
  status: OrganizationStatus;
  settings: {
    timezone: string;
  };
}
const organizationSchema = new Schema<IOrganization>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      maxlength: 100,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      required: true,
    },
    settings: {
      timezone: {
        type: String,
        default: 'Asia/Kolkata',
        required: true,
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

organizationSchema.index({ ownerId: 1 });

export const Organization = model<IOrganization>(
  'Organization',
  organizationSchema,
);
