
import { Schema, model } from 'mongoose';

export type UserRole = 'employee' | 'agent' | 'admin';

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  organizationId: Schema.Types.ObjectId;
  role: UserRole;
  isActive: boolean;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    role: {
      type: String,
      enum: ['employee', 'agent', 'admin'],
      default: 'employee',
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

userSchema.index(
  { organizationId: 1, email: 1 },
  { unique: true },
);

export const User = model<IUser>('User', userSchema);
