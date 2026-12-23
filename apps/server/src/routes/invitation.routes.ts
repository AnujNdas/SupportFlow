import { Router } from 'express';

import {
  acceptInvitationHandler,
  createInvitationHandler,
  revokeInvitationHandler,
  getOrganizationInvitationsHandler,
} from '../controllers/invitation.controller.js';

import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/require-role.js';

const router = Router();

// Public: the invitation token authorizes acceptance.
router.post('/accept', acceptInvitationHandler);

// Protected: only organization admins can send invitations.
router.post(
  '/',
  authenticate,
  requireRole('admin'),
  createInvitationHandler,
);

// Protected: only organization admins can revoke invitations.
// Protected: only organization admins can revoke invitations.
router.delete(
  '/:invitationId',
  authenticate,
  requireRole('admin'),
  revokeInvitationHandler,
);

router.get(
  '/',
  authenticate,
  requireRole('admin'),
  getOrganizationInvitationsHandler,
);
export default router;
