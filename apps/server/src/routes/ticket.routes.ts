
import { Router } from 'express';
import {
  createTicketHandler,
  listTicketsHandler,
  getTicketByIdHandler,
  assignTicketHandler,
  updateTicketStatusHandler,
  createTicketCommentHandler,
  listTicketCommentsHandler,
  getTicketActivityHandler,
} from '../controllers/ticket.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

// All ticket operations require authentication.
router.use(authenticate);

// List tickets visible to the authenticated user.
router.get('/', listTicketsHandler);

// Create a ticket.
router.post('/', createTicketHandler);

// Get a ticket by ID.
router.get('/:ticketId', getTicketByIdHandler);


router.patch('/:ticketId/assignment', assignTicketHandler);

router.patch('/:ticketId/status', updateTicketStatusHandler);

// Add a comment to a ticket.
router.post('/:ticketId/comments', createTicketCommentHandler);

// Retrieve comments for a ticket.
router.get('/:ticketId/comments', listTicketCommentsHandler);

// Retrieve the audit history of a ticket.
router.get('/:ticketId/activity', getTicketActivityHandler);
export default router;
