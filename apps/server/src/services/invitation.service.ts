
import { createHash, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { Organization } from '../models/Organization.js';
import bcrypt from 'bcryptjs';
import {
  Invitation,
  type InvitationRole,
} from '../models/Invitation.js';

import { User } from '../models/User.js';
import { AppError } from '../utils/app-error.js';

const INVITATION_EXPIRY_HOURS = 72;

interface CreateInvitationInput {
  organizationId: string;
  invitedBy: string;
  email: string;
  role: InvitationRole;
}
interface AcceptInvitationInput {
  token: string;
  name: string;
  password: string;
}
interface InvitationResult {
  id: string;
  email: string;
  role: InvitationRole;
  token: string;
  expiresAt: Date;
  resent: boolean;
}
type InvitationEmailSender = (input: {
  email: string;
  organizationName: string;
  inviterName: string;
  role: InvitationRole;
  token: string;
  expiresAt: Date;
}) => Promise<{ id: string }>;


function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

export async function createInvitation(
  input: CreateInvitationInput,
  sendEmail: InvitationEmailSender,
): Promise<InvitationResult> {
  const email = input.email.trim().toLowerCase();

  if (
    !mongoose.isValidObjectId(input.organizationId) ||
    !mongoose.isValidObjectId(input.invitedBy)
  ) {
    throw new AppError(
      400,
      'INVALID_INVITATION_CONTEXT',
      'Invalid organization or inviter',
    );
  }

// Verify that the organization exists and is active.
const organization = await Organization.findOne({
  _id: input.organizationId,
  status: 'active',
});

if (!organization) {
  throw new AppError(
    403,
    'ORGANIZATION_UNAVAILABLE',
    'This organization is unavailable',
  );
}

// Verify that the inviter is an active Admin
// belonging to this organization.
const inviter = await User.findOne({
  _id: input.invitedBy,
  organizationId: input.organizationId,
  role: 'admin',
  isActive: true,
});

if (!inviter) {
  throw new AppError(
    403,
    'INVITATION_FORBIDDEN',
    'Only an active organization admin can invite members',
  );
}

// Only employee and agent invitations are permitted.
if (input.role !== 'employee' && input.role !== 'agent') {
  throw new AppError(
    400,
    'INVALID_INVITATION_ROLE',
    'Only employee and agent invitations are allowed',
  );
}

// Prevent inviting someone who is already a member.
const existingMember = await User.exists({
  organizationId: input.organizationId,
  email,
});
  if (existingMember) {
    throw new AppError(
      409,
      'USER_ALREADY_EXISTS',
      'This person is already a member of your organization',
    );
  }

  const token = randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);

  const expiresAt = new Date(
    Date.now() + INVITATION_EXPIRY_HOURS * 60 * 60 * 1000,
  );



  try {
        // Deliver the invitation before changing the database.
  await sendEmail({
    email,
    organizationName: organization.name,
    inviterName: inviter.name,
    role: input.role,
    token,
    expiresAt,
  });
    const existingInvitation = await Invitation.findOne({
      organizationId: input.organizationId,
      email,
      status: 'pending',
    });

    if (existingInvitation) {
      // Replace the previous token and reset expiration.
      existingInvitation.tokenHash = tokenHash;
      existingInvitation.role = input.role;
      existingInvitation.invitedBy = new mongoose.Types.ObjectId(
        input.invitedBy,
      );
      existingInvitation.expiresAt = expiresAt;

      await existingInvitation.save();

      return {
        id: existingInvitation._id.toString(),
        email: existingInvitation.email,
        role: existingInvitation.role,
        token,
        expiresAt,
        resent: true,
      };
    }

    const invitation = await Invitation.create({
      organizationId: new mongoose.Types.ObjectId(
        input.organizationId,
      ),
      email,
      role: input.role,
      tokenHash,
      invitedBy: new mongoose.Types.ObjectId(input.invitedBy),
      status: 'pending',
      expiresAt,
      acceptedAt: null,
      revokedAt: null,
    });

    return {
      id: invitation._id.toString(),
      email: invitation.email,
      role: invitation.role,
      token,
      expiresAt,
      resent: false,
    };
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }

    if (isDuplicateKeyError(error)) {
      throw new AppError(
        409,
        'INVITATION_CONFLICT',
        'A pending invitation already exists. Please retry the request.',
      );
    }

    throw error;
  }
}



