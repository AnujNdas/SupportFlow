
import type { RequestHandler } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { passwordSchema } from '../utils/password-validation.js';
import {
  createInvitation,
  acceptInvitation,
  revokeInvitation,
  listOrganizationInvitations,
} from '../services/invitation.service.js';
import { sendInvitationEmail } from '../services/email.service.js';
import { AppError } from '../utils/app-error.js';
const createInvitationSchema = z
  .object({
    email: z.string().trim().email().max(254),
    role: z.enum(['employee', 'agent']),
  })
  .strict();


export const createInvitationHandler: RequestHandler = async (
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

  const parsed = createInvitationSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Please provide a valid email address and invitation role',
    );
  }

  const isDevelopment = env.NODE_ENV === 'development';

  const sender = isDevelopment
    ? async () => ({ id: 'local-development' })
    : sendInvitationEmail;

  const result = await createInvitation(
    {
      organizationId: req.user.organizationId,
      invitedBy: req.user.id,
      email: parsed.data.email,
      role: parsed.data.role,
    },
    sender,
  );

  const invitationUrl = isDevelopment
    ? new URL('/accept-invitation', env.APP_URL)
    : undefined;

  if (invitationUrl) {
    invitationUrl.searchParams.set('token', result.token);
  }

  res.status(result.resent ? 200 : 201).json({
    success: true,
    message: isDevelopment
      ? 'Development invitation created successfully'
      : result.resent
        ? 'Invitation resent successfully'
        : 'Invitation sent successfully',
    data: {
      id: result.id,
      email: result.email,
      role: result.role,
      expiresAt: result.expiresAt,
      resent: result.resent,
      ...(invitationUrl
        ? { invitationUrl: invitationUrl.toString() }
        : {}),
    },
  });
};



export const revokeInvitationHandler: RequestHandler = async (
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

  const invitationId = req.params.invitationId;

  if (typeof invitationId !== 'string') {
    throw new AppError(
      400,
      'INVALID_INVITATION_ID',
      'A valid invitation ID is required',
    );
  }

  const result = await revokeInvitation({
    invitationId,
    organizationId: req.user.organizationId,
  });

  res.status(200).json({
    success: true,
    message: 'Invitation revoked successfully',
    data: result,
  });
};


const acceptInvitationSchema = z
  .object({
    token: z.string().trim().regex(/^[a-f0-9]{64}$/i),
    name: z.string().trim().min(2).max(100),
    password: passwordSchema,
  })
  .strict();

export const acceptInvitationHandler: RequestHandler = async (
  req,
  res,
) => {
  const parsed = acceptInvitationSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid invitation acceptance details',
    );
  }

  const result = await acceptInvitation(parsed.data);

  res.status(201).json({
    success: true,
    message: 'Invitation accepted successfully. You can now log in.',
    data: {
      user: result.user,
    },
  });
};

export const getOrganizationInvitationsHandler: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }

    const invitations = await listOrganizationInvitations(
      req.user.organizationId,
    );

    res.status(200).json({
      success: true,
      data: invitations,
    });
  } catch (error) {
    next(error);
  }
};
