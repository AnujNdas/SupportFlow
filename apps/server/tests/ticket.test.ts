
import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import {
  createTicketComment,
  listTicketComments,
} from '../src/services/ticket-comment.service.js';

import { getTicketActivity } from '../src/services/ticket-activity.service.js';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import {
  connectDatabase,
  disconnectDatabase,
} from '../src/config/database.js';

import { Organization } from '../src/models/Organization.js';
import { User, type UserRole } from '../src/models/User.js';
import { Ticket } from '../src/models/Ticket.js';
import { TicketCounter } from '../src/models/TicketCounter.js';
import { TicketComment } from '../src/models/TicketComment.js';
import { TicketActivity } from '../src/models/TicketActivity.js';
import {
  createTicket,
  listTickets,
  assignTicket,
  updateTicketStatus,
} from '../src/services/ticket.service.js';

describe('Ticket Creation Service', () => {
  beforeAll(async () => {
    await connectDatabase();

    if (mongoose.connection.name !== 'supportflow_test') {
      throw new Error(
        'Safety check failed: tests are not connected to supportflow_test',
      );
    }

    await Organization.init();
    await User.init();
    await Ticket.init();
    await TicketCounter.init();
    await TicketComment.init();
    await TicketActivity.init();
  });

  beforeEach(async () => {
    await Ticket.deleteMany({});
    await TicketCounter.deleteMany({});
    await User.deleteMany({});
    await Organization.deleteMany({});
    await TicketComment.deleteMany({});
    await TicketActivity.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  async function createTestOrganization(name: string, slug: string) {
    const ownerId = new mongoose.Types.ObjectId();

    return Organization.create({
      name,
      slug,
      ownerId,
      status: 'active',
      settings: {
        timezone: 'Asia/Kolkata',
      },
    });
  }

  async function createTestUser(
    organizationId: mongoose.Types.ObjectId,
    role: UserRole,
    email: string,
  ) {
    const passwordHash = await bcrypt.hash(
      'SupportFlow@123',
      10,
    );

    return User.create({
      name: `Test ${role}`,
      email,
      passwordHash,
      organizationId,
      role,
      isActive: true,
    });
  }

  const validTicketInput = {
    title: 'Laptop is not working',
    description: 'My laptop is not starting after the latest update.',
    category: 'hardware' as const,
    priority: 'high' as const,
  };

  it('creates an Employee ticket as unassigned', async () => {
    const organization = await createTestOrganization(
      'Employee Test Org',
      'employee-test-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'employee@supportflow.local',
    );

    const result = await createTicket(validTicketInput, {
      id: employee._id.toString(),
      organizationId: organization._id.toString(),
      role: 'employee',
      isActive: true,
    });

    expect(result.ticketNumber).toBe('SF-000001');
    expect(result.status).toBe('open');
    expect(result.priority).toBe('high');
    expect(result.createdBy).toBe(employee._id.toString());
    expect(result.assignedTo).toBeNull();
  });

  it('automatically assigns an Agent-created ticket to its creator', async () => {
    const organization = await createTestOrganization(
      'Agent Test Org',
      'agent-test-org',
    );

    const agent = await createTestUser(
      organization._id,
      'agent',
      'agent@supportflow.local',
    );

    const result = await createTicket(validTicketInput, {
      id: agent._id.toString(),
      organizationId: organization._id.toString(),
      role: 'agent',
      isActive: true,
    });

    expect(result.assignedTo).toBe(agent._id.toString());
    expect(result.createdBy).toBe(agent._id.toString());
  });

  it('creates an Admin ticket as unassigned', async () => {
    const organization = await createTestOrganization(
      'Admin Test Org',
      'admin-test-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'admin@supportflow.local',
    );

    const result = await createTicket(validTicketInput, {
      id: admin._id.toString(),
      organizationId: organization._id.toString(),
      role: 'admin',
      isActive: true,
    });

    expect(result.assignedTo).toBeNull();
    expect(result.status).toBe('open');
  });

  it('rejects a title shorter than five characters', async () => {
    const organization = await createTestOrganization(
      'Validation Test Org',
      'validation-test-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'validation@supportflow.local',
    );

    await expect(
      createTicket(
        { ...validTicketInput, title: 'Bug' },
        {
          id: employee._id.toString(),
          organizationId: organization._id.toString(),
          role: 'employee',
          isActive: true,
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_TICKET_TITLE',
    });
  });

  it('rejects an invalid category', async () => {
    const organization = await createTestOrganization(
      'Category Test Org',
      'category-test-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'category@supportflow.local',
    );

    await expect(
      createTicket(
        { ...validTicketInput, category: 'unknown' as never },
        {
          id: employee._id.toString(),
          organizationId: organization._id.toString(),
          role: 'employee',
          isActive: true,
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_TICKET_CATEGORY',
    });
  });

  it('rejects a user whose authenticated organization does not match their membership', async () => {
    const organizationA = await createTestOrganization(
      'Organization A',
      'ticket-org-a',
    );

    const organizationB = await createTestOrganization(
      'Organization B',
      'ticket-org-b',
    );

    const employee = await createTestUser(
      organizationA._id,
      'employee',
      'cross-tenant@supportflow.local',
    );

    await expect(
      createTicket(validTicketInput, {
        id: employee._id.toString(),
        organizationId: organizationB._id.toString(),
        role: 'employee',
        isActive: true,
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'TICKET_CREATION_FORBIDDEN',
    });

    expect(await Ticket.countDocuments({})).toBe(0);
  });

    async function createTestTicket(
    organizationId: mongoose.Types.ObjectId,
    createdBy: mongoose.Types.ObjectId,
    ticketNumber: string,
    options: {
      assignedTo?: mongoose.Types.ObjectId | null;
      title?: string;
      category?: 'hardware' | 'software' | 'network' | 'access' | 'email' | 'other';
      priority?: 'low' | 'medium' | 'high' | 'urgent';
      status?: 'open' | 'in_progress' | 'waiting_for_requester' | 'resolved' | 'closed';
    } = {},
  ) {
    return Ticket.create({
      ticketNumber,
      organizationId,
      title: options.title ?? 'Laptop is not working',
      description: 'My laptop is not starting after the latest update.',
      category: options.category ?? 'hardware',
      priority: options.priority ?? 'medium',
      status: options.status ?? 'open',
      createdBy,
      assignedTo: options.assignedTo ?? null,
      resolvedAt: null,
      closedAt: null,
    });
  }

    it('returns only tickets created by the Employee', async () => {
    const organization = await createTestOrganization(
      'Employee Listing Org',
      'employee-listing-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'listing-employee@supportflow.local',
    );

    const anotherEmployee = await createTestUser(
      organization._id,
      'employee',
      'another-employee@supportflow.local',
    );

    await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    await createTestTicket(
      organization._id,
      anotherEmployee._id,
      'SF-000002',
    );

    const result = await listTickets(
      {},
      {
        id: employee._id.toString(),
        organizationId: organization._id.toString(),
        role: 'employee',
      },
    );

    expect(result.tickets).toHaveLength(1);
    expect(result.tickets[0].ticketNumber).toBe('SF-000001');
    expect(result.tickets[0].createdBy).toBe(employee._id.toString());
  });

    it('returns only tickets assigned to the Agent', async () => {
    const organization = await createTestOrganization(
      'Agent Listing Org',
      'agent-listing-org',
    );

    const agent = await createTestUser(
      organization._id,
      'agent',
      'listing-agent@supportflow.local',
    );

    const anotherAgent = await createTestUser(
      organization._id,
      'agent',
      'another-agent@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'agent-ticket-employee@supportflow.local',
    );

    await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
      { assignedTo: agent._id },
    );

    await createTestTicket(
      organization._id,
      employee._id,
      'SF-000002',
      { assignedTo: anotherAgent._id },
    );

    await createTestTicket(
      organization._id,
      employee._id,
      'SF-000003',
    );

    const result = await listTickets(
      {},
      {
        id: agent._id.toString(),
        organizationId: organization._id.toString(),
        role: 'agent',
      },
    );

    expect(result.tickets).toHaveLength(1);
    expect(result.tickets[0].ticketNumber).toBe('SF-000001');
    expect(result.tickets[0].assignedTo).toBe(agent._id.toString());
  });

    it('allows Admins to see all tickets in their organization only', async () => {
    const organizationA = await createTestOrganization(
      'Admin Listing Org A',
      'admin-listing-org-a',
    );

    const organizationB = await createTestOrganization(
      'Admin Listing Org B',
      'admin-listing-org-b',
    );

    const admin = await createTestUser(
      organizationA._id,
      'admin',
      'listing-admin@supportflow.local',
    );

    const employeeA = await createTestUser(
      organizationA._id,
      'employee',
      'listing-employee-a@supportflow.local',
    );

    const employeeB = await createTestUser(
      organizationB._id,
      'employee',
      'listing-employee-b@supportflow.local',
    );

    await createTestTicket(
      organizationA._id,
      employeeA._id,
      'SF-000001',
    );

    await createTestTicket(
      organizationA._id,
      employeeA._id,
      'SF-000002',
    );

    await createTestTicket(
      organizationB._id,
      employeeB._id,
      'SF-000001',
    );

    const result = await listTickets(
      {},
      {
        id: admin._id.toString(),
        organizationId: organizationA._id.toString(),
        role: 'admin',
      },
    );

    expect(result.tickets).toHaveLength(2);
    expect(result.tickets.map((ticket) => ticket.ticketNumber)).toEqual(
      expect.arrayContaining(['SF-000001', 'SF-000002']),
    );
    expect(result.pagination.total).toBe(2);
  });

    it('filters tickets by status, priority, and category', async () => {
    const organization = await createTestOrganization(
      'Ticket Filter Org',
      'ticket-filter-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'filter-admin@supportflow.local',
    );

    await createTestTicket(
      organization._id,
      admin._id,
      'SF-000001',
      {
        status: 'open',
        priority: 'high',
        category: 'hardware',
      },
    );

    await createTestTicket(
      organization._id,
      admin._id,
      'SF-000002',
      {
        status: 'resolved',
        priority: 'low',
        category: 'software',
      },
    );

    const result = await listTickets(
      {
        status: 'open',
        priority: 'high',
        category: 'hardware',
      },
      {
        id: admin._id.toString(),
        organizationId: organization._id.toString(),
        role: 'admin',
      },
    );

    expect(result.tickets).toHaveLength(1);
    expect(result.tickets[0].ticketNumber).toBe('SF-000001');
  });

  it('searches tickets by ticket number and title', async () => {
    const organization = await createTestOrganization(
      'Ticket Search Org',
      'ticket-search-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'search-admin@supportflow.local',
    );

    await createTestTicket(
      organization._id,
      admin._id,
      'SF-000001',
      { title: 'Laptop display failure' },
    );

    await createTestTicket(
      organization._id,
      admin._id,
      'SF-000002',
      { title: 'Network connection problem' },
    );

    const result = await listTickets(
      {
        search: 'Laptop',
      },
      {
        id: admin._id.toString(),
        organizationId: organization._id.toString(),
        role: 'admin',
      },
    );

    expect(result.tickets).toHaveLength(1);
    expect(result.tickets[0].ticketNumber).toBe('SF-000001');
  });

    it('paginates tickets and returns correct metadata', async () => {
    const organization = await createTestOrganization(
      'Ticket Pagination Org',
      'ticket-pagination-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'pagination-admin@supportflow.local',
    );

    for (let i = 1; i <= 5; i++) {
      await createTestTicket(
        organization._id,
        admin._id,
        `SF-${String(i).padStart(6, '0')}`,
      );
    }

    const result = await listTickets(
      { page: 1, limit: 2 },
      {
        id: admin._id.toString(),
        organizationId: organization._id.toString(),
        role: 'admin',
      },
    );

    expect(result.tickets).toHaveLength(2);
    expect(result.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 5,
      totalPages: 3,
    });
  });

    it('rejects invalid pagination values', async () => {
    const organization = await createTestOrganization(
      'Invalid Pagination Org',
      'invalid-pagination-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'invalid-pagination@supportflow.local',
    );

    await expect(
      listTickets(
        { page: 0 },
        {
          id: admin._id.toString(),
          organizationId: organization._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_PAGINATION',
    });

    await expect(
      listTickets(
        { limit: 101 },
        {
          id: admin._id.toString(),
          organizationId: organization._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_PAGINATION',
    });
  });

  it('rejects an invalid status filter', async () => {
    const organization = await createTestOrganization(
      'Invalid Status Org',
      'invalid-status-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'invalid-status@supportflow.local',
    );

    await expect(
      listTickets(
        { status: 'invalid' as never },
        {
          id: admin._id.toString(),
          organizationId: organization._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_TICKET_STATUS',
    });
  });



describe('Ticket Assignment Service', () => {
  it('allows an Admin to assign an unassigned ticket to an active Agent', async () => {
    const organization = await createTestOrganization(
      'Assignment Org',
      'assignment-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'assignment-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'assignment-employee@supportflow.local',
    );

    const agent = await createTestUser(
      organization._id,
      'agent',
      'assignment-agent@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    const result = await assignTicket(
      ticket._id.toString(),
      { assignedTo: agent._id.toString() },
      {
        id: admin._id.toString(),
        organizationId: organization._id.toString(),
        role: 'admin',
      },
    );

    expect(result.assignedTo).toBe(agent._id.toString());

    const updatedTicket = await Ticket.findById(ticket._id);
    expect(updatedTicket?.assignedTo?.toString()).toBe(
      agent._id.toString(),
    );
  });

  it('allows an Admin to reassign a ticket to another active Agent', async () => {
    const organization = await createTestOrganization(
      'Reassignment Org',
      'reassignment-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'reassignment-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'reassignment-employee@supportflow.local',
    );

    const firstAgent = await createTestUser(
      organization._id,
      'agent',
      'first-agent@supportflow.local',
    );

    const secondAgent = await createTestUser(
      organization._id,
      'agent',
      'second-agent@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
      { assignedTo: firstAgent._id },
    );

    const result = await assignTicket(
      ticket._id.toString(),
      { assignedTo: secondAgent._id.toString() },
      {
        id: admin._id.toString(),
        organizationId: organization._id.toString(),
        role: 'admin',
      },
    );

    expect(result.assignedTo).toBe(secondAgent._id.toString());
  });

  it('allows an Admin to unassign a ticket', async () => {
    const organization = await createTestOrganization(
      'Unassignment Org',
      'unassignment-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'unassignment-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'unassignment-employee@supportflow.local',
    );

    const agent = await createTestUser(
      organization._id,
      'agent',
      'unassignment-agent@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
      { assignedTo: agent._id },
    );

    const result = await assignTicket(
      ticket._id.toString(),
      { assignedTo: null },
      {
        id: admin._id.toString(),
        organizationId: organization._id.toString(),
        role: 'admin',
      },
    );

    expect(result.assignedTo).toBeNull();

    const updatedTicket = await Ticket.findById(ticket._id);
    expect(updatedTicket?.assignedTo).toBeNull();
  });

  it.each(['employee', 'agent'] as const)(
    'rejects assignment attempts from an %s',
    async (role) => {
      const organization = await createTestOrganization(
        `Forbidden ${role} Org`,
        `forbidden-${role}-org`,
      );

      const requester = await createTestUser(
        organization._id,
        role,
        `forbidden-${role}@supportflow.local`,
      );

      const employee = await createTestUser(
        organization._id,
        'employee',
        `target-${role}@supportflow.local`,
      );

      const agent = await createTestUser(
        organization._id,
        'agent',
        `target-agent-${role}@supportflow.local`,
      );

      const ticket = await createTestTicket(
        organization._id,
        employee._id,
        'SF-000001',
      );

      await expect(
        assignTicket(
          ticket._id.toString(),
          { assignedTo: agent._id.toString() },
          {
            id: requester._id.toString(),
            organizationId: organization._id.toString(),
            role,
          },
        ),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: 'TICKET_ASSIGNMENT_FORBIDDEN',
      });

      const unchangedTicket = await Ticket.findById(ticket._id);
      expect(unchangedTicket?.assignedTo).toBeNull();
    },
  );

  it('rejects an inactive Agent as an assignment target', async () => {
    const organization = await createTestOrganization(
      'Inactive Agent Org',
      'inactive-agent-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'inactive-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'inactive-employee@supportflow.local',
    );

    const inactiveAgent = await User.create({
      name: 'Inactive Agent',
      email: 'inactive-agent@supportflow.local',
      passwordHash: await bcrypt.hash('SupportFlow@123', 10),
      organizationId: organization._id,
      role: 'agent',
      isActive: false,
    });

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    await expect(
      assignTicket(
        ticket._id.toString(),
        { assignedTo: inactiveAgent._id.toString() },
        {
          id: admin._id.toString(),
          organizationId: organization._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_ASSIGNMENT_TARGET',
    });
  });

  it.each(['employee', 'admin'] as const)(
    'rejects an organization %s as an assignment target',
    async (targetRole) => {
      const organization = await createTestOrganization(
        `Invalid Target ${targetRole} Org`,
        `invalid-target-${targetRole}-org`,
      );

      const admin = await createTestUser(
        organization._id,
        'admin',
        `invalid-target-admin-${targetRole}@supportflow.local`,
      );

      const employee = await createTestUser(
        organization._id,
        'employee',
        `invalid-target-employee-${targetRole}@supportflow.local`,
      );

      const target = await createTestUser(
        organization._id,
        targetRole,
        `invalid-target-${targetRole}@supportflow.local`,
      );

      const ticket = await createTestTicket(
        organization._id,
        employee._id,
        'SF-000001',
      );

      await expect(
        assignTicket(
          ticket._id.toString(),
          { assignedTo: target._id.toString() },
          {
            id: admin._id.toString(),
            organizationId: organization._id.toString(),
            role: 'admin',
          },
        ),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'INVALID_ASSIGNMENT_TARGET',
      });
    },
  );

  it('rejects an Agent from another organization', async () => {
    const organizationA = await createTestOrganization(
      'Assignment Organization A',
      'assignment-organization-a',
    );

    const organizationB = await createTestOrganization(
      'Assignment Organization B',
      'assignment-organization-b',
    );

    const admin = await createTestUser(
      organizationA._id,
      'admin',
      'cross-assignment-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organizationA._id,
      'employee',
      'cross-assignment-employee@supportflow.local',
    );

    const foreignAgent = await createTestUser(
      organizationB._id,
      'agent',
      'foreign-agent@supportflow.local',
    );

    const ticket = await createTestTicket(
      organizationA._id,
      employee._id,
      'SF-000001',
    );

    await expect(
      assignTicket(
        ticket._id.toString(),
        { assignedTo: foreignAgent._id.toString() },
        {
          id: admin._id.toString(),
          organizationId: organizationA._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_ASSIGNMENT_TARGET',
    });
  });

  it('prevents an Admin from assigning a ticket belonging to another organization', async () => {
    const organizationA = await createTestOrganization(
      'Ticket Owner Organization A',
      'ticket-owner-organization-a',
    );

    const organizationB = await createTestOrganization(
      'Ticket Owner Organization B',
      'ticket-owner-organization-b',
    );

    const admin = await createTestUser(
      organizationA._id,
      'admin',
      'ticket-owner-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organizationB._id,
      'employee',
      'ticket-owner-employee@supportflow.local',
    );

    const agent = await createTestUser(
      organizationA._id,
      'agent',
      'ticket-owner-agent@supportflow.local',
    );

    const foreignTicket = await createTestTicket(
      organizationB._id,
      employee._id,
      'SF-000001',
    );

    await expect(
      assignTicket(
        foreignTicket._id.toString(),
        { assignedTo: agent._id.toString() },
        {
          id: admin._id.toString(),
          organizationId: organizationA._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: 'TICKET_NOT_FOUND',
    });

    const unchangedTicket = await Ticket.findById(foreignTicket._id);
    expect(unchangedTicket?.assignedTo).toBeNull();
  });

  it('rejects a nonexistent ticket', async () => {
    const organization = await createTestOrganization(
      'Missing Ticket Org',
      'missing-ticket-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'missing-ticket-admin@supportflow.local',
    );

    const agent = await createTestUser(
      organization._id,
      'agent',
      'missing-ticket-agent@supportflow.local',
    );

    await expect(
      assignTicket(
        new mongoose.Types.ObjectId().toString(),
        { assignedTo: agent._id.toString() },
        {
          id: admin._id.toString(),
          organizationId: organization._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: 'TICKET_NOT_FOUND',
    });
  });

  it('rejects an invalid Agent ID', async () => {
    const organization = await createTestOrganization(
      'Invalid Agent ID Org',
      'invalid-agent-id-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'invalid-agent-id-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'invalid-agent-id-employee@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    await expect(
      assignTicket(
        ticket._id.toString(),
        { assignedTo: 'not-a-valid-id' },
        {
          id: admin._id.toString(),
          organizationId: organization._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_ASSIGNEE_ID',
    });
  });
});


describe('Ticket Status Service', () => {
  it.each([
    ['open', 'in_progress'],
    ['in_progress', 'waiting_for_requester'],
    ['in_progress', 'resolved'],
    ['waiting_for_requester', 'in_progress'],
    ['waiting_for_requester', 'resolved'],
    ['resolved', 'closed'],
    ['resolved', 'in_progress'],
  ] as const)(
    'allows Admin transition from %s to %s',
    async (currentStatus, nextStatus) => {
      const organization = await createTestOrganization(
        'Status Transition Org',
        'status-transition-org',
      );

      const admin = await createTestUser(
        organization._id,
        'admin',
        'status-transition-admin@supportflow.local',
      );

      const employee = await createTestUser(
        organization._id,
        'employee',
        'status-transition-employee@supportflow.local',
      );

      const ticket = await createTestTicket(
        organization._id,
        employee._id,
        'SF-000001',
        { status: currentStatus },
      );

      const result = await updateTicketStatus(
        ticket._id.toString(),
        { status: nextStatus },
        {
          id: admin._id.toString(),
          organizationId: organization._id.toString(),
          role: 'admin',
        },
      );

      expect(result.status).toBe(nextStatus);

      const updatedTicket = await Ticket.findById(ticket._id);
      expect(updatedTicket?.status).toBe(nextStatus);
    },
  );

  it('allows an assigned Agent to update their ticket status', async () => {
    const organization = await createTestOrganization(
      'Agent Status Org',
      'agent-status-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'agent-status-employee@supportflow.local',
    );

    const agent = await createTestUser(
      organization._id,
      'agent',
      'agent-status-agent@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
      { assignedTo: agent._id },
    );

    const result = await updateTicketStatus(
      ticket._id.toString(),
      { status: 'in_progress' },
      {
        id: agent._id.toString(),
        organizationId: organization._id.toString(),
        role: 'agent',
      },
    );

    expect(result.status).toBe('in_progress');
  });

  it('rejects an Agent updating a ticket not assigned to them', async () => {
    const organization = await createTestOrganization(
      'Unassigned Agent Status Org',
      'unassigned-agent-status-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'unassigned-agent-employee@supportflow.local',
    );

    const agent = await createTestUser(
      organization._id,
      'agent',
      'unassigned-agent@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    await expect(
      updateTicketStatus(
        ticket._id.toString(),
        { status: 'in_progress' },
        {
          id: agent._id.toString(),
          organizationId: organization._id.toString(),
          role: 'agent',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: 'TICKET_NOT_FOUND',
    });
  });

  it('rejects Employee status updates', async () => {
    const organization = await createTestOrganization(
      'Employee Status Org',
      'employee-status-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'employee-status-update@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    await expect(
      updateTicketStatus(
        ticket._id.toString(),
        { status: 'in_progress' },
        {
          id: employee._id.toString(),
          organizationId: organization._id.toString(),
          role: 'employee',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'TICKET_STATUS_UPDATE_FORBIDDEN',
    });
  });

  it('rejects invalid status transitions', async () => {
    const organization = await createTestOrganization(
      'Invalid Transition Org',
      'invalid-transition-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'invalid-transition-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'invalid-transition-employee@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
      { status: 'open' },
    );

    await expect(
      updateTicketStatus(
        ticket._id.toString(),
        { status: 'resolved' },
        {
          id: admin._id.toString(),
          organizationId: organization._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_STATUS_TRANSITION',
    });
  });

  it('sets resolvedAt when a ticket is resolved', async () => {
    const organization = await createTestOrganization(
      'Resolution Timestamp Org',
      'resolution-timestamp-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'resolution-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'resolution-employee@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
      { status: 'in_progress' },
    );

    await updateTicketStatus(
      ticket._id.toString(),
      { status: 'resolved' },
      {
        id: admin._id.toString(),
        organizationId: organization._id.toString(),
        role: 'admin',
      },
    );

    const updatedTicket = await Ticket.findById(ticket._id);

    expect(updatedTicket?.resolvedAt).toBeInstanceOf(Date);
    expect(updatedTicket?.closedAt).toBeNull();
  });

  it('clears resolvedAt when a Resolved ticket is reopened', async () => {
    const organization = await createTestOrganization(
      'Reopen Timestamp Org',
      'reopen-timestamp-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'reopen-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'reopen-employee@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
      { status: 'resolved' },
    );

    await Ticket.updateOne(
      { _id: ticket._id },
      { $set: { resolvedAt: new Date() } },
    );

    await updateTicketStatus(
      ticket._id.toString(),
      { status: 'in_progress' },
      {
        id: admin._id.toString(),
        organizationId: organization._id.toString(),
        role: 'admin',
      },
    );

    const updatedTicket = await Ticket.findById(ticket._id);

    expect(updatedTicket?.status).toBe('in_progress');
    expect(updatedTicket?.resolvedAt).toBeNull();
  });

  it('sets closedAt when a ticket is closed', async () => {
    const organization = await createTestOrganization(
      'Closure Timestamp Org',
      'closure-timestamp-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'closure-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'closure-employee@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
      { status: 'resolved' },
    );

    await updateTicketStatus(
      ticket._id.toString(),
      { status: 'closed' },
      {
        id: admin._id.toString(),
        organizationId: organization._id.toString(),
        role: 'admin',
      },
    );

    const updatedTicket = await Ticket.findById(ticket._id);

    expect(updatedTicket?.status).toBe('closed');
    expect(updatedTicket?.closedAt).toBeInstanceOf(Date);
  });

  it('prevents status updates to tickets belonging to another organization', async () => {
    const organizationA = await createTestOrganization(
      'Status Tenant A',
      'status-tenant-a',
    );

    const organizationB = await createTestOrganization(
      'Status Tenant B',
      'status-tenant-b',
    );

    const admin = await createTestUser(
      organizationA._id,
      'admin',
      'status-tenant-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organizationB._id,
      'employee',
      'status-tenant-employee@supportflow.local',
    );

    const foreignTicket = await createTestTicket(
      organizationB._id,
      employee._id,
      'SF-000001',
    );

    await expect(
      updateTicketStatus(
        foreignTicket._id.toString(),
        { status: 'in_progress' },
        {
          id: admin._id.toString(),
          organizationId: organizationA._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: 'TICKET_NOT_FOUND',
    });

    const unchangedTicket = await Ticket.findById(foreignTicket._id);
    expect(unchangedTicket?.status).toBe('open');
  });

  it('rejects reopening a Closed ticket', async () => {
    const organization = await createTestOrganization(
      'Closed Ticket Org',
      'closed-ticket-org',
    );

    const admin = await createTestUser(
      organization._id,
      'admin',
      'closed-ticket-admin@supportflow.local',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'closed-ticket-employee@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
      { status: 'closed' },
    );

    await expect(
      updateTicketStatus(
        ticket._id.toString(),
        { status: 'in_progress' },
        {
          id: admin._id.toString(),
          organizationId: organization._id.toString(),
          role: 'admin',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_STATUS_TRANSITION',
    });
  });
});

describe('Ticket Comments and Activity Service', () => {
  it('creates a comment for an employee on their own ticket', async () => {
    const organization = await createTestOrganization(
      'Comment Creation Org',
      'comment-creation-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'comment-employee@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    const comment = await createTicketComment(
      ticket._id.toString(),
      { body: '  The issue is still occurring.  ' },
      {
        id: employee._id.toString(),
        organizationId: organization._id.toString(),
        role: 'employee',
      },
    );

    expect(comment.body).toBe('The issue is still occurring.');
    expect(comment.ticketId).toBe(ticket._id.toString());
    expect(comment.authorId).toBe(employee._id.toString());
    expect(comment.createdAt).toBeInstanceOf(Date);

    expect(await TicketComment.countDocuments({})).toBe(1);
  });

  it('rejects an empty comment', async () => {
    const organization = await createTestOrganization(
      'Empty Comment Org',
      'empty-comment-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'empty-comment@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    await expect(
      createTicketComment(
        ticket._id.toString(),
        { body: '   ' },
        {
          id: employee._id.toString(),
          organizationId: organization._id.toString(),
          role: 'employee',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_COMMENT',
    });

    expect(await TicketComment.countDocuments({})).toBe(0);
  });

  it('prevents employees from commenting on another employee ticket', async () => {
    const organization = await createTestOrganization(
      'Comment Access Org',
      'comment-access-org',
    );

    const employeeA = await createTestUser(
      organization._id,
      'employee',
      'comment-a@supportflow.local',
    );

    const employeeB = await createTestUser(
      organization._id,
      'employee',
      'comment-b@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employeeB._id,
      'SF-000001',
    );

    await expect(
      createTicketComment(
        ticket._id.toString(),
        { body: 'Unauthorized comment' },
        {
          id: employeeA._id.toString(),
          organizationId: organization._id.toString(),
          role: 'employee',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: 'TICKET_NOT_FOUND',
    });

    expect(await TicketComment.countDocuments({})).toBe(0);
  });

  it('prevents agents from commenting on unassigned tickets', async () => {
    const organization = await createTestOrganization(
      'Agent Comment Access Org',
      'agent-comment-access-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'agent-comment-employee@supportflow.local',
    );

    const agent = await createTestUser(
      organization._id,
      'agent',
      'agent-comment-agent@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    await expect(
      createTicketComment(
        ticket._id.toString(),
        { body: 'Agent comment' },
        {
          id: agent._id.toString(),
          organizationId: organization._id.toString(),
          role: 'agent',
        },
      ),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: 'TICKET_NOT_FOUND',
    });
  });

  it('lists comments for an accessible ticket', async () => {
    const organization = await createTestOrganization(
      'Comment Listing Org',
      'comment-listing-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'comment-listing-employee@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    const requester = {
      id: employee._id.toString(),
      organizationId: organization._id.toString(),
      role: 'employee' as const,
    };

    await createTicketComment(
      ticket._id.toString(),
      { body: 'First comment' },
      requester,
    );

    await createTicketComment(
      ticket._id.toString(),
      { body: 'Second comment' },
      requester,
    );

    const comments = await listTicketComments(
      ticket._id.toString(),
      requester,
    );

    expect(comments).toHaveLength(2);
    expect(comments.map((comment) => comment.body)).toEqual(
      expect.arrayContaining(['First comment', 'Second comment']),
    );
  });

  it('prevents access to comments belonging to another organization', async () => {
    const organizationA = await createTestOrganization(
      'Comment Tenant A',
      'comment-tenant-a',
    );

    const organizationB = await createTestOrganization(
      'Comment Tenant B',
      'comment-tenant-b',
    );

    const employeeA = await createTestUser(
      organizationA._id,
      'employee',
      'comment-tenant-a@supportflow.local',
    );

    const employeeB = await createTestUser(
      organizationB._id,
      'employee',
      'comment-tenant-b@supportflow.local',
    );

    const foreignTicket = await createTestTicket(
      organizationB._id,
      employeeB._id,
      'SF-000001',
    );

    await expect(
      listTicketComments(foreignTicket._id.toString(), {
        id: employeeA._id.toString(),
        organizationId: organizationA._id.toString(),
        role: 'employee',
      }),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: 'TICKET_NOT_FOUND',
    });
  });

  it('records a creation activity when a ticket is created', async () => {
    const organization = await createTestOrganization(
      'Activity Creation Org',
      'activity-creation-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'activity-creation-employee@supportflow.local',
    );

    const ticket = await createTicket(validTicketInput, {
      id: employee._id.toString(),
      organizationId: organization._id.toString(),
      role: 'employee',
      isActive: true,
    });

    const activity = await TicketActivity.findOne({
      ticketId: ticket.id,
      organizationId: organization._id,
      type: 'created',
    });

    expect(activity).not.toBeNull();
    expect(activity?.actorId.toString()).toBe(employee._id.toString());
    expect(activity?.newValue).toBe(ticket.ticketNumber);
  });

  it('returns activity history for an accessible ticket', async () => {
    const organization = await createTestOrganization(
      'Activity Listing Org',
      'activity-listing-org',
    );

    const employee = await createTestUser(
      organization._id,
      'employee',
      'activity-listing-employee@supportflow.local',
    );

    const ticket = await createTestTicket(
      organization._id,
      employee._id,
      'SF-000001',
    );

    await TicketActivity.create({
      ticketId: ticket._id,
      organizationId: organization._id,
      actorId: employee._id,
      type: 'created',
      previousValue: null,
      newValue: 'SF-000001',
    });

    const activities = await getTicketActivity(
      ticket._id.toString(),
      {
        id: employee._id.toString(),
        organizationId: organization._id.toString(),
        role: 'employee',
      },
    );

    expect(activities).toHaveLength(1);
    expect(activities[0].type).toBe('created');
    expect(activities[0].actorId).toBe(employee._id.toString());
  });

  it('prevents access to activity history in another organization', async () => {
    const organizationA = await createTestOrganization(
      'Activity Tenant A',
      'activity-tenant-a',
    );

    const organizationB = await createTestOrganization(
      'Activity Tenant B',
      'activity-tenant-b',
    );

    const employeeA = await createTestUser(
      organizationA._id,
      'employee',
      'activity-tenant-a@supportflow.local',
    );

    const employeeB = await createTestUser(
      organizationB._id,
      'employee',
      'activity-tenant-b@supportflow.local',
    );

    const foreignTicket = await createTestTicket(
      organizationB._id,
      employeeB._id,
      'SF-000001',
    );

    await expect(
      getTicketActivity(foreignTicket._id.toString(), {
        id: employeeA._id.toString(),
        organizationId: organizationA._id.toString(),
        role: 'employee',
      }),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: 'TICKET_NOT_FOUND',
    });
  });
});
});