export async function revokeInvitation(input: {
  invitationId: string;
  organizationId: string;
}): Promise<{ id: string; revokedAt: Date }> {
  if (
    !mongoose.isValidObjectId(input.invitationId) ||
    !mongoose.isValidObjectId(input.organizationId)
  ) {
    throw new AppError(
      404,
      'INVITATION_NOT_FOUND',
      'Pending invitation was not found',
    );
  }

  const revokedAt = new Date();

  // Atomic update: only a pending invitation in this organization
  // can be revoked.
  const invitation = await Invitation.findOneAndUpdate(
    {
      _id: input.invitationId,
      organizationId: input.organizationId,
      status: 'pending',
    },
    {
      $set: {
        status: 'revoked',
        revokedAt,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!invitation) {
    throw new AppError(
      404,
      'INVITATION_NOT_FOUND',
      'Pending invitation was not found',
    );
  }

  return {
    id: invitation._id.toString(),
    revokedAt: invitation.revokedAt!,
  };
}



export async function acceptInvitation(
  input: AcceptInvitationInput,
): Promise<{
  user: {
    id: string;
    name: string;
    email: string;
    organizationId: string;
    role: InvitationRole;
  };
}> {
  const token = input.token.trim();

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    throw new AppError(
      400,
      'INVALID_INVITATION_TOKEN',
      'Invalid invitation token',
    );
  }

  const tokenHash = hashToken(token);
  const name = input.name.trim();
 const passwordHash = await bcrypt.hash(input.password, 12);

const session = await mongoose.startSession();

  let result:
    | {
        user: {
          id: string;
          name: string;
          email: string;
          organizationId: string;
          role: InvitationRole;
        };
      }
    | undefined;

  try {
    await session.withTransaction(async () => {
      const now = new Date();
      const invitation = await Invitation.findOne({
        tokenHash,
        status: 'pending',
        expiresAt: { $gt: now },
      }).session(session);

      if (!invitation) {
        throw new AppError(
          400,
          'INVALID_OR_EXPIRED_INVITATION',
          'This invitation is invalid, expired, or has already been used',
        );
      }

      const organization = await Organization.findOne({
        _id: invitation.organizationId,
        status: 'active',
      }).session(session);

      if (!organization) {
        throw new AppError(
          403,
          'ORGANIZATION_UNAVAILABLE',
          'This organization is unavailable',
        );
      }

      const existingMember = await User.findOne({
        organizationId: invitation.organizationId,
        email: invitation.email,
      }).session(session);

      if (existingMember) {
        throw new AppError(
          409,
          'USER_ALREADY_EXISTS',
          'This person is already a member of the organization',
        );
      }

      const user = new User({
        name,
        email: invitation.email,
        passwordHash,
        organizationId: invitation.organizationId,
        role: invitation.role,
        isActive: true,
      });

      await user.save({ session });

      invitation.status = 'accepted';
      invitation.acceptedAt = now;

      await invitation.save({ session });

result = {
  user: {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    organizationId: invitation.organizationId.toString(),
    role: invitation.role,
  },
};
    });
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }

    if (isDuplicateKeyError(error)) {
      throw new AppError(
        409,
        'INVITATION_CONFLICT',
        'This invitation could not be accepted because the account already exists',
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }

  if (!result) {
    throw new AppError(
      500,
      'INVITATION_ACCEPTANCE_FAILED',
      'Invitation acceptance could not be completed',
    );
  }

  return result;
}

export async function listOrganizationInvitations(organizationId: string) {
  if (!mongoose.isValidObjectId(organizationId)) {
    throw new AppError(
      400,
      'INVALID_ORGANIZATION_ID',
      'Invalid organization',
    );
  }

  const invitations = await Invitation.find({ organizationId })
    .select('_id email role status expiresAt acceptedAt revokedAt createdAt')
    .sort({ createdAt: -1 })
    .lean();

  const now = new Date();

  return invitations.map((invitation) => ({
    id: invitation._id.toString(),
    email: invitation.email,
    role: invitation.role,
    status: invitation.status,
    isExpired:
      invitation.status === 'pending' &&
      invitation.expiresAt <= now,
    expiresAt: invitation.expiresAt,
    acceptedAt: invitation.acceptedAt,
    revokedAt: invitation.revokedAt,
    createdAt: invitation.createdAt,
  }));
}